// 58. Futebol de Carros: dois times de carrinhos, uma bola gigante e turbo. Só carros: ninguém sai do volante.
// O jogo é uma conta que dá sempre o mesmo resultado (web/especiais/futebol/motor.js): a sala manda só o que cada um aperta, e cada aparelho refaz a partida.
import { PALCO, Recusa,                                                                  } from "./contrato.js?v=4dcc2e86f7";
import { DOIS_TIMES, explicar, lista, pontosDosTimes, repartir, seg, timeEm } from "./util.js?v=4dcc2e86f7";
import { CAMPOS } from "../../especiais/futebol/campos.js?v=4dcc2e86f7";
import { andar, clonar, criar, FACIL, FIM, foto, JOGA, MAX, mundo, NADA, PASSO, PILOTO, PULAR, REPLAY, resumo, SINAIS, SINAL, TIPOS, vencedor } from "../../especiais/futebol/motor.js?v=4dcc2e86f7";
import { NOMES_NIVEL, pensar } from "../../especiais/futebol/robo.js?v=4dcc2e86f7";

const PARTIDAS = [{ id: "3min", rotulo: "⏱️ 3 minutos", nota: "Empatou? O próximo gol ganha.", min: 3, gols: 0 }, { id: "5min", rotulo: "⏱️ 5 minutos", nota: "Empatou? O próximo gol ganha.", min: 5, gols: 0 }, { id: "2min", rotulo: "⏱️ 2 minutos", nota: "Partida curta. Empatou, o próximo gol ganha.", min: 2, gols: 0 },
  { id: "3gols", rotulo: "🥅 Até 3 gols", nota: "Quem fizer 3 primeiro ganha.", min: 0, gols: 3 }, { id: "5gols", rotulo: "🥅 Até 5 gols", nota: "Quem fizer 5 primeiro ganha.", min: 0, gols: 5 }, { id: "copa", rotulo: "🏆 Copinha", nota: "Até 3 jogos curtos, cada um num campo. Quem ganhar 2 leva.", min: 2, gols: 0 }]         ;
                                                                                                                                                       // tipo e campo: -1 = surpresa; lado: carros por time, 0 = o jogo decide
                                                                                               
                                                                                                      
                                                                                        
               
                                                                                                                                                                                                 
                                                                                                                                                
                                                                                                                      
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Beiju"], CARROS = 8;
const ATRASO = [6, 27], PARADA = 90, ESC = [0, 0.8, 0.87, 0.95, 1.05]; // passos; tamanho do campo por carros em cada time

const PADRAO           = { partida: "3min", tipo: 0, campo: -1, juntos: false, nivel: 2, robos: true, lado: 0, facil: false };
const roda = (n        , de        , ate        ) => (n >= ate ? de : n + 1), partidaDe = (p          ) => PARTIDAS.find((x) => x.id === p.partida) ?? PARTIDAS[0];
const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "partida") p.partida = PARTIDAS[(PARTIDAS.indexOf(partidaDe(p)) + 1) % PARTIDAS.length].id;
    else if (a.tipo === "tipo") p.tipo = roda(p.tipo, -1, TIPOS.length - 1); else if (a.tipo === "campo") p.campo = roda(p.campo, -1, CAMPOS.length - 1);
    else if (a.tipo === "nivel") p.nivel = roda(p.nivel, 1, 4); else if (a.tipo === "lado") p.lado = roda(p.lado, 0, 4);
    else if (["juntos", "robos", "facil"].includes(a.tipo)) { const k = a.tipo                                ; p[k] = !p[k]; } else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => { const P = partidaDe(p), T = TIPOS[p.tipo], C = CAMPOS[p.campo]; return { blocos: [
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏁 Normal", nota: p.facil ? "O carro ajuda a acertar a bola." : "Cada um pode ligar o Fácil só para si, no jogo." },
    { t: "botao", id: "partida", rotulo: P.rotulo, nota: P.nota },
    { t: "botao", id: "tipo", rotulo: T ? `${T.emoji} ${T.nome}` : "🎲 Jogo surpresa", nota: ["O futebol de sempre.", "Bola grande e leve, que flutua.", "Chão liso e um disco que desliza.", "A bola tem de cair na cesta.", "O turbo nunca acaba.", "Cada carro ganha poderes."][p.tipo] ?? "O jogo sorteia." },
    { t: "botao", id: "campo", rotulo: C ? `${C.emoji} ${C.nome}` : "🎲 Campo surpresa", nota: C ? "O tamanho muda com o número de carros." : "São 10 campos." },
    { t: "botao", id: "juntos", rotulo: p.juntos ? "🤝 Todos contra os robôs" : "⚔️ Dois times", nota: p.juntos ? "Até 4 pessoas no mesmo time." : "Escolham o time aqui na tela." },
    { t: "botao", id: "nivel", rotulo: `🤖 Robô ${NOMES_NIVEL[p.nivel]}`, nota: `Nível ${p.nivel} de 4.` },
    { t: "botao", id: "robos", rotulo: p.robos ? "🤖 Robôs completam" : "Só gente", nota: p.robos ? "Os dois times ficam iguais." : "Sozinho, sempre tem um robô." },
    { t: "botao", id: "lado", rotulo: p.lado ? `🚗 ${p.lado} contra ${p.lado}` : "🚗 Tamanho automático", nota: "Vale quando os robôs completam." },
  ] }; },
  papeis: () => [],
};

// O campo em conta fica fora do estado, e se refaz sozinho: o estado continua JSON puro e pequeno.
const mundos = new WeakMap             ();
export const mundoDe = (e              ) => { let m = mundos.get(e.cfg); if (!m) mundos.set(e.cfg, m = mundo(e.cfg)); return m; };

function novoJogo(e        , s         , agora        , espera        ) {
  const P = partidaDe(e.op), porLado = Math.max(...[0, 1].map((t) => e.cfg.lados.filter((l) => l === t).length)), usados = e.feito;
  const tipo = e.op.tipo >= 0 ? e.op.tipo : s.um(TIPOS.map((_, i) => i).filter((i) => !usados.includes("t" + i))), livres = CAMPOS.map((_, i) => i).filter((i) => !usados.includes("c" + i));
  const campo = e.op.campo >= 0 && (P.id !== "copa" || !e.k) ? e.op.campo : e.op.campo < 0 && tipo === 2 && livres.includes(2) ? 2 : e.op.campo < 0 && tipo === 1 && livres.includes(1) ? 1 : s.um(livres);
  usados.push("t" + tipo, "c" + campo);
  e.cfg = { campo, tipo, esc: ESC[porLado], lados: e.cfg.lados, tempo: e.semTempo ? 0 : P.min * 3600, gols: P.gols || (e.semTempo ? (P.id === "copa" ? 3 : 5) : 0) };
  if (e.op.juntos && e.k) for (const g of e.gente) if (!g.id) g.nivel = Math.min(4, e.op.nivel + e.k); // na copinha contra os robôs, cada jogo é mais difícil
  const faceis = e.v ? e.v.c.map((c     ) => c.fa) : e.gente.map((g) => +(e.op.facil && !!g.id));
  e.v = criar(mundoDe(e), s.int(0, 2 ** 31 - 1), e.gente.map((g, i) => (g.id ? (e.piloto[i] ? 2 : 0) : g.nivel)), faceis);
  e.fase = "abre"; e.prazo = e.t0 = agora + espera; e.fila = []; e.sai = []; e.vez = e.gente.map(() => 0); e.mandado = e.conferido = 0; e.tarde = []; e.folga = 0;
}
/** Marca uma entrada para um passo que ainda não aconteceu. Os aparelhos ficam sabendo antes de a sala chegar lá. */
function marcar(e        , i        , k        , passo        ) { const p = Math.max(passo, e.v.p + 1, e.vez[i]); e.vez[i] = p; e.fila.push(p, i, k); e.sai.push(p, i, k); }
function daVez(e        , passo        ) { const r                     = [], resta           = []; for (let q = 0; q < e.fila.length; q += 3) if (e.fila[q] <= passo) r.push([e.fila[q + 1], e.fila[q + 2]]); else resta.push(e.fila[q], e.fila[q + 1], e.fila[q + 2]); if (r.length) e.fila = resta; return r; }

const nomeTime = (e        , t        ) => (e.op.juntos && doMesmo(e) ? ["O time de vocês", "Os robôs"][t] : DOIS_TIMES[t].nome), doMesmo = (e        ) => e.gente.every((g, i) => !g.id || e.cfg.lados[i] === 0);
/** Fim de um jogo. Na copinha, quem chegar a duas vitórias (ou estiver na frente depois do terceiro) leva. */
function terminou(e        , s         , agora        , agoraJa = false) {
  const { v } = e, g = vencedor(v), copa = partidaDe(e.op).id === "copa"; if (g >= 0) e.vit[g]++; for (const [i, c] of v.c.entries()) for (const [q, k] of ["go", "as", "de", "ct"].entries()) e.soma[i][q] += c[k]; e.fila = []; e.sai = []; void s;
  if (copa && !agoraJa && e.k < 2 && Math.max(...e.vit) < 2) { e.fase = "intervalo"; e.prazo = agora + seg(15); return; }
  const ganhou = copa ? (e.vit[0] === e.vit[1] ? -1 : e.vit[0] > e.vit[1] ? 0 : 1) : g, topo = (q        ) => { const m = Math.max(...e.soma.map((x) => x[q])); return { m, quem: lista(e.gente.filter((_, i) => e.soma[i][q] === m).slice(0, 3).map((x) => x.nome)) }; };
  const destaques           = [], gol = topo(0), pas = topo(1), def = topo(2); if (gol.m) destaques.push(`⚽ Mais gols: ${gol.quem}, ${gol.m}`); if (pas.m) destaques.push(`🙌 Mais passes para gol: ${pas.quem}, ${pas.m}`); if (def.m) destaques.push(`🛡️ Mais defesas: ${def.quem}, ${def.m}`);
  const [a, b] = copa ? e.vit : [v.g0, v.g1], alto = Math.max(a, b), baixo = Math.min(a, b), chutes = !copa && ganhou >= 0 && a === b, vence = ganhou >= 0 && nomeTime(e, ganhou) === "Os robôs" ? "venceram" : "venceu";
  const texto = ganhou < 0 ? `Empate em ${a} a ${b}! Que jogo parelho.` : copa ? `${nomeTime(e, ganhou)} ${vence} a copinha: ${alto} a ${baixo} em jogos!` : chutes ? `${a} a ${b}, e ${nomeTime(e, ganhou)} ${vence} por chutar mais no gol!` : `${nomeTime(e, ganhou)} ${vence} por ${alto} a ${baixo}${v.ouro ? ", na prorrogação" : ""}!`;
  e.fim = { ganhou, texto, destaques, vencedores: ganhou < 0 ? [] : e.gente.flatMap((x, i) => (x.id && e.cfg.lados[i] === ganhou ? [x.id] : [])) }; e.fase = "fim";
}

function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: id ? "Veja quem brilhou no jogo." : "Vejam quem brilhou no jogo.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (e.fase === "intervalo") return { agora: `Copinha: ${e.vit[0]} a ${e.vit[1]}. O próximo jogo já vem.`, porque: "O campo muda. Quem ganhar dois jogos leva a copinha." };
  if (!id) return { agora: "Torçam por aqui!", porque: "Cada um dirige olhando o próprio aparelho." };
  if (e.fase === "abre") return { agora: "Escolha o seu carrinho.", porque: "Todos correm igual. Só muda a cara." };
  return TIPOS[e.cfg.tipo].cesta ? { agora: "Jogue a bola na cesta do outro time.", porque: "Pule e use o turbo para mandar a bola para o alto." } : { agora: "Empurre a bola com o carro para o gol do outro time.", porque: "Pastilhas no chão enchem o turbo. Dois pulos dão um chute forte." };
}
const eventos = (e        ) => e.fase === "jogo";
const dados = (e        , eu        ) => ({ fase: e.fase, k: e.k, eu, cfg: e.cfg, t0: e.t0, gente: e.gente, times: DOIS_TIMES, chefe: eu >= 0 && e.gente[eu].id === e.chefe, diz: fazer(e, eu < 0 ? null : e.gente[eu].id), copa: partidaDe(e.op).id === "copa" ? e.vit : null, ...(e.fase === "intervalo" || e.fase === "fim" ? { gols: [e.v.g0, e.v.g1] } : {}), ...(e.fase === "fim" ? { ganhou: e.fim .ganhou } : {}) });
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "futebol", dados: dados(e, eu) });
const tabela = (e        ) => ({ t: "lista"         , itens: e.gente.map((g, i) => ({ g, i })).sort((a, b) => e.soma[b.i][0] - e.soma[a.i][0] || e.soma[b.i][2] - e.soma[a.i][2]).map(({ g, i }) => ({ texto: g.nome + (g.id ? "" : " 🤖"), extra: `${e.soma[i][0]} ⚽ ${e.soma[i][1]} 🙌 ${e.soma[i][2]} 🛡️`, ...(g.id ? { jogador: g.id } : {}), cor: DOIS_TIMES[e.cfg.lados[i]].cor })) });

const base                 = {
  numero: 58, preparo,
  times: (n, op) => { const p = op.preparo                        ; return p?.juntos && n <= 4 ? null : DOIS_TIMES; },
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return i < 0 ? null : e.cfg.lados[i]; },
  iniciar(js, op, s, agora) {
    const p           = { ...PADRAO, ...(op.preparo                        ) }, juntos = p.juntos && js.length <= 4, times = juntos ? [js.map((j) => j.id), []] : repartir(js, 2, s, Math.max(1, js.length - 4)), robos = p.robos || js.length === 1 || juntos;
    p.juntos = juntos; const maior = Math.max(times[0].length, times[1].length), quer = !robos ? 0 : p.robos ? Math.max(maior, p.lado || (js.length === 1 ? 2 : Math.max(2, Math.ceil(js.length / 2)))) : maior;
    const nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), bonecos = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b))), carros = s.embaralhar(Array.from({ length: CARROS }, (_, i) => i));
    const gente          = js.map((j, i) => ({ id: j.id, nome: j.nome, boneco: j.boneco, carro: carros[i % CARROS], nivel: 0 })), lados = js.map((j) => timeEm(times, j.id) );
    for (const t of [0, 1]) while (lados.filter((l) => l === t).length < quer) { const i = gente.length; gente.push({ id: null, nome: nomes[i], boneco: bonecos[i % bonecos.length], carro: carros[i % CARROS], nivel: p.nivel }); lados.push(t); }
    const e         = { js, gente, op: p, semTempo: !!op.semTempo, cfg: { campo: 0, esc: 1, tipo: 0, lados, tempo: 0, gols: 0 }, v: null, fase: "abre", prazo: 0, t0: 0, k: 0, fila: [], sai: [], vez: [], seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], tarde: [], folga: 0, vit: [0, 0], feito: [], fora: [], chefe: js[0].id, piloto: gente.map(() => false), soma: gente.map(() => [0, 0, 0, 0]), fim: null };
    novoJogo(e, s, agora, seg(7)); return e;
  },
  agir(e, id, a) {
    const i = e.gente.findIndex((g) => g.id === id), v = a.v       ;
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (a.tipo === "carro") { if (!Number.isInteger(v) || v < 0 || v >= CARROS) throw new Recusa("Escolha um dos carrinhos."); e.gente[i].carro = v; return; }
    if (a.tipo === "facil") { if (typeof v !== "boolean") throw new Recusa("Agora não dá."); if (e.fase === "jogo") marcar(e, i, FACIL + +v, 0); else e.v.c[i].fa = +v; return; }
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.fase !== "jogo") throw new Recusa("Espere o jogo começar."); return terminou(e, null       , 0, true); }
    if (e.fase !== "jogo") throw new Recusa("Espere o jogo começar.");
    if (e.fila.length > 3 * 60 * e.gente.length) return; // ninguém aperta tanta coisa assim
    if (a.tipo === "pular") { if (e.v.fase !== REPLAY) throw new Recusa("Agora não há replay."); return marcar(e, i, PULAR, 0); }
    if (a.tipo === "sinal") { if (!Number.isInteger(v) || v < 0 || v >= SINAIS.length) throw new Recusa("Escolha um dos sinais."); return marcar(e, i, SINAL + v, 0); }
    if (a.tipo !== "dedo" || !Array.isArray(v) || !v.length || v.length > 40 || v.length % 2 || !v.every((x, q) => Number.isInteger(x) && x >= 0 && x < (q % 2 ? MAX : 1e7))) throw new Recusa("Agora não dá.");
    // Vale no passo em que o dedo mexeu. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const tarde = v[0] <= e.v.p ? 1 : 0; e.tarde.push(tarde); if (e.tarde.length > 24) e.tarde.shift(); e.folga += tarde;
    if (tarde && e.tarde.reduce((q, w) => q + w, 0) >= 3 && e.atraso < ATRASO[1]) { e.atraso = Math.min(ATRASO[1], e.atraso + 3); e.tarde = []; }
    for (let q = 0; q < v.length; q += 2) marcar(e, i, v[q + 1], Math.min(v[q], e.v.p + 60));
  },
  tempo(e, agora, s) {
    if (e.fase === "intervalo" && agora >= e.prazo) { e.k++; return novoJogo(e, s, agora, seg(4)); }
    if (e.fase === "abre" && agora >= e.prazo) { e.fase = "jogo"; e.t0 = e.prazo; }
    if (e.fase !== "jogo") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.v.p > PARADA) { e.t0 += (ate - e.v.p - PARADA) * PASSO; ate = e.v.p + PARADA; } // a sala dormiu: continua de onde parou, sem correr atrás
    const M = mundoDe(e);
    while (e.v.p < ate) {
      andar(M, e.v, daVez(e, e.v.p + 1)); if (e.v.fase === FIM) return terminou(e, s, agora);
      if (e.v.p % 300 === 0) { if (!e.folga && e.atraso > ATRASO[0]) e.atraso--; e.folga = 0; }
    }
  },
  ritmo: (e) => (eventos(e) ? 33 : 0),
  vivo(e, tudo) {
    if (tudo) return { k: e.k, s: e.seq, p: e.v.p, v: foto(e.v), e: [...e.fila] };
    if (!eventos(e) || (!e.sai.length && e.v.p - e.mandado < 7)) return null;
    const r                          = { k: e.k, s: ++e.seq, p: e.v.p }; if (e.sai.length) r.e = e.sai.map((x, q) => (q % 3 ? x : x - e.v.p)); // o passo vai como distância: número curto
    // Uma entrada marcada e já vencida nesta mesma volta vai com distância zero ou negativa: o aparelho a aplica no passo certo, porque ainda não chegou lá.
    if (e.v.p - e.conferido >= 180) { e.conferido = e.v.p; r.h = resumo(e.v); } e.sai = []; e.mandado = e.v.p; return r;
  },
  turma(e, t) {
    e.fora = t.fora; e.chefe = t.anfitriao;
    for (const [i, g] of e.gente.entries()) if (g.id) { const saiu = t.fora.includes(g.id); if (saiu === e.piloto[i]) continue; e.piloto[i] = saiu; if (e.fase === "jogo") marcar(e, i, PILOTO + (saiu ? 2 : 0), 0); else if (e.v) e.v.c[i].rb = saiu ? 2 : 0; } // quem caiu deixa um robô no volante até voltar
  },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id); if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    const { ganhou } = e.fim ; return { titulo: ganhou < 0 ? "Empate!" : e.cfg.lados[i] === ganhou ? "Seu time venceu!" : "Quase! Bora a revanche?", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, ...e.fim .destaques.map((x) => ({ t: "texto"         , v: x })), tabela(e)], semMesa: true };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", confete: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((x) => ({ t: "texto"         , v: x }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e) => pontosDosTimes([e.v.g0, e.v.g1]),
  relogioCorre: (e) => e.fase === "jogo" || e.fase === "abre",
  espera: (e) => (e.fase === "jogo" ? 1 : e.prazo),
  faltam: (e) => (e.fase === "jogo" ? null : []), // a bola está rolando: o "Continuar" pergunta antes de acabar com o jogo
  continuar(e) { if (e.fase !== "jogo") return false; terminou(e, null       , 0, true); return true; },
  segredos: () => [],
  bot(e, id) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0 || e.fase !== "jogo" || e.v.fase !== JOGA) return null;
    return { tipo: "dedo", v: [e.v.p + 1, doRobo(e, i)] };
  },
};
/** O que um robô apertaria no lugar desta pessoa (para as provas). */
export function doRobo(e        , i        )         { const M = mundoDe(e), v      = clonar(M, e.v); v.c[i].rb = 3; v.p = Math.ceil(v.p / 5) * 5; pensar(M, v); return v.c[i].ent ?? NADA; }

export const jogo = explicar(base, fazer);
