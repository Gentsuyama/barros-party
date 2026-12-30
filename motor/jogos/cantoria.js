// 29. Cantoria: aparece uma palavra; a equipe que lembrar de uma música aperta o botão e canta.
import { Recusa,                                                  } from "./contrato.js?v=4ee0696329";
import { MOTES } from "./conteudo/cantoria.js?v=4ee0696329";
import { daIdade, DOIS_TIMES, lerEscolha, nomeDe, placarDosTimes, repartir, seg, timeEm, pontosDosTimes } from "./util.js?v=4ee0696329";

               
                                                                                                       
                                                                                 
                                                                                                                  
  

const RODADAS = 12;
const TIMES = DOIS_TIMES.map((t) => t.nome);
const meuTime = (e        , id        ) => (e.times[0].includes(id) ? 0 : 1);
const juizes = (e        ) => e.times[1 - e.cantando];
const placarTimes = (e        ) => placarDosTimes(e.pontos);
const palavraBloco = (e        )        => ({ t: "texto", v: e.palavras[e.rodada].toUpperCase(), tom: "grande" });

function fechar(e        , valeu         , aviso        , agora        ) {
  e.valeu = valeu; e.aviso = aviso;
  if (valeu) e.pontos[e.cantando]++;
  e.fase = "resultado"; e.prazo = agora + seg(6);
}
function julgar(e        , agora        ) {
  const v = Object.values(e.votos);
  const nao = v.filter((x) => x === "nao").length;
  const valeu = nao <= v.length - nao; // empate ou silêncio: vale
  fechar(e, valeu, valeu ? `Valeu! Ponto do ${TIMES[e.cantando]}.` : "Contestado! Sem ponto desta vez.", agora);
}
function proxima(e        , agora        ) {
  if (e.rodada + 1 < RODADAS) {
    e.rodada++; e.fase = "lembrar"; e.prazo = agora + seg(30); e.cantando = -1; e.quem = ""; e.votos = {};
    return;
  }
  e.fase = "fim";
  const [a, b] = e.pontos;
  if (a === b) { e.vencedores = []; e.texto = `Empate em ${a} a ${b}! A casa inteira é afinada.`; return; }
  const v = a > b ? 0 : 1;
  e.vencedores = [...e.times[v]];
  e.texto = `${TIMES[v]} venceu a Cantoria com ${Math.max(a, b)} músicas aceitas contra ${Math.min(a, b)}!`;
}

export const jogo                 = {
  numero: 29,
  times: () => DOIS_TIMES,
  minPorTime: 2,
  timeDe: (e, id) => timeEm(e.times, id),
  iniciar(js, op, s, agora) {
    return {
      js, times: repartir(js, 2, s, 2),
      palavras: s.varios(daIdade(MOTES, op.idade), RODADAS).map((m) => m.palavra), rodada: 0, cantando: -1, quem: "",
      votos: {}, pontos: [0, 0], aviso: "", valeu: false, fase: "lembrar", prazo: agora + seg(30), vencedores: [], texto: "",
    };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "lembrar" && a.tipo === "lembrei") {
      e.cantando = meuTime(e, id); e.quem = id; e.fase = "cantar"; e.prazo = agora + seg(30);
    } else if (e.fase === "cantar" && a.tipo === "cantei") {
      if (meuTime(e, id) !== e.cantando) throw new Recusa("É a outra equipe que canta.");
      e.fase = "julgar"; e.prazo = agora + seg(15); e.votos = {};
    } else if (e.fase === "julgar" && a.tipo === "voto") {
      if (!juizes(e).includes(id)) throw new Recusa("Quem julga é a outra equipe.");
      e.votos[id] = lerEscolha(a, ["sim", "nao"]);
      if (juizes(e).every((i) => i in e.votos)) julgar(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "lembrar") fechar(e, false, "Ninguém lembrou. Próxima palavra!", agora);
    else if (e.fase === "cantar") { e.fase = "julgar"; e.prazo = agora + seg(15); e.votos = {}; }
    else if (e.fase === "julgar") julgar(e, agora);
    else proxima(e, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Sua equipe venceu!" : "Fim de jogo", blocos: [{ t: "texto", v: e.texto }] };
    const meu = meuTime(e, id);
    if (e.fase === "lembrar") return { titulo: `Você é do ${TIMES[meu]}`, prazo: e.prazo, blocos: [
      palavraBloco(e),
      { t: "botao", id: "lembrei", rotulo: "LEMBREI!", cor: DOIS_TIMES[meu].cor }] };
    if (e.fase === "cantar") {
      if (meu === e.cantando) return { titulo: "Cantem!", prazo: e.prazo, blocos: [palavraBloco(e), { t: "texto", v: "Cantem um trecho com essa palavra." }, { t: "botao", id: "cantei", rotulo: "Já cantamos" }] };
      return { titulo: "Escute bem", prazo: e.prazo, blocos: [{ t: "emoji", v: "👂" }, { t: "texto", v: `O ${TIMES[e.cantando]} vai cantar.` }] };
    }
    if (e.fase === "julgar") {
      if (meu !== e.cantando) return { titulo: "Valeu?", prazo: e.prazo, blocos: [
        palavraBloco(e),
        { t: "escolha", id: "voto", marcada: e.votos[id], colunas: 2, opcoes: [{ v: "sim", rotulo: "Valeu", emoji: "👏", cor: "#5ed3b8" }, { v: "nao", rotulo: "Não valeu", emoji: "🙅", cor: "#ff6b5e" }] }] };
      return { titulo: "Cruzem os dedos", prazo: e.prazo, blocos: [{ t: "emoji", v: "🤞" }, { t: "texto", v: "A outra equipe está julgando." }] };
    }
    return { titulo: e.valeu ? "Ponto!" : "Sem ponto", prazo: e.prazo, blocos: [{ t: "texto", v: e.aviso }] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "Fim da Cantoria", som: "aplauso", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placarTimes(e)] };
    if (e.fase === "lembrar") return { titulo: `Palavra ${e.rodada + 1} de ${RODADAS}`, prazo: e.prazo, som: "tique:" + e.rodada, blocos: [
      { t: "emoji", v: "🎤" }, palavraBloco(e), { t: "texto", v: "Lembrou de uma música? Aperte!" }, placarTimes(e)] };
    if (e.fase === "cantar") return { titulo: `${TIMES[e.cantando]} canta!`, prazo: e.prazo, som: "certo:" + e.rodada, fundo: "festa", blocos: [
      palavraBloco(e), { t: "texto", v: `${nomeDe(e.js, e.quem)} lembrou primeiro.` }, placarTimes(e)] };
    if (e.fase === "julgar") return { titulo: "Valeu ou não?", prazo: e.prazo, blocos: [palavraBloco(e), { t: "texto", v: `${TIMES[1 - e.cantando]} decide no celular.` }, placarTimes(e)] };
    return { titulo: e.valeu ? "Ponto!" : "Sem ponto", prazo: e.prazo, som: (e.valeu ? "aplauso:" : "errado:") + e.rodada, blocos: [{ t: "texto", v: e.aviso, tom: "grande" }, placarTimes(e)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  faltam: (e) => (e.fase === "cantar" ? [e.quem] : e.fase === "julgar" ? juizes(e).filter((i) => !(i in e.votos)) : []),
  placar: (e) => pontosDosTimes(e.pontos),
  segredos: () => [],
};
