# Instruções da rotina diária do painel comercial B2C

Este arquivo é lido pela tarefa agendada "Atualizar dashboard comercial B2C" toda manhã. Para mudar a rotina, edite este arquivo e faça push.

Atualize o dashboard "Gestão comercial B2C — Prevident e Simplus" (Claude artifact slug dbe77080-3f5d-4ab2-b3c0-2f86df0c725f, https://claude.ai/artifact/U9yP3gz3ET3voPhga6KSni) com os dados de hoje. Os dados de venda NÃO têm API: você os lê no Chrome do Vinicius (Claude in Chrome, navegador "Browser 2 (Windows)", deviceId b04ddcda-d902-4de7-a5f6-c088101d758a — chame select_browser com esse id). Ele já está logado nos sistemas (no BD Connect, numa aba que fica aberta). NUNCA digite senha nem clique em "Entrar" numa tela de login: se algum sistema pedir login, pule aquele sistema, mantenha os arquivos dele como estão e diga no resumo qual sistema precisa de login. Não baixe arquivos; leia tudo por JavaScript na página e devolva textos em pedaços de no máximo 950 caracteres (o resultado do javascript_tool é cortado por volta de 1000). Nunca traga nomes, CPFs, e-mails ou telefones para fora da página, com UMA exceção autorizada pelo Vinicius: a lista de contas pendentes (script PEND_CONTAS, item 1.7), que só sai criptografada para a área do administrador do site. Ela nunca vai sem criptografia para o GitHub, nunca vai para o dashboard do Claude e nunca aparece no resumo final.

Datas: HOJE = data de hoje (America/Sao_Paulo). MES_ATUAL = AAAA-MM de hoje. INICIO = dia 1 do mês de dois meses atrás (ex.: em dez/2026, 01/10/2026). Formato dd/mm/aaaa nos filtros.

## 1. Exacttus (Prevident) → 10 arquivos
Vendas do convênio 16408 - PREFEITURA DE SÃO BERNARDO DO CAMPO NÃO contam para a meta (só para comissão): os scripts já as excluem. Não as inclua em nenhum número.
1. Abra uma aba nova em https://exacttus.prevident.com.br/ords/f?p=1004:1 e espere carregar (se cair em "Sign In", pule e avise). Rode `callMenuItem('Clientes', 'f?p=1303:1:', 'APEX')` (é o que o menu "Clientes" faz; clicar às vezes não abre) e espere ~7s até existir um `iframe` na página.
2. Rode no topo: `const w=document.querySelector('iframe').contentWindow; w.apex.navigation.redirect(w.apex.util.makeApplicationUrl({pageId:126}))`. Espere ~5s e confira que `document.querySelector('iframe').contentWindow.apex.env.APP_PAGE_ID` é 126.
3. Rode: `const w=document.querySelector('iframe').contentWindow; w.apex.item('P126_DATA_INICIAL').setValue('INICIO'); w.apex.item('P126_DATA_FINAL').setValue('HOJE'); [...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Pesquisar').click()` e espere ~20s até aparecer a região "Relatório de Vendas".
4. Tire os filtros do relatório: se aparecerem filtros acima da tabela (linhas com ícone de funil, ex.: "Vendedor contém ..."), clique no X de cada um (por screenshot), um por vez, esperando ~5s entre eles, até não sobrar nenhum (`document.querySelector('iframe').contentDocument.querySelectorAll('.a-IRR-controls-item').length` deve ser 0). Filtro esquecido faz o relatório vir incompleto.
5. Mostre todas as linhas: no relatório clique em "Ferramentas" → "Formato" → "Linhas Por Página" → "Tudo" (tire screenshot para achar os itens). Espere ~15s e confira que `.a-IRR-pagination-label` mostra "1 - N" com N = total (não 50).
6. Rode o script EXACTTUS abaixo. Ele grava `window.__out` (10 CSVs separados por linhas "###nome"). Leia com `window.__out.slice(0,950)`, `slice(950,1900)`, … até o fim, e junte localmente sem alterar nada.

SCRIPT EXACTTUS:
```
(() => {
  const d = document.querySelector('iframe') ? document.querySelector('iframe').contentDocument : document;
  const th = {}; d.querySelectorAll('th[id]').forEach(t => th[t.id] = t.textContent.trim());
  const rows = [...d.querySelectorAll('.a-IRR-table tr')].map(r => { const o = {}; r.querySelectorAll('td[headers]').forEach(c => { o[th[c.getAttribute('headers').split(' ')[0]]] = c.textContent.trim(); }); return o; }).filter(o => Object.keys(o).length > 5 && !/^16408\b/.test(o['Contrato'] || ''));
  const V = { 'MILENA FERNANDES PEREIRA': 'Milena', 'JEFFERSON BATISTA COSTA': 'Jefferson', 'LIZANDRA CARVALHO DE SANTANA': 'Lizandra', 'NATALIA CUNHA CORREA DA SILVA': 'Natalia' };
  const vend = r => V[(r['Vendedor'] || '').toUpperCase()] || 'Outros';
  const price = p => { const m = (p || '').match(/([\d.]+,\d{2})\s*$/); let v = m ? +m[1].replace('.', '').replace(',', '.') : 0; return v > 200 ? v / 12 : v; };
  const fam = p => { p = (p || '').toUpperCase(); return p.includes('ORTOD') ? 'Ortodôntico' : p.includes('EXECUTIVO') ? 'Executivo' : p.includes('SPECIAL') ? 'Special' : p.includes('REFER') ? 'Referência' : 'Outros'; };
  const title = s => (s || 'Não informado').toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
  const r2 = x => Math.round(x * 100) / 100;
  const q = s => /[",\n]/.test(String(s)) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s);
  const csv = (cols, rs) => [cols.join(','), ...rs.map(r => r.map(q).join(','))].join('\n');
  const integ = r => r['Integração BD'] === 'INTEGRADO';
  // Regra do Vinicius: cartão/PIX precisa estar PAGO; desconto em folha precisa estar ASSINADO. Até aí é do vendedor; pago/assinado e não integrado é de Operações.
  const pend = r => { const fp = (r['Forma Pagamento'] || '').toUpperCase(), pg = r['Status Pagamento'] || '', as = r['Status Assinatura'] || '';
    if (/Cancel/.test(r['Status'] || '')) return ['—', 'Venda cancelada'];
    if (/CART|PIX/.test(fp)) { if (pg !== 'PAGO') return ['Vendedor', 'Pagamento não confirmado (cartão/PIX)']; }
    else if (/FOLHA|MARGEM/.test(fp)) { if (as !== 'ASSINADO') return ['Vendedor', 'Contrato não assinado (folha)']; }
    else return ['Vendedor', 'Sem forma de pagamento (checkout incompleto)'];
    return ['Operações', r['Data Envio BD'] ? 'Pago/assinado, enviado ao BD sem integrar' : 'Pago/assinado, não enviado ao BD']; };
  // Efetivada para vendas = integrada no BD OU pendente só com Operações (pago/assinado). Não conta cancelada nem pendência do vendedor.
  const efet = r => integ(r) || pend(r)[0] === 'Operações';
  const acc = (m, k, r, p) => { const a = m.get(k) || [0, 0, 0, 0, 0, 0, 0, 0, 0]; const t = r['Tipo Beneficiario'] === 'Titular'; a[0]++; if (t) a[1]++; a[2] += p; if (integ(r)) { a[3]++; if (t) a[4]++; a[5] += p; } if (efet(r)) { a[6]++; if (t) a[7]++; a[8] += p; } m.set(k, a); };
  const P = rows.map(r => { const dt = r['Data Adesão'] || ''; return { r, data: dt.slice(6, 10) + '-' + dt.slice(3, 5) + '-' + dt.slice(0, 2), mes: dt.slice(6, 10) + '-' + dt.slice(3, 5), dia: +dt.slice(0, 2), v: vend(r), p: price(r['Contrato Plano']) }; }).filter(x => x.mes.length === 7);
  const cur = P.map(x => x.mes).sort().pop();
  const tit = {}; P.filter(x => x.r['Tipo Beneficiario'] === 'Titular').forEach(x => { const k = x.r['CPF']; if (!tit[k] || x.data < tit[k]) tit[k] = x.data; });
  const comp = x => { if (x.r['Tipo Beneficiario'] === 'Titular') return 'Conta nova (titular)'; const t = tit[x.r['CPF Titular']]; return t && (new Date(x.data) - new Date(t)) / 864e5 <= 3 ? 'Dependente de conta nova' : 'Inclusão em conta existente'; };
  const M = { dia: new Map(), vm: new Map(), vd: new Map(), uf: new Map(), cid: new Map(), mix: new Map(), pend: new Map(), comp: new Map() }, pag = new Map(), vs = new Map();
  P.forEach(x => {
    const r = x.r, uf = r['Uf'] || 'N/I';
    acc(M.dia, x.mes + '|' + x.data + '|' + x.dia, r, x.p); acc(M.vm, x.mes + '|' + x.v, r, x.p); acc(M.uf, x.mes + '|' + uf, r, x.p);
    const pg = pag.get(x.mes) || [0, 0, 0, 0, 0]; pg[0]++; const sp = r['Status Pagamento'] || ''; if (sp === 'PAGO') pg[1]++; else if (sp === 'PENDENTE') pg[2]++; else if (sp === 'PAGAMENTO NÃO REALIZADO') pg[3]++; if (/Cancel/.test(r['Status'] || '')) pg[4]++; pag.set(x.mes, pg);
    acc(M.comp, x.mes + '|' + x.v + '|' + comp(x), r, x.p);
    if (!integ(r)) acc(M.pend, x.mes + '|' + x.v + '|' + pend(r).join('|'), r, x.p);
    if (x.mes !== cur) return;
    acc(M.vd, x.data + '|' + x.v, r, x.p); acc(M.cid, uf + '|' + (r['Cidade'] || 'N/I'), r, x.p);
    acc(M.mix, 'Plano|' + fam(r['Contrato Plano']), r, x.p); acc(M.mix, 'Forma de pagamento|' + title(r['Forma Pagamento']), r, x.p); acc(M.mix, 'Status de pagamento|' + title(r['Status Pagamento']), r, x.p);
    const s = vs.get(x.v) || { pagas: 0, pend: 0, nao: 0, folha: 0, cartao: 0, uf: {} };
    if (sp === 'PAGO') s.pagas++; else if (sp === 'PENDENTE') s.pend++; else if (sp === 'PAGAMENTO NÃO REALIZADO') s.nao++;
    const fp = r['Forma Pagamento'] || ''; if (/FOLHA|MARGEM/.test(fp)) s.folha++; else if (/CART|PIX/.test(fp)) s.cartao++;
    s.uf[uf] = (s.uf[uf] || 0) + 1; vs.set(x.v, s);
  });
  const sp = (k) => k.split('|');
  const out = {
    prev_diario: csv(['mes', 'data', 'dia', 'vidas', 'contratos', 'mrr', 'vidas_integradas', 'contratos_integrados', 'mrr_integrado', 'vidas_efetivadas', 'contratos_efetivados', 'mrr_efetivado'], [...M.dia].sort().map(([k, a]) => [...sp(k), a[0], a[1], r2(a[2]), a[3], a[4], r2(a[5]), a[6], a[7], r2(a[8])])),
    prev_vendedor_mes: csv(['mes', 'vendedor', 'vidas', 'contratos', 'mrr', 'vidas_integradas', 'contratos_integrados', 'mrr_integrado', 'vidas_efetivadas', 'contratos_efetivados', 'mrr_efetivado'], [...M.vm].sort().map(([k, a]) => [...sp(k), a[0], a[1], r2(a[2]), a[3], a[4], r2(a[5]), a[6], a[7], r2(a[8])])),
    prev_pendencias: csv(['mes', 'vendedor', 'responsavel', 'motivo', 'vidas', 'contratos', 'mrr'], [...M.pend].sort().map(([k, a]) => [...sp(k), a[0], a[1], r2(a[2])])),
    prev_composicao: csv(['mes', 'vendedor', 'tipo', 'vidas', 'mrr', 'vidas_integradas', 'mrr_integrado', 'vidas_efetivadas', 'mrr_efetivado'], [...M.comp].sort().map(([k, a]) => [...sp(k), a[0], r2(a[2]), a[3], r2(a[5]), a[6], r2(a[8])])),
    prev_dez_vendedor_dia: csv(['data', 'vendedor', 'vidas', 'contratos', 'mrr'], [...M.vd].sort().map(([k, a]) => [...sp(k), a[0], a[1], r2(a[2])])),
    prev_uf_mes: csv(['mes', 'uf', 'vidas', 'contratos', 'mrr'], [...M.uf].sort().map(([k, a]) => [...sp(k), a[0], a[1], r2(a[2])])),
    prev_pagamento_mes: csv(['mes', 'vidas', 'pagas', 'pendentes', 'nao_realizado', 'canceladas'], [...pag].sort().map(([k, a]) => [k, ...a])),
    prev_dez_vendedor_status: csv(['vendedor', 'pagas', 'pendentes', 'nao_realizado', 'folha', 'cartao_pix', 'ufs_principais'], [...vs].map(([v, s]) => [v, s.pagas, s.pend, s.nao, s.folha, s.cartao, Object.entries(s.uf).sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => e.join(' ')).join(', ')])),
    prev_dez_mix: csv(['dimensao', 'categoria', 'vidas', 'contratos', 'mrr'], [...M.mix].map(([k, a]) => [...sp(k), a[0], a[1], r2(a[2])])),
    prev_dez_cidade: csv(['uf', 'cidade', 'vidas', 'contratos', 'mrr'], [...M.cid].sort((a, b) => b[1][0] - a[1][0]).map(([k, a]) => [...sp(k), a[0], a[1], r2(a[2])])),
  };
  window.__out = Object.entries(out).map(([k, v]) => '###' + k + '\n' + v).join('\n');
  return 'linhas=' + rows.length + ' mes_atual=' + cur + ' tamanho=' + window.__out.length;
})()
```

7. Rode o script PEND_CONTAS abaixo (ele já começa com `await`). Ele grava `window.__pcc` (uma linha por conta pendente, campos separados por "|") e devolve contas, vidas, tamanho e sha. Leia `window.__pcc` em pedaços de 950 e grave tudo, sem alterar nada, em `pcc.txt`. Depois (só depois da etapa 1b, porque ele usa o bd_contas.txt) rode o DECODIFICADOR em Python na mesma pasta: o sha que ele imprime tem que ser igual ao do script (se não for, compare linha a linha com `crypto.subtle.digest` por linha na página e corrija a transcrição) e ele gera `prev_pend_contas.csv`. Esse arquivo tem dados de clientes: guarde fora do repositório (ex.: /home/claude/privado/) e use só no passo 3 da seção 5.

SCRIPT PEND_CONTAS:
```
await (() => {
  const d = document.querySelector('iframe') ? document.querySelector('iframe').contentDocument : document;
  const th = {}; d.querySelectorAll('th[id]').forEach(t => th[t.id] = t.textContent.trim());
  const rows = [...d.querySelectorAll('.a-IRR-table tr')].map(r => { const o = {}; r.querySelectorAll('td[headers]').forEach(c => { const k = th[c.getAttribute('headers').split(' ')[0]]; const a = c.querySelector('a[href]'); o[k] = c.textContent.trim(); if (a && /Link/.test(k)) o[k] = a.href; }); return o; }).filter(o => Object.keys(o).length > 5 && !/^16408\b/.test(o['Contrato'] || ''));
  const V = { 'MILENA FERNANDES PEREIRA': 'Milena', 'JEFFERSON BATISTA COSTA': 'Jefferson', 'LIZANDRA CARVALHO DE SANTANA': 'Lizandra', 'NATALIA CUNHA CORREA DA SILVA': 'Natalia' };
  const vend = r => V[(r['Vendedor'] || '').toUpperCase()] || 'Outros';
  const iso = s => s.slice(6, 10) + '-' + s.slice(3, 5) + '-' + s.slice(0, 2);
  const pend = r => { const fp = (r['Forma Pagamento'] || '').toUpperCase(), pg = r['Status Pagamento'] || '', as = r['Status Assinatura'] || '';
    if (/Cancel/.test(r['Status'] || '')) return null;
    if (/CART|PIX/.test(fp)) { if (pg !== 'PAGO') return ['Vendedor', 'Pagamento não confirmado (cartão/PIX)']; }
    else if (/FOLHA|MARGEM/.test(fp)) { if (as !== 'ASSINADO') return ['Vendedor', 'Contrato não assinado (folha)']; }
    else return ['Vendedor', 'Sem forma de pagamento (checkout incompleto)'];
    return ['Operações', r['Data Envio BD'] ? 'Pago/assinado, enviado ao BD sem integrar' : 'Pago/assinado, não enviado ao BD']; };
  const mask = c => { const x = (c || '').replace(/\D/g, ''); return x.length === 11 ? x.slice(0, 3) + '.***.***-' + x.slice(9) : ''; };
  const titRow = {}; rows.forEach(r => { if (r['Tipo Beneficiario'] === 'Titular') titRow[r['CPF']] = r; });
  const acc = new Map();
  rows.forEach(r => { if (r['Integração BD'] === 'INTEGRADO') return; const p = pend(r); if (!p) return;
    const key = r['Tipo Beneficiario'] === 'Titular' ? r['CPF'] : (r['CPF Titular'] || r['CPF']);
    const a = acc.get(key) || { rows: [], tit: titRow[key] }; a.rows.push([r, p]); acc.set(key, a); });
  const out = [...acc].map(([key, a]) => {
    const vr = a.rows.find(x => x[1][0] === 'Vendedor') || a.rows[0], r = vr[0], c = a.tit || r;
    const dt = a.rows.map(x => iso(x[0]['Data Adesão'] || '')).sort()[0];
    return [dt.slice(0, 7), dt, vend(r), vr[1][0], vr[1][1], c['Nome Beneficiario'] || '', a.rows.some(x => x[0]['Tipo Beneficiario'] === 'Titular') ? 'Titular e dependentes' : 'Só dependente(s)', mask(key), c['Celular'] || r['Celular'] || '', (c['Email'] || r['Email'] || '').toLowerCase(), r['Contrato Plano'] || '', r['Forma Pagamento'] || '', r['Status Pagamento'] || '', r['Status Assinatura'] || '', a.rows.length, a.rows.some(x => x[0]['Data Envio BD']) ? 'Sim' : 'Não', (a.rows.map(x => x[0]['Link Pagamento']).find(l => /^https?:/.test(l || '')) || '')];
  }).sort((x, y) => (y[1] > x[1]) - (y[1] < x[1]));
  const MC = { 'Pagamento não confirmado (cartão/PIX)': '1', 'Contrato não assinado (folha)': '2', 'Sem forma de pagamento (checkout incompleto)': '3', 'Pago/assinado, enviado ao BD sem integrar': '4', 'Pago/assinado, não enviado ao BD': '5' };
  const FC = f => /CART/.test(f) ? 'C' : /PIX/.test(f) ? 'P' : /FOLHA/.test(f) ? 'F' : /MARGEM/.test(f) ? 'M' : 'N';
  const clean = s => String(s).replace(/[|\t\r\n]/g, ' ');
  window.__pcc = out.map(r => [r[1].replace(/-/g, ''), r[2][0], MC[r[4]], clean(r[5]), r[6][0], r[7].replace(/\D/g, ''), clean(r[8]), clean(r[9]), clean(r[10]).replace(/^\d+\s*-\s*/, ''), FC(r[11]), clean(r[12]), clean(r[13]), r[14], r[15][0], clean(r[16])].join('|')).join('\n');
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(window.__pcc)).then(b => 'contas=' + out.length + ' vidas=' + out.reduce((s, r) => s + r[14], 0) + ' tamanho=' + window.__pcc.length + ' sha=' + [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''));
})()
```

DECODIFICADOR (Python):
```
import csv, hashlib, sys
t = open('pcc.txt', encoding='utf-8').read().rstrip('\n')
print('sha', hashlib.sha256(t.encode()).hexdigest())  # tem que ser igual ao sha que o script mostrou
V = {'M': 'Milena', 'L': 'Lizandra', 'J': 'Jefferson', 'N': 'Natalia', 'O': 'Outros'}
MO = {'1': ('Vendedor', 'Pagamento não confirmado (cartão/PIX)'), '2': ('Vendedor', 'Contrato não assinado (folha)'), '3': ('Vendedor', 'Sem forma de pagamento (checkout incompleto)'), '4': ('Operações', 'Pago/assinado, enviado ao BD sem integrar'), '5': ('Operações', 'Pago/assinado, não enviado ao BD')}
F = {'C': 'CARTÃO DE CRÉDITO', 'P': 'PIX', 'F': 'DESCONTO EM FOLHA', 'M': 'MARGEM', 'N': ''}
w = csv.writer(open('prev_pend_contas.csv', 'w', newline='', encoding='utf-8'))
import os
BD = dict(l.split('|') for l in open('/home/claude/privado/bd_contas.txt').read().split() if '|' in l) if os.path.exists('/home/claude/privado/bd_contas.txt') else {}
SB = {'A': 'Ativa no BD (Exacttus desatualizado)', 'P': 'Parcialmente ativa no BD', 'N': 'Aguardando ativação no BD'}
w.writerow('mes,data_adesao,vendedor,responsavel,motivo,nome,tipo,cpf,celular,email,plano,forma_pagamento,status_pagamento,status_assinatura,vidas_pendentes,enviado_bd,link_pagamento,situacao_bd'.split(','))
tot = 0
for l in (t.split('\n') if t else []):
    d, v, m, nome, tp, cpf, cel, em, pl, fp, sp, sa, vi, env, lk = l.split('|')
    dt = f'{d[:4]}-{d[4:6]}-{d[6:]}'; r, mo = MO[m]; tot += int(vi)
    w.writerow([dt[:7], dt, V[v], r, mo, nome, 'Titular e dependentes' if tp == 'T' else 'Só dependente(s)', f'{cpf[:3]}.***.***-{cpf[3:]}', cel, em, pl, F[fp], sp, sa, vi, 'Sim' if env == 'S' else 'Não', lk, SB.get(BD.get(cpf, ''), '') if r == 'Operações' else ''])
print('vidas', tot)
```

## 1b. BD Connect (conferência das pendências com Operações) → 1 arquivo
O BD Connect é onde a venda é ativada. Esta etapa confere, CPF por CPF, se as vidas pagas/assinadas que o Exacttus ainda não marcou como integradas já estão ativas no BD.
1. Ainda na aba do Exacttus (relatório carregado), rode o script OPS abaixo. Ele grava `window.__ops` (uma vida por linha, com CPF: mesmo cuidado do PEND_CONTAS — não grave em arquivo nem mostre no resumo; use só para colar no script seguinte). Leia em pedaços de 950.
2. Com tabs_context_mcp, procure uma aba JÁ ABERTA em portal.bdconnect.com.br ("Portal - Brazil Dental"). O Vinicius deixa uma aberta e logada; a sessão do BD não passa para abas novas, então NÃO abra outra aba nem feche essa. Se não houver essa aba, ou ela estiver na tela de login, pule a etapa, mantenha `prev_ops_bd.csv` como está e avise no resumo que o BD Connect precisa de login numa aba que fique aberta.
3. Nessa aba: `location.hash='#!/gerpf/beneficiario'`, espere 4s, clique no logo "Prevident" (5º da fileira de operadoras) e espere 3s (aparece a "Pesquisa de Beneficiários").
4. Rode o script BD_CHECK abaixo trocando `__OPS__` pelo texto de `window.__ops`. Ele roda sozinho (~4s por CPF). Confira a cada ~30s `window.__bd.done`; quando for true, leia `window.__bd.csv` (grave como `prev_ops_bd.csv`), `window.__bd.contas` (grave como `/home/claude/privado/bd_contas.txt`, fora do repositório) e `window.__bd.flags.join('')` (A = ativa no BD, - = não encontrada, ? = consulta falhou; se houver '?', avise no resumo).
5. Confira que a soma de vidas de prev_ops_bd por mês é igual à soma de vidas de prev_pendencias com responsavel "Operações" no mesmo mês.

SCRIPT OPS:
```
(() => {
  const d = document.querySelector('iframe') ? document.querySelector('iframe').contentDocument : document;
  const th = {}; d.querySelectorAll('th[id]').forEach(t => th[t.id] = t.textContent.trim());
  const rows = [...d.querySelectorAll('.a-IRR-table tr')].map(r => { const o = {}; r.querySelectorAll('td[headers]').forEach(c => { o[th[c.getAttribute('headers').split(' ')[0]]] = c.textContent.trim(); }); return o; }).filter(o => Object.keys(o).length > 5 && !/^16408\b/.test(o['Contrato'] || ''));
  const V = { 'MILENA FERNANDES PEREIRA': 'M', 'JEFFERSON BATISTA COSTA': 'J', 'LIZANDRA CARVALHO DE SANTANA': 'L', 'NATALIA CUNHA CORREA DA SILVA': 'N' };
  const price = p => { const m = (p || '').match(/([\d.]+,\d{2})\s*$/); let v = m ? +m[1].replace('.', '').replace(',', '.') : 0; return v > 200 ? v / 12 : v; };
  const ops = r => { if (r['Integração BD'] === 'INTEGRADO' || /Cancel/.test(r['Status'] || '')) return null; const fp = (r['Forma Pagamento'] || '').toUpperCase();
    const ok = /CART|PIX/.test(fp) ? r['Status Pagamento'] === 'PAGO' : /FOLHA|MARGEM/.test(fp) ? r['Status Assinatura'] === 'ASSINADO' : false;
    return ok ? (r['Data Envio BD'] ? '4' : '5') : null; };
  const out = rows.map(r => { const m = ops(r); if (!m) return null; const dt = r['Data Adesão'] || ''; const t = r['Tipo Beneficiario'] === 'Titular';
    return [(r['CPF'] || '').replace(/\D/g, ''), (t ? r['CPF'] : (r['CPF Titular'] || r['CPF']) || '').replace(/\D/g, ''), dt.slice(6, 10) + '-' + dt.slice(3, 5), V[(r['Vendedor'] || '').toUpperCase()] || 'O', m, t ? 'T' : 'D', Math.round(price(r['Contrato Plano']) * 100) / 100].join('|'); }).filter(Boolean);
  window.__ops = out.join('\n');
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(window.__ops)).then(b => 'vidas=' + out.length + ' tamanho=' + window.__ops.length + ' sha=' + [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''));
})()
```

SCRIPT BD_CHECK:
```
(() => {
  // Cole em OPS o texto de window.__ops do Exacttus (uma vida por linha: cpf|cpf_titular|mes|vendedor|motivo|T/D|mensalidade).
  const OPS = `__OPS__`;
  const btn = [...document.querySelectorAll('button')].find(b => /Pesquisar/.test(b.textContent));
  const S = angular.element(btn).scope().$parent.$parent;
  if (!window.__nbHook) { window.__nbHook = true; window.__nb = 0; const o = XMLHttpRequest.prototype.open, s = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (m, u) { this.__u = u; return o.apply(this, arguments); };
    XMLHttpRequest.prototype.send = function (b) { if (/BuscaBeneficiarios/.test(this.__u)) this.addEventListener('loadend', () => { window.__nb++; }); return s.apply(this, arguments); }; }
  const L = OPS.trim() ? OPS.trim().split('\n').map(l => l.split('|')) : [];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function ativo(cpf) { for (let tent = 0; tent < 2; tent++) { const n0 = window.__nb; S.$apply(() => { S.searchParameters.CPF = cpf; S.searchParameters.Codigo = ''; S.searchParameters.Nome = ''; }); S.filter();
      let t = 0; while (window.__nb === n0 && t < 75) { await sleep(200); t++; } await sleep(400);
      if (window.__nb !== n0) return (S.records || []).some(r => String(r.CPF || '').replace(/\D/g, '') === cpf) ? 'A' : '-'; }
    return '?'; }
  window.__bd = { done: false, flags: [] };
  (async () => {
    for (const l of L) window.__bd.flags.push(await ativo(l[0]));
    const VN = { M: 'Milena', J: 'Jefferson', L: 'Lizandra', N: 'Natalia', O: 'Outros' }, MO = { '4': 'Pago/assinado, enviado ao BD sem integrar', '5': 'Pago/assinado, não enviado ao BD' };
    const agg = {}, contas = {};
    L.forEach((l, i) => { const f = window.__bd.flags[i] === 'A'; const k = [l[2], VN[l[3]], MO[l[4]]].join('|'); const a = agg[k] = agg[k] || [0, 0, 0, 0, 0, 0];
      a[0]++; if (l[5] === 'T') a[1]++; a[2] += +l[6]; if (f) { a[3]++; if (l[5] === 'T') a[4]++; a[5] += +l[6]; }
      const ck = l[1].slice(0, 3) + l[1].slice(9); const c = contas[ck] = contas[ck] || [0, 0]; c[0]++; if (f) c[1]++; });
    const q = s => /[",]/.test(s) ? '"' + s + '"' : s, r2 = x => Math.round(x * 100) / 100;
    window.__bd.csv = 'mes,vendedor,motivo,vidas,contratos,mrr,vidas_ativas_bd,contratos_ativos_bd,mrr_ativo_bd\n' + Object.keys(agg).sort().map(k => { const [m, v, mo] = k.split('|'), a = agg[k]; return [m, v, q(mo), a[0], a[1], r2(a[2]), a[3], a[4], r2(a[5])].join(','); }).join('\n');
    window.__bd.contas = Object.entries(contas).map(([k, c]) => k + '|' + (c[1] === c[0] ? 'A' : c[1] ? 'P' : 'N')).join('\n');
    window.__bd.done = true;
  })();
  return 'consultando ' + L.length + ' CPFs (~4s cada); depois leia window.__bd.done, window.__bd.flags.join(""), window.__bd.csv e window.__bd.contas';
})()
```

## 2. SimplusSys (Simplus) → 5 arquivos
Abra https://z8u0zwbfqujqnz6-grmdbprd01.adb.sa-saopaulo-1.oraclecloudapps.com/ords/f?p=104:1 (se pedir login, pule e avise).
a) Carteira: rode `[...document.querySelectorAll('#t_TreeNav a')].find(a=>a.textContent.trim()==='Carteira').click()`, espere ~5s e rode o script CARTEIRA; leia `window.__simp` em pedaços.
```
(() => { const t=[...document.querySelectorAll('table')].find(t=>[...t.querySelectorAll('th')].some(h=>h.textContent.trim()==='Canal')); const hs=[...t.querySelectorAll('th')].map(h=>h.textContent.trim()); const I=c=>hs.indexOf(c); const rows=[...t.querySelectorAll('tbody tr')].map(r=>[...r.querySelectorAll('td')].map(c=>c.textContent.trim())).filter(r=>r.length>=hs.length-2); const val=s=>+((s||'').replace(/[^\d,]/g,'').replace(',','.'))||0; const m={}; rows.forEach(r=>{const d=r[I('Data Assinatura')]; if(d.length<10) return; const c=r[I('Canal')]; const k=d.slice(6,10)+'-'+d.slice(3,5)+'|'+c.charAt(0)+c.slice(1).toLowerCase(); m[k]=m[k]||[0,0,0,0,0]; m[k][0]++; m[k][1]+=val(r[I('Valor assinatura')]); if(['Recebido','Confirmado','Finalizado'].includes(r[I('Status Pagamento')]))m[k][2]++; if(r[I('Status Assinatura')]==='Cancelado'||r[I('Status Recorrência')]==='Cancelada')m[k][3]++; m[k][4]+=+r[I('TTC')]||0}); window.__simp='mes,canal,assinaturas,valor,pagas,canceladas,ttc_medio_dias\n'+Object.keys(m).sort().map(k=>{const a=m[k];return k.replace('|',',')+','+a[0]+','+Math.round(a[1]*100)/100+','+a[2]+','+a[3]+','+(a[0]?Math.round(a[4]/a[0]*10)/10:'')}).join('\n'); return 'linhas='+rows.length+' len='+window.__simp.length })()
```
Isso dá `simp_assinaturas_mes.csv`. Na mesma tela, rode também o script CARTEIRA_DIA e grave o texto que ele devolve (é curto) em `simp_assinaturas_dia.csv`:
```
(() => { const t=[...document.querySelectorAll('table')].find(t=>[...t.querySelectorAll('th')].some(h=>h.textContent.trim()==='Canal')); const hs=[...t.querySelectorAll('th')].map(h=>h.textContent.trim()); const I=c=>hs.indexOf(c); const rows=[...t.querySelectorAll('tbody tr')].map(r=>[...r.querySelectorAll('td')].map(c=>c.textContent.trim())).filter(r=>r.length>=hs.length-2); const val=s=>+((s||'').replace(/[^\d,]/g,'').replace(',','.'))||0; const now=new Date(); const ini=new Date(now.getFullYear(),now.getMonth()-2,1); const iniK=ini.getFullYear()+'-'+String(ini.getMonth()+1).padStart(2,'0')+'-01'; const m={}; rows.forEach(r=>{const d=r[I('Data Assinatura')]; if(d.length<10) return; const k=d.slice(6,10)+'-'+d.slice(3,5)+'-'+d.slice(0,2); if(k<iniK) return; m[k]=m[k]||[0,0]; m[k][0]++; m[k][1]+=val(r[I('Valor assinatura')]);}); return 'data,assinaturas,valor\n'+Object.keys(m).sort().map(k=>k+','+m[k][0]+','+Math.round(m[k][1]*100)/100).join('\n') })()
```
b) Pré-cadastro: rode `[...document.querySelectorAll('#t_TreeNav a')].find(a=>a.textContent.trim()==='Pré-Cadastro').click()`, espere ~5s, rode o script PRE e espere ~15s; depois rode o script PRE2 e leia `window.__pre` em pedaços.
PRE: `const ig=document.querySelector('.a-IG'); const g=apex.region(ig.id.replace(/_ig$/,'')).widget().interactiveGrid('getViews','grid'); window.__m=g.model; window.__done=false; g.model.fetchAll(s=>{if(s.done)window.__done=true}); 'ok'`
PRE2:
```
(() => { if(!window.__done) return 'ainda carregando'; const m=window.__m; const ym=d=>d.slice(6,10)+'-'+d.slice(3,5); const L={},U={},D={}; let n=0; const now=new Date(); const cur=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0'); const ini=new Date(now.getFullYear(),now.getMonth()-2,1); const iniM=ini.getFullYear()+'-'+String(ini.getMonth()+1).padStart(2,'0'); m.forEach(r=>{n++; const d=m.getValue(r,'DATA_CRIACAO')||''; if(d.length<10) return; const k=ym(d); const o=m.getValue(r,'ONBOARDING'); L[k]=L[k]||[0,0,0]; L[k][0]++; if(o==='Y')L[k][1]++; if(o==='N')L[k][2]++; if(k>=iniM){const u=k+','+(m.getValue(r,'UF')||'N/I'); U[u]=(U[u]||0)+1} if(k===cur){const dd=k+'-'+d.slice(0,2); D[dd]=(D[dd]||0)+1}}); window.__pre='###simp_leads_mes\nmes,leads,onboarding_sim,onboarding_nao\n'+Object.keys(L).sort().map(k=>k+','+L[k].join(',')).join('\n')+'\n###simp_leads_uf_q4\nmes,uf,leads\n'+Object.keys(U).sort().map(k=>k+','+U[k]).join('\n')+'\n###simp_leads_dez_dia\ndata,leads\n'+Object.keys(D).sort().map(k=>k+','+D[k]).join('\n'); return 'n='+n+' len='+window.__pre.length })()
```

## 3. Atto (discador) → 1 arquivo
Abra https://cloud.attodigital.com/AttoSolution/WebLogin/frmLoginAgentClient.aspx (se pedir login, pule e avise). Clique no módulo "Relatórios" (abre outra aba). Na busca (Ctrl+K ou o ícone de lupa embaixo) digite "agente" e abra "RPAG02 Análise do Tempo Produtivo dos Agentes". Clique em "Mês atual", em "Agentes" clique "Marcar todas", Esc, e "Gerar Relatório". A tabela fica num iframe que o JS não lê: leia por screenshot/zoom, rolando a tabela para a direita. Por agente anote: Login Quantidade, Login Tempo Total, Pausa Tempo Total, Trabalhado Tempo Total, Chamadas Atendidas, Média Conv., TME. Monte `atto_agentes.csv` com as colunas `vendedor,produto,logins,horas_logado,horas_pausa,horas_trabalhadas,chamadas_atendidas,conversa_media_min,espera_media_min` (horas e minutos em decimal com ponto, 2 casas; vendedor = primeiro nome; produto = Simplus para Karina e Prevident para os demais). Inclua só agentes que aparecem na tabela.

## 4. Publicar no dashboard
1. Grave cada CSV com o nome exato (prev_diario.csv, prev_vendedor_mes.csv, prev_pendencias.csv, prev_ops_bd.csv, prev_composicao.csv, prev_dez_vendedor_dia.csv, prev_uf_mes.csv, prev_pagamento_mes.csv, prev_dez_vendedor_status.csv, prev_dez_mix.csv, prev_dez_cidade.csv, simp_assinaturas_mes.csv, simp_assinaturas_dia.csv, simp_leads_mes.csv, simp_leads_uf_q4.csv, simp_leads_dez_dia.csv, atto_agentes.csv). Confira com Python que cada um tem o cabeçalho esperado e pelo menos 1 linha; confira que a soma de vidas de prev_diario do MES_ATUAL é igual ao total de linhas do mês no Exacttus fora do convênio 16408, e que (vidas − vidas_integradas) de prev_diario no MES_ATUAL é igual à soma de vidas de prev_pendencias no MES_ATUAL, e que a soma de vidas de prev_composicao no MES_ATUAL é igual à de prev_diario, e que vidas_efetivadas de prev_diario no MES_ATUAL = vidas − (vidas de prev_pendencias do MES_ATUAL com responsavel "Vendedor" ou "—"). Confira também que a soma de vidas_pendentes de prev_pend_contas.csv é igual à soma de vidas de prev_pendencias com responsavel diferente de "—" (todos os meses). Se um arquivo falhar na conferência, não publique esse arquivo. prev_pend_contas.csv NÃO vai para o dashboard do Claude.
2. upload_asset (slug acima) com os arquivos válidos; guarde a `url` de cada um.
3. Para cada dataset correspondente (id = nome do arquivo sem .csv, caminho `datasets/<id>`): db_get para pegar a versão e db_write op "update" com `{"source":{"url":"<nova url>"},"updated":{"at":"<agora ISO com -03:00>","by":"Rotina diária (Chrome)"}}` e ifVersion. Um db_write por vez.
4. Se HOJE for o primeiro dia útil de um mês novo, atualize também os 4 datasets do HubSpot (hs_owner_stage, hs_dia, hs_perda_prev, hs_perda_simp): troque, no `source.args.sql`, a data `createdate >= 'AAAA-MM-01'` pelo dia 1 do mês atual (db_get, depois db_write "update" só com `{"source":{"args":{"sql":"<sql novo>"}}}`). E avise no resumo que as metas do mês (hoje fixas em 540 vidas Prevident e 50 vendas Simplus na página) precisam ser confirmadas com o Vinicius.
5. Não apague arquivos antigos. O dataset `prev_tri_anterior` (trimestre anterior por dia, sem o convênio 16408) é fixo: no primeiro dia útil de um trimestre novo, avise no resumo que ele precisa ser trocado pelo trimestre que acabou de fechar.
6. Feche as abas que você abriu (nunca a aba do BD Connect, que é do Vinicius).

## 5. Site da diretoria (GitHub → Vercel)
O mesmo painel roda em https://painel-comercial-diretoria.vercel.app (protegido por senha), a partir do repositório privado Vini-mdpaiva/painel-comercial-b2c. Cada push na branch main publica sozinho no Vercel.
1. HubSpot (retrato do dia): para cada dataset hs_owner_stage, hs_dia, hs_perda_prev e hs_perda_simp, leia `datasets/<id>` no dashboard (db_get) e rode a SQL de `source.args.sql` no conector HubSpot com query_crm_data e verbosityLevel "LOW". Salve o texto de `results[0].content` de cada resposta em `<id>.tsv`.
2. O repositório já foi clonado no início (em /home/claude/painel-comercial-b2c); se não estiver lá, chame add_repo com owner "Vini-mdpaiva", repo "painel-comercial-b2c", access "push" e clone de novo.
3. Dentro do clone: `python3 tools/hubspot_tsv_to_json.py <id>.tsv data/<id>.json` para os 4 arquivos do HubSpot, e copie para `data/` os CSVs que passaram na conferência da seção 4 (mesmos nomes, sobrescrevendo), MENOS prev_pend_contas.csv. Se prev_pend_contas.csv passou na conferência, criptografe-o para a área do administrador: `pip install --break-system-packages cryptography -q` (se faltar) e `python3 tools/encrypt_admin.py /home/claude/privado/prev_pend_contas.csv secure/lista_admin.enc.json`. Nunca copie o CSV para dentro do clone. Se `page.html` estiver diferente da página atual do dashboard (`files/index.html`, campo text), atualize `page.html` com ela e rode `python3 tools/build.py`.
4. Antes do commit, confira com `git status --short` que nenhum arquivo .csv com dados de clientes nem pcc.txt entrou. `git add -A && git -c user.name="Rotina Claude" -c user.email="vpaiva@prevident.com.br" commit -m "Dados de AAAA-MM-DD"` e `git -c push.negotiate=true push origin main` (um aviso "push negotiation failed" não é erro). Se o push for recusado por falta de acesso, diga no resumo que o app do Claude no GitHub precisa de acesso ao repositório.

Resumo final (curto, em português): vidas Prevident efetivadas pelo time de vendas no mês (integradas ou pagas/assinadas esperando Operações) e % da meta 540, quanto está à frente ou atrás do mesmo período do mês anterior, vidas com pendência do vendedor, vidas com Operações (quantas já ativas no BD Connect e quantas aguardando ativação), total fechado, vendas Simplus no mês, o que foi atualizado (dashboard do Claude e site da diretoria) e qualquer sistema que pediu login ou falhou.
