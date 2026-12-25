// 1. Cidade Dorme: culpados atacam à noite, a cidade investiga e vota de dia. É o mais simples dos dois jogos de papéis: oito papéis, elenco pronto.
import { Recusa,                                                                            } from "./contrato.js";
import { FICHA, ORDEM, PISTAS,        } from "./conteudo/cidade-dorme.js";
import { explicar, contar, escolhaDeJogador, lerEscolha, nomeDe, quemFalta, seg } from "./util.js";

                                                                              
               
                                                                                                                   
                                                                                                                                                                          
                                                                                                                                                   
                                                                             
  

export const quantosCulpados = (n        ) => (n >= 11 ? 2 : 1);
/** Com quantas pessoas cada papel entra; o resto é morador. Medido com testes/equilibrio.ts: com 6, detetive e anjo juntos deixam a cidade forte demais, e com 11 dois culpados não precisam do falsário. */
const ENTRA                                = [["detetive", (n) => n !== 6], ["testemunha", () => true], ["anjo", (n) => n >= 7], ["perita", (n) => n >= 6], ["falsario", (n) => n >= 7 && n !== 11], ["delegada", (n) => n === 7 || n >= 9]];
export function elencoDe(n        )      {
  const r      = [...Array   (quantosCulpados(n)).fill("culpado"), ...ENTRA.filter(([, entra]) => entra(n)).map(([p]) => p)];
  while (r.length < n) r.push("morador");
  return r.sort((a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b));
}
const saida = (e        , id        ) => `${nomeDe(e.js, id)} saiu do jogo.`;
const culpadosVivos = (e        ) => e.vivos.filter((i) => e.papel[i] === "culpado");
const doMal = (e        , id        ) => FICHA[e.papel[id]].lado === "Culpados";
const anotar = (e        , id        , t        ) => { (e.notas[id] ??= []).push(t); };
/** Quem usa o poder fora de casa deixa pegadas. */
const deixaPegadas = (p   ) => p !== "morador" && p !== "testemunha";

function mudar(e        , fase      , segundos        , agora        ) {
  e.fase = fase; e.prazo = agora + seg(segundos); e.prontos = [];
}
function anoitecer(e        , agora        ) {
  e.rodada++; e.escolhas = {}; e.votos = {}; e.saiu = null; e.suspeito = null;
  mudar(e, "noite", 35, agora);
}
function acabou(e        )          {
  const cidade = culpadosVivos(e).length === 0, mal = e.vivos.filter((i) => doMal(e, i)).length;
  if (!cidade && mal < e.vivos.length - mal) return false;
  const nomes = e.js.filter((j) => e.papel[j.id] === "culpado").map((j) => j.nome).join(" e "), cumplice = e.js.find((j) => e.papel[j.id] === "falsario");
  e.fase = "fim"; e.vitoria = cidade ? "cidade" : "culpados";
  e.vencedores = e.js.map((j) => j.id).filter((i) => doMal(e, i) !== cidade);
  e.texto = (cidade ? `A cidade venceu! ${nomes}: fim da linha.` : `Os culpados venceram! Era ${nomes} o tempo todo.`) + (cumplice ? ` O falsário era ${cumplice.nome}.` : "");
  return true;
}
/**
 * A noite se resolve sempre nesta ordem: 1) delegada prende, e o poder de quem está preso não vale; 2) falsário planta a pista;
 * 3) detetive, perita e testemunha descobrem; 4) moradores e testemunha apontam; 5) culpados atacam, e o anjo barra.
 */
function amanhecer(e        , s         , agora        ) {
  const nome = (i        ) => nomeDe(e.js, i), noite = `Noite ${e.rodada}: `;
  const delegada = e.vivos.find((i) => e.papel[i] === "delegada");
  e.preso = (delegada && e.escolhas[delegada]) || null;
  if (e.preso) anotar(e, e.preso, `${noite}a delegada prendeu você em casa.`);
  const de = (p   ) => { const i = e.vivos.find((x) => e.papel[x] === p); return i && i !== e.preso && e.escolhas[i] ? { i, alvo: e.escolhas[i] } : null; };
  const falso = de("falsario")?.alvo, d = de("detetive"), p = de("perita");
  if (d) anotar(e, d.i, `${noite}${nome(d.alvo)} ${e.papel[d.alvo] === "culpado" || d.alvo === falso ? "É culpado" : "não é culpado"}.`);
  if (p) anotar(e, p.i, `${noite}${nome(p.alvo)} ${deixaPegadas(e.papel[p.alvo]) && p.alvo !== e.preso ? "saiu de casa" : "ficou em casa"}.`);
  const viu = e.vivos.find((i) => e.papel[i] === "testemunha");
  if (viu && e.rodada === 1) {
    const um = s.um(culpadosVivos(e)), trio = s.embaralhar([um, ...s.varios(e.vivos.filter((i) => i !== viu && i !== um), 2)]);
    anotar(e, viu, `Você viu um vulto. O culpado é ${nome(trio[0])}, ${nome(trio[1])} ou ${nome(trio[2])}.`);
  }
  const apontam = e.vivos.filter((i) => !deixaPegadas(e.papel[i]) && e.escolhas[i]);
  for (const i of apontam) e.apostas[i] = e.escolhas[i];
  const { lider } = contar(Object.fromEntries(apontam.map((i) => [i, e.escolhas[i]])));

  const soltos = culpadosVivos(e).filter((i) => i !== e.preso);
  const { mais } = contar(Object.fromEntries(soltos.filter((i) => e.escolhas[i]).map((i) => [i, e.escolhas[i]])));
  const alvo = soltos.length ? s.um(mais.length ? mais : e.vivos.filter((i) => !doMal(e, i))) : null;
  if (!alvo) e.anuncio = "Noite calma. Ninguém foi atacado!";
  else if (de("anjo")?.alvo === alvo) e.anuncio = "O anjo protegeu a pessoa certa. Ninguém saiu!";
  else {
    e.vivos = e.vivos.filter((i) => i !== alvo); e.saiu = alvo;
    e.anuncio = `Atacaram ${nome(alvo)} durante a noite. ${saida(e, alvo)}`;
  }
  e.suspeito = lider && e.vivos.includes(lider) ? lider : null;
  if (!acabou(e)) mudar(e, "manha", 15, agora);
}
function apurar(e        , agora        ) {
  const { lider } = contar(e.votos);
  e.saiu = lider;
  if (lider) {
    e.vivos = e.vivos.filter((i) => i !== lider);
    e.anuncio = `${saida(e, lider)} ${e.papel[lider] === "culpado" ? "Era culpado!" : e.papel[lider] === "falsario" ? "Era o falsário!" : "Não era culpado..."}`;
  } else e.anuncio = "Empate ou ninguém votou. Ninguém sai hoje.";
  // Apostas dos fantasmas e palpites dos moradores valem ponto na rodada.
  for (const [quem, em] of Object.entries(e.apostas)) if (!doMal(e, quem) && e.papel[em] === "culpado") e.pontos[quem] = (e.pontos[quem] ?? 0) + 1;
  if (!acabou(e)) mudar(e, "veredito", 12, agora);
}
function fecharSePronto(e        , s         , agora        ) {
  if (e.fase === "noite") { if (e.vivos.every((i) => e.escolhas[i])) amanhecer(e, s, agora); }
  else if (e.fase === "voto") { if (e.vivos.every((i) => e.votos[i])) apurar(e, agora); }
  else if (e.fase === "papel" && e.prontos.length === e.js.length) anoitecer(e, agora);
  else if (e.fase === "dia" && e.vivos.every((i) => e.prontos.includes(i))) mudar(e, "voto", 40, agora);
}

const fichaDe = (p   , quantos         )        => ({ nome: FICHA[p].nome, emoji: FICHA[p].emoji, lado: FICHA[p].lado, faz: FICHA[p].faz, vence: FICHA[p].vence, ...(quantos ? { quantos } : {}) });
const contagem = (elenco     ) => ORDEM.map((p) => [p, elenco.filter((x) => x === p).length]         ).filter(([, n]) => n);
function carta(e        , id        )                                   {
  const linhas = [...(e.notas[id] ?? []).slice(-6)];
  if (doMal(e, id)) {
    const outros = e.js.filter((j) => j.id !== id && doMal(e, j.id)).map((j) => `${j.nome} (${FICHA[e.papel[j.id]].nome.toLowerCase()})`);
    linhas.unshift(outros.length ? `Com você: ${outros.join(", ")}. Disfarcem!` : "Você age sozinho. Disfarce!");
  }
  return { t: "segredo", titulo: "Seu papel", v: FICHA[e.papel[id]].carta, ajuda: linhas.join(" ") };
}
const pistasDaRodada = (e        )          => {
  const p = e.pistas.filter((x) => x.r === e.rodada).slice(-4);
  return p.length ? [{ t: "lista", itens: p.map((x) => ({ texto: x.t, extra: "👻 " + nomeDe(e.js, x.de), jogador: x.de })) }] : [];
};
function telaFantasma(e        , id        )       {
  const vivos = e.js.filter((j) => e.vivos.includes(j.id));
  const blocos          = [
    escolhaDeJogador("aposta", vivos, e.apostas[id]),
  ];
  if (e.fase === "dia" || e.fase === "voto") {
    const ja = e.pistas.find((x) => x.r === e.rodada && x.de === id);
    if (ja) blocos.push({ t: "texto", v: "Pista enviada: " + ja.t, tom: "fraco" });
    else blocos.push({ t: "texto", v: "Mande uma pista (uma por dia):" }, { t: "escolha", id: "pista", opcoes: PISTAS.map((x) => ({ v: x.t, rotulo: x.t })), colunas: 1 });
  }
  blocos.push(carta(e, id));
  return { titulo: "Você é um fantasma", prazo: e.prazo, fundo: "noite", papel: fichaDe(e.papel[id]), blocos };
}

/** O que tocar esta noite, só na carta: a tela por fora é igual para todos. */
function ordemDaNoite(e        , id        )         {
  const p = e.papel[id], nome = (i        ) => nomeDe(e.js, i);
  return "Agora: " + FICHA[p].noite + (doMal(e, id) ? " Não vale quem está com você." : p === "delegada" ? ` Não vale você${e.preso ? ` nem ${nome(e.preso)}` : ""}.` : "")
    + (p === "culpado" ? culpadosVivos(e).filter((i) => i !== id && e.escolhas[i]).map((i) => ` ${nome(i)} escolheu ${nome(e.escolhas[i])}.`).join("") : "");
}
/** O que fazer agora. Igual para todos os lados: o celular fica à vista. `id` null é a TV. */
function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: "Veja quem ganhou e quem era quem", porque: "Quem abriu a sala pode chamar outra partida." };
  if (e.fase === "papel") return id === null ? { agora: "Leiam o papel no celular, em segredo", porque: `${e.prontos.length} de ${e.js.length} já leram. Quando todos lerem, a noite começa.` }
    : { agora: "Segure a carta e leia em segredo", porque: "Ela diz o que você faz e como ganha. Quando todos lerem, a noite começa." };
  if (id !== null && !e.vivos.includes(id)) return { agora: "Aposte: quem é culpado?", porque: e.fase === "dia" || e.fase === "voto" ? "Acertar vale ponto. Mande também uma pista: ela aparece para todos." : "Acertar vale ponto. De dia você também pode mandar uma pista." };
  switch (e.fase) {
    case "noite": return id === null ? { agora: "Todos escolhem alguém no celular", porque: "Não mostrem a tela. De manhã vocês descobrem o que aconteceu." } : { agora: "Leia a carta e escolha uma pessoa", porque: "A carta diz para que serve a escolha. Dá para mudar até todos escolherem." };
    case "manha": return { agora: "Veja o que aconteceu na noite", porque: "Daqui a pouco vocês conversam para descobrir quem foi." };
    case "dia": return { agora: "Conversem em voz alta: quem foi?", porque: "Conte o que descobriu ou invente. Depois cada um vota em quem deve sair." };
    case "voto": return { agora: id === null ? "Votem no celular: quem é culpado?" : "Vote: quem é culpado?", porque: "O mais votado sai. No empate, ninguém sai. Dá para mudar até todos votarem." };
    default: return { agora: "Veja o que a cidade decidiu", porque: "Depois a cidade dorme de novo, e quem tem poder age." };
  }
}
const NAO_VALE = "Essa escolha não vale agora. Leia a sua carta."; // não diz o motivo: a tela está à vista

export const jogo                 = explicar        ({
  numero: 1,
  iniciar(js, _op, s, agora) {
    const elenco = elencoDe(js.length), ids = s.embaralhar(js.map((j) => j.id));
    return {
      js, elenco, papel: Object.fromEntries(ids.map((id, i) => [id, elenco[i]])), vivos: js.map((j) => j.id), fase: "papel", prazo: agora + seg(35), rodada: 0, prontos: [], escolhas: {},
      votos: {}, anuncio: "", saiu: null, preso: null, suspeito: null, notas: {}, apostas: {}, pontos: {}, pistas: [], vitoria: null, vencedores: [], texto: "",
    };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id) || e.fase === "fim") throw new Recusa("Agora não dá.");
    const vivo = e.vivos.includes(id);
    if (!vivo && e.fase !== "papel" && a.tipo === "aposta") {
      e.apostas[id] = lerEscolha(a, e.vivos);
    } else if (!vivo && (e.fase === "dia" || e.fase === "voto") && a.tipo === "pista") {
      if (e.pistas.some((x) => x.r === e.rodada && x.de === id)) throw new Recusa("Uma pista por rodada.");
      const t = lerEscolha(a, PISTAS.map((x) => x.t));
      e.pistas.push({ de: id, t, r: e.rodada });
    } else if (e.fase === "papel" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
    } else if (vivo && e.fase === "noite" && a.tipo === "noite") {
      const v = lerEscolha(a, e.vivos);
      if (doMal(e, id) && doMal(e, v)) throw new Recusa(NAO_VALE);
      if (e.papel[id] === "delegada" && v === id) throw new Recusa(NAO_VALE);
      if (e.papel[id] === "delegada" && v === e.preso) throw new Recusa(NAO_VALE);
      e.escolhas[id] = v;
    } else if (vivo && e.fase === "dia" && a.tipo === "falei") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
    } else if (vivo && e.fase === "voto" && a.tipo === "voto") {
      e.votos[id] = lerEscolha(a, e.vivos.filter((x) => x !== id));
    } else throw new Recusa("Agora não dá.");
    fecharSePronto(e, s, agora);
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "papel" || e.fase === "veredito") anoitecer(e, agora);
    else if (e.fase === "noite") amanhecer(e, s, agora);
    else if (e.fase === "manha") mudar(e, "dia", 90, agora);
    else if (e.fase === "dia") mudar(e, "voto", 40, agora);
    else apurar(e, agora);
  },
  visaoDoJogador(e, id) {
    const c = carta(e, id), eu = { prazo: e.prazo, papel: fichaDe(e.papel[id]) };
    if (e.fase === "fim") return { papel: eu.papel, titulo: e.vencedores.includes(id) ? "Você venceu!" : "Não foi dessa vez", blocos: [{ t: "texto", v: e.texto }, c] };
    if (e.fase === "papel") return { ...eu, titulo: "Leia em segredo", semMesa: true, blocos: [c, { t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) }] };
    if (!e.vivos.includes(id)) return telaFantasma(e, id);
    const vivos = e.js.filter((j) => e.vivos.includes(j.id));
    if (e.fase === "noite") {
      c.ajuda = `${ordemDaNoite(e, id)} ${c.ajuda}`.trim();
      return { ...eu, titulo: "Noite", fundo: "noite", semMesa: true, blocos: [c, escolhaDeJogador("noite", vivos, e.escolhas[id])] };
    }
    if (e.fase === "dia") return { ...eu, titulo: "Conversem!", fundo: "dia", blocos: [{ t: "texto", v: e.anuncio }, { t: "botao", id: "falei", rotulo: "Vamos votar", nota: "Se todos tocarem, a votação começa antes.", off: e.prontos.includes(id) }, c] };
    if (e.fase === "voto") return { ...eu, titulo: "Quem você suspeita?", blocos: [escolhaDeJogador("voto", vivos.filter((j) => j.id !== id), e.votos[id]), c] };
    return { ...eu, titulo: e.fase === "manha" ? "Amanheceu" : "Resultado", blocos: [{ t: "texto", v: e.anuncio }, c] };
  },
  visaoDoPalco(e) {
    const gente        = { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, apagado: !e.vivos.includes(j.id) })) };
    const elenco = contagem(e.elenco).map(([p, n]) => ({ texto: `${FICHA[p].emoji} ${FICHA[p].nome}`, extra: n > 1 ? "x" + n : "" }));
    if (e.fase === "papel") return { titulo: "Quem está na cidade", prazo: e.prazo, blocos: [{ t: "lista", itens: elenco }] };
    if (e.fase === "noite") return { titulo: "A cidade dorme...", prazo: e.prazo, fundo: "noite", som: "noite:" + e.rodada, blocos: [{ t: "emoji", v: "🌙" }, gente, { t: "texto", tom: "fraco", v: elenco.map((x) => `${x.texto} ${x.extra}`.trim()).join("  ·  ") }] };
    if (e.fase === "manha") return { titulo: "Amanheceu!", prazo: e.prazo, fundo: "dia", som: "dia:" + e.rodada, blocos: [{ t: "emoji", v: e.saiu ? "🚨" : "😇" }, { t: "texto", v: e.anuncio, tom: "grande" }, gente] };
    if (e.fase === "dia") return { titulo: "Quem foi?", prazo: e.prazo, fundo: "dia", blocos: [...(e.suspeito ? [{ t: "texto", v: `🏠 Os moradores desconfiam de ${nomeDe(e.js, e.suspeito)}.` }         ] : []), ...pistasDaRodada(e), gente] };
    if (e.fase === "voto") return { titulo: "Votem no celular", prazo: e.prazo, fundo: "perigo", som: "tambor:" + e.rodada, blocos: [quemFalta(e.js.filter((j) => e.vivos.includes(j.id)), (i) => i in e.votos), ...pistasDaRodada(e)] };
    if (e.fase === "veredito") return { titulo: "A cidade decidiu", prazo: e.prazo, som: "susto:" + e.rodada, blocos: [{ t: "texto", v: e.anuncio, tom: "grande" }, gente] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, nota: FICHA[e.papel[j.id]].nome, destaque: doMal(e, j.id) })) }] };
  },
  papeis: (e) => contagem(e.elenco).map(([p, n]) => fichaDe(p, n)),
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    return [
      ...e.js.map((j) => ({ texto: FICHA[e.papel[j.id]].carta, podem: e.js.filter((x) => e.papel[x.id] === e.papel[j.id]).map((x) => x.id) })),
      ...[...new Set(Object.values(e.notas).flat())].map((n) => ({ texto: n, podem: Object.keys(e.notas).filter((i) => e.notas[i].includes(n)) })),
    ];
  },
}, fazer);
