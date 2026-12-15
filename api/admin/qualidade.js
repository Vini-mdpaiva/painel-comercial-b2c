import { handle, json, requireSession, arquivo, parseCsv } from '../_lib.js';

// Qualidade dos dados: quanto do resultado real o HubSpot registra e lacunas conhecidas
export const GET = handle(async (req) => {
  await requireSession(req);
  const [stage, dia, diarioTxt] = await Promise.all([arquivo('data', 'hs_owner_stage.json'), arquivo('data', 'hs_dia.json'), arquivo('data', 'prev_diario.csv')]);
  const st = JSON.parse(stage).rows, d = JSON.parse(dia).rows, diario = parseCsv(diarioTxt);
  const prev = (id) => String(id).startsWith('150356'), simp = (id) => String(id).startsWith('150347');
  const ganhos = st.filter((r) => /WON/.test(r.dealstage) && prev(r.dealstage_id)).reduce((s, r) => s + (+r.count || 0), 0);
  const leads = d.filter((r) => String(r.pipeline_id) === '971701345').reduce((s, r) => s + (+r.count || 0), 0);
  const ini = d.map((r) => String(r.createdate || '').slice(0, 10)).filter(Boolean).sort()[0] || '';
  const contratos = diario.filter((r) => r.data >= ini && r.data.slice(0, 7) === ini.slice(0, 7)).reduce((s, r) => s + (+r.contratos || 0), 0);
  const negSimp = st.filter((r) => simp(r.dealstage_id)).reduce((s, r) => s + (+r.count || 0), 0);
  const ganhosSimp = st.filter((r) => simp(r.dealstage_id) && /WON/.test(r.dealstage)).reduce((s, r) => s + (+r.count || 0), 0);
  return json({
    desde: ini,
    hubspot: { ganhos_prevident: ganhos, contratos_exacttus: contratos, cobertura: contratos ? ganhos / contratos : null, negocios_prevident: leads, conversao: leads ? contratos / leads : null, negocios_simplus: negSimp, ganhos_simplus: ganhosSimp },
    lacunas: [
      'UF e cidade não estão preenchidas nos contatos do HubSpot: a praça vem do Exacttus e do SimplusSys, então o funil não pode ser cortado por praça.',
      'Origem, jornada e UTM quase não são preenchidas: ainda não há leitura de CAC ou conversão por canal.',
      'Ligações e mensagens quase não são registradas nos negócios do HubSpot; a atividade real vem do Atto, que começou em 14/12.',
      'O relatório de adesões do Exacttus só tem dados a partir de julho de 2026; não há comparação com o mesmo mês do ano anterior para a Prevident.',
      'O cancelamento em até 30 dias exige o relatório de cancelados por convênio no Exacttus; por enquanto, o painel usa o status "Venda cancelada".',
      'Há cadastros de teste misturados às vendas reais no Exacttus (ex.: "Gabriela Teste", e-mail teste@teste.com), no grupo "Outros".',
      'A sessão do Exacttus e a do SimplusSys expiram com frequência; quando isso acontece na madrugada, a atualização diária pula o sistema e mantém os dados do dia anterior.',
    ],
  });
});
