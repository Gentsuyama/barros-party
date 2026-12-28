// 64. Defenda o Bolo: todos juntos contra ondas de monstrinhos de massinha que querem comer o bolo. Em 3D, cada um no próprio aparelho.
// A partida mora em web/especiais/defesa/mundo.js. Aqui ficam as escolhas da sala, a conferência do que chega e o que cada tela recebe.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=76cacd76d3";
import { explicar, lista } from "./util.js?v=76cacd76d3";
import { NIVEIS, SINAIS, SOPRO, TIQUE } from "../../especiais/defesa/dados.js?v=76cacd76d3";
import { MAPAS } from "../../especiais/defesa/mapas.js?v=76cacd76d3";
import { comecarOnda, comprarArma, criar, EV, faltaPronto, mexerObra, montarObra, passo, pronto, receber, trocarOficio, vida } from "../../especiais/defesa/mundo.js?v=76cacd76d3";
import { desempacota, empacota, recado } from "../../especiais/defesa/rede.js?v=76cacd76d3";
import { arrumar, pensar } from "../../especiais/defesa/robos.js?v=76cacd76d3";

                                                                                                              // mapa -1: sorteado; robos: até quantos na turma
                                                                 
                                                                        
                                                                                                                                                                                                                                                   

const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete"];
const PADRAO           = { mapa: -1, ondas: 10, nivel: 1, robos: 4 };
const roda =    (l              , v   )    => l[(l.indexOf(v) + 1) % l.length];

const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "mapa") p.mapa = p.mapa >= MAPAS.length - 1 ? -1 : p.mapa + 1;
    else if (a.tipo === "ondas") p.ondas = roda([10, 15, 20, 0]         , p.ondas);
    else if (a.tipo === "nivel") p.nivel = roda([0, 1, 2]         , p.nivel);
    else if (a.tipo === "robos") p.robos = roda([4, 6, 8, 0, 3]         , p.robos); else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "mapa", rotulo: p.mapa < 0 ? "🎲 Lugar sorteado" : `${MAPAS[p.mapa].emoji} ${MAPAS[p.mapa].nome}`, nota: p.mapa < 0 ? "Um dos seis, ao acaso." : MAPAS[p.mapa].diz + "." },
    { t: "botao", id: "ondas", rotulo: p.ondas ? `🌊 ${p.ondas} ondas` : "♾️ Sem fim", nota: p.ondas ? "Passou da última, a turma vence." : "Até onde a turma chega?" },
    { t: "botao", id: "nivel", rotulo: ["🐣 Fácil", "🙂 Normal", "🔥 Difícil"][p.nivel], nota: ["Menos monstrinhos e 2 bolos de reserva.", "1 bolo de reserva.", "Mais monstrinhos e nenhum bolo de reserva."][p.nivel] },
    { t: "botao", id: "robos", rotulo: p.robos ? `🤖 Ajudantes até ${p.robos}` : "🤖 Sem ajudantes", nota: p.robos ? `Robôs completam a turma até ${p.robos}.` : "Só gente. Dá para jogar sozinho." },
  ] }),
  papeis: () => [],
};

const quemE = (e        , id        ) => e.gente.findIndex((g) => g.id === id);
const acertarFora = (e        ) => { vida(e.w).fora = new Set(e.gente.flatMap((g, i) => (g.id && e.fora.includes(g.id) ? [i] : []))); };
function acabar(e        ) {
  const w = e.w, venceu = w.fase === 2 && !w.perdeu, destaques           = [], onde = MAPAS[e.mapa].nome, topo = (k        , f                                  ) => { const m = Math.max(...w.j.map((j     ) => j[k])); if (m > 0) destaques.push(f(lista(e.gente.filter((_, i) => w.j[i][k] === m).slice(0, 3).map((g) => g.nome)), m)); };
  topo("k", (n, v) => `🎯 Estourou mais monstrinhos: ${n}, ${v}`); topo("lv", (n, v) => `🤝 Levantou mais amigos: ${n}, ${v}`); topo("mo", (n, v) => `🧱 Montou mais: ${n}, ${v}`); if (w.chefes) destaques.push(`👑 Chefões vencidos: ${w.chefes}`);
  const passou = w.onda - 1, ondas = (n        ) => `${n} ${n === 1 ? "onda" : "ondas"}`;
  const texto = venceu ? `O bolo está salvo! A turma venceu as ${w.ondas} ondas em ${onde}.` : w.perdeu ? `Os monstrinhos comeram o bolo na onda ${w.onda}, em ${onde}. ${passou ? `A turma passou ${ondas(passou)}!` : "Na próxima, montem mais perto do bolo!"}` : `A turma parou na onda ${w.onda}, com o bolo salvo, em ${onde}!`;
  e.fim = { texto, destaques, vencedores: venceu || (!w.ondas && passou >= 10) ? e.js.map((j) => j.id) : [] }; e.fase = "fim";
}
const dados = (e        , i        ) => ({ fase: e.fase, eu: i, mapa: e.mapa, nivel: e.cfg.nivel, ondas: e.cfg.ondas, gente: e.gente, chefe: i >= 0 && e.gente[i].id === e.chefe, semTempo: e.semTempo });
const especial = (e        , i        ) => ({ t: "especial"         , nome: "defesa", dados: dados(e, i) });
const tabela = (e        ) => ({ t: "lista"         , itens: e.gente.map((g, i) => ({ g, j: e.w.j[i] })).sort((a, b) => b.j.k - a.j.k).map(({ g, j }) => ({ texto: g.nome + (g.id ? "" : " 🤖"), extra: `${j.k} 💥  ${j.lv} 🤝  ${j.mo} 🧱`, ...(g.id ? { jogador: g.id } : {}) })) });
function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: id ? "Veja como a turma foi." : "Vejam como a turma foi.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam a defesa por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  return e.w.fase === 0 ? { agora: "Monte a defesa e toque em Pronto.", porque: "A onda começa quando todos disserem que estão prontos." } : { agora: "Não deixe chegarem no bolo!", porque: "Se um amigo cair, fique perto dele para levantar." };
}
/** Os robôs montam e escolhem armas um pouco por vez. Com gente na sala, só gastam 4 em cada 10 moedas: o resto é de vocês. */
function ajudantes(e        , s         ) {
  const w = e.w; if (w.fase !== 0 || w.tk % 14) return; const robos = e.gente.flatMap((g, i) => (g.id && !e.fora.includes(g.id) ? [] : [i])); if (!robos.length) return;
  if (e.verba[0] !== w.onda * 10 + w.bolos) e.verba = [w.onda * 10 + w.bolos, robos.length === e.gente.length ? w.moedas : Math.floor(w.moedas * 0.4)];
  const antes = w.moedas; arrumar(w, robos[(w.tk / 14) % robos.length], () => s.real(), Math.min(w.moedas, e.verba[1])); e.verba[1] -= antes - w.moedas;
}

const base                 = {
  numero: 64,
  preparo,
  iniciar(js, op, s, agora) {
    const cfg           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco })), mapa = cfg.mapa < 0 ? s.int(0, MAPAS.length - 1) : cfg.mapa;
    const nomes = s.embaralhar(ROBOS).filter((n) => js.every((j) => j.nome.toLowerCase() !== n.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    while (gente.length < cfg.robos) gente.push({ id: null, nome: nomes.pop() , boneco: livres.pop() ?? 0 });
    const w = criar({ mapa, nivel: cfg.nivel, ondas: cfg.ondas, semTempo: !!op.semTempo, semente: s.int(0, 2 ** 31), gente });
    return { js, gente, cfg, mapa, semTempo: !!op.semTempo, fase: "jogo", t0: agora, w, chefe: js[0].id, fora: [], sinais: {}, verba: [0, 0], fim: null };
  },
  agir(e, id, a, _s, agora) {
    const i = quemE(e, id), v = a.v       ; if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo."); if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    const w = e.w, dois = () => { if (!Array.isArray(v) || v.length !== 2 || !v.every((n) => Number.isInteger(n))) throw new Recusa("Agora não dá."); return v                    ; };
    let nao                = null;
    if (a.tipo === "e") { const p = desempacota(v); if (!p) throw new Recusa("Agora não dá."); receber(w, i, p); return; }
    else if (a.tipo === "monta") nao = montarObra(w, i, ...dois()); else if (a.tipo === "obra") nao = mexerObra(w, i, ...dois());
    else if (a.tipo === "arma") nao = Number.isInteger(v) && v < SOPRO ? comprarArma(w, i, v) : "Isso não está na lista."; else if (a.tipo === "oficio") nao = trocarOficio(w, i, v);
    else if (a.tipo === "pronto") nao = pronto(w, i, v !== false); else if (a.tipo === "facil") w.j[i].facil = v === true ? 1 : 0;
    else if (a.tipo === "sinal") { if (!Number.isInteger(v) || v < 0 || v >= SINAIS.length) throw new Recusa("Agora não dá."); if (agora - (e.sinais[id] ?? 0) < 1200) return; e.sinais[id] = agora; vida(w).ev.push([EV.sinal, i, v]); }
    else if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); return acabar(e); } else throw new Recusa("Agora não dá.");
    if (nao) throw new Recusa(nao);
  },
  tempo(e, agora, s) {
    if (e.fase !== "jogo") return; const w = e.w; if (!vida(w).pronta) { vida(w).pronta = true; acertarFora(e); } let ate = Math.floor((agora - e.t0) / TIQUE);
    if (ate - w.tk > 40) { e.t0 += (ate - w.tk - 40) * TIQUE; ate = w.tk + 40; } // a sala dormiu: continua de onde parou
    while (w.tk < ate && w.fase !== 2) { passo(w, (i        ) => pensar(w, i, () => s.real())); ajudantes(e, s); }
    if (w.fase === 2) acabar(e);
  },
  ritmo: (e) => (e.fase === "jogo" ? TIQUE : 0),
  vivo: (e, tudo) => (e.fase === "jogo" ? recado(e.w, tudo) : null),
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; if (e.w) acertarFora(e); },
  visaoDoJogador(e, id)       {
    const i = quemE(e, id); if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    const j = e.w.j[i]; return { titulo: e.fim .vencedores.length ? "Vitória da turma!" : `Onda ${e.w.onda}`, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, { t: "texto", v: `Você estourou ${j.k}, levantou ${j.lv} e montou ${j.mo}.` }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", ...(e.fim .vencedores.length ? { confete: "fim" } : {}), blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)          => e.gente.map((g, i) => ({ nome: g.nome, pontos: e.w.j[i].k, ...(g.id ? { jogador: g.id } : {}) })),
  relogioCorre: (e) => e.fase === "jogo",
  espera: (e) => (e.fase === "jogo" && e.w.fase === 0 ? 1 : null), // só dá para adiantar a montagem; a onda se vence jogando
  faltam: (e) => (e.fase === "jogo" && e.w.fase === 0 ? faltaPronto(e.w).map((i        ) => e.gente[i].id ) : []),
  continuar(e) { if (e.fase !== "jogo" || e.w.fase !== 0) return false; comecarOnda(e.w); return true; },
  segredos: () => [],
  bot(e, id, s) {
    const i = quemE(e, id); if (i < 0 || e.fase === "fim") return null; const w = e.w, j = w.j[i], q = s.real(), L = vida(w).L;
    if (w.fase === 0 && q < 0.3) return { tipo: "pronto", v: true }; if (q < 0.4) return { tipo: "arma", v: s.int(0, SOPRO - 1) };
    if (q < 0.55) return { tipo: "monta", v: [Math.floor(j.z / 2 + s.int(-3, 3)) * L.W + Math.floor(j.x / 2 + s.int(-3, 3)), s.int(0, 14)] }; if (q < 0.6 && w.c.length) return { tipo: "obra", v: [s.um(w.c         ).c, s.int(1, 2)] };
    const c = pensar(w, i, () => s.real()); return { tipo: "e", v: empacota((vida(w).fila[i].at(-1)?.seq ?? j.seq) + 1, Array(10).fill(c)) };
  },
};
export const jogo = explicar(base, fazer);
void NIVEIS;
