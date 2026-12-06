import React, { useState } from 'react';
export default function InstagramConnect({ secret }) {
  const [message, M] = useState(''), [busy, B] = useState(false), [media, D] = useState([]), [overview, O] = useState(null);
  const [tag, T] = useState('modamasculina'), [hashtags, H] = useState(null);
  async function run(action) {
    B(true); M('');
    try {
      const response = await fetch('/api/instagram/' + action, {
        method: ['start','hashtags'].includes(action) ? 'POST' : 'GET',
        headers: { 'X-Monitor-Secret': secret, ...(action === 'hashtags' ? {'Content-Type':'application/json'} : {}) },
        ...(action === 'hashtags' ? {body:JSON.stringify({hashtag:tag})} : {}),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || 'Instagram indisponível.');
      if (action === 'start') {
        const url = new URL(data.url);
        if (url.protocol !== 'https:' || url.pathname !== '/api/instagram/callback') throw Error('Retorno inválido.');
        window.location.assign(url.href);
      } else if (action === 'hashtags') {
        H(data); M(data.detail);
      } else if (action === 'overview') {
        O(data); M('Consultas concluídas na API oficial. Dados indisponíveis aparecem separados de resultados vazios.');
      } else if (action === 'media') {
        D(data.data || []); M(`@${data.username}: ${(data.data || []).length} publicações recebidas da API oficial.`);
      } else M(data.connected ? `@${data.username} conectada. ${data.storage}` : data.detail);
    } catch (error) { M(error.message); } finally { B(false); }
  }
  return <section className="panel space-y-3">
    <h2>Instagram — conexão oficial</h2>
    <p>Autorize sua conta profissional pela Meta. A configuração pode solicitar acesso a conteúdo, comentários, mensagens e anúncios; confira os ativos antes de confirmar. Esta tela só consulta publicações da conta autorizada.</p>
    <p>O token fica apenas no servidor, em memória. Após reiniciar, conecte novamente.</p>
    <div className="flex gap-2 flex-wrap">
      <button disabled={busy || secret.length < 32} onClick={() => run('start')}>Conectar Instagram</button>
      <button disabled={busy || secret.length < 32} onClick={() => run('status')}>Verificar conexão</button>
      <button disabled={busy || secret.length < 32} onClick={() => run('media')}>Consultar publicações reais</button>
      <button disabled={busy || secret.length < 32} onClick={() => run('overview')}>Consultar Instagram e Facebook</button>
    </div>
    {message && <p role="status">{message}</p>}
    <h3>Pesquisa de produtos por hashtag</h3>
    <p>Busca oficial de publicações populares com a hashtag informada. Não mede os produtos ou hashtags mais procurados. Até 30 hashtags únicas por conta em sete dias; resultados dependem do acesso liberado pela Meta.</p>
    <label>Hashtag do produto ou segmento<input value={tag} maxLength={51} onChange={event => T(event.target.value)} placeholder="modamasculina" /></label>
    <button disabled={busy || secret.length < 32 || !tag.trim()} onClick={() => run('hashtags')}>Buscar produtos no Instagram</button>
    {hashtags && <div>
      <p>#{hashtags.hashtag} · {hashtags.status === 'ok' ? `${hashtags.sample_count} publicações na amostra` : hashtags.status === 'bloqueado' ? 'Acesso recusado pela Meta; não há resultados validados' : 'Nenhuma publicação retornada'}</p>
      {hashtags.data.map(item => <article className="panel" key={item.id}>
        <p>{item.excerpt}</p><p>Curtidas: {item.likes ?? 'não informado'} · Comentários: {item.comments ?? 'não informado'}</p>
        <a href={item.url} target="_blank" rel="noreferrer">Ver publicação original</a>
      </article>)}
    </div>}
    {overview && <div className="space-y-3">
      <p>Fonte: {overview.source} · Atualizado em {new Date(overview.checked_at * 1000).toLocaleString('pt-BR')}</p>
      <h3>Instagram — @{overview.username}</h3>
      {overview.instagram_profile.status === 'ok' ? <div>
        <p>{overview.instagram_profile.data.name}</p>
        <p>{overview.instagram_profile.data.biography}</p>
        <p>Seguidores: {overview.instagram_profile.data.followers_count ?? 'não informado'} · Seguindo: {overview.instagram_profile.data.follows_count ?? 'não informado'} · Publicações: {overview.instagram_profile.data.media_count ?? 'não informado'}</p>
      </div> : <p>{overview.instagram_profile.detail}</p>}
      <p>{overview.instagram_media.status === 'ok' ? `${overview.instagram_media.data.data?.length ?? 0} publicações retornadas pela API (limite de 25).` : overview.instagram_media.detail}</p>
      <h3>Facebook — Páginas compartilhadas</h3>
      {overview.facebook_pages.status === 'ok' ? <div>
        <p>{overview.facebook_pages.data.data?.length ?? 0} Páginas autorizadas retornadas.</p>
        {(overview.facebook_pages.data.data || []).map(page => <p key={page.id}>{page.name} · {page.category || 'Categoria não informada'}</p>)}
        {!overview.facebook_pages.data.data?.length && <p>Compartilhe uma Página e autorize as permissões de leitura do Facebook. A autorização do Instagram não libera automaticamente Páginas.</p>}
      </div> : <p>{overview.facebook_pages.detail} {overview.facebook_pages.meta_code ? `Código Meta: ${overview.facebook_pages.meta_code}.` : ''}</p>}
    </div>}
    {media.map(item => <article className="panel" key={item.id}>
      <p>{item.caption || 'Publicação sem legenda'}</p>
      <p>{item.timestamp} · Curtidas: {item.like_count ?? 'não informado'} · Comentários: {item.comments_count ?? 'não informado'}</p>
      {typeof item.permalink === 'string' && /^https:\/\/(www\.)?instagram\.com\//.test(item.permalink) && <a href={item.permalink} target="_blank" rel="noreferrer">Abrir no Instagram</a>}
    </article>)}
  </section>;
}
