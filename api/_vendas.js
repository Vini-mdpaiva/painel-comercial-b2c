// Números do portal do vendedor (não vira rota: começa com "_").
// Junta os CSVs agregados do painel (data/), a lista criptografada de contas pendentes e os ajustes do administrador (banco).
import { arquivo, parseCsv, redis, lerPendencias, VENDEDORES } from './_lib.js';

const META_PADRAO = 135;
const FERIADOS = new Set([
  '2026-01-01', '2026-02-16', '2026-02-17', '2026-04-03', '2026-04-21', '2026-05-01', '2026-06-04', '2026-09-07', '2026-10-12', '2026-11-02', '2026-11-15', '2026-11-20', '2026-12-25',
  '2027-01-01', '2027-02-08', '2027-02-09', '2027-03-26', '2027-04-21', '2027-05-01', '2027-05-27', '2027-09-07', '2027-10-12', '2027-11-02', '2027-11-15', '2027-11-20', '2027-12-25',
]);
const iso = (d) => d.toISOString().slice(0, 10);
export function diasUteis(mes, ate) {
  const [y, m] = mes.split('-').map(Number), d = new Date(Date.UTC(y, m - 1, 1));
  let total = 0, decorridos = 0;
  while (d.getUTCMonth() === m - 1) {
    const dow = d.getUTCDay(), k = iso(d);
    if (dow > 0 && dow < 6 && !FERIADOS.has(k)) { total++; if (ate && k <= ate) decorridos++; }
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return { total, decorridos };
}

const csv = async (nome) => { try { return parseCsv(await arquivo('data', nome + '.csv')); } catch { return []; } };
const n = (x) => +x || 0;
const hjson = async (chave) => { const flat = (await redis('HGETALL', chave)) || []; const o = {}; for (let i = 0; i < flat.length; i += 2) { try { o[flat[i]] = JSON.parse(flat[i + 1]); } catch { o[flat[i]] = flat[i + 1]; } } return o; };

// Identificador estável de uma conta pendente (sem dado pessoal além do CPF mascarado)
export const chaveConta = (r) => [r.data_adesao, r.cpf, r.vendedor].join('|');

export async function lerPortal() {
  const [metas, recados, ajustes, resolvidas] = await Promise.all([hjson('portal:metas'), hjson('portal:recados'), hjson('portal:ajustes'), hjson('portal:resolvidas')]);
  return { metas, recados, ajustes, resolvidas };
}

export async function montarPainel(vendedor) {
  const [vm, pend, vd, comp, diario, foraT, portal] = await Promise.all([csv('prev_vendedor_mes'), csv('prev_pendencias'), csv('prev_dez_vendedor_dia'), csv('prev_composicao'), csv('prev_diario'), csv('prev_fora_target'), lerPortal()]);
  let lista = [], geradoLista = null;
  try { const p = await lerPendencias(); lista = p.linhas; geradoLista = p.gerado_em; } catch { /* sem a lista, o portal mostra só os números */ }

  const mes = vm.map((r) => r.mes).sort().pop();
  const [y, m] = mes.split('-').map(Number);
  const mesAnt = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
  const corte = diario.filter((r) => r.mes === mes).map((r) => r.data).sort().pop() || mes + '-01';
  const du = diasUteis(mes, corte);

  // Números de um vendedor no mês, já com baixas e ajustes do administrador
  const numeros = (v) => {
    const row = vm.find((r) => r.mes === mes && r.vendedor === v) || {};
    const p = pend.filter((r) => r.mes === mes && r.vendedor === v);
    const base = {
      fechadas: n(row.vidas), efetivadas: n(row.vidas_efetivadas), integradas: n(row.vidas_integradas), contratos: n(row.contratos), mrr: n(row.mrr_efetivado),
      pendentes: p.filter((r) => r.responsavel === 'Vendedor').reduce((s, r) => s + n(r.vidas), 0),
      operacoes: p.filter((r) => r.responsavel === 'Operações').reduce((s, r) => s + n(r.vidas), 0),
      canceladas: p.filter((r) => r.responsavel === '—').reduce((s, r) => s + n(r.vidas), 0),
    };
    // Baixas: contas do mês que o administrador marcou como resolvidas antes do Exacttus atualizar
    const baixadas = lista.filter((r) => r.vendedor === v && r.responsavel === 'Vendedor' && r.mes === mes && portal.resolvidas[chaveConta(r)]);
    const vBaixa = Math.min(base.pendentes, baixadas.reduce((s, r) => s + n(r.vidas_pendentes), 0));
    base.pendentes -= vBaixa; base.efetivadas += vBaixa;
    // Ajustes manuais do mês
    const aj = Object.entries(portal.ajustes).map(([id, a]) => ({ id, ...a })).filter((a) => a.mes === mes && a.vendedor === v);
    aj.forEach((a) => {
      if (['fechadas', 'efetivadas', 'pendentes'].includes(a.tipo)) base[a.tipo] = Math.max(0, base[a.tipo] + n(a.vidas));
      // Autocontratação atribuída pelo gestor: venda do app creditada ao vendedor, conta como fechada e efetivada
      if (a.tipo === 'autocontratacao') { base.fechadas = Math.max(0, base.fechadas + n(a.vidas)); base.efetivadas = Math.max(0, base.efetivadas + n(a.vidas)); }
    });
    return { ...base, vidas_baixadas: vBaixa, baixadas, row, p, ajustes: aj };
  };

  const eu = numeros(vendedor);
  const ranking = VENDEDORES.map((v) => ({ v, ef: numeros(v).efetivadas })).sort((a, b) => b.ef - a.ef);
  const posicao = ranking.findIndex((r) => r.v === vendedor) + 1;
  const meta = n(portal.metas[vendedor]) || META_PADRAO;
  const ritmo = du.decorridos ? eu.efetivadas / du.decorridos : 0;
  const restantes = Math.max(0, du.total - du.decorridos);

  const ant = vm.find((r) => r.mes === mesAnt && r.vendedor === vendedor) || {};
  const motivos = {};
  pend.filter((r) => r.mes === mes && r.vendedor === vendedor && r.responsavel === 'Vendedor').forEach((r) => { motivos[r.motivo] = (motivos[r.motivo] || 0) + n(r.vidas); });

  const contas = lista.filter((r) => r.vendedor === vendedor && r.responsavel === 'Vendedor' && !portal.resolvidas[chaveConta(r)])
    .map((r) => ({ chave: chaveConta(r), mes: r.mes, data_adesao: r.data_adesao, motivo: r.motivo, nome: r.nome, tipo: r.tipo, cpf: r.cpf, celular: r.celular, email: r.email, plano: r.plano, forma_pagamento: r.forma_pagamento, status_pagamento: r.status_pagamento, status_assinatura: r.status_assinatura, vidas: n(r.vidas_pendentes), link_pagamento: /^https?:\/\//.test(r.link_pagamento || '') ? r.link_pagamento : '' }))
    .sort((a, b) => (a.data_adesao < b.data_adesao ? -1 : 1));
  const opsContas = lista.filter((r) => r.vendedor === vendedor && r.responsavel === 'Operações').length;

  const recados = ['todos', vendedor].map((k) => portal.recados[k]).filter((r) => r && r.texto).map((r) => ({ texto: r.texto, em: r.em, para_todos: r.alvo === 'todos' }));

  // ---------- Apuração no formato da planilha antiga: titulares | dependentes | total ----------
  // Cada vida aparece em uma linha só. "Na meta" soma na meta; "Fora target" (São Bernardo) só na comissão; pendências ainda não contam.
  const td = (vidas, tit) => ({ titulares: Math.max(0, tit), dependentes: Math.max(0, vidas - tit) });
  const linha = (chave, rotulo, ajuda, grupo, vidas, tit) => ({ chave, rotulo, ajuda, grupo, ...td(vidas, tit), total: Math.max(0, vidas) });
  const somaP = (f) => eu.p.filter(f).reduce((a, r) => [a[0] + n(r.vidas), a[1] + n(r.contratos)], [0, 0]);
  const pPag = somaP((r) => r.responsavel === 'Vendedor' && !/assinado/i.test(r.motivo));
  const pAss = somaP((r) => r.responsavel === 'Vendedor' && /assinado/i.test(r.motivo));
  const pOps = somaP((r) => r.responsavel === 'Operações');
  // Baixas do gestor saem da pendência do vendedor e vão para "pago/assinado"
  eu.baixadas.forEach((r) => { const v = n(r.vidas_pendentes), t = Math.min(1, v); const alvo = /assinado/i.test(r.motivo) ? pAss : pPag; alvo[0] -= v; alvo[1] -= t; pOps[0] += v; pOps[1] += t; });
  const ajTipo = (t) => eu.ajustes.filter((a) => a.tipo === t).reduce((a, x) => [a[0] + n(x.vidas), a[1] + (x.titulares != null ? n(x.titulares) : n(x.vidas))], [0, 0]);
  const aAuto = ajTipo('autocontratacao'), aFora = ajTipo('fora_target');
  const aMan = ['efetivadas'].map(ajTipo)[0];
  const ft = foraT.filter((r) => r.mes === mes && r.vendedor === vendedor).reduce((a, r) => [a[0] + n(r.vidas), a[1] + n(r.titulares)], [0, 0]);
  const integ = [n(eu.row.vidas_integradas), n(eu.row.contratos_integrados)];
  const apuracao = {
    fora_target_disponivel: foraT.length > 0,
    linhas: [
      linha('venda', 'Venda', 'Integrada no Exacttus: venda concluída', 'meta', integ[0], integ[1]),
      linha('nao_integrado', 'Pago/assinado, aguardando integração', 'Sua parte está feita; a ativação é com Operações', 'meta', pOps[0], pOps[1]),
      linha('autocontratacao', 'Autocontratação', 'Vendas do app creditadas a você pelo gestor', 'meta', aAuto[0], aAuto[1]),
      ...(aMan[0] ? [linha('ajuste', 'Ajuste do gestor', 'Correções manuais (veja o motivo abaixo)', 'meta', aMan[0], aMan[1])] : []),
      linha('fora_target', 'Fora target (São Bernardo)', 'Conta para a comissão, não para a meta', 'comissao', ft[0] + aFora[0], ft[1] + aFora[1]),
      linha('pend_pagamento', 'Pendente pagamento', 'Cartão/PIX não pago ou checkout incompleto', 'pendente', pPag[0], pPag[1]),
      linha('pend_assinatura', 'Pendente assinatura', 'Desconto em folha sem contrato assinado', 'pendente', pAss[0], pAss[1]),
    ],
  };
  apuracao.total = apuracao.linhas.reduce((a, l) => ({ titulares: a.titulares + l.titulares, dependentes: a.dependentes + l.dependentes, total: a.total + l.total }), { titulares: 0, dependentes: 0, total: 0 });

  return {
    vendedor, mes, atualizado_ate: corte, lista_gerada_em: geradoLista,
    meta, fechadas: eu.fechadas, efetivadas: eu.efetivadas, integradas: eu.integradas, contratos: eu.contratos, mrr: eu.mrr, pendentes: eu.pendentes, operacoes: eu.operacoes, canceladas: eu.canceladas, vidas_baixadas: eu.vidas_baixadas, ajustes: eu.ajustes, apuracao, posicao, time: VENDEDORES.length,
    dias_uteis: du.total, dias_decorridos: du.decorridos, dias_restantes: restantes,
    ritmo: Math.round(ritmo * 10) / 10,
    projecao: du.decorridos ? Math.round(ritmo * du.total) : 0,
    por_dia_para_meta: restantes ? Math.round(Math.max(0, meta - eu.efetivadas) / restantes * 10) / 10 : 0,
    mes_anterior: { mes: mesAnt, fechadas: n(ant.vidas), efetivadas: n(ant.vidas_efetivadas) },
    diario: vd.filter((r) => r.vendedor === vendedor).map((r) => ({ data: r.data, vidas: n(r.vidas) })),
    composicao: comp.filter((r) => r.mes === mes && r.vendedor === vendedor).map((r) => ({ tipo: r.tipo, vidas: n(r.vidas), efetivadas: n(r.vidas_efetivadas) })),
    motivos: Object.entries(motivos).map(([motivo, vidas]) => ({ motivo, vidas })).sort((a, b) => b.vidas - a.vidas),
    contas, contas_operacoes: opsContas, recados,
  };
}
