{
  const q = (s) => [...document.querySelectorAll(s)], g = (i) => document.getElementById(i);
  const nav = g('nav'), ham = document.querySelector('.ham'), WA = 'https://wa.me/5535997405607';
  let textos = [];

  const menu = (v) => {
    nav.classList.toggle('on', v);
    ham.setAttribute('aria-expanded', v);
    ham.setAttribute('aria-label', v ? 'Fechar menu' : 'Abrir menu');
    document.body.style.overflow = v ? 'hidden' : '';
  };
  ham.addEventListener('click', () => menu(!nav.classList.contains('on')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('on')) { menu(false); ham.focus(); } });
  nav.addEventListener('click', () => menu(false));

  const mostra = (inicio) => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === 'conteudo') return;
    let id = g('v-' + h) && h !== 'texto' ? h : 'inicio';
    let titulo = 'Rennó Gonçalves Advocacia';
    if (h.startsWith('blog-')) {
      const p = textos.find((x) => x.slug === h.slice(5));
      id = p ? 'texto' : 'blog';
      if (p) { g('texto').replaceChildren(...Texto.pagina(p)); titulo = p.titulo + ', ' + titulo; }
    }
    q('.view').forEach((v) => (v.hidden = v.id !== 'v-' + id));
    const base = id === 'texto' ? 'blog' : id;
    q('#nav a').forEach((a) => (a.hash === '#' + base ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    if (id !== 'inicio' && id !== 'texto') titulo = g('v-' + id).dataset.t + ', ' + titulo;
    document.title = titulo;
    menu(false);
    if (!inicio) { scrollTo(0, 0); g('conteudo').focus({ preventScroll: true }); }
  };
  addEventListener('hashchange', () => mostra());
  mostra(true);

  const aviso = (t) => { g('s-aviso').hidden = !t; g('aviso').textContent = t; };
  const lista = (falhou) => {
    const notas = textos.filter((p) => p.tipo === 'nota'), artigos = textos.filter((p) => p.tipo === 'artigo');
    g('s-capa').hidden = !textos.length;
    g('capa').replaceChildren(...textos.slice(0, 3).map((p) => Texto.nota(p)));
    g('s-notas').hidden = !notas.length;
    g('notas').replaceChildren(...notas.map((p, i) => Texto.nota(p, i === 0)));
    g('s-artigos').hidden = !artigos.length;
    g('artigos').replaceChildren(...artigos.map(Texto.item));
    aviso(falhou ? 'Não foi possível carregar as publicações. Atualize a página para tentar de novo.' : textos.length ? '' : 'As primeiras publicações estão em preparação.');
    q('[data-texto]').forEach((a) => {
      if (textos.some((p) => p.slug === a.dataset.texto)) { a.href = '#blog-' + a.dataset.texto; a.querySelector('span').textContent = a.dataset.rotulo; }
    });
  };
  fetch(CONFIG.url + '/rest/v1/textos?select=slug,tipo,area,titulo,resumo,corpo,fonte_nome,fonte_url,autor,publicado_em&status=eq.publicado&order=publicado_em.desc,criado_em.desc&limit=200', { headers: { apikey: CONFIG.chave } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => { textos = d; lista(); if (location.hash.startsWith('#blog-')) mostra(true); })
    .catch(() => lista(true));

  const ids = ['nome', 'cidade', 'assunto', 'relato'];
  const monta = () => {
    const [n, c, a, r] = ids.map((i) => g(i).value.trim());
    const t = 'Olá.' + (n ? ' Meu nome é ' + n + (c ? ', de ' + c : '') + '.' : c ? ' Escrevo de ' + c + '.' : '') + ' Assunto: ' + a + '.' + (r ? '\n\n' + r : '');
    g('envia').href = WA + '?text=' + encodeURIComponent(t);
  };
  g('f').addEventListener('input', monta);
  g('f').addEventListener('submit', (e) => e.preventDefault());
  monta();
}
