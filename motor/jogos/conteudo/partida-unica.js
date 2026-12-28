// Partida única ou campeonato: a escolha que os jogos de arena dividem. O padrão é uma partida só; várias, só para quem liga o Campeonato.
// O campo é `partidas` (1 = partida única). O antigo `rodadas`, que alguém ainda tenha guardado, é ignorado de propósito.
                                                  

                                               
/** Junta o padrão com o que veio guardado, só o que o jogo ainda conhece e do mesmo tipo. */
export function guardadas                       (padrao   , antes         , quantas          )    {
  const r                          = { ...padrao }, a = (antes && typeof antes === "object" ? antes : {})                           ;
  for (const k of Object.keys(padrao)) if (typeof a[k] === typeof r[k]) r[k] = a[k];
  if (r.partidas !== 1 && !quantas.includes(r.partidas          )) r.partidas = 1; return r     ;
}
/** Os botões da preparação: o que liga o Campeonato e, com ele ligado, quantas partidas. */
export const botoesPartida = (p             , unica        , varias        )          => [
  { t: "botao", id: "campeonato", rotulo: p.partidas > 1 ? "🏆 Campeonato" : "🏁 Partida única", nota: p.partidas > 1 ? varias : unica },
  ...(p.partidas > 1 ? [{ t: "botao"         , id: "partidas", rotulo: `🔁 ${p.partidas} partidas`, nota: "Toque para mudar quantas." }] : []),
];
/** Verdadeiro se o toque era num desses botões. */
export function tocouPartida(p             , a      , quantas          , comeca        )          {
  if (a.tipo === "campeonato") { p.partidas = p.partidas > 1 ? 1 : comeca; return true; }
  if (a.tipo === "partidas" && p.partidas > 1) { p.partidas = quantas[(quantas.indexOf(p.partidas) + 1) % quantas.length]; return true; }
  return false;
}
