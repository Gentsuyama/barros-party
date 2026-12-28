// 28. Termômetro: um vê o ponto secreto da escala e dá uma dica; a equipe move o ponteiro.
import { Recusa,                                                  } from "./contrato.js?v=4dcc2e86f7";
import { ESCALAS,             } from "./conteudo/termometro.js?v=4dcc2e86f7";
import { daIdade, DOIS_TIMES, estaoJuntos, FALEI, lerNumero, lerTexto, nomeDe, placarDosTimes, repartir, seg, timeEm, pontosDosTimes } from "./util.js?v=4dcc2e86f7";

               
                                                                                                                                    
                                                                   
                                                                                                 
  

const RODADAS = 8;
const TIMES = DOIS_TIMES.map((t) => t.nome);

const vez = (e        ) => e.rodada % 2;
function guia(e        ) {
  const t = e.times[vez(e)];
  return t[Math.floor(e.rodada / 2) % t.length];
}
const movem = (e        ) => e.times[vez(e)].filter((i) => i !== guia(e));
const ponteiro = (e        ) => {
  const v = Object.values(e.chutes);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 50;
};
const escala = (e        ) => e.escalas[e.rodada];
const regua = (e        , extra                                          = {})        =>
  ({ t: "regua", esquerda: escala(e).esquerda, direita: escala(e).direita, valor: ponteiro(e), ...extra });
const placarTimes = (e        ) => placarDosTimes(e.pontos);
/** A dica que todos veem; falada em voz alta, o app só lembra de quem foi. */
const aDica = (e        ) => (e.falada ? `🗣️ A dica que ${nomeDe(e.js, guia(e))} falou` : e.dica);
const segredoDe = (e        ) => `Ponto secreto: ${e.alvo} de 100`;

function abrirRodada(e        , alvo        , agora        ) {
  e.alvo = alvo; e.dica = ""; e.falada = false; e.chutes = {}; e.ganhou = 0; e.fase = "dica"; e.prazo = agora + seg(60);
}
function revelar(e        , agora        ) {
  if (Object.keys(e.chutes).length) {
    const d = Math.abs(ponteiro(e) - e.alvo);
    e.ganhou = d <= 5 ? 4 : d <= 12 ? 3 : d <= 22 ? 2 : d <= 32 ? 1 : 0;
  }
  e.pontos[vez(e)] += e.ganhou;
  e.fase = "revelar"; e.prazo = agora + seg(12);
}
function acabar(e        ) {
  e.fase = "fim";
  const [a, b] = e.pontos;
  if (a === b) { e.vencedores = []; e.texto = `Empate em ${a} a ${b}! Vocês se conhecem na mesma medida.`; return; }
  const v = a > b ? 0 : 1;
  e.vencedores = [...e.times[v]];
  e.texto = `${TIMES[v]} venceu o Termômetro por ${Math.max(a, b)} a ${Math.min(a, b)}!`;
}
const FRASES = ["Passou longe!", "Quase morno.", "Chegou perto!", "Muito bom!", "Na mosca!"];

export const jogo                 = {
  numero: 28,
  times: () => DOIS_TIMES,
  minPorTime: 2,
  timeDe: (e, id) => timeEm(e.times, id),
  iniciar(js, op, s, agora) {
    const e         = {
      js, juntos: estaoJuntos(op), falada: false, times: repartir(js, 2, s, 2),
      escalas: s.varios(daIdade(ESCALAS, op.idade), RODADAS), rodada: 0, alvo: 0, dica: "", chutes: {}, ganhou: 0, pontos: [0, 0],
      fase: "dica", prazo: 0, vencedores: [], texto: "",
    };
    abrirRodada(e, s.int(3, 97), agora);
    return e;
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "dica" && a.tipo === "dica") {
      if (id !== guia(e)) throw new Recusa("Só o guia dá a dica.");
      const v = lerTexto(a, 30);
      if (/^[\d\s.,%]+$/.test(v)) throw new Recusa("Número não vale. Dê uma dica com palavras.");
      e.dica = v; e.fase = "mover"; e.prazo = agora + seg(60);
    } else if (e.fase === "dica" && a.tipo === "falei" && e.juntos) {
      if (id !== guia(e)) throw new Recusa("Só o guia dá a dica.");
      e.falada = true; e.fase = "mover"; e.prazo = agora + seg(60);
    } else if (e.fase === "mover" && a.tipo === "mover") {
      if (!movem(e).includes(id)) throw new Recusa("Agora é a outra equipe.");
      e.chutes[id] = Math.round(lerNumero(a, 0, 100));
      if (movem(e).every((i) => i in e.chutes)) revelar(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "dica") revelar(e, agora);
    else if (e.fase === "mover") revelar(e, agora);
    else if (e.rodada + 1 >= RODADAS) acabar(e);
    else { e.rodada++; abrirRodada(e, s.int(3, 97), agora); }
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Sua equipe venceu!" : "Fim de jogo", blocos: [{ t: "texto", v: e.texto }] };
    const g = guia(e), meu = e.times[0].includes(id) ? 0 : 1;
    const nomes        = { t: "texto", v: `${escala(e).esquerda} até ${escala(e).direita}`, tom: "grande" };
    if (e.fase === "revelar") return { titulo: FRASES[e.ganhou], prazo: e.prazo, blocos: [{ t: "texto", v: `${TIMES[vez(e)]} fez ${e.ganhou}. Você é do ${TIMES[meu]}.` }] };
    if (e.fase === "dica") {
      if (id === g) return { titulo: "Você é o guia", prazo: e.prazo, som: "tique:" + e.rodada, blocos: [
        nomes,
        { t: "segredo", titulo: "Segure para ver", v: segredoDe(e), ajuda: `0 é ${escala(e).esquerda}. 100 é ${escala(e).direita}.` },
        ...(e.juntos ? [{ t: "texto", v: "Fale uma dica curta, sem números." }         , FALEI] : []),
        { t: "entrada", id: "dica", dica: e.juntos ? "Ou escreva aqui" : "Uma dica curta", max: 30, botao: "Dar a dica" }] };
      return { titulo: `${nomeDe(e.js, g)} é o guia`, prazo: e.prazo, blocos: [nomes, { t: "texto", v: meu === vez(e) ? "Espere a dica da sua equipe." : "Vez da outra equipe. Só escute." }] };
    }
    if (movem(e).includes(id)) return { titulo: "Movam o ponteiro", prazo: e.prazo, blocos: [
      { t: "texto", v: e.falada ? aDica(e) : `Dica: ${e.dica}`, tom: "grande" },
      regua(e, { id: "mover", valor: e.chutes[id] ?? 50, botao: id in e.chutes ? "Mudar" : "É aqui" }),
      { t: "texto", v: "Conversem antes. Vale a média da equipe.", tom: "fraco" }] };
    return { titulo: id === g ? "Sem dar pistas!" : "Só assista", prazo: e.prazo, blocos: [{ t: "texto", v: e.falada ? aDica(e) : `Dica: ${e.dica}`, tom: "grande" }, nomes] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "Fim do Termômetro", som: "aplauso", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placarTimes(e)] };
    const g = guia(e);
    if (e.fase === "dica") return { titulo: `${TIMES[vez(e)]}: ${nomeDe(e.js, g)}`, prazo: e.prazo, blocos: [
      { t: "texto", v: `${escala(e).esquerda} até ${escala(e).direita}`, tom: "grande" },
      { t: "texto", v: `Rodada ${e.rodada + 1} de ${RODADAS}. O guia pensa na dica.` },
      placarTimes(e)] };
    if (e.fase === "mover") return { titulo: "Onde fica?", prazo: e.prazo, blocos: [{ t: "texto", v: aDica(e), tom: "grande" }, regua(e), placarTimes(e)] };
    return { titulo: FRASES[e.ganhou], som: (e.ganhou >= 2 ? "aplauso:" : "errado:") + e.rodada, fundo: e.ganhou >= 3 ? "festa" : undefined, prazo: e.prazo, blocos: [
      { t: "texto", v: e.falada ? `O ponto era ${e.alvo}` : e.dica ? `${e.dica}: o ponto era ${e.alvo}` : `Ficou sem dica. O ponto era ${e.alvo}.`, tom: "grande" },
      regua(e, { alvo: e.alvo }),
      { t: "texto", v: `${TIMES[vez(e)]} ganhou ${e.ganhou}.` },
      placarTimes(e)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  faltam: (e) => (e.fase === "dica" ? [guia(e)] : e.fase === "mover" ? movem(e).filter((i) => !(i in e.chutes)) : []),
  placar: (e) => pontosDosTimes(e.pontos),
  segredos: (e) => (e.fase === "dica" || e.fase === "mover" ? [{ texto: segredoDe(e), podem: e.fase === "dica" ? [guia(e)] : [] }] : []),
};
