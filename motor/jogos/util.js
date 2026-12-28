// Peças que quase todo jogo usa.
import { Recusa,                                                                                                                                       } from "./contrato.js?v=76cacd76d3";

export const seg = (n        ) => n * 1000;

/**
 * Põe em cada tela o que fazer agora (`fazer`) e, na do dono, o papel dele. Todos os textos de ajuda do jogo ficam juntos, numa função só.
 * `fazer(e, null)` é a TV. O celular dos outros está à vista: em jogo de papel secreto, `fazer` diz o MESMO para todos os lados, e o que é só de um lado vai no bloco `segredo`.
 */
export function explicar   (m           , fazer                                            , papel                                          )            {
  const junta = (t      , f               , p        )       => ({ ...t, ...(f && { fazer: f }), ...(p && { papel: p }) });
  return {
    ...m,
    visaoDoJogador: (e, id, agora) => junta(m.visaoDoJogador(e, id, agora), fazer(e, id), papel?.(e, id)),
    visaoDoPalco: (e, agora) => junta(m.visaoDoPalco(e, agora), fazer(e, null)),
  };
}
/** "Ana, Bia e Caio" */
export const lista = (nomes          ) => (nomes.length < 2 ? nomes.join("") : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`);

/** Conteúdo com etiqueta de idade: só o que serve para a sala. */
export const daIdade =                             (lista              , idade       )      => lista.filter((x) => x.idade <= idade);

/** Conta votos { quemVotou: emQuem }. `lider` é null em empate ou sem voto. */
export function contar(votos                        )                                                                          {
  const total                         = {};
  for (const v of Object.values(votos)) total[v] = (total[v] ?? 0) + 1;
  const topo = Math.max(0, ...Object.values(total));
  const mais = topo ? Object.keys(total).filter((k) => total[k] === topo) : [];
  return { lider: mais.length === 1 ? mais[0] : null, mais, total };
}

/** Escolha entre jogadores, com o boneco de cada um. */
export const escolhaDeJogador = (id        , js           , marcada         , botao         )        =>
  ({ t: "escolha", id, opcoes: js.map((j)        => ({ v: j.id, rotulo: j.nome, jogador: j.id })), marcada, botao, colunas: 2 });

/** Quem já fez a parte dele (sem dizer o quê). */
export const quemFalta = (js           , feitos                         )        =>
  ({ t: "jogadores", itens: js.map((j) => ({ id: j.id, nota: feitos(j.id) ? "pronto" : "pensando", apagado: !feitos(j.id) })) });

export const placar = (js           , pontos                        )        => ({
  t: "lista",
  itens: [...js].sort((a, b) => (pontos[b.id] ?? 0) - (pontos[a.id] ?? 0))
    .map((j) => ({ texto: j.nome, jogador: j.id, extra: String(pontos[j.id] ?? 0) })),
});

export const nomeDe = (js           , id        ) => js.find((j) => j.id === id)?.nome ?? "alguém";

/** Todos com a maior pontuação (vazio se ninguém pontuou). */
export function melhores(js           , pontos                        )           {
  const topo = Math.max(0, ...js.map((j) => pontos[j.id] ?? 0));
  return topo > 0 ? js.filter((j) => (pontos[j.id] ?? 0) === topo).map((j) => j.id) : [];
}

/** Sem acento, minúsculas, sem pontuação nem espaço sobrando: para comparar respostas. */
export const normal = (s        ) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

// Palavrões e termos de ódio ou sexo: o texto é recusado com pedido para trocar.
const FEIAS = /\b(porra|caralh\w*|put[ao]s?|puta\w*|merda\w*|bucet\w*|cacete|cu|cuz\w*|foda\w*|fode\w*|fuder|viad\w*|bich[ao]na|arrombad\w*|piranha|vagabund\w*|pau no|pinto duro|penis|vagina|sexo|transar|estupr\w*|macac[ao] preto|nazi\w*|hitler|retardad\w*|suicid\w*|maconha|cocaina|crack)\b/;

/** Lê o texto de uma ação: aparado, de 1 a `max` letras, sem palavrão. */
/** Todos no mesmo lugar? Então dá para falar em voz alta em vez de escrever. À distância, só escrito. */
export const estaoJuntos = (op                  ) => op.modo !== "a-distancia";
export const FALEI = { t: "botao", id: "falei", rotulo: "🗣️ Já falei em voz alta" }         ;
export const ACERTOU = { t: "escolha", id: "conferir", colunas: 2, opcoes: [{ v: "sim", rotulo: "👍 Acertou" }, { v: "nao", rotulo: "👎 Errou" }] }         ;
/** Palpite falado: quem sabe a resposta confere. true ou false quando a maioria decidiu (no fim do tempo, vale o que houver); senão, null. */
export function conferido(votos                        , quantos        , noFim = false)                 {
  const v = Object.values(votos), sim = v.filter((x) => x === "sim").length, nao = v.length - sim;
  return sim * 2 > quantos ? true : nao * 2 > quantos ? false : noFim || v.length >= quantos ? sim > nao : null;
}

export function lerTexto(acao      , max        )         {
  if (typeof acao.v !== "string") throw new Recusa("Escreva alguma coisa.");
  return limparTexto(acao.v, max);
}
export function limparTexto(bruto        , max        )         {
  const v = bruto.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, " ").replace(/\s+/g, " ").trim();
  if (!v) throw new Recusa("Escreva alguma coisa.");
  if ([...v].length > max) throw new Recusa(`Use até ${max} letras.`);
  if (FEIAS.test(normal(v))) throw new Recusa("Essa não vale aqui. Tente outra palavra.");
  return v;
}

/** Lê uma escolha que precisa estar na lista. */
export function lerEscolha(acao      , validas                   )         {
  if (typeof acao.v !== "string" || !validas.includes(acao.v)) throw new Recusa("Escolha uma das opções.");
  return acao.v;
}

/** Lê uma lista de escolhas sem repetir. */
export function lerEscolhas(acao      , validas                   , min        , max        )           {
  const v = acao.v;
  if (!Array.isArray(v) || v.length < min || v.length > max || new Set(v).size !== v.length || !v.every((x) => validas.includes(x))) {
    throw new Recusa(min === max ? `Escolha ${min}.` : `Escolha de ${min} a ${max}.`);
  }
  return v            ;
}

export function lerNumero(acao      , min        , max        )         {
  if (typeof acao.v !== "number" || !Number.isFinite(acao.v) || acao.v < min || acao.v > max) throw new Recusa("Valor fora do limite.");
  return acao.v;
}

/** As cores das equipes, na ordem. Toda equipe do sistema sai daqui, com o nome igual à cor. */
export const EQUIPES = [["Amarelo", "#ffc83d"], ["Vermelho", "#ff5a4f"], ["Azul", "#4aa8ff"], ["Verde", "#48c774"], ["Roxo", "#a87bff"], ["Laranja", "#ff9f1c"], ["Rosa", "#ff8fcf"], ["Ciano", "#3fd6d0"]]
  .map(([n, cor]) => ({ nome: "Time " + n, cor }));
/** Quase todo jogo em equipe é de dois times. */
export const DOIS_TIMES = EQUIPES.slice(0, 2);
/** Quantas pessoas cabem numa equipe, deixando o mínimo para as outras. A lista do celular fecha a equipe cheia com este número. */
export const cabemNoTime = (quantos        , nTimes        , min = 1) => quantos - Math.max(0, Math.min(min, Math.floor(quantos / nTimes))) * (nTimes - 1);
/**
 * Monta as equipes: quem escolheu fica onde quis, o resto vai para a menor. Se ainda assim uma equipe não tem o mínimo, vem gente da maior,
 * o menor número possível. A ordem dentro da equipe é sorteada.
 */
export function repartir(js           , nTimes        , s         , min = 1)             {
  const times = Array.from({ length: nTimes }, () => []            ), fila = s.embaralhar(js), piso = Math.min(min, Math.floor(js.length / nTimes));
  const escolheu = (j         ) => Number.isInteger(j.time) && j.time  >= 0 && j.time  < nTimes;
  const ponta = (sinal        ) => times.reduce((a, b) => ((b.length - a.length) * sinal > 0 ? b : a)); // 1 = a maior, -1 = a menor
  for (const j of fila) if (escolheu(j)) times[j.time ].push(j.id);
  for (const j of fila) if (!escolheu(j)) ponta(-1).push(j.id);
  while (ponta(-1).length < piso) ponta(-1).push(ponta(1).pop() ); // só acontece com escolhas demais no mesmo lugar: quem não escolheu já está nas menores
  return times.map((t) => s.embaralhar(t));
}
/** A equipe de alguém, ou null se não está em nenhuma. */
export const timeEm = (times            , id        )                => { const i = times.findIndex((t) => t.includes(id)); return i < 0 ? null : i; };
/** Os pontos de cada equipe, cada linha na cor dela. */
/** O placar que a sala deixa à vista (`Modulo.placar`): de cada pessoa ou de cada equipe. */
export const pontosDe = (js           , pontos                        )          => js.map((j) => ({ nome: j.nome, pontos: pontos[j.id] ?? 0, jogador: j.id }));
export const pontosDosTimes = (pontos          )          => pontos.map((p, i) => ({ nome: EQUIPES[i].nome, pontos: p, cor: EQUIPES[i].cor }));
export const placarDosTimes = (pontos          )        => ({ t: "lista", itens: pontos.map((p, i) => ({ texto: EQUIPES[i].nome, extra: String(p), cor: EQUIPES[i].cor })) });

/**
 * Desenho ao vivo: `v` é o desenho inteiro (Traco[], [] = apagou) ou só o que mudou: { desde, tracos }, que troca tudo do traço `desde` em diante.
 * Se faltou um pedaço no caminho, recusa, e o papel manda tudo de novo.
 */
export function lerAoVivo(acao      , antes         )          {
  const v = acao.v       , parte = v && !Array.isArray(v) && Array.isArray(v.tracos);
  if (parte && !(Number.isInteger(v.desde) && v.desde >= 0 && v.desde <= antes.length)) throw new Recusa("Faltou um pedaço do desenho.");
  const novos = parte ? v.tracos : v;
  const lidos = Array.isArray(novos) && !novos.length ? [] : lerDesenho({ tipo: acao.tipo, v: novos });
  const tudo = parte ? [...antes.slice(0, v.desde), ...lidos] : lidos;
  if (tudo.length > 400 || tudo.reduce((n, x) => n + x.p.length, 0) > 6000) throw new Recusa("O papel encheu.");
  return tudo;
}

/** Lê e confere um desenho: no máximo 400 traços e 12 mil números. */
export function lerDesenho(acao      )          {
  const v = acao.v;
  if (!Array.isArray(v) || !v.length) throw new Recusa("Desenhe alguma coisa.");
  if (v.length > 400) throw new Recusa("Desenho grande demais.");
  let n = 0;
  return v.map((t) => {
    const p = t?.p;
    const bom = typeof t?.c === "string" && /^#[0-9a-f]{6}$/i.test(t.c) && Number.isInteger(t.l) && t.l >= 1 && t.l <= 80
      && Array.isArray(p) && p.length >= 2 && p.length % 2 === 0 && p.every((x         ) => Number.isInteger(x) && (x          ) >= 0 && (x          ) <= 1000);
    if (!bom || (n += p.length) > 12000) throw new Recusa("Desenho inválido.");
    return { c: t.c, l: t.l, p: [...p] };
  });
}
