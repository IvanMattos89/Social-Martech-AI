"""Provision a local write capability; emits only its hash, never the secret."""
import argparse
import hashlib
import os
import secrets
import tempfile
from pathlib import Path


def _write_atomic(path, text, mode=None):
    fd, tmp = tempfile.mkstemp(dir=str(path.parent), prefix=path.name + '.tmp-')
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as handle: handle.write(text)
        if mode is not None: os.chmod(tmp, mode)
        os.replace(tmp, path)
    except BaseException:
        try: os.unlink(tmp)
        except OSError: pass
        raise


def configure(env_path, sql_path):
    if env_path.resolve() == sql_path.resolve():
        raise ValueError('O SQL e o arquivo de ambiente devem ter destinos distintos')
    lines = env_path.read_text(encoding='utf-8').splitlines() if env_path.exists() else []
    matches = [line.split('=', 1)[1].strip() for line in lines if line.partition('=')[0].strip() == 'SM_WRITE_SECRET']
    if len(matches) > 1:
        raise ValueError('Remova entradas SM_WRITE_SECRET duplicadas')
    secret = matches[0] if matches and matches[0] else secrets.token_urlsafe(48)
    if len(secret) < 32:
        raise ValueError('SM_WRITE_SECRET deve ter pelo menos 32 caracteres')
    lines = [line for line in lines if line.partition('=')[0].strip() != 'SM_WRITE_SECRET']
    # .env contém segredo: escrita atômica, só o dono lê (0600).
    _write_atomic(env_path, '\n'.join(lines + ['SM_WRITE_SECRET=' + secret]) + '\n', mode=0o600)
    # Hash com sal (upgrade_v11): o sal vai para o banco, o segredo nunca sai do .env.
    salt = secrets.token_hex(16)
    digest = hashlib.sha256((salt + secret).encode('utf-8')).hexdigest()
    sql_path.write_text(
        "-- Execute como administrador, após sql/upgrade_v11.sql. Não contém o segredo.\n"
        "insert into sm_private.backend_keys(id,secret_hash,secret_salt) values(true,decode('" + digest + "','hex'),'" + salt + "')\n"
        "on conflict(id) do update set secret_hash=excluded.secret_hash, secret_salt=excluded.secret_salt;\n", encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--env', type=Path, default=Path('.env'))
    parser.add_argument('--sql', type=Path, default=Path('private-writer-key.sql'))
    args = parser.parse_args()
    configure(args.env, args.sql)
    print('Segredo preservado/gerado no arquivo .env; SQL de provisionamento criado. Não compartilhe .env.')
