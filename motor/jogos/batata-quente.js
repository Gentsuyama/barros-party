// 36. Batata Quente: um celular só passa de mão em mão. Quem estiver com ele no apito perde uma vida.
import { Recusa,                                                  } from "./contrato.js?v=2917761bb5";
import { DESAFIOS } from "./conteudo/batata-quente.js?v=2917761bb5";
import { daIdade, lerEscolha, nomeDe, seg } from "./util.js?v=2917761bb5";

               
                                                                                                          
                                                                                                                                                     
                                                                                                                                                                                       
  

/** O celular da batata: o da primeira pessoa sorteada, mesmo depois que ela sai. */
const aparelho = (e        ) => e.roda[0];
const vivos = (e        ) => e.roda.filter((i) => e.vidas[i] > 0);
function depois(e        , id        ) {
  const i = e.roda.indexOf(id);
  for (let k = 1; k <= e.roda.length; k++) {
    const x = e.roda[(i + k) % e.roda.length];
    if (e.vidas[x] > 0) return x;
  }
  return id;
}
const desafio = (e        ) => e.baralho[e.n % e.baralho.length];
const coracoes = (e        , id        ) => "❤️".repeat(e.vidas[id]) || "fora";
const lista = (e        , destaque         )        =>
  ({ t: "jogadores", itens: e.roda.map((i) => ({ id: i, nota: coracoes(e, i), apagado: !e.vidas[i], destaque: i === destaque })) });

function comecar(e        , apito        , agora        ) {
  e.fase = "batata"; e.apito = agora + apito; e.prazo = e.apito; e.passouEm = agora;
}
function queimar(e        , motivo                  , agora        ) {
  e.queimado = e.com; e.motivo = motivo; e.vidas[e.com]--;
  e.acertaram = Object.keys(e.palpites).filter((i) => e.palpites[i] === e.com);
  e.fase = "queimou"; e.prazo = agora + seg(7); e.n++;
}
function seguir(e        , agora        ) {
  const resta = vivos(e);
  if (resta.length > 1) {
    e.com = e.vidas[e.queimado] > 0 ? e.queimado : depois(e, e.queimado);
    e.palpites = {}; e.fase = "preparar"; e.prazo = agora + seg(10);
    return;
  }
  e.fase = "fim"; e.vencedores = resta;
  e.texto = `${nomeDe(e.js, resta[0])} sobrou sem se queimar e venceu a Batata Quente!`;
}

export const jogo                 = {
  numero: 36,
  iniciar(js, op, s, agora) {
    const roda = s.embaralhar(js.map((j) => j.id));
    return {
      js, roda, vidas: Object.fromEntries(roda.map((i) => [i, js.length <= 6 ? 2 : 1])), com: roda[0], n: 0,
      baralho: s.embaralhar(daIdade(DESAFIOS, op.idade)).map((d) => d.texto), apito: 0, passouEm: 0, queimado: "", motivo: "apito",
      palpites: {}, acertaram: [], fase: "preparar", prazo: agora + seg(25), vencedores: [], texto: "", semTempo: op.semTempo,
    };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (a.tipo === "palpite" && (e.fase === "batata" || e.fase === "preparar")) {
      if (e.vidas[id] > 0 || id === aparelho(e)) throw new Recusa("Palpite é para quem já saiu.");
      e.palpites[id] = lerEscolha(a, vivos(e));
      return;
    }
    if (id !== aparelho(e)) throw new Recusa("Só o celular da batata.");
    if (e.fase === "preparar" && a.tipo === "comecar") comecar(e, s.int(15, 40) * 1000, agora);
    else if (e.fase === "batata" && (a.tipo === "passei" || a.tipo === "chacoalhou" || (a.tipo === "errou" && e.semTempo))) {
      if (a.v !== e.n) throw new Recusa("Essa vez já passou.");
      if (!e.semTempo && agora - e.passouEm < 1500) throw new Recusa("Calma, faça o desafio.");
      if (a.tipo !== "passei") queimar(e, a.tipo                    , agora);
      else { e.com = depois(e, e.com); e.n++; e.passouEm = agora; }
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "preparar") comecar(e, s.int(15, 40) * 1000, agora);
    else if (e.fase === "batata") queimar(e, e.semTempo ? "errou" : "apito", agora);
    else seguir(e, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Fim da batata", blocos: [{ t: "texto", v: e.texto }] };
    if (id === aparelho(e) && e.fase !== "queimou") {
      const dados = { fase: e.fase, com: nomeDe(e.js, e.com), proximo: nomeDe(e.js, depois(e, e.com)), desafio: e.fase === "batata" ? desafio(e) : "", n: e.n, semTempo: e.semTempo };
      // Sem prazo: a hora do apito é segredo.
      return { som: e.fase === "batata" ? "tique:" + e.n : undefined, blocos: [{ t: "especial", nome: "batata", dados }] };
    }
    if (e.fase === "queimou") return { titulo: id === e.queimado ? "Queimou você!" : "Queimou!", prazo: e.prazo, som: "susto:" + e.n, blocos: [
      { t: "emoji", v: "🔥" },
      { t: "texto", v: `${nomeDe(e.js, e.queimado)} perdeu uma vida.`, tom: "grande" },
      { t: "texto", v: e.acertaram.includes(id) ? "Seu palpite acertou!" : `Suas vidas: ${coracoes(e, id)}` }] };
    if (e.vidas[id] > 0) return { titulo: "Olho na batata", blocos: [
      { t: "emoji", v: "🥔" },
      { t: "texto", v: `O celular da batata é o de ${nomeDe(e.js, aparelho(e))}.` },
      { t: "texto", v: `Suas vidas: ${coracoes(e, id)}` }] };
    return { titulo: "Quem vai queimar?", blocos: [
      { t: "escolha", id: "palpite", marcada: e.palpites[id], colunas: 2, opcoes: vivos(e).map((i) => ({ v: i, rotulo: nomeDe(e.js, i), jogador: i })) }] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "Fim da batata", som: "aplauso", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, lista(e, e.vencedores[0])] };
    if (e.fase === "preparar") return { titulo: "Façam uma roda", blocos: [
      { t: "emoji", v: "🥔" },
      { t: "texto", v: `Celular de ${nomeDe(e.js, aparelho(e))}. Começa com ${nomeDe(e.js, e.com)}.`, tom: "grande" },
      lista(e, e.com)] };
    if (e.fase === "batata") return { titulo: `Com ${nomeDe(e.js, e.com)}`, som: "tique:" + e.n, fundo: "perigo", blocos: [
      { t: "texto", v: desafio(e), tom: "grande" }, { t: "texto", v: `Depois: ${nomeDe(e.js, depois(e, e.com))}` }, lista(e, e.com)] };
    return { titulo: e.motivo === "errou" ? "Queimou!" : "PIIIII! Queimou!", prazo: e.prazo, som: "fim:" + e.n, fundo: "perigo", blocos: [
      { t: "emoji", v: "🔥" },
      { t: "texto", v: e.motivo === "apito" ? `O apito pegou ${nomeDe(e.js, e.queimado)}!` : e.motivo === "errou" ? `${nomeDe(e.js, e.queimado)} não conseguiu!` : `${nomeDe(e.js, e.queimado)} chacoalhou demais!`, tom: "grande" },
      lista(e, e.queimado)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  espera: (e) => (e.fase === "batata" && !e.semTempo ? null : e.prazo), // com tempo, a hora do apito é segredo
  faltam: (e) => (e.fase === "batata" ? [e.com] : []),
  segredos: () => [],
  bot(e, id, s) {
    if (id !== aparelho(e)) return null;
    if (e.fase === "preparar") return { tipo: "comecar" };
    if (e.fase === "batata") return { tipo: s.real() < 0.03 ? "chacoalhou" : e.semTempo && s.real() < 0.1 ? "errou" : "passei", v: e.n };
    return null;
  },
};
