import { handle, json, corpo, mesmaOrigem, requireSession, redis, HttpError, VENDEDORES } from '../_lib.js';
import { lerPortal } from '../_vendas.js';

const TIPOS = ['fechadas', 'efetivadas', 'pendentes', 'autocontratacao', 'fora_target'];
const validaVend = (v) => { if (!VENDEDORES.includes(v)) throw new HttpError(400, 'Vendedor inválido. Use: ' + VENDEDORES.join(', ') + '.'); };
const validaMes = (m) => { if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(m || '')) throw new HttpError(400, 'Mês inválido: use AAAA-MM (ex.: 2026-12).'); };
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function ajuste(a, por) {
  const mes = String(a.mes || '').trim(), vendedor = String(a.vendedor || '').trim(), tipo = String(a.tipo || '').trim().toLowerCase();
  const vidas = Math.trunc(+a.vidas), motivo = String(a.motivo || '').trim().slice(0, 200);
  validaMes(mes); validaVend(vendedor);
  if (!TIPOS.includes(tipo)) throw new HttpError(400, 'Tipo inválido: use fechadas, efetivadas, pendentes, autocontratacao ou fora_target.');
  if (!vidas || Math.abs(vidas) > 500) throw new HttpError(400, 'Informe a quantidade de vidas (positiva para somar, negativa para tirar).');
  if (!motivo) throw new HttpError(400, 'Informe o motivo do ajuste.');
  // Quantas dessas vidas são titulares (o resto é dependente). Em branco = todas titulares.
  let titulares = a.titulares === '' || a.titulares == null ? null : Math.trunc(+a.titulares);
  if (titulares != null && (!Number.isFinite(titulares) || Math.abs(titulares) > Math.abs(vidas) || Math.sign(titulares || vidas) !== Math.sign(vidas))) throw new HttpError(400, 'Titulares deve estar entre 0 e o número de vidas (com o mesmo sinal).');
  return { mes, vendedor, tipo, vidas, ...(titulares != null ? { titulares } : {}), motivo, por, em: new Date().toISOString() };
}

export const GET = handle(async (req) => {
  await requireSession(req, { admin: true });
  return json({ vendedores: VENDEDORES, ...(await lerPortal()) });
});

export const POST = handle(async (req) => {
  mesmaOrigem(req);
  const adm = await requireSession(req, { admin: true });
  const b = await corpo(req);
  const agora = new Date().toISOString();
  switch (b.acao) {
    case 'meta': {
      validaVend(b.vendedor); const v = Math.trunc(+b.meta);
      if (!(v > 0 && v < 5000)) throw new HttpError(400, 'Meta inválida.');
      await redis('HSET', 'portal:metas', b.vendedor, String(v)); break;
    }
    case 'recado': {
      const alvo = b.alvo === 'todos' ? 'todos' : (validaVend(b.alvo), b.alvo);
      const texto = String(b.texto || '').trim().slice(0, 600);
      if (texto) await redis('HSET', 'portal:recados', alvo, JSON.stringify({ alvo, texto, em: agora, por: adm.usuario }));
      else await redis('HDEL', 'portal:recados', alvo);
      break;
    }
    case 'ajuste': await redis('HSET', 'portal:ajustes', id(), JSON.stringify(ajuste(b, adm.usuario))); break;
    case 'ajustes_lote': {
      const linhas = Array.isArray(b.linhas) ? b.linhas : [];
      if (!linhas.length || linhas.length > 300) throw new HttpError(400, 'A planilha precisa ter de 1 a 300 linhas.');
      const ok = linhas.map((l, i) => { try { return ajuste(l, adm.usuario); } catch (e) { throw new HttpError(400, `Linha ${i + 2}: ${e.message}`); } });
      const args = ok.flatMap((a) => [id(), JSON.stringify({ ...a, origem: 'planilha' })]);
      await redis('HSET', 'portal:ajustes', ...args);
      return json({ ok: true, criados: ok.length });
    }
    case 'ajuste_remover': await redis('HDEL', 'portal:ajustes', String(b.id || '')); break;
    case 'baixa': {
      validaVend(b.vendedor);
      const chave = String(b.chave || '');
      if (!/^\d{4}-\d\d-\d\d\|/.test(chave)) throw new HttpError(400, 'Conta inválida.');
      await redis('HSET', 'portal:resolvidas', chave, JSON.stringify({ vendedor: b.vendedor, mes: chave.slice(0, 7), obs: String(b.obs || '').slice(0, 200), por: adm.usuario, em: agora }));
      break;
    }
    case 'baixa_desfazer': await redis('HDEL', 'portal:resolvidas', String(b.chave || '')); break;
    default: throw new HttpError(400, 'Ação desconhecida.');
  }
  return json({ ok: true });
});
