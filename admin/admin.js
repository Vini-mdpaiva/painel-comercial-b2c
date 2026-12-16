// Gerado por tools/build_admin.py. Não edite à mão.
(() => {
const xmlEsc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
const colL = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const sheetXml = (rows) => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + rows[0].map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(48, Math.max(10, ...rows.map((r) => String(r[i] ?? '').length + 2)))}" customWidth="1"/>`).join('') + '</cols><sheetData>' +
  rows.map((r, ri) => `<row r="${ri + 1}">` + r.map((v, ci) => { const ref = colL(ci) + (ri + 1); const st = ri === 0 ? ' s="1"' : ''; return typeof v === 'number' ? `<c r="${ref}"${st}><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${xmlEsc(v)}</t></is></c>`; }).join('') + '</row>').join('') + '</sheetData>' + (rows.length > 1 ? `<autoFilter ref="A1:${colL(rows[0].length - 1)}${rows.length}"/>` : '') + '</worksheet>';
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }; })();
const zip = (files) => { const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  files.forEach(([name, text]) => { const nb = enc.encode(name), db = enc.encode(text), crc = CRC(db);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, db.length, true); h.setUint32(22, db.length, true); h.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(h.buffer), nb, db);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, db.length, true); c.setUint32(24, db.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
    cen.push(new Uint8Array(c.buffer), nb); off += 30 + nb.length + db.length; });
  const size = cen.reduce((a, b) => a + b.length, 0); const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }); };
const xlsx = (sheets) => { const safe = (n) => n.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31);
  const files = [['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map(([n], i) => `<sheet name="${xmlEsc(safe(n))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
    ...sheets.map(([, rows], i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(rows)])];
  return zip(files); };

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
  $('#tab-users').hidden = me.papel !== 'admin'; $('#tab-portal').hidden = me.papel !== 'admin';
  $('#aviso-senha').hidden = !me.trocar_senha;
  abrir(me.trocar_senha ? 'senha' : 'pend');
  carregarPendencias(); carregarQualidade(); if (me.papel === 'admin') { carregarUsuarios(); carregarPortal(); }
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
    const bxTag = r.baixa ? el('span', { className: 'tag a', textContent: 'baixa dada', style: 'margin-left:6px' }) : null;
    tr.append(el('td', { textContent: fmtData(r.data_adesao) }), el('td', {}, r.nome, bxTag), el('td', { textContent: r.vendedor }), el('td', {}, ...[tag, bdTag].filter(Boolean)), el('td', { textContent: r.motivo }), el('td', { className: 'n', textContent: fmtInt(r.vidas_pendentes) }), el('td', { textContent: r.celular }));
    tr.onclick = () => { estado.aberta = estado.aberta === id ? '' : id; desenharLista(); };
    tb.append(tr);
    if (estado.aberta === id) {
      const dl = el('dl');
      [['CPF', r.cpf], ['Celular', r.celular], ['E-mail', r.email], ['Plano', r.plano], ['Forma de pagamento', r.forma_pagamento], ['Status do pagamento', r.status_pagamento], ['Status da assinatura', r.status_assinatura], ['Contas na venda', r.tipo], ['Enviado ao BD', r.enviado_bd], ['Situação no BD Connect', r.situacao_bd]].forEach(([k, v]) => dl.append(el('dt', { textContent: k }), el('dd', { textContent: v || '—' })));
      if (/^https?:\/\//.test(r.link_pagamento || '')) dl.append(el('dt', { textContent: 'Link de pagamento' }), el('dd', {}, el('a', { href: r.link_pagamento, target: '_blank', rel: 'noopener noreferrer', textContent: 'abrir' })));
      const extra = [];
      if (eu && eu.papel === 'admin' && r.responsavel === 'Vendedor') {
        extra.push(r.baixa
          ? el('div', { className: 'row', style: 'margin-top:8px' }, el('span', { className: 'tag a', textContent: `Baixa dada em ${new Date(r.baixa.em).toLocaleDateString('pt-BR')}${r.baixa.obs ? ' · ' + r.baixa.obs : ''}` }), el('button', { className: 'btn', textContent: 'Desfazer baixa', onclick: (e) => { e.stopPropagation(); baixa(r, false); } }))
          : el('div', { className: 'row', style: 'margin-top:8px' }, el('button', { className: 'btn primary', textContent: 'Dar baixa (pendência resolvida)', onclick: (e) => { e.stopPropagation(); baixa(r, true); } }), el('span', { className: 'note', textContent: 'Tira a conta da lista do vendedor e conta as vidas como efetivadas no portal até o Exacttus atualizar.' })));
      }
      tb.append(el('tr', { className: 'det' }, el('td', { colSpan: 7 }, dl, ...extra)));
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
      tb.append(el('tr', {}, el('td', { textContent: u.nome }), el('td', { textContent: u.usuario }), el('td', {}, el('span', { className: 'tag ' + (u.papel === 'admin' ? 'a' : u.papel === 'vendedor' ? 'v' : 'o'), textContent: u.papel === 'admin' ? 'administrador' : u.papel === 'vendedor' ? 'vendedor · ' + (u.vendedor || '?') : 'leitura' })), el('td', { textContent: quando(u.criado_em) }), el('td', { textContent: quando(u.ultimo_login) + (u.trocar_senha ? ' · troca de senha pendente' : '') }), acoes));
    });
    t.append(el('thead', {}, h), tb); $('#users-lista').replaceChildren(t);
  } catch (e) { msg('#users-msg', e.message); }
}
const senhaAleatoria = () => { const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789', b = new Uint32Array(14); crypto.getRandomValues(b); return [...b].map((x) => a[x % a.length]).join(''); };
$('#gerar').addEventListener('click', () => { $('#f-novo').senha.value = senhaAleatoria(); });
$('#f-novo').addEventListener('submit', async (ev) => {
  ev.preventDefault(); const f = new FormData(ev.target);
  try { await api('usuarios', { method: 'POST', body: { acao: 'criar', nome: f.get('nome'), usuario: f.get('usuario'), senha: f.get('senha'), papel: f.get('papel'), vendedor: f.get('vendedor') } }); msg('#novo-msg', `Usuário ${f.get('usuario')} criado. Senha inicial: ${f.get('senha')} (anote agora; ela não aparece de novo).` + (f.get('papel') === 'vendedor' ? ' Endereço de acesso: ' + location.origin + '/vendedor' : ''), 'ok'); ev.target.reset(); carregarUsuarios(); }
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

// ---------- Portal dos vendedores ----------
let portal = null;
const TIPO_ROT = { fechadas: 'Vidas fechadas', efetivadas: 'Vidas efetivadas', pendentes: 'Vidas pendentes', autocontratacao: 'Autocontratação atribuída', fora_target: 'Fora target (SBC)' };
const quando = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const mesAtual = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 7);
async function portalAcao(body, alvo, ok) { try { const j = await api('portal', { method: 'POST', body }); if (ok) msg(alvo, typeof ok === 'function' ? ok(j) : ok, 'ok'); await carregarPortal(); return true; } catch (e) { msg(alvo, e.message); return false; } }
async function carregarPortal() {
  try { portal = await api('portal'); } catch (e) { msg('#metas-msg', e.message); return; }
  const V = portal.vendedores;
  const opts = (sel, extra = []) => { const s = $(sel), atual = s.value; s.replaceChildren(...extra.map(([v, t]) => el('option', { value: v, textContent: t })), ...V.map((v) => el('option', { value: v, textContent: v }))); if (atual) s.value = atual; };
  opts('#novo-vend'); opts('#aj-vend'); opts('#rec-alvo', [['todos', 'Todo o time']]);
  if (!$('#aj-mes').value) $('#aj-mes').value = mesAtual();
  $('#metas').replaceChildren(...V.map((v) => { const i = el('input', { type: 'number', min: 1, max: 4999, value: portal.metas[v] || 135, style: 'width:90px' }); return el('label', {}, v, el('div', { className: 'row' }, i, el('button', { className: 'btn', type: 'button', textContent: 'Salvar', onclick: () => portalAcao({ acao: 'meta', vendedor: v, meta: +i.value }, '#metas-msg', `Meta de ${v}: ${i.value} vidas.`) }), el('a', { className: 'btn', href: '/vendedor/?v=' + encodeURIComponent(v), target: '_blank', rel: 'noopener', textContent: 'Ver portal' }))); }));
  const rec = Object.values(portal.recados || {});
  $('#rec-lista').replaceChildren(rec.length ? tabela(['Para', 'Recado', 'Publicado', ''], rec.map((r) => [r.alvo === 'todos' ? 'Todo o time' : r.alvo, r.texto, quando(r.em), el('button', { className: 'btn danger', textContent: 'Apagar', onclick: () => portalAcao({ acao: 'recado', alvo: r.alvo, texto: '' }, '#rec-msg', 'Recado apagado.') })])) : el('p', { className: 'note', textContent: 'Nenhum recado publicado.' }));
  const aj = Object.entries(portal.ajustes || {}).map(([id, a]) => ({ id, ...a })).sort((a, b) => (a.em < b.em ? 1 : -1));
  $('#aj-lista').replaceChildren(aj.length ? tabela(['Mês', 'Vendedor', 'Número', 'Vidas', 'Motivo', 'Origem', 'Quando', ''], aj.map((a) => [mesNome(a.mes), a.vendedor, TIPO_ROT[a.tipo] || a.tipo, (a.vidas > 0 ? '+' : '') + a.vidas + (a.titulares != null ? ` (${Math.abs(a.titulares)} tit.)` : ''), a.motivo, a.origem === 'planilha' ? 'planilha' : 'manual', quando(a.em), el('button', { className: 'btn danger', textContent: 'Remover', onclick: () => { if (confirm('Remover este ajuste?')) portalAcao({ acao: 'ajuste_remover', id: a.id }, '#aj-msg', 'Ajuste removido.'); } })])) : el('p', { className: 'note', textContent: 'Nenhum ajuste cadastrado.' }));
  const bx = Object.entries(portal.resolvidas || {}).map(([chave, b]) => ({ chave, ...b })).sort((a, b) => (a.em < b.em ? 1 : -1));
  $('#bx-lista').replaceChildren(bx.length ? tabela(['Adesão', 'Vendedor', 'Observação', 'Baixa em', ''], bx.map((b) => [fmtData(b.chave.slice(0, 10)) + '/' + b.chave.slice(0, 4), b.vendedor, b.obs || '—', quando(b.em), el('button', { className: 'btn', textContent: 'Desfazer', onclick: () => portalAcao({ acao: 'baixa_desfazer', chave: b.chave }, '#bx-msg', 'Baixa desfeita.').then(carregarPendencias) })])) : el('p', { className: 'note', textContent: 'Nenhuma baixa dada.' }));
}
function tabela(cab, linhas) {
  const t = el('table'), h = el('tr'); cab.forEach((c) => h.append(el('th', { textContent: c })));
  const tb = el('tbody'); linhas.forEach((l) => { const tr = el('tr'); l.forEach((c) => tr.append(c instanceof Node ? el('td', {}, c) : el('td', { textContent: c, style: 'white-space:normal' }))); tb.append(tr); });
  t.append(el('thead', {}, h), tb); return t;
}
async function baixa(r, dar) {
  if (dar) { const obs = prompt(`Dar baixa na pendência de ${r.nome} (${r.vendedor})? Escreva uma observação (opcional):`, ''); if (obs === null) return; await portalAcao({ acao: 'baixa', chave: r.chave, vendedor: r.vendedor, obs }, '#pend-copy', 'Baixa dada. A conta saiu da lista do vendedor.'); }
  else await portalAcao({ acao: 'baixa_desfazer', chave: r.chave }, '#pend-copy', 'Baixa desfeita.');
  await carregarPendencias();
}
$('#novo-papel').addEventListener('change', () => { $('#novo-vend-l').hidden = $('#novo-papel').value !== 'vendedor'; });
$('#f-recado').addEventListener('submit', (ev) => { ev.preventDefault(); const f = new FormData(ev.target); portalAcao({ acao: 'recado', alvo: f.get('alvo'), texto: f.get('texto') }, '#rec-msg', f.get('texto').trim() ? 'Recado publicado no portal.' : 'Recado apagado.').then((ok) => { if (ok) $('#rec-texto').value = ''; }); });
$('#f-ajuste').addEventListener('submit', (ev) => { ev.preventDefault(); const f = new FormData(ev.target); portalAcao({ acao: 'ajuste', mes: f.get('mes'), vendedor: f.get('vendedor'), tipo: f.get('tipo'), vidas: +f.get('vidas'), titulares: f.get('titulares'), motivo: f.get('motivo') }, '#aj-msg', 'Ajuste adicionado. Já aparece no portal do vendedor.').then((ok) => { if (ok) { ev.target.vidas.value = ''; ev.target.titulares.value = ''; ev.target.motivo.value = ''; } }); });
let loteUp = [];
$('#b-modelo').addEventListener('click', () => {
  const txt = 'vendedor;mes;tipo;vidas;titulares;motivo\nLizandra;' + mesAtual() + ';efetivadas;2;1;Venda registrada com o vendedor errado no Exacttus\nJefferson;' + mesAtual() + ';autocontratacao;3;1;Cliente fechou no app pelo link do Jefferson\n';
  const url = URL.createObjectURL(new Blob(['\ufeff' + txt], { type: 'text/csv;charset=utf-8' })); const a = el('a', { href: url, download: 'modelo-ajustes-portal.csv' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 3000);
});
function lerCsvTexto(t) {
  t = t.replace(/^\ufeff/, ''); const sep = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const linhas = t.split(/\r?\n/).filter((l) => l.trim()); if (linhas.length < 2) return [];
  const cab = linhas[0].split(sep).map((c) => c.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^"|"$/g, ''));
  return linhas.slice(1).map((l) => { const c = l.split(sep).map((x) => x.trim().replace(/^"|"$/g, '')); const o = {}; cab.forEach((h, i) => { o[h] = c[i] || ''; }); return { vendedor: o.vendedor, mes: o.mes, tipo: (o.tipo || '').toLowerCase(), vidas: +String(o.vidas).replace(',', '.'), titulares: o.titulares || '', motivo: o.motivo }; });
}
$('#up-arq').addEventListener('change', async (ev) => {
  const f = ev.target.files[0]; loteUp = []; $('#b-up').disabled = true; msg('#up-msg', ''); $('#up-prev').replaceChildren(); if (!f) return;
  if (f.size > 200000) return msg('#up-msg', 'Arquivo grande demais (máx. 200 KB).');
  loteUp = lerCsvTexto(await f.text());
  if (!loteUp.length) return msg('#up-msg', 'Não encontrei linhas. Confira se o arquivo tem o cabeçalho vendedor, mes, tipo, vidas, titulares, motivo.');
  $('#up-prev').replaceChildren(el('p', { className: 'note', textContent: `${loteUp.length} linhas lidas. Confira e clique em "Enviar ajustes".` }), tabela(['Vendedor', 'Mês', 'Tipo', 'Vidas', 'Titulares', 'Motivo'], loteUp.slice(0, 50).map((l) => [l.vendedor, l.mes, l.tipo, String(l.vidas), l.titulares || 'todas', l.motivo])));
  $('#b-up').disabled = false;
});
$('#b-up').addEventListener('click', async () => { if (!loteUp.length) return; $('#b-up').disabled = true; const ok = await portalAcao({ acao: 'ajustes_lote', linhas: loteUp }, '#up-msg', (j) => `${j.criados} ajustes criados a partir da planilha.`); if (ok) { loteUp = []; $('#up-arq').value = ''; $('#up-prev').replaceChildren(); } else $('#b-up').disabled = false; });

// ---------- Minha senha ----------
$('#f-senha').addEventListener('submit', async (ev) => {
  ev.preventDefault(); const f = new FormData(ev.target);
  if (f.get('nova') !== f.get('nova2')) return msg('#senha-msg', 'As duas senhas novas não são iguais.');
  try { await api('senha', { method: 'POST', body: { atual: f.get('atual'), nova: f.get('nova') } }); ev.target.reset(); msg('#senha-msg', 'Senha alterada.', 'ok'); $('#aviso-senha').hidden = true; eu.trocar_senha = false; }
  catch (e) { msg('#senha-msg', e.message); }
});

// ---------- Início ----------
api('me').then(entrar).catch(() => mostrarLogin());

})();
