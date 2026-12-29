{
  const g = (i) => document.getElementById(i), { el } = Texto;
  const db = supabase.createClient(CONFIG.url, CONFIG.chave);
  const campos = ['tipo', 'area', 'titulo', 'resumo', 'corpo', 'fonte_nome', 'fonte_url', 'autor'];
  const AREAS = ['Bancário', 'Civil', 'Constitucional', 'Consumidor', 'Digital', 'Empresarial', 'Família', 'Imobiliário', 'Médico e saúde', 'Penal', 'Previdenciário', 'Processo civil', 'Sucessões', 'Trabalhista', 'Tributário'];
  g('areas').append(...AREAS.map((a) => el('option', { value: a })));
  let textos = [], atual = null, salvo = '';

  const tela = (dentro) => { g('entrada').hidden = dentro; g('app').hidden = !dentro; };
  const diz = (id, t, ruim) => { g(id).textContent = t; g(id).classList.toggle('ruim', !!ruim); };
  const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 70).replace(/^-|-$/g, '') || 'texto';
  const confirma = (titulo, texto, botao) => new Promise((ok) => {
    const d = g('d-conf');
    g('ct').textContent = titulo; g('cp').textContent = texto; g('cs').textContent = botao;
    d.returnValue = 'nao';
    d.addEventListener('close', () => ok(d.returnValue === 'sim'), { once: true });
    d.showModal();
  });

  // Acesso
  const abre = async () => {
    const { data: { session } } = await db.auth.getSession();
    if (!session) return tela(false);
    const { data, error } = await db.from('socios').select('nome').maybeSingle();
    if (error || !data) {
      if (!error) await db.auth.signOut({ scope: 'local' });
      g('ee').textContent = error ? 'Não foi possível verificar o acesso. Tente de novo.' : 'Esta conta ainda não tem acesso ao painel.';
      return tela(false);
    }
    tela(true);
    await carrega();
  };
  g('fe').addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = e.submitter || g('fe').querySelector('button');
    b.disabled = true; g('ee').textContent = '';
    try {
      const { error } = await db.auth.signInWithPassword({ email: g('email').value.trim(), password: g('senha').value });
      if (error) g('ee').textContent = error.code === 'invalid_credentials' ? 'E-mail ou senha incorretos.' : error.status === 429 ? 'Muitas tentativas. Espere alguns minutos.' : 'Não foi possível entrar. Tente de novo.';
      else { g('senha').value = ''; await abre(); }
    } finally { b.disabled = false; }
  });
  g('b-sair').addEventListener('click', async () => {
    if (!(await podeSair())) return;
    const { error } = await db.auth.signOut();
    if (error) await db.auth.signOut({ scope: 'local' });
    fechaEditor(); textos = []; tela(false);
  });

  // Lista
  const carrega = async () => {
    diz('ml', 'Carregando.');
    const { data, error } = await db.from('textos').select('*').order('criado_em', { ascending: false });
    if (error) return diz('ml', 'Não foi possível carregar os textos. Atualize a página.', true);
    textos = data; diz('ml', '');
    for (const s of ['rascunho', 'publicado']) {
      const l = textos.filter((p) => p.status === s);
      g('l-' + s).replaceChildren(...(l.length ? l.map((p) => {
        const b = el('button', { type: 'button' }, el('span', {}, p.area), el('b', {}, p.titulo), el('em', {}, p.tipo === 'nota' ? 'Nota' : 'Artigo'));
        b.addEventListener('click', () => edita(p));
        return el('li', {}, b);
      }) : [el('li', { class: 'vazio' }, s === 'rascunho' ? 'Nenhum rascunho.' : 'Nenhum texto publicado ainda.')]));
    }
  };

  // Editor
  const le = () => Object.fromEntries(campos.map((c) => [c, g(c).value.trim()]));
  const mudou = () => !g('p-editor').hidden && JSON.stringify(le()) !== salvo;
  const podeSair = async () => !mudou() || confirma('Sair sem salvar?', 'As mudanças deste texto serão perdidas.', 'Sair sem salvar');
  const previa = () => {
    const p = { ...atual, ...le() };
    g('previa').replaceChildren(...(p.tipo === 'nota' && !p.corpo ? [Texto.nota({ ...p, slug: '' })] : Texto.pagina(p)));
  };
  const botoes = () => {
    const pub = atual && atual.status === 'publicado';
    g('b-publicar').textContent = pub ? 'Salvar e manter publicado' : 'Publicar';
    g('b-salvar').hidden = pub; g('b-recolher').hidden = !pub; g('b-apagar').hidden = !atual;
  };
  const edita = (p) => {
    atual = p;
    campos.forEach((c) => (g(c).value = p ? p[c] : c === 'tipo' ? 'nota' : ''));
    salvo = JSON.stringify(le());
    diz('me', ''); botoes(); previa();
    g('p-lista').hidden = true; g('p-editor').hidden = false; scrollTo(0, 0); g('titulo').focus({ preventScroll: true });
  };
  const fechaEditor = () => { g('p-editor').hidden = true; g('p-lista').hidden = false; atual = null; };
  g('b-novo').addEventListener('click', () => edita(null));
  g('b-voltar').addEventListener('click', async () => { if (await podeSair()) { fechaEditor(); scrollTo(0, 0); await carrega(); } });
  g('ft').addEventListener('input', previa);
  addEventListener('beforeunload', (e) => { if (mudou()) e.preventDefault(); });

  const trava = (v) => ['b-publicar', 'b-salvar', 'b-recolher', 'b-apagar'].forEach((i) => (g(i).disabled = v));
  const grava = async (status) => {
    if (!g('ft').reportValidity()) return;
    const d = le();
    if (d.tipo === 'artigo' && !d.corpo) return diz('me', 'Escreva o texto do artigo antes de salvar.', true);
    trava(true); diz('me', 'Salvando.');
    try {
      const envia = (s) => (atual
        ? db.from('textos').update({ ...d, status }).eq('id', atual.id)
        : db.from('textos').insert({ ...d, status, slug: s })).select().single();
      let r = await envia(slug(d.titulo));
      if (!atual && r.error && r.error.code === '23505') r = await envia(slug(d.titulo) + '-' + Date.now().toString(36));
      if (r.error) return diz('me', 'Não foi possível salvar. O texto continua aqui. Tente de novo.', true);
      atual = r.data; salvo = JSON.stringify(le()); botoes(); previa();
      diz('me', status === 'publicado' ? 'Publicado. Já aparece no site.' : 'Rascunho salvo. Não aparece no site.');
    } finally { trava(false); }
  };
  g('ft').addEventListener('submit', (e) => { e.preventDefault(); grava(atual ? atual.status : 'rascunho'); });
  g('b-publicar').addEventListener('click', async () => {
    if (!g('ft').reportValidity()) return;
    if (atual && atual.status === 'publicado') return grava('publicado');
    if (await confirma('Publicar este texto?', 'Ele passa a aparecer no site para todos os visitantes.', 'Publicar')) grava('publicado');
  });
  g('b-recolher').addEventListener('click', () => grava('rascunho'));
  g('b-apagar').addEventListener('click', async () => {
    if (!(await confirma('Apagar este texto?', 'Não é possível desfazer. Para só tirar do site, use “Tirar do ar”.', 'Apagar'))) return;
    trava(true);
    const { data, error } = await db.from('textos').delete().eq('id', atual.id).select('id');
    trava(false);
    if (error || !data.length) return diz('me', 'Não foi possível apagar. Tente de novo.', true);
    fechaEditor(); await carrega();
  });

  // Senha
  g('b-senha').addEventListener('click', () => { g('fs').reset(); g('es').textContent = ''; g('d-senha').showModal(); });
  g('b-fecha').addEventListener('click', () => g('d-senha').close());
  g('fs').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (g('nova').value !== g('nova2').value) return (g('es').textContent = 'As duas senhas estão diferentes.');
    const { error } = await db.auth.updateUser({ password: g('nova').value });
    if (error) return (g('es').textContent = error.code === 'same_password' ? 'A nova senha precisa ser diferente da atual.' : error.code === 'weak_password' ? 'Senha fraca. Use uma mais longa.' : error.code === 'reauthentication_needed' ? 'Saia, entre de novo e tente outra vez.' : 'Não foi possível trocar a senha. Tente de novo.');
    g('d-senha').close(); if (g('p-editor').hidden) diz('ml', 'Senha trocada.');
  });

  abre();
}
