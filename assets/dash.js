// Camada mínima que imita a API `dash` do dashboard do Claude, para a mesma página rodar fora dele.
// Lê os arquivos de /data, calcula os `dash.calc` e redesenha os `dash.draw`.
window.dash = (() => {
  const SOURCES = {
    prev_diario: 'csv', prev_vendedor_mes: 'csv', prev_pendencias: 'csv', prev_composicao: 'csv', prev_tri_anterior: 'csv', simp_assinaturas_dia: 'csv', prev_ops_bd: 'csv', prev_fora_time: 'csv', prev_dez_vendedor_dia: 'csv', prev_uf_mes: 'csv',
    prev_pagamento_mes: 'csv', prev_dez_vendedor_status: 'csv', prev_dez_mix: 'csv', prev_dez_cidade: 'csv',
    simp_assinaturas_mes: 'csv', simp_leads_mes: 'csv', simp_leads_uf_q4: 'csv', simp_leads_dez_dia: 'csv',
    atto_agentes: 'csv', hs_owner_stage: 'json', hs_dia: 'json', hs_perda_prev: 'json', hs_perda_simp: 'json',
  };
  const store = {}, calcs = {}, cache = {}, draws = {}, listeners = [];
  const colors = Array.from({ length: 8 }, (_, i) => `var(--dash-c${i})`);
  let version = 0;

  const data = (id) => {
    if (calcs[id]) {
      if (cache[id] && cache[id].v === version) return cache[id].r;
      const ins = calcs[id].inputs.map(data);
      const bad = ins.find((d) => d.status !== 'ok');
      let r;
      if (bad) r = { status: bad.status, data: null };
      else {
        try { const out = calcs[id].fn(...ins.map((d) => d.data)); r = { status: 'ok', data: out, columns: Array.isArray(out) && out[0] ? Object.keys(out[0]) : [] }; }
        catch (e) { console.error(id, e); r = { status: 'error', data: null, message: String(e) }; }
      }
      cache[id] = { v: version, r };
      return r;
    }
    return store[id] || { status: SOURCES[id] ? 'loading' : 'missing', data: [] };
  };

  const visible = (el) => !el.closest('[hidden]');
  const render = () => {
    listeners.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
    Object.entries(draws).forEach(([name, fn]) => {
      document.querySelectorAll(`[data-draw="${name}"]`).forEach((el) => {
        if (!visible(el)) return;
        try { fn(el); } catch (e) { console.error('draw', name, e); }
      });
    });
    document.querySelectorAll('.dash-skeleton').forEach((el) => {
      const ids = (el.dataset.source || '').split(' ').filter(Boolean);
      if (ids.length && ids.every((i) => data(i).status !== 'loading') && el.textContent.trim()) el.classList.remove('dash-skeleton');
    });
  };

  const load = async () => {
    await Promise.all(Object.entries(SOURCES).map(async ([id, kind]) => {
      try {
        const res = await fetch(`data/${id}.${kind}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(res.status + ' ' + res.statusText);
        if (kind === 'csv') { const rows = d3.csvParse(await res.text()); store[id] = { status: 'ok', data: rows, columns: rows.columns }; }
        else { const j = await res.json(); store[id] = { status: 'ok', data: j.rows, columns: j.columns }; }
      } catch (e) { store[id] = { status: 'error', data: [], message: String(e) }; }
    }));
    version++;
    render();
  };

  let t;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(render, 150); });
  new MutationObserver((muts) => { if (muts.some((m) => m.attributeName === 'hidden' && m.target.classList && m.target.classList.contains('gc-sec'))) render(); })
    .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('DOMContentLoaded', load);

  return {
    data, colors,
    calc: (id, o) => { calcs[id] = o; },
    loader: () => {},
    draw: (name, fn) => { if (typeof fn === 'function') draws[name] = fn; else if (draws[name]) render(); },
    onData: (fn) => { listeners.push(fn); fn(); },
    refresh: () => {}, params: () => ({}), setParams: () => {}, resetParams: () => {},
    setLink: (h) => { try { history.replaceState(null, '', '#' + h); } catch (e) {} },
  };
})();
