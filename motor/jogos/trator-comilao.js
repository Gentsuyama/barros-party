// 76. Trator Comilão: colha a roça, puxe uma fila de carretinhas cada vez maior e arrisque até o celeiro. Fila menor corta fila maior.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/colheita/motor.js): a sala manda só as viradas, cada aparelho refaz o resto.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=4dcc2e86f7";
import { DOIS_TIMES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=4dcc2e86f7";
import { FAZENDAS } from "../../especiais/colheita/fazendas.js?v=4dcc2e86f7";
import { andar, criar, daFoto, DIRS, FACIL, PASSO, pontosDe, resumo, tirarFoto } from "../../especiais/colheita/motor.js?v=4dcc2e86f7";
import { menteNova, NIVEIS, pensar } from "../../especiais/colheita/robos.js?v=4dcc2e86f7";

                                                                                                                                                       // fazenda -1: sorteada
                                                                 
                                                                                                        
                                                                                                                                                              
               
                                                                                                                 
                                                                                                               
                                                                                                                         
                                                                                                                                                   
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const MODOS = [
  { nome: "Cada um por si", emoji: "🚜", nota: "Mais pontos no fim vence." },
  { nome: "Duas equipes", emoji: "👥", nota: "Soma os pontos. Cada equipe tem os seus celeiros." },
  { nome: "Família contra robôs", emoji: "💛", nota: "Todos vocês juntos contra os tratores-robô." },
]         ;
const ATRASO = [2, 8], ADIANTE = 3, FOTO = 160, PARADA = 30; // passos
const TIMES = [DOIS_TIMES[0], DOIS_TIMES[1]], META = 200;

const PADRAO           = { modo: 0, fazenda: -1, minutos: 3, facil: false, poderes: true, robos: 1, nivel: 1 };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "minutos") p.minutos = roda([2, 3, 4]         , p.minutos);
    else if (a.tipo === "robos") p.robos = roda([1, 2, 0]         , p.robos);
    else if (a.tipo === "nivel") p.nivel = roda([0, 1, 2]         , p.nivel);
    else if (a.tipo === "facil" || a.tipo === "poderes") p[a.tipo] = !p[a.tipo];
    else if (a.tipo === "modo" && typeof a.v === "string" && /^[0-2]$/.test(a.v)) p.modo = Number(a.v)                    ;
    else if (a.tipo === "fazenda" && typeof a.v === "string" && (a.v === "-1" || (/^\d$/.test(a.v) && Number(a.v) < FAZENDAS.length))) p.fazenda = Number(a.v);
    else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "escolha", id: "modo", colunas: 2, marcada: String(p.modo), opcoes: MODOS.map((m, i) => ({ v: String(i), emoji: m.emoji, rotulo: m.nome, nota: m.nota })) },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? "A carretinha enche logo e quase nada cai." : "Cada um pode ligar o Fácil só para si." },
    { t: "botao", id: "robos", rotulo: ["Sem robôs", "🤖 Alguns robôs", "🤖 Muitos robôs"][p.robos], nota: p.modo === 2 ? "Neste modo sempre há robôs." : ["Só gente. Dá para treinar sozinho.", "Completam até 6.", "Completam até 12."][p.robos] },
    { t: "botao", id: "nivel", rotulo: `🎚️ Robôs: ${NIVEIS[p.nivel].nome}`, nota: ["Bons para criança pequena.", "Colhem bem e às vezes cortam.", "Vivem atrás da sua fila."][p.nivel] },
    { t: "botao", id: "minutos", rotulo: `⏱️ ${p.minutos} minutos`, nota: "Vale no jogo com tempo." },
    { t: "botao", id: "poderes", rotulo: p.poderes ? "✨ Com poderes" : "Sem poderes", nota: p.poderes ? "Turbo, colheita larga e fila blindada." : "Só roça e celeiro." },
    { t: "texto", v: p.fazenda < 0 ? "🎲 Fazenda sorteada" : `${FAZENDAS[p.fazenda].emoji} ${FAZENDAS[p.fazenda].nome}: ${FAZENDAS[p.fazenda].regra}` },
    { t: "escolha", id: "fazenda", colunas: 2, marcada: String(p.fazenda), opcoes: [{ v: "-1", emoji: "🎲", rotulo: "Sorteada" }, ...FAZENDAS.map((a     , i        ) => ({ v: String(i), emoji: a.emoji, rotulo: a.nome }))] },
  ] }),
  papeis: () => [],
};

// ---------- a roça viva: fica fora do estado, e se refaz da foto mais as viradas (o estado continua JSON puro e pequeno) ----------
                                                                      
const vivas = new WeakMap              ();
const daVez = (t          , passo        ) => { let r                            = null; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) (r ??= []).push([t[i + 1], t[i + 2]]); return r; };
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.w.passo === e.passo) return x;
  const w = daFoto(e.cfg, e.foto); while (w.passo < e.passo) andar(w, daVez(e.feitas, w.passo + 1));
  vivas.set(e, x = { w, mentes: e.gente.map(() => menteNova(e.nivel)), tarde: [], folga: 0 }); return x;
}
/** Marca uma virada para um passo que ainda não aconteceu. Um passo só leva uma mudança de cada pessoa. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i] + 1); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

function largar(e        , agora        ) { e.foto = tirarFoto(criar(e.cfg)); e.fase = "contagem"; e.prazo = e.t0 = agora + seg(4); }

function acabar(e        ) {
  const { w } = viva(e), destaques           = [], pts = w.p.map((p     ) => p.pt)            , ordem = e.gente.map((_, i) => i).sort((a, b) => pts[b] - pts[a] || w.p[b].pes - w.p[a].pes || a - b);
  const topo = (c        , min        , f                                  ) => { const m = Math.max(...w.p.map((p     ) => p[c])); if (m >= min) destaques.push(f(lista(e.gente.filter((_, i) => w.p[i][c] === m).slice(0, 3).map((g) => g.nome)), m)); };
  topo("maior", 1, (q, m) => `🚜 Maior fila entregue: ${q}, ${m}`); topo("pes", 1, (q, m) => `🌱 Mais pés colhidos: ${q}, ${m}`); topo("cortou", 1, (q, m) => `✂️ Mais carretinhas soltas dos outros: ${q}, ${m}`);
  let vencedores          , texto        ;
  if (e.cfg.equipes) {
    const [a, b] = pontosDe(w), t = a > b ? 0 : 1, nome = (l        ) => (e.modo === 2 ? ["A família", "O time dos robôs"][l] : TIMES[l].nome);
    vencedores = a === b ? [] : e.gente.flatMap((g, i) => (g.id && e.cfg.lados[i] === t ? [g.id] : [])); texto = a === b ? `Empate em ${a}!` : `${nome(t)} venceu: ${Math.max(a, b)} a ${Math.min(a, b)}!`;
  } else { // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
    const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, m = pts[contra[0]], quem = contra.filter((i) => pts[i] === m); vencedores = m ? quem.flatMap((i) => e.gente[i].id ?? []) : [];
    texto = !m ? "Ninguém chegou ao celeiro desta vez." : `${lista(quem.map((i) => e.gente[i].nome))} ${quem.length > 1 ? "empataram" : "venceu"} com ${m} ${m === 1 ? "ponto" : "pontos"}!`;
    if (m && !vencedores.length) texto += ` ${e.gente[pessoas[0]].nome} ficou em ${ordem.indexOf(pessoas[0]) + 1}º.`;
  }
  e.pts = pontosDe(w); e.fim = { ordem, destaques, texto, vencedores, pts }; e.foto = null; e.feitas = []; e.fila = []; e.sai = []; e.fase = "fim";
}

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { w } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 3 === 0 && (!g.id || e.fora.includes(g.id))) { const c = pensar(w, i, x.mentes[i], () => s.real()); if (c !== x.mentes[i].era) { x.mentes[i].era = c; marcar(e, i, c, p + ADIANTE); } } // robô, ou alguém que caiu da sala
  const vs = daVez(e.fila, p);
  if (vs) { const resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]); e.fila = resta; }
  andar(w, vs); e.passo = p;
  if (p % 20 === 0) e.pts = pontosDe(w);
  if (p % FOTO === 0) { e.foto = tirarFoto(w); e.feitas = []; }
  if (p % 200 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde nos últimos segundos: a sala volta a andar mais perto
}

// ---------- as telas ----------
const dados = (e        , eu        ) => ({
  cheia: true, fase: e.fase, eu, cfg: e.cfg, modo: e.modo, t0: e.t0, prazo: e.fase === "pronto" && !e.semTempo ? e.prazo : null, gente: e.gente, times: e.cfg.equipes ? (e.modo === 2 ? [{ nome: "Família", cor: TIMES[0].cor }, { nome: "Robôs", cor: TIMES[1].cor }] : TIMES) : null,
  chefe: eu >= 0 && e.gente[eu].id === e.chefe, prontos: e.gente.map((g) => !g.id || e.prontos.includes(g.id)), facil: eu >= 0 && e.cfg.facil[eu], facilDeTodos: e.facilDeTodos,
});
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "colheita", dados: dados(e, eu) });
const tabela = (e        ) => ({ t: "lista"         , itens: e.fim .ordem.map((i) => ({ texto: e.gente[i].nome + (e.gente[i].id ? "" : " 🤖"), extra: String(e.fim .pts[i]), ...(e.cfg.equipes ? { cor: TIMES[e.cfg.lados[i]].cor } : e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });

function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: "Veja quem encheu mais o celeiro.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam a fazenda inteira por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  if (e.fase === "pronto") return { agora: e.prontos.includes(id) ? "Pronto! Espere os outros." : "Olhe a fazenda e toque em Pronto.", porque: "Quando todos tocarem em Pronto, começa." };
  return { agora: "Colha, encha a fila e leve ao celeiro.", porque: "Fila menor corta fila maior. O pedido da feira vale 3." };
}

const base                 = {
  numero: 76,
  preparo,
  times: (_n, op) => ((op.preparo                        )?.modo === 1 ? TIMES : null),
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return e.modo === 1 && i >= 0 ? e.cfg.lados[i] : null; },
  lembrar: (e) => [...e.velhas.filter((f) => f !== e.cfg.fazenda), e.cfg.fazenda].map((f) => "fazenda " + f),
  iniciar(js, op, s, agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco }));
    let faltam = Math.max(0, [0, 6, 12][c.robos] - js.length); if (c.modo === 1 && (js.length + faltam) % 2 && c.robos && js.length + faltam < 12) faltam++; if (c.modo === 1 && js.length + faltam < 2) faltam = 1;
    if (c.modo === 2) faltam = Math.min(12, js.length + Math.max(js.length < 3 ? 1 : 0, c.robos === 2 ? 3 : 0)); // contra os robôs: tantos quantos são vocês, e mais um se vocês são poucos
    const nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: livres[i % livres.length] ?? i });
    const times = c.modo === 1 ? repartir(js, 2, s) : null, lados = gente.map((g, i) => (c.modo === 2 ? (g.id ? 0 : 1) : times ? (g.id ? timeEm(times, g.id)  : -1) : i));
    if (times) lados.forEach((l, i) => { if (l < 0) lados[i] = lados.filter((q) => q === 0).length <= lados.filter((q) => q === 1).length ? 0 : 1; });
    const velhas = (op.jaUsadas ?? []).map((t) => Number(t.replace("fazenda ", ""))).filter((f) => Number.isInteger(f) && f >= 0 && f < FAZENDAS.length).slice(-FAZENDAS.length + 2), novas = FAZENDAS.map((_         , i        ) => i).filter((i        ) => !velhas.includes(i));
    const k = gente.length, porLado = c.modo ? k / 2 : 1, cfg      = { n: 2 * Math.round((23 + 9.5 * Math.sqrt(k)) / 2), fazenda: c.fazenda < 0 ? s.um(novas) : c.fazenda, semente: s.int(0, 2 ** 31 - 1), lados, equipes: c.modo > 0, facil: gente.map((g) => !!g.id && c.facil), poderes: c.poderes, dura: op.semTempo ? 0 : (c.minutos * 60_000) / PASSO, meta: op.semTempo ? Math.round((META * porLado) / 10) * 10 : 0 };
    return { js, gente, cfg, modo: c.modo, nivel: c.nivel, facilDeTodos: c.facil, prontos: [], fase: "pronto", prazo: agora + seg(20), t0: 0, passo: 0, semTempo: !!op.semTempo, foto: null, feitas: [], fila: [], sai: [], vez: gente.map(() => 0), seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], fora: [], chefe: js[0].id, pts: c.modo ? [0, 0] : gente.map(() => 0), velhas, fim: null };
  },
  agir(e, id, a) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") { if (a.tipo === "v") return; throw new Recusa("O jogo já acabou."); } // o dedo soltou depois do fim: não é erro de ninguém
    if (a.tipo === "facil") {
      if (typeof a.v !== "boolean") throw new Recusa("Escolha sim ou não."); if (e.facilDeTodos) return;
      if (e.fase === "pronto") { e.cfg.facil[i] = a.v; return; } if (e.fase !== "corrida") throw new Recusa("Espere a largada.");
      if (contar(e, i) > 10) return; e.cfg.facil[i] = a.v; return marcar(e, i, FACIL + (a.v ? 1 : 0), e.passo + 1);
    }
    if (a.tipo === "pronto") { if (e.fase === "pronto" && !e.prontos.includes(id)) e.prontos.push(id); return; }
    if (e.fase === "pronto") throw new Recusa("Ainda não começou.");
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return acabar(e); }
    const v = a.v            ;
    if (a.tipo !== "v" || !Array.isArray(v) || v.length !== 2 || !v.every(Number.isInteger) || v[1] < 0 || v[1] > DIRS) throw new Recusa("Agora não dá.");
    if (contar(e, i) > 10) return; // ninguém vira tantas vezes assim
    // A virada vale no passo em que o dedo virou. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[0] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde; if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[1], Math.min(v[0], e.passo + ATRASO[1] + 10));
  },
  tempo(e, agora, s) {
    if (e.fase === "pronto" && (agora >= e.prazo || e.js.every((j) => e.prontos.includes(j.id) || e.fora.includes(j.id)))) return largar(e, agora);
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "corrida"; e.t0 = e.prazo; }
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu: continua de onde parou, sem correr atrás
    const x = viva(e);
    while (e.passo < ate) { umPasso(e, x, s); if (x.w.fim) return acabar(e); }
  },
  ritmo: (e) => (e.fase === "corrida" ? PASSO : 0),
  vivo(e, tudo) {
    if (tudo) return e.foto ? { s: e.seq, p: e.passo, t: e.t0, f: e.foto, e: [...e.feitas, ...e.fila] } : null;
    if (e.fase !== "corrida" || (!e.sai.length && e.passo - e.mandado < 2)) return null;
    const v                          = { s: ++e.seq, p: e.passo };
    if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo)); // o passo vai como distância: número curto
    if (e.passo - e.conferido >= 100) { e.conferido = e.passo; v.h = resumo(viva(e).w); v.t = e.t0; }
    e.sai = []; e.mandado = e.passo; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id);
    if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    return { titulo: e.cfg.equipes || i < 0 ? undefined : `Você ficou em ${e.fim .ordem.indexOf(i) + 1}º lugar`, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)          => (e.cfg.equipes ? dados(e, -1).times .map((t, i) => ({ nome: t.nome, pontos: e.pts[i], cor: t.cor })) : e.gente.map((g, i) => ({ nome: g.nome, pontos: e.pts[i], ...(g.id ? { jogador: g.id } : {}) }))),
  relogioCorre: (e) => e.fase === "contagem" || e.fase === "corrida",
  espera: (e) => (e.fase === "corrida" ? 1 : e.prazo),
  faltam: (e) => (e.fase === "pronto" ? e.js.filter((j) => !e.prontos.includes(j.id) && !e.fora.includes(j.id)).map((j) => j.id) : e.fase === "corrida" ? null : []),
  continuar(e) { if (e.fase !== "corrida") return false; acabar(e); return true; },
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0) return null;
    if (e.fase === "pronto") return e.prontos.includes(id) ? null : { tipo: "pronto" };
    if (e.fase !== "corrida") return null;
    const x = viva(e); return { tipo: "v", v: [e.passo + 1, pensar(x.w, i, x.mentes[i], () => s.real())] };
  },
};
/** Quantas viradas desta pessoa ainda esperam a vez. */
const contar = (e        , i        ) => { let q = 0; for (let k = 1; k < e.fila.length; k += 3) if (e.fila[k] === i) q++; return q; };
export const jogo = explicar(base, fazer);
