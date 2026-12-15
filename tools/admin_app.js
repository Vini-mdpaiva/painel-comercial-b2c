// ===== Área do administrador: lógica da página (o gerador de .xlsx vem antes, em xlsx_core.js) =====
const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids.filter((k) => k != null)); return e; };
const fmtInt = (v) => (v == null ? '—' : Number(v).toLocaleString('pt-BR'));
const fmtPct = (v) => (v == null ? '—' : (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + '%');
const fmtData = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '');
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesNome = (m) => MES[+m.slice(5, 7) - 1] + '/' + m.slice(2, 4);
const soma = (arr, f) => arr.reduce((s, r) => s + (+f(r) || 0), 0);
const msg = (alvo, texto, tipo = 'erro') => { const c = typeof alvo === 'string' ? $(alvo) : alvo; c.replaceChildren(texto ? el('div', { className: 'msg ' + tipo, textContent: texto }) : ''); };

async function api(caminho, opts = {}) {
  const r = await fetch('/api/admin/' + caminho, { credentials: 'same-origin', headers: opts.body ? { 'Content-Type': 'application/json' } : {}, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
  let j = {}; try { j = await r.json(); } catch {}
  if (r.status === 401 && caminho !== 'login') { mostrarLogin(j.erro); throw new Error(j.erro || 'Faça login.'); }
  if (!r.ok) throw new Error(j.erro || 'Erro ' + r.status);
  return j;
}

let eu = null, contas = [], geradoEm = null;
const estado = { resp: '', vend: '', motivo: '', mes: '', bd: '', aberta: '' };

function mostrarLogin(texto) {
  $('#tela-app').hidden = true; $('#tela-login').hidden = false;
  msg('#login-msg', texto && texto !== 'Faça login.' ? texto : '');
}
async function entrar(me) {
  eu = me; $('#tela-login').hidden = true; $('#tela-app').hidden = false;
  $('#quem').textContent = `${me.nome} · ${me.papel === 'admin' ? 'administrador' : 'leitura'}`;
  $('#tab-users').hidden = me.papel !== 'admin';
  $('#aviso-senha').hidden = !me.trocar_senha;
  abrir(me.trocar_senha ? 'senha' : 'pend');
  carregarPendencias(); carregarQualidade(); if (me.papel === 'admin') carregarUsuarios();
}
function abrir(id) {
  document.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === id)));
  document.querySelectorAll('.sec').forEach((s) => { s.hidden = s.id !== 'sec-' + id; if (!s.hidden) s.style.display = 'flex'; });
}
document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => abrir(t.dataset.tab)));

$('#f-login').addEventListener('submit', async (ev) => {
  ev.preventDefault(); const f = new FormData(ev.target);
  try { const me = await api('login', { method: 'POST', body: { usuario: f.get('usuario'), senha: f.get('senha') } }); ev.target.reset(); entrar(me); }
  catch (e) { msg('#login-msg', e.message); }
});
$('#sair').addEventListener('click', async () => { try { await api('logout', { method: 'POST' }); } catch {} contas = []; mostrarLogin(); });

// ---------- Contas pendentes ----------
async function carregarPendencias() {
  try { const j = await api('pendencias'); contas = j.contas.sort((a, b) => (a.data_adesao < b.data_adesao ? 1 : -1)); geradoEm = j.gerado_em; desenharPendencias(); }
  catch (e) { $('#pend-sub').textContent = e.message; }
}
const filtradas = () => contas.filter((r) => (!estado.resp || r.responsavel === estado.resp) && (!estado.vend || r.vendedor === estado.vend) && (!estado.motivo || r.motivo === estado.motivo) && (!estado.mes || r.mes === estado.mes) && (!estado.bd || (r.situacao_bd || '') === estado.bd));
function desenharPendencias() {
  const dt = geradoEm ? new Date(geradoEm) : null;
  $('#pend-sub').textContent = `Contas com alguma vida fora do BD desde o início da janela do relatório · dados de ${dt ? dt.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'}`;
  const v = contas.filter((r) => r.responsavel === 'Vendedor'), o = contas.filter((r) => r.responsavel === 'Operações');
  $('#pend-kpis').replaceChildren(
    el('div', { className: 'card kpi' }, el('span', { className: 'note', textContent: 'Com o vendedor (cartão/PIX sem pagamento ou folha sem assinatura)' }), el('b', { textContent: fmtInt(v.length) + ' contas' }), el('small', { textContent: fmtInt(soma(v, (r) => r.vidas_pendentes)) + ' vidas' })),
    el('div', { className: 'card kpi' }, el('span', { className: 'note', textContent: 'Com Operações (pagas ou assinadas, fora do BD)' }), el('b', { textContent: fmtInt(o.length) + ' contas' }), el('small', { textContent: fmtInt(soma(o, (r) => r.vidas_pendentes)) + ' vidas' })),
  );
  const uniq = (f) => [...new Set(contas.map((r) => r[f]))].filter(Boolean).sort();
  const sel = (key, rot, vals, fmt = (x) => x) => { const s = el('select', { 'aria-label': rot }); s.append(el('option', { value: '', textContent: rot + ': todos' })); vals.forEach((x) => s.append(el('option', { value: x, textContent: fmt(x), selected: estado[key] === x }))); s.onchange = () => { estado[key] = s.value; estado.aberta = ''; desenharLista(); }; return s; };
  const limpar = el('button', { className: 'btn', textContent: 'Limpar filtros', onclick: () => { Object.assign(estado, { resp: '', vend: '', motivo: '', mes: '', bd: '', aberta: '' }); desenharPendencias(); } });
  $('#filtros').replaceChildren(sel('resp', 'Responsável', ['Vendedor', 'Operações']), sel('vend', 'Vendedor', uniq('vendedor')), sel('motivo', 'Motivo', uniq('motivo')), sel('mes', 'Mês', uniq('mes'), mesNome), sel('bd', 'Situação no BD', uniq('situacao_bd').filter(Boolean)), limpar);
  desenharLista();
}
function desenharLista() {
  const rows = filtradas();
  const t = el('table'), thead = el('thead'), tr0 = el('tr');
  ['Adesão', 'Cliente', 'Vendedor', 'Responsável', 'Motivo', 'Vidas', 'Celular'].forEach((h, i) => tr0.append(el('th', { textContent: h, className: i === 5 ? 'n' : '' })));
  thead.append(tr0); const tb = el('tbody');
  rows.forEach((r) => {
    const id = r.cpf + r.data_adesao + r.nome;
    const tr = el('tr', { className: 'click' });
    const tag = el('span', { className: 'tag ' + (r.responsavel === 'Vendedor' ? 'v' : 'o'), textContent: r.responsavel });
    const bdTag = r.situacao_bd ? el('span', { className: 'tag ' + (/^Ativa/.test(r.situacao_bd) ? 'a' : 'o'), textContent: r.situacao_bd, style: 'margin-left:6px' }) : null;
    tr.append(el('td', { textContent: fmtData(r.data_adesao) }), el('td', { textContent: r.nome }), el('td', { textContent: r.vendedor }), el('td', {}, ...[tag, bdTag].filter(Boolean)), el('td', { textContent: r.motivo }), el('td', { className: 'n', textContent: fmtInt(r.vidas_pendentes) }), el('td', { textContent: r.celular }));
    tr.onclick = () => { estado.aberta = estado.aberta === id ? '' : id; desenharLista(); };
    tb.append(tr);
    if (estado.aberta === id) {
      const dl = el('dl');
      [['CPF', r.cpf], ['Celular', r.celular], ['E-mail', r.email], ['Plano', r.plano], ['Forma de pagamento', r.forma_pagamento], ['Status do pagamento', r.status_pagamento], ['Status da assinatura', r.status_assinatura], ['Contas na venda', r.tipo], ['Enviado ao BD', r.enviado_bd], ['Situação no BD Connect', r.situacao_bd]].forEach(([k, v]) => dl.append(el('dt', { textContent: k }), el('dd', { textContent: v || '—' })));
      if (/^https?:\/\//.test(r.link_pagamento || '')) dl.append(el('dt', { textContent: 'Link de pagamento' }), el('dd', {}, el('a', { href: r.link_pagamento, target: '_blank', rel: 'noopener noreferrer', textContent: 'abrir' })));
      tb.append(el('tr', { className: 'det' }, el('td', { colSpan: 7 }, dl)));
    }
  });
  t.append(thead, tb);
  $('#pend-lista').replaceChildren(el('p', { className: 'note', textContent: `${fmtInt(rows.length)} contas · ${fmtInt(soma(rows, (r) => r.vidas_pendentes))} vidas` + (rows.length ? '' : ' · nenhuma conta com esses filtros') }), t);
}

const COLS = [['Data de adesão', (r) => fmtData(r.data_adesao) + '/' + r.data_adesao.slice(0, 4)], ['Responsável', 'responsavel'], ['Motivo', 'motivo'], ['Cliente', 'nome'], ['CPF', 'cpf'], ['Celular', 'celular'], ['E-mail', 'email'], ['Plano', 'plano'], ['Forma de pagamento', 'forma_pagamento'], ['Status do pagamento', 'status_pagamento'], ['Status da assinatura', 'status_assinatura'], ['Vidas pendentes', (r) => r.vidas_pendentes], ['Enviado ao BD', 'enviado_bd'], ['Situação no BD Connect', (r) => r.situacao_bd || ''], ['Link de pagamento', 'link_pagamento']];
const toRows = (list, withVend) => [[...(withVend ? ['Vendedor'] : []), ...COLS.map((c) => c[0])], ...list.map((r) => [...(withVend ? [r.vendedor] : []), ...COLS.map(([, f]) => (typeof f === 'function' ? f(r) : r[f] ?? ''))])];
const ordemVend = (a, b) => (a === 'Outros') - (b === 'Outros') || a.localeCompare(b);
function aviso(texto, tipo = 'ok') { msg('#pend-copy', texto, tipo); if (tipo === 'ok') setTimeout(() => msg('#pend-copy', ''), 6000); }
function copiaManual(texto, instr) { $('#pend-copy').replaceChildren(el('p', { className: 'note', textContent: instr }), Object.assign(el('textarea', { readOnly: true }), { value: texto })); $('#pend-copy textarea').select(); }

$('#b-xlsx').addEventListener('click', () => {
  const rows = filtradas(); if (!rows.length) return aviso('Nenhuma conta para exportar com esses filtros.', 'erro');
  const vends = [...new Set(rows.map((r) => r.vendedor))].sort(ordemVend);
  const resumo = [['Vendedor', 'Contas com o vendedor', 'Vidas com o vendedor', 'Contas com Operações', 'Vidas com Operações']];
  vends.forEach((vd) => { const x = rows.filter((r) => r.vendedor === vd), xv = x.filter((r) => r.responsavel === 'Vendedor'), xo = x.filter((r) => r.responsavel === 'Operações'); resumo.push([vd, xv.length, soma(xv, (r) => r.vidas_pendentes), xo.length, soma(xo, (r) => r.vidas_pendentes)]); });
  const sheets = [['Resumo', resumo], ...vends.map((vd) => [vd, toRows(rows.filter((r) => r.vendedor === vd && r.responsavel === 'Vendedor'), false)]), ['Operações', toRows(rows.filter((r) => r.responsavel === 'Operações'), true)]];
  const nome = `pendencias-prevident-${new Date().toISOString().slice(0, 10)}.xlsx`;
  try { const url = URL.createObjectURL(xlsx(sheets)); const a = el('a', { href: url, download: nome }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); aviso(`Planilha ${nome} gerada: uma aba por vendedor, uma de Operações e um resumo.`); }
  catch (e) { copiaManual(toRows(rows, true).map((r) => r.join('\t')).join('\n'), 'O navegador bloqueou o download. Copie a tabela abaixo (Ctrl+C) e cole no Excel.'); }
});
function textoTeams() {
  const rows = filtradas(), hoje = new Date().toLocaleDateString('pt-BR');
  const v = rows.filter((r) => r.responsavel === 'Vendedor'), o = rows.filter((r) => r.responsavel === 'Operações');
  const L = [`**Pendências Prevident · ${hoje}**`, `${v.length} contas (${soma(v, (r) => r.vidas_pendentes)} vidas) dependem do time de vendas e ${o.length} (${soma(o, (r) => r.vidas_pendentes)} vidas) estão com Operações.`, ''];
  const vends = [...new Set(v.map((r) => r.vendedor))].sort(ordemVend);
  if (vends.length) L.push('**Para o time de vendas** (cartão/PIX sem pagamento ou folha sem assinatura):');
  vends.forEach((vd) => { const x = v.filter((r) => r.vendedor === vd); L.push(`• **${vd}**: ${x.length} ${x.length === 1 ? 'conta' : 'contas'}`); x.forEach((r) => L.push(`   – ${r.nome} (${fmtData(r.data_adesao)}): ${r.motivo}`)); });
  if (o.length) { L.push('', `**Para Operações** (pagas ou assinadas e não integradas no BD): ${o.length} contas`); const m = {}; o.forEach((r) => { m[r.motivo] = (m[r.motivo] || 0) + 1; }); Object.entries(m).forEach(([k, n]) => L.push(`• ${k}: ${n}`)); const at = o.filter((r) => /^Ativa/.test(r.situacao_bd || '')).length; if (at) L.push(`• Dessas, ${at} já estão ativas no BD Connect: falta só atualizar o Exacttus`); }
  L.push('', 'Detalhes e contatos na planilha em anexo.');
  return L.join('\n');
}
$('#b-teams').addEventListener('click', () => {
  const t = textoTeams(), manual = () => copiaManual(t, 'Copie o resumo abaixo (Ctrl+C) e cole no Teams.');
  try { navigator.clipboard.writeText(t).then(() => aviso('Resumo copiado. É só colar no Teams.'), manual); } catch { manual(); }
});

// ---------- Qualidade dos dados ----------
async function carregarQualidade() {
  try {
    const q = await api('qualidade'), h = q.hubspot;
    const k = (rot, val, nota) => el('div', { className: 'card kpi' }, el('span', { className: 'note', textContent: rot }), el('b', { textContent: val }), el('small', { textContent: nota }));
    $('#qual-kpis').replaceChildren(
      k('Contratos Prevident registrados como ganhos no HubSpot', fmtPct(h.cobertura), `${fmtInt(h.ganhos_prevident)} ganhos no HubSpot contra ${fmtInt(h.contratos_exacttus)} contratos no Exacttus desde ${fmtData(q.desde)}`),
      k('Conversão de negócio em contrato (Prevident, no mês)', fmtPct(h.conversao), `${fmtInt(h.negocios_prevident)} negócios criados no HubSpot · contratos contados no Exacttus`),
      k('Simplus · negócios no HubSpot', fmtInt(h.negocios_simplus), `${fmtInt(h.ganhos_simplus)} marcados como ganhos; as vendas aparecem só no SimplusSys`),
    );
    $('#qual-lacunas').replaceChildren(...q.lacunas.map((t) => el('li', { textContent: t })));
  } catch (e) { $('#qual-kpis').replaceChildren(el('div', { className: 'msg erro', textContent: e.message })); }
}

// ---------- Usuários ----------
async function carregarUsuarios() {
  try {
    const { usuarios } = await api('usuarios');
    const t = el('table'), h = el('tr');
    ['Nome', 'Usuário', 'Papel', 'Criado em', 'Último login', ''].forEach((x) => h.append(el('th', { textContent: x })));
    const tb = el('tbody');
    usuarios.forEach((u) => {
      const acoes = el('td');
      if (u.papel !== 'admin') {
        acoes.append(el('button', { className: 'btn', textContent: 'Redefinir senha', onclick: () => redefinir(u) }), ' ', el('button', { className: 'btn danger', textContent: 'Remover', onclick: () => remover(u) }));
      }
      const quando = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
      tb.append(el('tr', {}, el('td', { textContent: u.nome }), el('td', { textContent: u.usuario }), el('td', {}, el('span', { className: 'tag ' + (u.papel === 'admin' ? 'a' : 'o'), textContent: u.papel === 'admin' ? 'administrador' : 'leitura' })), el('td', { textContent: quando(u.criado_em) }), el('td', { textContent: quando(u.ultimo_login) + (u.trocar_senha ? ' · troca de senha pendente' : '') }), acoes));
    });
    t.append(el('thead', {}, h), tb); $('#users-lista').replaceChildren(t);
  } catch (e) { msg('#users-msg', e.message); }
}
const senhaAleatoria = () => { const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789', b = new Uint32Array(14); crypto.getRandomValues(b); return [...b].map((x) => a[x % a.length]).join(''); };
$('#gerar').addEventListener('click', () => { $('#f-novo').senha.value = senhaAleatoria(); });
$('#f-novo').addEventListener('submit', async (ev) => {
  ev.preventDefault(); const f = new FormData(ev.target);
  try { await api('usuarios', { method: 'POST', body: { acao: 'criar', nome: f.get('nome'), usuario: f.get('usuario'), senha: f.get('senha') } }); msg('#novo-msg', `Usuário ${f.get('usuario')} criado. Senha inicial: ${f.get('senha')} (anote agora; ela não aparece de novo).`, 'ok'); ev.target.reset(); carregarUsuarios(); }
  catch (e) { msg('#novo-msg', e.message); }
});
async function redefinir(u) {
  const nova = senhaAleatoria();
  if (!confirm(`Redefinir a senha de ${u.nome}? A senha nova será ${nova}`)) return;
  try { await api('usuarios', { method: 'POST', body: { acao: 'redefinir', usuario: u.usuario, senha: nova } }); msg('#users-msg', `Senha de ${u.usuario} redefinida para ${nova} (anote agora).`, 'ok'); carregarUsuarios(); }
  catch (e) { msg('#users-msg', e.message); }
}
async function remover(u) {
  if (!confirm(`Remover o acesso de ${u.nome} (${u.usuario})? Essa pessoa deixa de entrar na hora.`)) return;
  try { await api('usuarios', { method: 'POST', body: { acao: 'remover', usuario: u.usuario } }); msg('#users-msg', `Acesso de ${u.usuario} removido.`, 'ok'); carregarUsuarios(); }
  catch (e) { msg('#users-msg', e.message); }
}

// ---------- Minha senha ----------
$('#f-senha').addEventListener('submit', async (ev) => {
  ev.preventDefault(); const f = new FormData(ev.target);
  if (f.get('nova') !== f.get('nova2')) return msg('#senha-msg', 'As duas senhas novas não são iguais.');
  try { await api('senha', { method: 'POST', body: { atual: f.get('atual'), nova: f.get('nova') } }); ev.target.reset(); msg('#senha-msg', 'Senha alterada.', 'ok'); $('#aviso-senha').hidden = true; eu.trocar_senha = false; }
  catch (e) { msg('#senha-msg', e.message); }
});

// ---------- Início ----------
api('me').then(entrar).catch(() => mostrarLogin());
