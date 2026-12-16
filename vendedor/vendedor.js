// Portal do vendedor · Prevident
(() => {
  const $ = (s) => document.querySelector(s);
  const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'style') e.style.cssText = v; else if (k.startsWith('aria-') || k.startsWith('data-') || k === 'role') e.setAttribute(k, v); else e[k] = v; } e.append(...kids.filter((k) => k != null && k !== false)); return e; };
  const svgEl = (tag, attrs = {}) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
  const int = (v) => Number(v || 0).toLocaleString('pt-BR');
  const dec = (v) => Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const nomeMes = (m) => MESES[+m.slice(5, 7) - 1];
  const ddmm = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '');
  const plural = (n, um, varios) => (n === 1 ? um : varios);
  const msg = (alvo, texto, tipo = 'erro') => { $(alvo).replaceChildren(texto ? el('div', { className: 'msg ' + tipo, textContent: texto }) : ''); };
  let toastT; const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); };

  async function api(caminho, opts = {}) {
    const r = await fetch('/api/vendedor/' + caminho, { credentials: 'same-origin', headers: opts.body ? { 'Content-Type': 'application/json' } : {}, ...opts, body: opts.body ? JSON.stringify(opts.body) : undefined });
    let j = {}; try { j = await r.json(); } catch { /* resposta vazia */ }
    if (r.status === 401 && caminho !== 'login') { tela('login'); throw new Error(j.erro || 'Faça login.'); }
    if (!r.ok) throw new Error(j.erro || 'Erro ' + r.status);
    return j;
  }
  const tela = (qual) => { $('#tela-login').hidden = qual !== 'login'; $('#tela-senha').hidden = qual !== 'senha'; $('#tela-app').hidden = qual !== 'app'; };

  let eu = null, dados = null, filtro = '';

  // ---------- Entrada ----------
  async function entrar(me) {
    eu = me;
    if (me.trocar_senha) { tela('senha'); return; }
    tela('app');
    if (me.papel === 'admin' && me.vendedores) {
      const s = $('#sel-vend'); s.replaceChildren(...me.vendedores.map((v) => el('option', { value: v, textContent: v })));
      const q = new URLSearchParams(location.search).get('v'); if (q && me.vendedores.includes(q)) s.value = q;
      $('#ver-como').hidden = false; s.onchange = () => { history.replaceState(null, '', '?v=' + encodeURIComponent(s.value)); carregar(); };
    }
    carregar();
  }
  async function carregar() {
    const v = eu.papel === 'admin' ? '?v=' + encodeURIComponent($('#sel-vend').value) : '';
    try { dados = await api('painel' + v); desenhar(); }
    catch (e) { $('#ola').textContent = 'Não foi possível carregar'; $('#periodo').textContent = e.message; }
  }

  // ---------- Desenho ----------
  function desenhar() {
    const d = dados, h = new Date().getHours();
    const prim = (eu.papel === 'admin' ? d.vendedor : (eu.nome || d.vendedor)).split(' ')[0];
    $('#ola').textContent = (h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite') + ', ' + prim;
    $('#periodo').textContent = `Suas vendas de ${nomeMes(d.mes)} · dados até ${ddmm(d.atualizado_ate)}`;
    posicao(d); recados(d); hero(d); bigs(d); apuracao(d); porDia(d); status(d); composicao(d); ajustes(d); pendencias(d);
    const g = d.lista_gerada_em ? new Date(d.lista_gerada_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—';
    $('#atualizado').textContent = `Números de vendas até ${ddmm(d.atualizado_ate)} · lista de pendências de ${g}. Atualização automática todo dia útil de manhã.`;
  }

  function posicao(d) {
    const cls = ['', 'ouro', 'prata', 'bronze'][d.posicao] || 'outra';
    const frase = d.posicao === 1 ? 'Você lidera o time no mês' : d.posicao === 2 ? 'Você está no pódio' : d.posicao === 3 ? 'Você está no pódio' : 'Bora subir no ranking';
    $('#badge-pos').replaceChildren(el('span', { className: 'medalha ' + cls, textContent: d.posicao + 'º' }), el('span', {}, el('b', { textContent: `${d.posicao}º lugar de ${d.time}` }), el('small', { textContent: frase + ' · vidas efetivadas' })));
  }

  function recados(d) {
    $('#recados').replaceChildren(...d.recados.map((r) => el('div', { className: 'recado' }, el('span', { className: 'r-ico', textContent: '!' }), el('div', {}, el('p', { textContent: r.texto }), el('small', { textContent: (r.para_todos ? 'Recado para o time' : 'Recado para você') + ' · ' + new Date(r.em).toLocaleDateString('pt-BR') })))));
  }

  function hero(d) {
    const pct = d.meta ? d.efetivadas / d.meta : 0, falta = Math.max(0, d.meta - d.efetivadas);
    const svg = $('#anel'); svg.replaceChildren(svg.querySelector('title'));
    const R = 80, C = 2 * Math.PI * R, cx = 100, cy = 100;
    svg.append(svgEl('circle', { cx, cy, r: R, fill: 'none', stroke: 'rgba(255,255,255,.14)', 'stroke-width': 18 }));
    // Marca do ritmo esperado (onde deveria estar hoje para bater a meta)
    const esperado = d.dias_uteis ? Math.min(1, d.dias_decorridos / d.dias_uteis) : 0;
    const arco = svgEl('circle', { cx, cy, r: R, fill: 'none', stroke: '#f5c400', 'stroke-width': 18, 'stroke-linecap': 'round', 'stroke-dasharray': `${Math.min(1, pct) * C} ${C}`, transform: `rotate(-90 ${cx} ${cy})` });
    svg.append(arco);
    if (esperado > 0 && esperado < 1) {
      const a = esperado * 2 * Math.PI - Math.PI / 2, x1 = cx + (R - 14) * Math.cos(a), y1 = cy + (R - 14) * Math.sin(a), x2 = cx + (R + 14) * Math.cos(a), y2 = cy + (R + 14) * Math.sin(a);
      svg.append(svgEl('line', { x1, y1, x2, y2, stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: .9 }));
    }
    const t1 = svgEl('text', { x: cx, y: 98, 'text-anchor': 'middle', fill: '#fff', 'font-size': 46, 'font-weight': 700, 'font-family': 'Arial, sans-serif' }); t1.textContent = int(d.efetivadas);
    const t2 = svgEl('text', { x: cx, y: 124, 'text-anchor': 'middle', fill: 'rgba(255,255,255,.75)', 'font-size': 14, 'font-family': 'Arial, sans-serif' }); t2.textContent = `de ${int(d.meta)} vidas`;
    svg.append(t1, t2);
    $('#h-pct').textContent = Math.round(pct * 100) + '%'; $('#h-meta').textContent = int(d.meta);
    $('#h-falta').replaceChildren(...(falta ? [el('span', {}, 'Faltam ', el('b', { textContent: int(falta) + ' ' + plural(falta, 'vida', 'vidas') }), d.dias_restantes ? ` · ${dec(d.por_dia_para_meta)} por dia útil` : '')] : [el('b', { textContent: 'Meta batida! ' }), 'Tudo o que vier agora é extra.']));
    const acima = d.projecao >= d.meta;
    $('#h-ritmo').replaceChildren(el('span', {}, 'Seu ritmo: ', el('b', { textContent: dec(d.ritmo) + ' por dia útil' }), ` · projeção de ${int(d.projecao)} no mês `, el('b', { textContent: acima ? '(no caminho da meta)' : '(abaixo da meta)', style: `color:${acima ? '#9ee6be' : '#ffd27a'}` })));
    $('#h-dias').replaceChildren(el('span', {}, el('b', { textContent: d.dias_restantes + ' ' + plural(d.dias_restantes, 'dia útil', 'dias úteis') }), ` até o fim de ${nomeMes(d.mes)} · ${d.dias_decorridos} de ${d.dias_uteis} já foram`));
  }

  function bigs(d) {
    $('#b-fech').textContent = int(d.fechadas);
    $('#b-fech-s').textContent = `${int(d.contratos)} ${plural(d.contratos, 'conta', 'contas')} · em ${nomeMes(d.mes_anterior.mes)}: ${int(d.mes_anterior.fechadas)} no mês inteiro`;
    $('#b-pend').textContent = int(d.pendentes);
    const nc = d.contas.filter((c) => c.mes === d.mes).length;
    $('#b-pend-s').textContent = d.pendentes ? `${int(nc)} ${plural(nc, 'conta', 'contas')} deste mês sem pagamento ou assinatura` : 'Nenhuma pendência sua neste mês';
    $('#b-efet').textContent = int(d.efetivadas);
    $('#b-efet-s').textContent = `${int(d.integradas)} já no BD · ${int(d.operacoes)} com Operações` + (d.vidas_baixadas ? ` · ${int(d.vidas_baixadas)} com baixa do gestor` : '');
  }

  function apuracao(d) {
    const a = d.apuracao, G = {
      meta: ['Conta para a meta', 'verde'],
      comissao: ['Só comissão', 'azul'],
      pendente: ['Pendente com você · ainda não conta', 'vermelho'],
    };
    const soma = (g) => a.linhas.filter((l) => l.grupo === g).reduce((s, l) => s + l.total, 0);
    const naMeta = soma('meta'), fora = soma('comissao'), pend = soma('pendente');
    $('#ap-resumo').replaceChildren(
      el('div', { className: 'ap-pill verde' }, el('b', { textContent: int(naMeta) }), el('span', { textContent: 'na meta' })),
      el('span', { className: 'ap-op', textContent: '+' }),
      el('div', { className: 'ap-pill azul' }, el('b', { textContent: int(fora) }), el('span', { textContent: 'fora target' })),
      el('span', { className: 'ap-op', textContent: '=' }),
      el('div', { className: 'ap-pill escuro' }, el('b', { textContent: int(naMeta + fora) }), el('span', { textContent: 'para comissão' })),
      el('div', { className: 'ap-pill vermelho' }, el('b', { textContent: int(pend) }), el('span', { textContent: 'pendentes' })));
    const max = Math.max(1, ...a.linhas.map((l) => l.total));
    const cab = el('div', { className: 'ap-l ap-cab', 'aria-hidden': 'true' }, el('span', {}), el('span', { textContent: 'Titulares' }), el('span', { textContent: 'Dependentes' }), el('span', { textContent: 'Total' }));
    const blocos = Object.entries(G).map(([g, [rot, cor]]) => {
      const ls = a.linhas.filter((l) => l.grupo === g); if (!ls.length) return null;
      const sub = ls.reduce((s, l) => ({ t: s.t + l.titulares, dp: s.dp + l.dependentes, tot: s.tot + l.total }), { t: 0, dp: 0, tot: 0 });
      return el('div', { className: 'ap-g ' + cor },
        el('div', { className: 'ap-gt' }, el('span', { textContent: rot }), el('b', { textContent: int(sub.tot) + ' ' + plural(sub.tot, 'vida', 'vidas') })),
        ...ls.map((l) => el('div', { className: 'ap-l' + (l.total ? '' : ' zero') },
          el('div', { className: 'ap-rot' }, el('span', { textContent: l.rotulo }), el('small', { textContent: l.chave === 'fora_target' && !a.fora_target_disponivel ? 'Chega na próxima atualização automática · ' + l.ajuda.toLowerCase() : l.ajuda }),
            el('div', { className: 'ap-barra' }, el('i', { style: `width:${l.total ? Math.max(2, (l.total / max) * 100) : 0}%` }))),
          el('span', { className: 'ap-n', 'data-rot': 'Titulares', textContent: l.total ? int(l.titulares) : '–' }),
          el('span', { className: 'ap-n', 'data-rot': 'Dependentes', textContent: l.total ? int(l.dependentes) : '–' }),
          el('b', { className: 'ap-n tot', 'data-rot': 'Total', textContent: l.total ? int(l.total) : '–' }))));
    });
    const tot = el('div', { className: 'ap-l ap-total' }, el('span', { textContent: 'Total do mês' }), el('span', { className: 'ap-n', 'data-rot': 'Titulares', textContent: int(a.total.titulares) }), el('span', { className: 'ap-n', 'data-rot': 'Dependentes', textContent: int(a.total.dependentes) }), el('b', { className: 'ap-n tot', 'data-rot': 'Total', textContent: int(a.total.total) }));
    $('#apuracao').replaceChildren(cab, ...blocos.filter(Boolean), tot);
  }

  function porDia(d) {
    const box = $('#g-dia');
    const [y, m] = d.mes.split('-').map(Number), dias = [];
    for (let dt = new Date(Date.UTC(y, m - 1, 1)); dt.getUTCMonth() === m - 1; dt.setUTCDate(dt.getUTCDate() + 1)) { const w = dt.getUTCDay(); if (w > 0 && w < 6) dias.push(dt.toISOString().slice(0, 10)); }
    const mapa = Object.fromEntries(d.diario.map((r) => [r.data, r.vidas]));
    d.diario.forEach((r) => { if (!dias.includes(r.data)) dias.push(r.data); }); dias.sort();
    if (!d.diario.length) { box.replaceChildren(el('p', { className: 'vazio', textContent: 'Nenhuma venda registrada ainda neste mês.' })); return; }
    const W = 1000, H = 230, padL = 30, padB = 30, padT = 24, bw = (W - padL) / dias.length;
    const max = Math.max(4, ...dias.map((k) => mapa[k] || 0)), sy = (v) => H - padB - (v / max) * (H - padB - padT);
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Vidas fechadas por dia útil' });
    [0, Math.round(max / 2), max].forEach((v) => { svg.append(svgEl('line', { x1: padL, x2: W, y1: sy(v), y2: sy(v), stroke: '#e3e9e6' })); const t = svgEl('text', { x: padL - 6, y: sy(v) + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#7a8884' }); t.textContent = v; svg.append(t); });
    const media = d.dias_decorridos ? d.fechadas / d.dias_decorridos : 0;
    dias.forEach((k, i) => {
      const v = mapa[k] || 0, x = padL + i * bw + bw * 0.18, w = bw * 0.64, futuro = k > d.atualizado_ate;
      const r = svgEl('rect', { x, y: sy(v), width: w, height: Math.max(0, H - padB - sy(v)), rx: 5, fill: futuro ? '#eef2f0' : v >= media && v > 0 ? '#0f6b55' : '#7fb8a6' });
      const tt = svgEl('title'); tt.textContent = `${ddmm(k)}: ${v} ${plural(v, 'vida', 'vidas')}`; r.append(tt); svg.append(r);
      if (futuro) svg.append(svgEl('rect', { x, y: H - padB - 4, width: w, height: 4, rx: 2, fill: '#dfe6e3' }));
      if (v > 0) { const t = svgEl('text', { x: x + w / 2, y: sy(v) - 6, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#13241f' }); t.textContent = v; svg.append(t); }
      if (i % Math.ceil(dias.length / 12) === 0 || i === dias.length - 1) { const t = svgEl('text', { x: x + w / 2, y: H - 10, 'text-anchor': 'middle', 'font-size': 12, fill: '#7a8884' }); t.textContent = ddmm(k); svg.append(t); }
    });
    if (media) { svg.append(svgEl('line', { x1: padL, x2: W, y1: sy(media), y2: sy(media), stroke: '#f5c400', 'stroke-width': 2, 'stroke-dasharray': '6 5' })); const t = svgEl('text', { x: W - 4, y: sy(media) - 6, 'text-anchor': 'end', 'font-size': 12, 'font-weight': 700, fill: '#8a6d00' }); t.textContent = `sua média: ${dec(media)}/dia`; svg.append(t); }
    box.replaceChildren(svg);
  }

  function status(d) {
    const partes = [
      ['Já no BD (integradas)', d.integradas, '#0f6b55', 'contam como efetivadas'],
      ['Com Operações', d.operacoes, '#57a88f', 'pagas ou assinadas; contam como efetivadas'],
      ['Pendentes com você', d.pendentes, '#f29d0a', 'falta pagamento ou assinatura'],
      ['Canceladas', d.canceladas, '#c8d1ce', 'não contam'],
    ];
    if (d.vidas_baixadas) partes.splice(2, 0, ['Baixa do gestor', d.vidas_baixadas, '#9cc9ba', 'resolvidas, aguardando o Exacttus']);
    const auto = (d.apuracao.linhas.find((l) => l.chave === 'autocontratacao') || {}).total || 0;
    if (auto) partes.splice(2, 0, ['Autocontratação', auto, '#a8d5c6', 'vendas do app creditadas a você; contam como efetivadas']);
    const tot = partes.reduce((s, p) => s + p[1], 0) || 1;
    const pilha = el('div', { className: 'pilha', role: 'img', 'aria-label': partes.map((p) => `${p[0]}: ${p[1]}`).join(', ') }, ...partes.filter((p) => p[1] > 0).map((p) => el('span', { style: `width:${(p[1] / tot) * 100}%;background:${p[2]}`, title: `${p[0]}: ${p[1]}` })));
    const leg = el('ul', { className: 'legenda' }, ...partes.map((p) => el('li', {}, el('i', { style: 'background:' + p[2] }), el('span', {}, p[0], el('small', { textContent: p[3] })), el('b', { textContent: int(p[1]) }))));
    $('#g-status').replaceChildren(pilha, leg);
  }

  function composicao(d) {
    const ordem = ['Conta nova (titular)', 'Dependente de conta nova', 'Inclusão em conta existente'];
    const rot = { 'Conta nova (titular)': 'Contas novas (titulares)', 'Dependente de conta nova': 'Dependentes de conta nova', 'Inclusão em conta existente': 'Inclusões em conta existente' };
    const rows = ordem.map((t) => d.composicao.find((r) => r.tipo === t) || { tipo: t, vidas: 0, efetivadas: 0 });
    const max = Math.max(1, ...rows.map((r) => r.vidas));
    $('#g-comp').replaceChildren(el('div', { className: 'comp' }, ...rows.map((r) => el('div', { className: 'comp-l' },
      el('div', { className: 'comp-t' }, el('span', { textContent: rot[r.tipo] }), el('span', {}, el('b', { textContent: int(r.vidas) }), ` fechadas · ${int(r.efetivadas)} efetivadas`)),
      el('div', { className: 'trilho' }, el('span', { className: 'f', style: `width:${(r.vidas / max) * 100}%` }), el('span', { className: 'e', style: `width:${(r.efetivadas / max) * 100}%` }))))));
  }

  function ajustes(d) {
    const box = $('#ajustes');
    if (!d.ajustes.length) { box.replaceChildren(); return; }
    const rot = { fechadas: 'vidas fechadas', efetivadas: 'vidas efetivadas', pendentes: 'vidas pendentes', autocontratacao: 'vidas de autocontratação creditadas a você', fora_target: 'vidas fora target (São Bernardo)' };
    box.replaceChildren(el('div', { className: 'ajustes' }, el('b', { textContent: 'Ajustes do gestor neste mês' }), el('ul', {}, ...d.ajustes.map((a) => el('li', { textContent: `${a.vidas > 0 ? '+' : ''}${a.vidas} ${rot[a.tipo]}: ${a.motivo}` })))));
  }

  // ---------- Pendências ----------
  const DICAS = {
    'Pagamento não confirmado (cartão/PIX)': 'Cartão ou PIX sem pagamento confirmado. Mande o link de pagamento de novo e confirme se o cliente concluiu.',
    'Contrato não assinado (folha)': 'Desconto em folha sem assinatura. Ajude o cliente a assinar o contrato: sem assinatura a venda não é efetivada.',
    'Sem forma de pagamento (checkout incompleto)': 'O cliente não escolheu a forma de pagamento. Retome o checkout com ele.',
  };
  const curto = { 'Pagamento não confirmado (cartão/PIX)': 'Pagamento não confirmado', 'Contrato não assinado (folha)': 'Contrato não assinado', 'Sem forma de pagamento (checkout incompleto)': 'Sem forma de pagamento' };
  const diasDesde = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso + 'T12:00:00')) / 864e5));
  const fone = (c) => { let x = String(c || '').replace(/\D/g, ''); if (x.length === 10 || x.length === 11) x = '55' + x; return x.length >= 12 ? x : ''; };
  const textoZap = (c, vend) => {
    const n = (c.nome || '').split(' ')[0]; const nome = n ? n.charAt(0) + n.slice(1).toLowerCase() : '';
    const base = `Olá${nome ? ', ' + nome : ''}! Aqui é ${vend}, da Prevident.`;
    if (/Pagamento/.test(c.motivo)) return `${base} Vi que o pagamento do seu plano odontológico ainda não foi confirmado. Posso te ajudar a concluir?${c.link_pagamento ? ' Segue o link: ' + c.link_pagamento : ''}`;
    if (/assinado/.test(c.motivo)) return `${base} Falta só a assinatura do contrato para ativarmos o seu plano odontológico. Posso te ajudar com isso agora?`;
    return `${base} Falta só escolher a forma de pagamento para concluirmos o seu plano odontológico. Posso te ajudar?`;
  };

  function pendencias(d) {
    const contagem = {}; d.contas.forEach((c) => { contagem[c.motivo] = (contagem[c.motivo] || 0) + 1; });
    if (filtro && !contagem[filtro]) filtro = '';
    const chip = (valor, texto, n) => el('button', { type: 'button', className: 'chip', 'aria-pressed': String(filtro === valor), onclick: () => { filtro = valor; pendencias(d); } }, texto, el('b', { textContent: int(n) }));
    $('#chips').replaceChildren(chip('', 'Todas', d.contas.length), ...Object.entries(contagem).sort((a, b) => b[1] - a[1]).map(([m, n]) => chip(m, curto[m] || m, n)));
    $('#dica').hidden = !filtro; $('#dica').textContent = DICAS[filtro] || '';
    const vidas = d.contas.reduce((s, c) => s + c.vidas, 0);
    $('#res-s').textContent = d.contas.length ? `${int(d.contas.length)} ${plural(d.contas.length, 'conta', 'contas')} · ${int(vidas)} ${plural(vidas, 'vida', 'vidas')} · as mais antigas primeiro` : '';
    const lista = d.contas.filter((c) => !filtro || c.motivo === filtro);
    const vend = eu.papel === 'admin' ? d.vendedor : (eu.nome || d.vendedor).split(' ')[0];
    if (!d.contas.length) {
      $('#contas').replaceChildren(el('div', { className: 'parabens' }, el('b', { textContent: 'Nenhuma pendência sua. Mandou bem!' }), el('span', { className: 'nota', textContent: 'Todas as suas vendas estão pagas ou assinadas.' })));
    } else {
      $('#contas').replaceChildren(...lista.map((c) => {
        const dias = diasDesde(c.data_adesao), urg = dias >= 7 ? 'urgente' : dias >= 3 ? 'atencao' : '';
        const tel = fone(c.celular), acoes = el('div', { className: 'conta-acoes' });
        if (tel) acoes.append(el('a', { className: 'btn zap peq', href: `https://wa.me/${tel}?text=${encodeURIComponent(textoZap(c, vend))}`, target: '_blank', rel: 'noopener noreferrer', textContent: 'WhatsApp' }), el('a', { className: 'btn peq', href: 'tel:+' + tel, textContent: 'Ligar' }));
        if (c.link_pagamento) acoes.append(el('button', { type: 'button', className: 'btn peq', textContent: 'Copiar link de pagamento', onclick: () => copiar(c.link_pagamento, 'Link de pagamento copiado') }));
        if (c.email) acoes.append(el('a', { className: 'btn peq', href: `mailto:${c.email}`, textContent: 'E-mail' }));
        const dl = el('dl');
        [['CPF', c.cpf], ['Celular', c.celular], ['E-mail', c.email], ['Plano', c.plano], ['Forma de pagamento', c.forma_pagamento], ['Status do pagamento', c.status_pagamento], ['Status da assinatura', c.status_assinatura], ['Na venda', c.tipo]].forEach(([k, v]) => dl.append(el('dt', { textContent: k }), el('dd', { textContent: v || '—' })));
        return el('article', { className: 'conta ' + urg },
          el('div', {}, el('div', { className: 'conta-nome', textContent: c.nome || 'Cliente sem nome' }),
            el('div', { className: 'conta-meta' }, el('span', { className: 'tag', textContent: curto[c.motivo] || c.motivo }), el('span', { className: 'tag dias ' + urg, textContent: dias === 0 ? 'hoje' : `há ${dias} ${plural(dias, 'dia', 'dias')}` }), el('span', { textContent: `adesão ${ddmm(c.data_adesao)}` }), el('span', { textContent: `${c.vidas} ${plural(c.vidas, 'vida', 'vidas')}` }), c.plano ? el('span', { textContent: c.plano }) : null)),
          acoes, el('details', {}, el('summary', { textContent: 'Ver dados do cliente' }), dl));
      }));
    }
    $('#ops-nota').textContent = d.contas_operacoes ? `Além dessas, ${int(d.contas_operacoes)} ${plural(d.contas_operacoes, 'conta sua está', 'contas suas estão')} com Operações: já pagas ou assinadas, contam como efetivadas e não dependem de você.` : '';
  }
  function copiar(t, ok) { try { navigator.clipboard.writeText(t).then(() => toast(ok), () => prompt('Copie:', t)); } catch { prompt('Copie:', t); } }

  // ---------- Formulários ----------
  $('#f-login').addEventListener('submit', async (ev) => {
    ev.preventDefault(); const f = new FormData(ev.target);
    try { const me = await api('login', { method: 'POST', body: { usuario: f.get('usuario'), senha: f.get('senha') } }); ev.target.reset(); msg('#login-msg', ''); entrar(await api('me').catch(() => me)); }
    catch (e) { msg('#login-msg', e.message); }
  });
  async function salvarSenha(form, alvo, depois) {
    const f = new FormData(form);
    if (f.get('nova') !== f.get('nova2')) return msg(alvo, 'As duas senhas novas não são iguais.');
    try { await api('senha', { method: 'POST', body: { atual: f.get('atual'), nova: f.get('nova') } }); form.reset(); msg(alvo, ''); eu.trocar_senha = false; depois(); }
    catch (e) { msg(alvo, e.message); }
  }
  $('#f-senha').addEventListener('submit', (ev) => { ev.preventDefault(); salvarSenha(ev.target, '#senha-msg', () => entrar(eu)); });
  $('#f-senha2').addEventListener('submit', (ev) => { ev.preventDefault(); salvarSenha(ev.target, '#senha2-msg', () => { $('#modal-senha').hidden = true; toast('Senha alterada'); }); });
  $('#b-senha').addEventListener('click', () => { $('#modal-senha').hidden = false; $('#f-senha2 input').focus(); });
  $('#ms-fechar').addEventListener('click', () => { $('#modal-senha').hidden = true; });
  $('#modal-senha').addEventListener('click', (e) => { if (e.target.id === 'modal-senha') e.currentTarget.hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#modal-senha').hidden = true; });
  $('#b-sair').addEventListener('click', async () => { try { await api('logout', { method: 'POST' }); } catch { /* sai mesmo assim */ } dados = null; tela('login'); });

  api('me').then(entrar).catch(() => tela('login'));
})();
