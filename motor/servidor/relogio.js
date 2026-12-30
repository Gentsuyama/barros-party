// O relógio de cada partida. Os jogos só conhecem o relógio do jogo; aqui ele anda, para, pula ("Continuar") e volta a ser hora de verdade na tela.
// Jogando com tempo, os dois andam juntos. Sem tempo, o do jogo fica parado, menos nas fases em que o relógio É o jogo.
import { Recusa,                                      } from "../jogos/contrato.js?v=54c78d4f9d";

/** hora do jogo = hora de verdade + desvio. `parou`: a hora de verdade em que o do jogo parou. `salto`: o prazo que um "Continuar" está alcançando. */
                                                                                     
export const relogioNovo = ()          => ({ desvio: 0, parou: null, salto: null });
export const hora = (r         , agora        ) => (r.parou ?? agora) + r.desvio;

/** Antes de fechar a fase de quem ainda desenha ou marca, este tempo deixa o rascunho sair sozinho do aparelho. */
const FOLGA = 2000;
const DIAS = 30 * 86_400_000;
const eInstante = (v         , h        )              => typeof v === "number" && Math.abs(v - h) < DIAS;

/** Até onde o "Continuar" leva: o prazo da fase, se ela espera um. */
export function alvo(m        , e     , h        )                {
  const v = m.resultado(e) ? null : m.espera ? m.espera(e, h) : (e                       ).prazo;
  return typeof v === "number" && (v > h || !!m.continuar) ? v : null; // quem resolve o próprio "Continuar" só precisa dar um nome à fase
}
/** O nome desta espera: o toque em "Continuar" que chega atrasado não pula a fase seguinte. Embaralhado, para não contar a hora de ninguém. */
export const passo = (v        ) => Math.imul(Math.trunc(v) | 0, 0x9e3779b1) >>> 0;

/** Depois de cada mudança no estado: decide se o relógio anda ou para daqui em diante. */
export function acertar(m        , e     , r         , semTempo         , agora        ) {
  if (r.salto !== null && alvo(m, e, hora(r, agora)) !== r.salto) r.salto = null;
  if (!semTempo || r.salto !== null || m.relogioCorre?.(e)) {
    if (r.parou !== null) { r.desvio -= agora - r.parou; r.parou = null; }
  } else r.parou ??= agora;
}

/** O que a pessoa pode fazer nesta tela? (Carta secreta e botão desligado não contam.) */
const temAcao = (t      ) => t.blocos.some((b) => ((b.t === "escolha" || b.t === "regua" || b.t === "botao") && !!b.id && !(b.t === "botao" && b.off)) || b.t === "entrada" || b.t === "campos" || b.t === "desenhar" || (b.t === "especial" && !!b.dados.acao));
const temRascunho = (t      ) => t.blocos.some((b) => (b.t === "desenhar" && !b.aoVivo) || (b.t === "especial" && !!b.dados.marcar));

/** Quem ainda não agiu. null = pode haver alguém, mas dizer quem entregaria um segredo. */
export function quemFalta(m        , e     , ids          , h        )                  {
  const deles = m.faltam?.(e);
  if (deles !== undefined) return deles;
  const notas = m.visaoDoPalco(e, h).blocos.flatMap((b) => (b.t === "jogadores" ? b.itens : []));
  if (notas.some((i) => i.nota === "pensando" || i.nota === "pronto")) return notas.filter((i) => i.nota === "pensando").map((i) => i.id);
  return ids.some((id) => temAcao(m.visaoDoJogador(e, id, h))) ? null : [];
}

/** O "Continuar". Devolve sem mudar nada além do relógio e do estado do jogo; quem chama confere o fim e acerta. */
export function continuar(m        , e     , r         , ids          , s         , agora        ) {
  const h = hora(r, agora), ate = alvo(m, e, h);
  if (ate === null || r.salto !== null) throw new Recusa("Agora não há o que pular.");
  if (m.continuar?.(e, h, s)) return;
  const falta = ids.some((id) => temRascunho(m.visaoDoJogador(e, id, h)));
  r.parou = null; r.desvio = (falta ? Math.max(h, ate - FOLGA) : ate) - agora;
  if (falta) r.salto = ate; else m.tempo(e, ate, s);
}

/** Um instante que veio do aparelho (o toque do Cabo de Guerra) entra na hora do jogo. */
export const doAparelho = (v         , r         , agora        ) => (r.desvio && eInstante(v, agora) ? v + r.desvio : v);

/** A tela sai na hora de verdade. Com o relógio parado não existe hora marcada: a contagem some, e os instantes que ainda viriam também. */
export function naHoraDeVerdade(t      , r         , semTempo         , agora        )       {
  if (!semTempo && !r.desvio) return t;
  const h = hora(r, agora);
  const trocar = (v         )          => (eInstante(v, h) ? (r.parou !== null && v > h ? undefined : v - r.desvio)
    : Array.isArray(v) ? v.map(trocar) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, trocar(x)])) : v);
  return { ...t, prazo: t.prazo === undefined || (semTempo && r.salto === null) ? undefined : t.prazo - r.desvio,
    blocos: t.blocos.map((b) => (b.t === "especial" ? { ...b, dados: trocar(b.dados)                            } : b)) };
}
