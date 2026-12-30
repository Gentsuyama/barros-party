// 60. Lambança: guerra de tinta em 3D, sem violência. Ganha o time que pintar mais o mapa. Cada um joga no próprio aparelho; a tela grande só assiste.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/tinta/motor.js): a sala manda só os comandos, e cada aparelho pinta a sua cópia do mapa.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=4ee0696329";
import { EQUIPES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=4ee0696329";
import { FERRAMENTAS } from "../../especiais/tinta/ferramentas.js?v=4ee0696329";
import { MAPAS, serve } from "../../especiais/tinta/mapas.js?v=4ee0696329";
import { andar, criar, daFoto, escreve, le, MAX_CMD, placar, resumo, tirarFoto, TQ } from "../../especiais/tinta/motor.js?v=4ee0696329";
import { menteNova, NIVEIS, pensar } from "../../especiais/tinta/robos.js?v=4ee0696329";

                                                                                                                                                            // mapa: -1 sorteado
                                                                               
                                                                                                                         // ganhou: o time, ou -1
               
                                                                                                                                                                                
                                                                                                                                                                                                         
                                                                                                                                                                                     
  
/** Laranja, azul, roxo e amarelo: claro, médio e escuro alternados, para quem confunde cores. No jogo, cada time ainda tem a sua estampa. */
export const TIMES = [EQUIPES[5], EQUIPES[2], EQUIPES[4], EQUIPES[0]];
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const NOMES = ["🎨 Pintar mais", "🎯 Dona da zona", "🛒 Leva o carrinho", "🧽 Todos contra a sujeira"], NOTAS = ["Ganha o time com mais chão pintado no fim.", "Fique com a zona do meio por 1 minuto.", "Perto do carrinho, ele vai para a sua base.", "Juntos contra os sujinhos. Deixem o mapa limpo."];
const ATRASO = [2, 8], ADIANTE = 2, FOTO = 200, PARADA = 30; // passos
export const ONDAS = 3600; // modo juntos: passos das três ondas
/** Modo juntos: quanto do mapa precisa ficar pintado. Mais gente (ou robô mais esperto) pinta mais, então a meta sobe. */
export const metaJuntos = (nivel        , n        ) => Math.min(85, [34, 42, 48][nivel] + Math.max(-1, n - 2) * 5);

const PADRAO           = { modo: 0, times: 2, mapa: -1, minutos: 3, robos: 3, nivel: 0, facil: false };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "modo") p.modo = roda([0, 1, 2, 3]         , p.modo);
    else if (a.tipo === "times") p.times = roda([2, 3, 4]         , p.times);
    else if (a.tipo === "mapa") { do p.mapa = p.mapa >= MAPAS.length - 1 ? -1 : p.mapa + 1; while (p.mapa >= 0 && !serve(p.mapa, p.times)); }
    else if (a.tipo === "minutos") p.minutos = roda([2, 3, 4]         , p.minutos);
    else if (a.tipo === "robos") p.robos = roda([0, 2, 3, 4]         , p.robos);
    else if (a.tipo === "nivel") p.nivel = roda([0, 1, 2]         , p.nivel);
    else if (a.tipo === "facil") p.facil = !p.facil; else throw new Recusa("Escolha uma das opções.");
    if (p.mapa >= 0 && !serve(p.mapa, p.times)) p.mapa = -1;
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "modo", rotulo: NOMES[p.modo], nota: NOTAS[p.modo] },
    ...(p.modo === 3 ? [] : [{ t: "botao"         , id: "times", rotulo: `👥 ${p.times} times`, nota: "Cada time tem cor e estampa." }]),
    { t: "botao", id: "mapa", rotulo: p.mapa < 0 ? "🎲 Mapa sorteado" : `${MAPAS[p.mapa].emoji} ${MAPAS[p.mapa].nome}`, nota: p.mapa < 0 ? "Um dos nove, ao acaso." : MAPAS[p.mapa].diz + "." },
    ...(p.modo === 3 ? [] : [{ t: "botao"         , id: "minutos", rotulo: `⏱️ ${p.minutos} minutos`, nota: "Vale no jogo com tempo." }]),
    { t: "botao", id: "robos", rotulo: p.robos ? `🤖 Robôs até ${p.robos} em cada time` : "🤖 Sem robôs", nota: p.robos ? "Completam quem faltar." : "Só gente. Se faltar time, entra um." },
    { t: "botao", id: "nivel", rotulo: `🧠 Robôs: ${NIVEIS[p.nivel].nome}`, nota: ["Param, erram e pensam devagar.", "Pintam bem e erram um pouco.", "Rápidos e com boa mira."][p.nivel] },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐣 Fácil para todos" : "🏃 Cada um escolhe o Fácil", nota: p.facil ? "Pinta sozinho e a mira ajuda." : "O botão fica nos ajustes, durante o jogo." },
  ] }),
  papeis: () => [],
};

// ---------- a partida viva: fica fora do estado e se refaz da foto mais os comandos ----------
                                                                      
const vivas = new WeakMap              ();
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.v.passo === e.passo) return x;
  const v = daFoto(e.cfg, e.foto), cs = lerFeitas(e.feitas, v.passo); while (v.passo < e.passo) andar(v, cs.get(v.passo + 1));
  vivas.set(e, x = { v, mentes: e.gente.map(menteNova), tarde: [], folga: 0 }); return x;
}
const letra = (p        , i        , que        , n        ) => escreve(p % 8100, 2) + escreve(i * 4 + que, 1) + escreve(n, 4);
/** Os comandos guardados, por passo. O passo vai em duas letras e volta a contar: `perto` diz de que volta ele é. */
function lerFeitas(t        , perto        )                        { const r = new Map                  (); for (let k = 0; k < t.length; k += 7) { const p = perto + ((((le(t, k, 2) - perto) % 8100) + 8100) % 8100), q = le(t, k + 2, 1); if (!r.has(p)) r.set(p, []); r.get(p) .push(q >> 2, q & 3, le(t, k + 3, 4)); } return r; }
function marcar(e        , i        , que        , n        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i]); e.vez[i] = p; e.fila.push(p, i, que, n); e.sai.push(p, i, que, n); }

const ganhou = (e        , i        ) => (e.fim .ganhou === e.gente[i].time);
export const emTexto = (x        ) => (Math.round(x * 10) / 10).toFixed(1).replace(".", ",") + "%";
/** No jogo sem tempo: quanto do mapa um time precisa ter. Começa alto e vai baixando, então a partida sempre acaba. */
export const metaDe = (n        , passo        ) => Math.max(95 / n, [0, 0, 66, 52, 42][n] - Math.floor(passo / 100));

function acabar(e        , agora        ) {
  const { v } = viva(e), m = e.op.modo, pts = placar(v), n = m === 3 ? 1 : v.n, area = v.area.map((a        ) => (a * 100) / v.total)            , ordem = [...Array(n).keys()].sort((a, b) => pts[b] - pts[a] || area[b] - area[a] || a - b), destaques           = [];
  const topo = (k        , min        ) => { const w = Math.max(...v.j.map((q     ) => q[k])); return w >= min ? { w, q: lista(e.gente.filter((_, i) => v.j[i][k] === w).slice(0, 3).map((g) => g.nome)) } : null; };
  const pt = topo("pt", 200), sp = topo("sp", 1); if (pt) destaques.push(`🎨 Mais pintou: ${pt.q}, ${Math.round(pt.w / 16)} m²`); if (sp) destaques.push(m === 3 ? `🧽 Mais lavou: ${sp.q}, ${sp.w}` : `💦 Mais molhou rivais: ${sp.q}, ${sp.w} ${sp.w > 1 ? "vezes" : "vez"}`);
  let quem = ordem[0], texto        ;
  if (m === 3) { const meta = metaJuntos(e.op.nivel, e.gente.length), ok = area[0] >= meta; quem = ok ? 0 : -1; texto = ok ? `Meta batida! Vocês pintaram ${emTexto(area[0])} e lavaram ${v.lv} sujinhos.` : `Quase! Vocês pintaram ${emTexto(area[0])}, e a meta era ${meta}%.`; }
  else {
    const [a, b] = ordem, nome = (t        ) => TIMES[t].nome, igual = pts[a] === pts[b] && Math.abs(area[a] - area[b]) < 1e-9; if (igual) quem = -1;
    texto = igual ? `Empate entre ${nome(a)} e ${nome(b)}!` : m === 0 ? `${nome(a)} venceu com ${emTexto(area[a])} do mapa contra ${emTexto(area[b])}!` : m === 1 ? (v.zf[a] <= 0 ? `${nome(a)} segurou a zona e venceu!` : `${nome(a)} venceu: a zona foi dele por mais tempo!`) : v.cr.mx[a] >= 1 ? `${nome(a)} levou o carrinho até em casa!` : `${nome(a)} venceu: levou o carrinho mais longe!`;
  }
  e.foto = tirarFoto(v); e.feitas = ""; e.fila = []; e.sai = []; e.pontos = pts.slice(0, n).map((x        ) => Math.round(x));
  e.fim = { ordem, pct: area.slice(0, n), texto, vencedores: e.gente.filter((g) => g.id && g.time === quem).map((g) => g.id ), destaques, ganhou: quem };
  e.fase = "conta"; e.prazo = agora + seg(9); e.pulou = [];
}

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { v } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 2 === 0 && (!g.id || e.fora.includes(g.id))) { const n = pensar(v, x, i, s, e.op.nivel), j = v.j[i]; if (n !== x.mentes[i].era || j.b === undefined) { x.mentes[i].era = n; marcar(e, i, 0, n, p + ADIANTE); } } // robô, ou alguém que caiu: o boneco dele não fica parado
  const cs           = [], resta           = []; for (let k = 0; k < e.fila.length; k += 4) { const [q, i, que, n] = e.fila.slice(k, k + 4); if (q <= p) { cs.push(i, que, n); e.feitas += letra(p, i, que, n); } else resta.push(q, i, que, n); } e.fila = resta;
  andar(v, cs); e.passo = p; if (p % 20 === 0) e.pontos = placar(v).slice(0, e.op.modo === 3 ? 1 : v.n).map((q        ) => Math.round(q));
  if (p % FOTO === 0) { e.foto = tirarFoto(v); e.feitas = ""; }
  if (p % 200 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde: responde mais depressa
}
function acabou(e        , v     )          {
  const m = e.op.modo; if (m === 3) return e.passo >= ONDAS && (!e.semTempo || (!v.m.length && v.area[0] * 100 >= metaJuntos(e.op.nivel, e.gente.length) * v.total) || e.passo > ONDAS * 3);
  if (m === 1 && v.zf.some((q        ) => q <= 0)) return true; if (m === 2 && v.cr.mx.some((q        ) => q >= 1)) return true;
  if (e.dura) return e.passo >= e.dura; return m === 0 && e.passo % 20 === 0 && Math.max(...v.area) * 100 >= metaDe(v.n, e.passo) * v.total;
}

const quemE = (e        , id        ) => e.gente.findIndex((g) => g.id === id);
const dados = (e        , eu        ) => ({
  fase: e.fase, eu, modo: e.op.modo, cfg: e.cfg, t0: e.t0, dura: e.op.modo === 3 && !e.semTempo ? ONDAS : e.dura, gente: e.gente, times: TIMES.slice(0, e.op.modo === 3 ? 1 : e.cfg.n), chefe: eu >= 0 && e.gente[eu].id === e.chefe, facil: e.op.facil, meta: metaJuntos(e.op.nivel, e.gente.length),
  ...(e.fim ? { foto: e.foto, fim: { pct: e.fim.pct, ordem: e.fim.ordem, ganhou: e.fim.ganhou, texto: e.fim.texto, pontos: e.pontos }, prazo: e.prazo } : {}),
});
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "tinta", dados: dados(e, eu) });
const tabela = (e        ) => ({ t: "lista"         , itens: e.op.modo === 3 ? [{ texto: "Mapa pintado", extra: emTexto(e.fim .pct[0]), cor: TIMES[0].cor }] : e.fim .ordem.map((t) => ({ texto: TIMES[t].nome, extra: e.op.modo === 0 ? emTexto(e.fim .pct[t]) : `${e.pontos[t]}%`, cor: TIMES[t].cor })) });

function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: id ? "Veja quem pintou mais." : "Veja como ficou o mapa.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (e.fase === "conta") return { agora: "Contando a tinta...", porque: "Toque para pular a contagem." };
  if (!id) return { agora: "Sigam a partida por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  return { agora: NOTAS[e.op.modo], porque: "Mergulhe na sua cor para correr e encher o tanque." };
}

const base                 = {
  numero: 60,
  preparo,
  times: (_n, op) => { const p = { ...PADRAO, ...(op.preparo                        ) }; return p.modo === 3 ? null : TIMES.slice(0, p.times); },
  timeDe: (e, id) => { const i = quemE(e, id); return i >= 0 && e.op.modo !== 3 ? e.gente[i].time : null; },
  iniciar(js, o, s, agora) {
    const op           = { ...PADRAO, ...(o.preparo                        ) }, junto = op.modo === 3, n = junto ? 2 : op.times, cabe = junto ? 12 : Math.floor(12 / n), t = junto ? null : repartir(js, n, s);
    const gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, time: t ? timeEm(t, j.id)  : 0 })), nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    const poe = (time        ) => gente.push({ id: null, nome: nomes.pop() , boneco: livres.pop() ?? s.int(0, 15), time });
    if (junto) { while (gente.length < op.robos) poe(0); } else { const maior = Math.max(...t .map((q) => q.length)); for (const q of Array(n).keys()) { const quer = op.robos ? Math.min(cabe, Math.max(op.robos, maior)) : js.length === 1 ? 2 : 1; for (let k = t [q].length; k < quer && gente.length < 12; k++) poe(q); } }
    const pode = MAPAS.flatMap((_, k) => (serve(k, junto ? 2 : n) ? [k] : [])), mapa = op.mapa >= 0 && pode.includes(op.mapa) ? op.mapa : s.um(pode), nb = MAPAS[mapa].giro, bases = n === 2 && nb === 4 ? s.embaralhar(s.um([[0, 2], [1, 3]])) : s.embaralhar([...Array(nb).keys()]).slice(0, n);
    const fs = s.embaralhar(FERRAMENTAS.map((_, i) => i)), cfg = { mapa, modo: op.modo, n, bases, sem: s.int(1, 2 ** 31), nivel: op.nivel, gente: gente.map((g, i) => ({ time: g.time, facil: op.facil && !!g.id, f: g.id ? 0 : fs[i % fs.length] })) }, v = criar(cfg);
    return { js, gente, cfg, op, fase: "contagem", prazo: agora + seg(6), t0: agora + seg(6), passo: 0, dura: o.semTempo || junto ? 0 : (op.minutos * 60_000) / TQ, semTempo: !!o.semTempo, foto: tirarFoto(v), feitas: "", fila: [], sai: [], seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], vez: gente.map(() => 0), sinal: gente.map(() => 0), fora: [], chefe: js[0].id, pulou: [], pontos: [], fim: null };
  },
  agir(e, id, a, _s, agora) {
    const i = quemE(e, id), v = a.v;
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (e.fase === "conta") { if (a.tipo === "pular") { if (!e.pulou.includes(id)) e.pulou.push(id); if (e.js.every((j) => e.pulou.includes(j.id) || e.fora.includes(j.id))) e.prazo = agora; } else if (a.tipo !== "e") throw new Recusa("A partida acabou."); return; } // um comando que já vinha vindo não é erro
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.fase !== "jogo") throw new Recusa("Espere a largada."); return acabar(e, agora); }
    let meus = 0; for (let k = 1; k < e.fila.length; k += 4) if (e.fila[k] === i) meus++;
    if (a.tipo === "e") {
      if (typeof v !== "string" || v.length !== 7) throw new Recusa("Agora não dá."); const p = le(v, 0, 3), n = le(v, 3, 4); if (p < 0 || n < 0 || n >= MAX_CMD) throw new Recusa("Agora não dá."); if (meus > 40) return;
      // O comando vale no passo em que o dedo mexeu. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
      const x = viva(e), tarde = e.fase === "jogo" && p <= e.passo ? 1 : 0; x.tarde.push(tarde); if (x.tarde.length > 60) x.tarde.shift(); x.folga += tarde; if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 9 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
      return marcar(e, i, 0, n, Math.min(p, e.passo + ATRASO[1] + 10));
    }
    if (meus > 40) return;
    if (a.tipo === "f") { if (!Number.isInteger(v) || (v          ) < 0 || (v          ) >= FERRAMENTAS.length) throw new Recusa("Essa ferramenta não existe."); return marcar(e, i, 1, v          , 0); }
    if (a.tipo === "facil") return marcar(e, i, 2, v === true ? 1 : 0, 0);
    if (a.tipo === "sinal") { if (!Number.isInteger(v) || (v          ) < 0 || (v          ) > 5) throw new Recusa("Agora não dá."); if (e.fase !== "jogo" || agora - e.sinal[i] < 1500) return; e.sinal[i] = agora; return marcar(e, i, 3, v          , 0); }
    if (a.tipo === "pular") return; throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "jogo"; e.t0 = e.prazo; }
    if (e.fase === "conta" && agora >= e.prazo) e.fase = "fim"; if (e.fase !== "jogo") return;
    let ate = Math.floor((agora - e.t0) / TQ) - e.atraso; if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * TQ; ate = e.passo + PARADA; } // a sala dormiu: continua de onde parou, sem correr atrás
    const x = viva(e); while (e.passo < ate) { umPasso(e, x, s); if (acabou(e, x.v)) return acabar(e, agora); }
  },
  ritmo: (e) => (e.fase === "jogo" ? TQ : 0),
  vivo(e, tudo) {
    if (tudo) { let f = ""; for (let k = 0; k < e.fila.length; k += 4) f += letra(e.fila[k], e.fila[k + 1], e.fila[k + 2], e.fila[k + 3]); return { s: e.seq, p: e.passo, f: e.foto, e: e.feitas + f, u: e.mandado, t0: e.t0 }; }
    if (e.fase !== "jogo" || (!e.sai.length && e.passo - e.mandado < 2)) return null;
    const v                          = { s: ++e.seq, p: e.passo }; let t = ""; for (let k = 0; k < e.sai.length; k += 4) t += escreve(Math.min(89, e.sai[k] - e.mandado), 1) + escreve(e.sai[k + 1] * 4 + e.sai[k + 2], 1) + (e.sai[k + 2] ? escreve(e.sai[k + 3], 1) : escreve(e.sai[k + 3], 4));
    if (t) v.e = t; if (e.passo - e.conferido >= 100) { e.conferido = e.passo; v.h = resumo(viva(e).v); } e.sai = []; e.mandado = e.passo; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = quemE(e, id); if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    const j = viva(e).v.j[i]; return { titulo: ganhou(e, i) ? "Vitória!" : undefined, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, i), { t: "texto", v: `Você pintou ${Math.round(j.pt / 16)} m² com ${FERRAMENTAS[j.f].nome}.` }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", ...(e.fim .ganhou >= 0 ? { confete: "fim" } : {}), blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, -1), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim && e.fase === "fim" ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  /** Em "pintar mais", ninguém vê a porcentagem antes da contagem: é a surpresa do fim. */
  placar: (e)                      => (e.fase === "conta" || (e.op.modo === 0 && !e.fim) || !e.pontos.length ? undefined : e.pontos.map((p, t) => ({ nome: e.op.modo === 3 ? "Mapa pintado" : TIMES[t].nome, pontos: p, cor: TIMES[t].cor }))),
  relogioCorre: (e) => e.fase !== "fim",
  espera: (e) => (e.fase === "jogo" ? 1 : e.prazo),
  faltam: (e) => (e.fase === "jogo" ? null : []), // a partida está andando: o "Continuar" pergunta antes de acabar com ela
  continuar(e, agora) { if (e.fase !== "jogo") return false; acabar(e, agora); return true; },
  segredos: () => [],
  bot(e, id, s) {
    const i = quemE(e, id); if (i < 0) return null; if (e.fase === "conta") return { tipo: "pular" }; if (e.fase !== "jogo") return null; const x = viva(e);
    return { tipo: "e", v: escreve(e.passo + 1, 3) + escreve(pensar(x.v, x, i, s, 1), 4) };
  },
};
export const jogo = explicar(base, fazer);
