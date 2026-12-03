// Tokens stay in memory. Generation invalidates late refreshes after sign-out.
export class Session {
  constructor(refresh, changed, expired, now = () => Date.now()) {
    this.refresh = refresh;
    this.changed = changed;
    this.expired = expired;
    this.now = now;
    this.generation = 0;
    this.value = null;
    this.pending = null;
  }
  set(value) {
    if (
      !value?.access_token ||
      !value?.refresh_token ||
      !Number.isFinite(Number(value.expires_at ?? value.expires_in))
    )
      throw Error("Sessão inválida");
    this.value = {
      ...value,
      expires_at:
        value.expires_at ?? this.now() / 1000 + Number(value.expires_in),
    };
    clearTimeout(this.timer);
    this.timer = setTimeout(
      () => this.token().catch(() => {}),
      Math.max(1000, this.value.expires_at * 1000 - this.now() - 60000),
    );
    this.changed(this.value.access_token);
  }
  clear() {
    ++this.generation;
    clearTimeout(this.timer);
    this.value = null;
    this.pending = null;
  }
  async token() {
    if (!this.value) throw Error("Entre novamente");
    if (this.value.expires_at * 1000 - this.now() > 60000)
      return this.value.access_token;
    if (this.pending) return this.pending;
    const generation = this.generation;
    this.pending = (async () => {
      try {
        const next = await this.refresh(this.value.refresh_token);
        if (generation !== this.generation) throw Error("Sessão encerrada");
        this.set(next);
        return this.value.access_token;
      } catch (error) {
        if (generation === this.generation) {
          this.clear();
          this.expired();
        }
        throw error;
      } finally {
        if (generation === this.generation) this.pending = null;
      }
    })();
    return this.pending;
  }
}
