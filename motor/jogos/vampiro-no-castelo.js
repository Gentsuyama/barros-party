// 17. Vampiro no Castelo: o primeiro vampiro converte um por noite. Prendam ele antes que o time vire maioria.
import { Recusa,                                                     } from "./contrato.js";
import { contar, escolhaDeJogador, lerEscolha, nomeDe, quemFalta, seg } from "./util.js";

                                                                              
               
                                                                                                                                   
                                                                                                                       
                                                                                                       
  

/** Quantos humanos têm alho (a primeira mordida neles falha): sem isso as mesas pequenas quase sempre perdem. */
export const quantoAlho = (n        ) => Math.round(n / 2);
const HUMANO = "Você é HUMANO";
const CONVERTIDO = "Agora você é VAMPIRO";
const PRIMEIRO = "Você é o PRIMEIRO VAMPIRO";
const BOBAS = ["Quem tem medo de escuro?", "Quem dorme de meia?", "Quem come mais alho?", "Quem ronca no castelo?", "Quem seria o rei?", "Quem fugiria correndo?"];

function mudar(e        , fase      , segundos        , agora        ) {
  e.fase = fase; e.prazo = agora + seg(segundos); e.prontos = [];
}
function anoitecer(e        , agora        ) {
  e.rodada++; e.escolhas = {}; e.votos = {};
  mudar(e, "noite", 35, agora);
}
function acabou(e        )          {
  const v = e.livres.filter((i) => e.vampiros.includes(i)).length;
  const preso = !e.livres.includes(e.primeiro);
  if (!preso && v <= e.livres.length - v) return false;
  const nome = nomeDe(e.js, e.primeiro);
  e.fase = "fim";
  e.vencedores = e.js.map((j) => j.id).filter((i) => e.vampiros.includes(i) !== preso);
  e.texto = preso ? `Os humanos venceram! ${nome}, o primeiro vampiro, está no caixão.` : `Os vampiros venceram! Tudo começou com ${nome}.`;
  return true;
}
function amanhecer(e        , s         , agora        ) {
  const humanos = e.livres.filter((i) => !e.vampiros.includes(i));
  const alvo = e.escolhas[e.primeiro] ?? s.um(humanos);
  if (e.alho.includes(alvo)) {
    e.alho = e.alho.filter((i) => i !== alvo);
    e.notas.push(`Noite ${e.rodada}: ${nomeDe(e.js, alvo)} tinha alho.`);
  } else {
    e.vampiros.push(alvo);
    e.notas.push(`Noite ${e.rodada}: ${nomeDe(e.js, alvo)} entrou no time.`);
  }
  e.anuncio = "A noite passou. Olhe seu celular: seu lado pode ter mudado.";
  if (!acabou(e)) mudar(e, "manha", 15, agora);
}
function apurar(e        , agora        ) {
  const { lider } = contar(e.votos);
  for (const [quem, em] of Object.entries(e.apostas)) if (!e.livres.includes(quem) && e.vampiros.includes(em)) e.pontos[quem] = (e.pontos[quem] ?? 0) + 1;
  if (lider) {
    e.livres = e.livres.filter((i) => i !== lider);
    e.anuncio = `${nomeDe(e.js, lider)} foi para o caixão. Não era o primeiro vampiro...`;
  } else e.anuncio = "Empate ou ninguém votou. O caixão ficou vazio.";
  if (!acabou(e)) mudar(e, "veredito", 12, agora);
}
function fecharSePronto(e        , s         , agora        ) {
  if (e.fase === "papel" && e.prontos.length === e.js.length) anoitecer(e, agora);
  else if (e.fase === "noite" && e.livres.every((i) => i in e.escolhas)) amanhecer(e, s, agora);
  else if (e.fase === "voto" && e.livres.every((i) => i in e.votos)) apurar(e, agora);
  else if (e.fase === "dia" && e.livres.every((i) => e.prontos.includes(i))) mudar(e, "voto", 40, agora);
}

function carta(e        , id        )                                   {
  const time = () => e.vampiros.filter((i) => i !== id).map((i) => nomeDe(e.js, i)).join(", ");
  if (id === e.primeiro) {
    return { t: "segredo", titulo: "Seu lado", v: PRIMEIRO, ajuda: ["Não deixe prenderem você.", time() && `Seu time: ${time()}.`, ...e.notas].filter(Boolean).join(" ") };
  }
  if (e.vampiros.includes(id)) return { t: "segredo", titulo: "Seu lado", v: CONVERTIDO, ajuda: `Proteja ${nomeDe(e.js, e.primeiro)}, o primeiro vampiro. Time: ${time()}.` };
  const alho = e.alho.includes(id) ? " Você tem alho: uma mordida não pega." : "";
  return { t: "segredo", titulo: "Seu lado", v: HUMANO, ajuda: "Achem o primeiro vampiro." + alho };
}
const soltos = (e        ) => e.js.filter((j) => e.livres.includes(j.id));

export const jogo                 = {
  numero: 17,
  iniciar(js, _op, s, agora) {
    const ids = s.embaralhar(js.map((j) => j.id));
    return {
      js, primeiro: ids[0], vampiros: [ids[0]], alho: ids.slice(1, 1 + quantoAlho(js.length)), livres: js.map((j) => j.id), fase: "papel",
      prazo: agora + seg(25), rodada: 0, prontos: [], escolhas: {}, votos: {}, notas: [], anuncio: "", apostas: {}, pontos: {}, vencedores: [], texto: "",
    };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id) || e.fase === "fim") throw new Recusa("Agora não dá.");
    const livre = e.livres.includes(id);
    if (!livre && a.tipo === "aposta" && e.fase !== "papel") {
      e.apostas[id] = lerEscolha(a, e.livres);
    } else if (e.fase === "papel" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
    } else if (livre && e.fase === "noite" && a.tipo === "noite") {
      const v = lerEscolha(a, e.livres);
      if (id === e.primeiro && e.vampiros.includes(v)) throw new Recusa("Escolha outra pessoa.");
      e.escolhas[id] = v;
    } else if (livre && e.fase === "dia" && a.tipo === "falei") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
    } else if (livre && e.fase === "voto" && a.tipo === "voto") {
      e.votos[id] = lerEscolha(a, e.livres.filter((x) => x !== id));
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
    const c = carta(e, id);
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Não foi dessa vez", blocos: [{ t: "texto", v: e.texto }, c] };
    if (e.fase === "papel") return { titulo: "Leia em segredo", prazo: e.prazo, blocos: [c, { t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) }] };
    if (!e.livres.includes(id)) return { titulo: "Você está no caixão", prazo: e.prazo, fundo: "noite", blocos: [{ t: "texto", v: "Aposte: quem é vampiro? Não fale nada." }, escolhaDeJogador("aposta", soltos(e), e.apostas[id]), c] };
    if (e.fase === "noite") {
      const pergunta = id === e.primeiro ? "Quem vai para o seu time?" : BOBAS[(e.rodada + e.js.findIndex((j) => j.id === id)) % BOBAS.length];
      return { titulo: "Noite", prazo: e.prazo, fundo: "noite", blocos: [{ t: "texto", v: pergunta, tom: "grande" }, escolhaDeJogador("noite", soltos(e), e.escolhas[id]), c] };
    }
    if (e.fase === "dia") return { titulo: "Conversem!", prazo: e.prazo, fundo: "dia", blocos: [c, { t: "botao", id: "falei", rotulo: "Vamos votar", off: e.prontos.includes(id) }] };
    if (e.fase === "voto") return { titulo: "Quem vai pro caixão?", prazo: e.prazo, blocos: [escolhaDeJogador("voto", soltos(e).filter((j) => j.id !== id), e.votos[id]), c] };
    return { titulo: e.fase === "manha" ? "Olhe seu lado" : "Resultado", prazo: e.prazo, blocos: [{ t: "texto", v: e.anuncio }, c] };
  },
  visaoDoPalco(e) {
    const gente        = { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, apagado: !e.livres.includes(j.id), nota: e.livres.includes(j.id) ? undefined : "caixão" })) };
    if (e.fase === "papel") return { titulo: "O castelo", prazo: e.prazo, blocos: [{ t: "emoji", v: "🏰" }, { t: "texto", v: "Vejam seu lado no celular.", tom: "grande" }, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "noite") return { titulo: "Noite no castelo", prazo: e.prazo, fundo: "noite", som: "noite:" + e.rodada, blocos: [{ t: "emoji", v: "🦇" }, { t: "texto", v: "Todos tocam na tela.", tom: "grande" }, gente] };
    if (e.fase === "manha") return { titulo: "Amanheceu!", prazo: e.prazo, fundo: "dia", som: "dia:" + e.rodada, blocos: [{ t: "texto", v: e.anuncio, tom: "grande" }, gente] };
    if (e.fase === "dia") return { titulo: "Quem começou?", prazo: e.prazo, fundo: "dia", blocos: [{ t: "texto", v: "Achem o PRIMEIRO vampiro.", tom: "grande" }, gente] };
    if (e.fase === "voto") return { titulo: "Votem no celular", prazo: e.prazo, fundo: "perigo", som: "tambor:" + e.rodada, blocos: [quemFalta(soltos(e), (i) => i in e.votos)] };
    if (e.fase === "veredito") return { titulo: "O caixão", prazo: e.prazo, som: "susto:" + e.rodada, blocos: [{ t: "emoji", v: "⚰️" }, { t: "texto", v: e.anuncio, tom: "grande" }, gente] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, nota: j.id === e.primeiro ? "o primeiro" : e.vampiros.includes(j.id) ? "vampiro" : "humano", destaque: e.vampiros.includes(j.id) })) }] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    const ids = e.js.map((j) => j.id);
    return [
      { texto: PRIMEIRO, podem: [e.primeiro] },
      { texto: CONVERTIDO, podem: e.vampiros.filter((i) => i !== e.primeiro) },
      { texto: HUMANO, podem: ids.filter((i) => !e.vampiros.includes(i)) },
      ...e.notas.map((n) => ({ texto: n, podem: [e.primeiro] })),
    ];
  },
};
