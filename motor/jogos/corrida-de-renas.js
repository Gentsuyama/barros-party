// 40. Corrida de Renas: corra parado para puxar o trenó e levante os braços para saltar. Três trechos com descanso.
import { acabar, encerrarGrupo, fabricar, limite, mudar,                           } from "./camera.js";
import { nomeDe } from "./util.js";

                                                                                                                                
                                                                                                                         

const DURA = 55;
const TRECHOS = [3, 2], CHEGADA = [1000, 660]; // por número de grupos; de 3 em diante, 1 trecho e 330
const PASSO = 11;        // quanto anda por segundo quem corre no máximo
const VALE = 900;        // ms que uma leitura de velocidade continua valendo
const PULO = 1300;       // ms em que o salto protege (já com a demora da rede)
const TOMBO = 1500;

function correr(e        , agora        ) {
  e.rodada++; e.relogio = agora + 3000; // 3, 2, 1
  mudar(e, "corrida", limite(e, DURA + 3), agora);
}
function fim(e        ) {
  const topo = Math.max(...e.js.map((j) => e.renas[j.id].pos));
  const longe = topo > 0 ? e.js.filter((j) => e.renas[j.id].pos === topo) : [];
  // Grupos correm em horas diferentes: entre os que foram igualmente longe, vale o tempo.
  const rapido = Math.min(...longe.map((j) => e.renas[j.id].ms));
  const v = longe.filter((j) => e.renas[j.id].ms === rapido).map((j) => j.id);
  for (const j of e.js) e.pontos[j.id] = Math.round((100 * e.renas[j.id].pos) / e.chegada);
  const nomes = v.map((i) => nomeDe(e.js, i)).join(" e "), quedas = e.js.reduce((t, j) => t + e.renas[j.id].quedas, 0);
  acabar(e, v, !v.length ? "Os trenós nem saíram do lugar. As renas agradecem a folga!"
    : `${nomes} ${topo >= e.chegada ? (v.length > 1 ? "chegaram juntos!" : "chegou primeiro!") : (v.length > 1 ? "foram" : "foi") + ` mais longe: ${Math.round((100 * topo) / e.chegada)}% do caminho.`} ${quedas ? `Tropeços na neve: ${quedas}.` : "Ninguém tropeçou!"}`);
}

const regras                    = {
  numero: 40, cena: "renas", detector: "corpo", senta: true, medida: { n: 2, max: 100 }, porVez: 4,
  novo(js, _op, s, grupos) {
    const tocos           = [], chegada = CHEGADA[grupos - 1] ?? 330;
    for (let p = 70; p < chegada - 40; p += s.int(58, 88)) tocos.push(p);
    return { tocos, relogio: 0, chegada, trechos: TRECHOS[grupos - 1] ?? 1, renas: Object.fromEntries(js.map((j) => [j.id, { pos: 0, vel: 0, lida: 0, pulo: 0, tombo: 0, passou: 0, quedas: 0, ms: 0 }])) };
  },
  comecar(e, agora) { e.rodada = 0; correr(e, agora); },
  receber(e, m, agora) {
    if (e.fase !== "corrida" || agora < e.de + 3000) return;
    for (const { id, n: [vel, pulo] } of m) {
      const r = e.renas[id];
      r.vel = vel; r.lida = agora;
      if (pulo) r.pulo = agora;
    }
  },
  andar(e, agora) {
    if (e.fase !== "corrida") return;
    const dt = Math.min(1000, agora - e.relogio) / 1000;
    if (dt <= 0) return;
    e.relogio = agora;
    let chegou = false;
    for (const id of e.cam.lugares) {
      const r = e.renas[id];
      r.ms += Math.round(dt * 1000);
      if (agora < r.tombo || agora - r.lida > VALE) continue;
      let vai = Math.min(e.chegada, r.pos + (r.vel / 100) * PASSO * dt);
      const toco = e.tocos[r.passou];
      if (toco !== undefined && vai >= toco) {
        r.passou++;
        if (agora - r.pulo > PULO) { vai = toco; r.tombo = agora + TOMBO; r.quedas++; }
      }
      r.pos = vai;
      if (vai >= e.chegada) chegou = true;
    }
    if (chegou) mudar(e, "chegada", 5, agora);
    // Sem tempo, o trecho acaba quando a primeira rena faz a parte dele no caminho; o último vai até a chegada.
    else if (e.op.semTempo && e.rodada < e.trechos && e.cam.lugares.some((id) => e.renas[id].pos >= (e.chegada * e.rodada) / e.trechos)) mudar(e, "descanso", 15, agora);
  },
  passar(e, agora) {
    if (e.fase === "corrida" && e.rodada < e.trechos) return mudar(e, "descanso", 15, agora);
    if (e.fase === "descanso") return correr(e, agora);
    encerrarGrupo(e, regras, agora);
  },
  para: (e) => e.fase === "descanso",
  placar: () => undefined, // a posição na pista já é o placar
  final: fim,
  titulo: (e) => (e.fase === "corrida" ? `Corra! Trecho ${e.rodada} de ${e.trechos}` : e.fase === "descanso" ? "Descanse as renas" : "Chegou!"),
  som: (e) => (e.fase === "chegada" ? "aplauso" : e.fase === "corrida" ? `tambor:${e.rodada}` : `certo:${e.rodada}`),
  fundo: (e) => (e.fase === "chegada" ? "festa" : "noite"),
  dados: (e) => ({ renas: e.renas, tocos: e.tocos, chegada: e.chegada, passo: PASSO, total: e.trechos }),
  bot: (e, _id, s) => (e.fase === "corrida" ? { tipo: "medida", v: (e.cam.modo === "palco" ? e.cam.lugares : [0]).map((_, i) => [i, s.int(30, 100), s.int(0, 1)]) } : null),
};
export const jogo = fabricar(regras);
