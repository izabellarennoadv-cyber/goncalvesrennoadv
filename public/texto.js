// Monta os textos do informativo. Tudo entra como texto puro, nunca como HTML,
// e só links https são aceitos.
window.Texto = (() => {
  const el = (tag, props = {}, ...filhos) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') n.className = v;
      else n.setAttribute(k, v);
    }
    n.append(...filhos);
    return n;
  };
  const externo = (url, rotulo) =>
    /^https:\/\//.test(url) ? el('a', { href: url, target: '_blank', rel: 'noopener' }, rotulo) : document.createTextNode(rotulo);

  const linha = (t) => {
    const partes = [];
    let fim = 0;
    for (const m of t.matchAll(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g)) {
      partes.push(t.slice(fim, m.index), externo(m[2], m[1]));
      fim = m.index + m[0].length;
    }
    partes.push(t.slice(fim));
    return partes;
  };

  // Linha com "## " vira subtítulo, linhas com "- " viram lista, linha em branco separa parágrafos.
  const corpo = (t) => {
    const nos = [];
    for (const bloco of String(t || '').replace(/\r/g, '').split(/\n\s*\n/)) {
      let lista = null, par = [];
      const fecha = () => { if (par.length) nos.push(el('p', {}, ...linha(par.join(' ')))); par = []; };
      for (const l of bloco.split('\n').map((x) => x.trim()).filter(Boolean)) {
        if (l.startsWith('## ')) { fecha(); lista = null; nos.push(el('h2', {}, l.slice(3))); }
        else if (l.startsWith('- ')) {
          fecha();
          if (!lista) nos.push(lista = el('ul', { class: 'bul' }));
          lista.append(el('li', {}, ...linha(l.slice(2))));
        } else { lista = null; par.push(l); }
      }
      fecha();
    }
    return nos;
  };

  const data = (iso) => (iso ? new Date(iso) : new Date()).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });

  const fonte = (p) => (p.fonte_nome ? el('p', { class: 'fo' }, p.fonte_url ? externo(p.fonte_url, p.fonte_nome) : p.fonte_nome) : '');

  const nota = (p, manchete) => {
    const t = p.corpo ? el('a', { href: '#blog-' + p.slug }, p.titulo) : p.titulo;
    return el('article', { class: 'nt' + (manchete ? ' man' : '') }, el('span', {}, p.area), el('h3', {}, t), el('p', {}, p.resumo), fonte(p));
  };

  const item = (p) => el('li', {}, el('a', { href: '#blog-' + p.slug }, el('span', {}, p.area), el('b', {}, p.titulo), el('em', {}, p.resumo)));

  const pagina = (p) => [
    el('section', { class: 'cab' }, el('div', { class: 'in est' },
      el('a', { class: 'lk', href: '#blog' }, 'Voltar ao informativo'), el('h1', {}, p.titulo), el('p', { class: 'lead' }, p.resumo))),
    el('section', { class: 'marm' }, el('div', { class: 'in est tx' }, ...corpo(p.corpo), fonte(p),
      el('p', { class: 'aviso' }, (p.autor ? p.autor + ', ' : 'Publicado em ') + data(p.publicado_em) + '. O conteúdo é informativo e não substitui a análise do seu caso.'))),
  ];

  return { el, nota, item, pagina };
})();
