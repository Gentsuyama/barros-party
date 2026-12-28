// 11. Mímica na Testa: duas equipes; o celular na testa mostra a palavra para os outros, que fazem mímica.
import { Recusa,                                      } from "./contrato.js?v=e68027fb61";
import { MIMICAS } from "./conteudo/mimica-na-testa.js?v=e68027fb61";
import { daIdade, DOIS_TIMES, nomeDe, placarDosTimes, repartir, seg, timeEm, pontosDosTimes } from "./util.js?v=e68027fb61";

                                        
               
                                                                                                
                                                                                                    
                                                          
  

const TURNOS = 6;
const PALAVRAS = 8; // sem tempo, cada vez vale este tanto de palavras
const TIMES = DOIS_TIMES.map((t) => t.nome);

const timeDaVez = (e        ) => e.turno % 2;
function dono(e        ) {
  const t = e.times[timeDaVez(e)];
  return t[Math.floor(e.turno / 2) % t.length];
}
const palavra = (e        ) => e.baralho[e.n % e.baralho.length];
const ACABOU = (e        ) => (e.semTempo ? "Acabaram as palavras!" : "Tempo!");
const placarTimes = (e        ) => placarDosTimes(e.pontos);

function comecar(e        , agora        ) { e.fase = "jogando"; e.prazo = agora + seg(60); e.ultima = agora; e.feitas = []; }
function fecharTurno(e        , agora        ) {
  e.n++; // a palavra que ficou na testa não volta
  e.fase = "resumo"; e.prazo = agora + seg(8);
}
function proximo(e        , agora        ) {
  if (e.turno + 1 < TURNOS) { e.turno++; e.fase = "preparar"; e.prazo = agora + seg(20); return; }
  e.fase = "fim";
  const [a, b] = e.pontos;
  if (a === b) { e.vencedores = []; e.texto = `Empate em ${a} a ${b}! As duas equipes mandaram muito bem na mímica.`; return; }
  const v = a > b ? 0 : 1;
  e.vencedores = [...e.times[v]];
  e.texto = `${TIMES[v]} venceu por ${Math.max(a, b)} a ${Math.min(a, b)} acertos!`;
}

export const jogo                 = {
  numero: 11,
  times: () => DOIS_TIMES,
  timeDe: (e, id) => timeEm(e.times, id),
  iniciar(js, op, s, agora) {
    return {
      js, times: repartir(js, 2, s),
      baralho: s.embaralhar(daIdade(MIMICAS, op.idade)).map((m) => m.palavra.toUpperCase()),
      turno: 0, n: 0, ultima: 0, fase: "preparar", prazo: agora + seg(20), pontos: [0, 0], feitas: [], vencedores: [], texto: "", semTempo: op.semTempo,
    };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "preparar" && a.tipo === "comecar") {
      if (id !== dono(e)) throw new Recusa("Só quem vai com o celular na testa.");
      comecar(e, agora);
    } else if (e.fase === "jogando" && (a.tipo === "acertou" || a.tipo === "passar")) {
      if (id !== dono(e)) throw new Recusa("Só o celular na testa marca.");
      if (a.v !== e.n) throw new Recusa("Essa palavra já passou.");
      if (!e.semTempo && agora - e.ultima < 700) throw new Recusa("Calma, uma de cada vez.");
      const ok = a.tipo === "acertou";
      e.feitas.push({ p: palavra(e), ok });
      if (ok) e.pontos[timeDaVez(e)]++;
      e.n++; e.ultima = agora;
      if (e.semTempo && e.feitas.length >= PALAVRAS) { fecharTurno(e, agora); e.n--; } // a última já foi: nenhuma ficou na testa
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "preparar") comecar(e, agora);
    else if (e.fase === "jogando") fecharTurno(e, agora);
    else proximo(e, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Sua equipe venceu!" : "Fim de jogo", blocos: [{ t: "texto", v: e.texto }] };
    const d = dono(e), meu = e.times[0].includes(id) ? 0 : 1, vez = timeDaVez(e);
    if (e.fase === "resumo") {
      return { titulo: ACABOU(e), prazo: e.prazo, som: "fim", blocos: [{ t: "texto", v: `Você é do ${TIMES[meu]}.` }, placarTimes(e)] };
    }
    if (id === d) {
      const dados = { modo: e.fase, palavra: e.fase === "jogando" ? palavra(e) : "", n: e.n, acertos: e.feitas.filter((c) => c.ok).length };
      return {
        titulo: e.fase === "preparar" ? "Sua vez!" : undefined, prazo: e.prazo,
        som: e.fase === "preparar" ? "tique:" + e.turno : undefined,
        blocos: [{ t: "especial", nome: "mimica", dados }],
      };
    }
    const sozinho = e.times[vez].length === 1;
    const mimica = meu === vez || sozinho;
    return {
      titulo: mimica ? "Faça mímica!" : "Só assista", prazo: e.prazo,
      blocos: [
        { t: "emoji", v: mimica ? "🤸" : "👀" },
        { t: "texto", v: mimica ? `Olhe o celular na testa de ${nomeDe(e.js, d)}. Imite sem falar!` : `Vez do ${TIMES[vez]}. Não entregue a palavra!`, tom: "grande" },
      ],
    };
  },
  visaoDoPalco(e) {
    if (e.fase === "fim") return { titulo: "Fim da mímica", som: "aplauso", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placarTimes(e)] };
    const vez = timeDaVez(e), d = dono(e);
    if (e.fase === "preparar") return { titulo: TIMES[vez], prazo: e.prazo, blocos: [
      { t: "jogadores", itens: [{ id: d, destaque: true }] },
      { t: "texto", v: `${nomeDe(e.js, d)}, celular na testa!`, tom: "grande" },
      placarTimes(e)] };
    if (e.fase === "jogando") return { titulo: TIMES[vez], prazo: e.prazo, som: e.feitas.length ? (e.feitas.at(-1) .ok ? "certo:" : "tique:") + e.n : undefined, blocos: [
      { t: "emoji", v: "🙆" },
      { t: "texto", v: `Acertos: ${e.feitas.filter((c) => c.ok).length}${e.semTempo ? `. Palavra ${Math.min(PALAVRAS, e.feitas.length + 1)} de ${PALAVRAS}` : ""}`, tom: "grande" },
      placarTimes(e)] };
    return { titulo: ACABOU(e), prazo: e.prazo, som: "fim", blocos: [
      { t: "lista", itens: e.feitas.length ? e.feitas.slice(-10).map((c) => ({ texto: c.p, extra: c.ok ? "acertou" : "passou", tom: c.ok ? "bom"          : "fraco"          })) : [{ texto: "Nenhuma palavra desta vez." }] },
      placarTimes(e)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  faltam: (e) => (e.fase === "jogando" ? [dono(e)] : []),
  placar: (e) => pontosDosTimes(e.pontos),
  segredos: (e) => (e.fase === "jogando" ? [{ texto: palavra(e), podem: [dono(e)] }] : []),
  bot(e, id, s) {
    if (e.fase === "fim" || id !== dono(e)) return null;
    if (e.fase === "preparar") return { tipo: "comecar" };
    if (e.fase === "jogando") return { tipo: s.real() < 0.7 ? "acertou" : "passar", v: e.n };
    return null;
  },
};
