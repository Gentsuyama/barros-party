// 15. Goleiro: um defende com o corpo na tela grande, os outros chutam pelo celular. Troca a cada 5 chutes.
import { PALCO, Recusa } from "./contrato.js?v=33adc944dd";
import { abrirTurno, acabarPorPontos, calibrar, fabricar, mudar,           } from "./camera.js?v=33adc944dd";
import { nomeDe } from "./util.js?v=33adc944dd";

                                                                                                
                                                                                                                                                                                                     

const CHUTES = 5;
const MIRA = 9;            // segundos para chutar; depois a bola vai sozinha, para todo goleiro receber 5
export const RAIO = 45;    // distância do corpo à bola, em centésimos de tronco, que ainda defende
const VOLTAS = [0, 0, 4, 3, 2, 2, 2];

function novoGoleiro(e        , agora        ) {
  abrirTurno(e.cam, [e.goleiros[e.vez]]);
  e.chute = 0; e.bola = null; e.defendeu = null;
  calibrar(e, agora);
}
function mirar(e        , agora        ) {
  e.chute++; e.total++; e.bola = null; e.defendeu = null;
  // Fila que gira sempre, pulando só quem está no gol: todos chutam quase o mesmo tanto.
  do e.quem = (e.quem + 1) % e.batedores.length; while (e.batedores[e.quem] === e.goleiros[e.vez]);
  mudar(e, "mira", MIRA, agora);
}
function voar(e        , x        , y        , forca        , sozinha         , agora        ) {
  const voo = Math.round(1900 - forca * 9); // de 1 a 1,9 s, mais o tempo de a rede levar a notícia
  e.bola = { x: Math.round(Math.min(97, Math.max(3, x))), y: Math.round(Math.min(94, Math.max(4, y))), saiu: agora, chega: agora + voo, de: e.batedores[e.quem], sozinha };
  mudar(e, "voo", voo / 1000 + 1.5, agora);
}
function julgar(e        , defendeu         , agora        ) {
  e.defendeu = defendeu;
  if (defendeu) e.pontos[e.goleiros[e.vez]]++;
  else if (!e.bola .sozinha) e.gols[e.bola .de] = (e.gols[e.bola .de] ?? 0) + 1;
  mudar(e, "nota", 2.5, agora);
}

export const jogo = fabricar        ({
  numero: 15, cena: "goleiro", detector: "corpo", soPalco: true,
  novo(js, _op, s) {
    const ids = s.embaralhar(js.map((j) => j.id));
    const voltas = VOLTAS[js.length] ?? 1;
    return { goleiros: Array.from({ length: voltas }, () => ids).flat(), vez: 0, chute: 0, total: 0, batedores: ids, quem: 0, bola: null, defendeu: null, gols: {} };
  },
  abrir: (e, agora) => novoGoleiro(e, agora),
  comecar: (e, agora) => mirar(e, agora),
  agir(e, id, a, agora, s) {
    if (a.tipo === "chute") {
      if (e.fase !== "mira" || id !== e.batedores[e.quem]) throw new Recusa("Agora não é o seu chute.");
      const v = a.v                                  ;
      const bom = (x         )              => typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= 100;
      if (typeof v !== "object" || v === null || !bom(v.x) || !bom(v.y) || !bom(v.f)) throw new Recusa("Chute inválido.");
      // Chute muito forte sai menos certeiro.
      const erro = Math.max(0, v.f - 60) / 4;
      voar(e, v.x + (s.real() * 2 - 1) * erro, v.y + (s.real() * 2 - 1) * erro, v.f, false, agora);
      return true;
    }
    if (a.tipo === "defesa") {
      if (id !== PALCO) throw new Recusa("Quem lê é a câmera.");
      const v = a.v                                       ;
      if (typeof v !== "object" || v === null || !Number.isInteger(v.n)) throw new Recusa("Leitura inválida.");
      if (e.fase !== "voo" || v.n !== e.total) return true; // chegou depois do prazo: esse chute já foi julgado
      if (!Number.isInteger(v.d) || (v.d          ) < 0 || (v.d          ) > 9999) throw new Recusa("Leitura inválida.");
      if (agora < e.bola .chega - 150) throw new Recusa("A bola ainda não chegou.");
      julgar(e, (v.d          ) <= RAIO, agora);
      return true;
    }
    return false;
  },
  passar(e, agora, s) {
    if (e.fase === "mira") return voar(e, s.int(10, 90), s.int(15, 85), s.int(10, 50), true, agora);
    if (e.fase === "voo") return julgar(e, false, agora); // a câmera não disse nada: foi gol
    if (e.chute < CHUTES) return mirar(e, agora);
    if (++e.vez < e.goleiros.length) return novoGoleiro(e, agora);
    const artilheiro = Object.keys(e.gols).sort((a, b) => e.gols[b] - e.gols[a])[0];
    acabarPorPontos(e, "defesas", artilheiro ? `Mais gols: ${nomeDe(e.js, artilheiro)}, com ${e.gols[artilheiro]}.` : "");
  },
  para: (e) => e.fase === "mira", // quem chuta mira com calma
  faltam: (e) => (e.fase === "mira" ? [e.batedores[e.quem]] : null),
  titulo: (e) => (e.fase === "mira" ? `${nomeDe(e.js, e.batedores[e.quem])} vai chutar...` : e.fase === "voo" ? "Defende!" : e.defendeu ? "DEFENDEU!" : "GOOOL!"),
  som: (e) => (e.fase === "nota" ? (e.defendeu ? `aplauso:${e.total}` : `errado:${e.total}`) : e.fase === "voo" ? `tambor:${e.total}` : undefined),
  dados: (e) => ({ bola: e.bola, chute: e.chute, chutes: CHUTES, n: e.total, defendeu: e.defendeu, batedor: e.batedores[e.quem], raio: RAIO }),
  celular(e, id) {
    if (e.fase === "mira" && id === e.batedores[e.quem]) return { titulo: "Chute!", prazo: e.prazo, som: `tique:${e.total}`, blocos: [{ t: "especial", nome: "chute", dados: { n: e.total, goleiro: e.goleiros[e.vez] } }] };
    if (e.fase === "nota" && e.bola?.de === id) return { titulo: e.defendeu ? "O goleiro pegou!" : e.bola.sozinha ? "A bola foi sozinha" : "Gol seu!", blocos: [{ t: "emoji", v: e.defendeu ? "🧤" : "⚽" }] };
    return null;
  },
  bot(e, id, s, agora) {
    if (id === PALCO) return e.fase === "voo" && agora >= e.bola .chega ? { tipo: "defesa", v: { n: e.total, d: s.int(0, 110) } } : null;
    return e.fase === "mira" && id === e.batedores[e.quem] ? { tipo: "chute", v: { x: s.int(0, 100), y: s.int(0, 100), f: s.int(0, 100) } } : null;
  },
});
