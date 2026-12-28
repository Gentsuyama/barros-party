// 70. Tanques de Massinha: ande com um dedo, mire com o outro, quebre blocos, cresça e escolha canhões. Quem vira massinha volta logo, com parte do nível.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/tanque/motor.js): a sala manda só os dedos de cada um, e cada aparelho refaz a arena.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=4dcc2e86f7";
import { DOIS_TIMES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=4dcc2e86f7";
import { CANHOES } from "../../especiais/tanque/canhoes.js?v=4dcc2e86f7";
import { ESCOLHE, FACIL, GRADE, JOGA, PASSO, SEG, vale } from "../../especiais/tanque/conta.js?v=4dcc2e86f7";
import { andar, CHEFAO, criar, daFoto, LIVRE, MEIO, resumo, sobrou, TIMES, tirarFoto } from "../../especiais/tanque/motor.js?v=4dcc2e86f7";
import { menteNova, pensar } from "../../especiais/tanque/robos.js?v=4dcc2e86f7";

                                                                                                                                      // tema -1: sorteado
                                                                                
                                                                                                                                                                         
                                                                                                                                            
               
                                                                                                            
                                                                                            
                                                                                                                         
                                                                                                                                   
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const MODOS = [
  { nome: "Cada um por si", emoji: "💥", nota: "Quem fizer mais pontos vence." },
  { nome: "Dois times", emoji: "👥", nota: "Vale a soma dos pontos do time." },
  { nome: "Dono do meio", emoji: "👑", nota: "Fique no círculo do meio o maior tempo." },
  { nome: "Bolotão", emoji: "👾", nota: "Todos juntos contra o chefão de massinha." },
]         ;
export const TEMAS = ["🧺 Toalha de piquenique", "📐 Papel de escola", "🌙 Noite no quarto"];
const ATRASO = [2, 8], ADIANTE = 3, FOTO = 160, PARADA = 30, RESPIRO = 30; // passos
const PADRAO           = { modo: 0, minutos: 4, facil: false, robos: 1, tema: -1, renasce: true };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "modo" && typeof a.v === "string" && /^[0-3]$/.test(a.v)) p.modo = Number(a.v)                    ;
    else if (a.tipo === "minutos") p.minutos = roda([3, 4, 6]         , p.minutos);
    else if (a.tipo === "robos") p.robos = roda([1, 2, 0]         , p.robos);
    else if (a.tipo === "facil") p.facil = !p.facil;
    else if (a.tipo === "renasce") p.renasce = !p.renasce;
    else if (a.tipo === "tema") p.tema = roda([-1, 0, 1, 2], p.tema);
    else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "escolha", id: "modo", colunas: 2, marcada: String(p.modo), opcoes: MODOS.map((m, i) => ({ v: String(i), emoji: m.emoji, rotulo: m.nome, nota: m.nota })) },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? "O tanque atira sozinho e os robôs pegam leve." : "Cada um pode ligar o Fácil só para si." },
    ...(p.modo === CHEFAO ? [] : [{ t: "botao"         , id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce ? "Quem vira massinha volta logo, com parte do nível." : "Mata-mata: quem vira massinha sai. Vence quem ficar de pé." }]), // contra o Bolotão já valem os corações
    { t: "botao", id: "minutos", rotulo: `⏱️ ${p.minutos} minutos`, nota: "Vale no jogo com tempo." },
    { t: "botao", id: "robos", rotulo: ["Sem robôs", "🤖 Alguns robôs", "🤖 Muitos robôs"][p.robos], nota: ["Só gente. Sozinho, sempre tem.", "Completam até 6.", "Completam até 12."][p.robos] },
    { t: "botao", id: "tema", rotulo: p.tema < 0 ? "🎲 Mesa sorteada" : TEMAS[p.tema], nota: "É só o visual." },
  ] }),
  papeis: () => [],
};

// ---------- a arena viva: fica fora do estado, e se refaz da foto mais os dedos (o estado continua JSON puro e pequeno) ----------
                                                                      
const vivas = new WeakMap              ();
const daVez = (t          , passo        ) => { let r                            = null; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) (r ??= []).push([t[i + 1], t[i + 2]]); return r; };
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.w.passo === e.passo) return x;
  const w = daFoto(e.cfg, e.foto); while (w.passo < e.passo) andar(w, daVez(e.feitas, w.passo + 1));
  vivas.set(e, x = { w, mentes: e.gente.map((g) => menteNova(g.jeito)), tarde: [], folga: 0 }); return x;
}
/** Marca um dedo para um passo que ainda não aconteceu. Os aparelhos ficam sabendo antes de a sala chegar lá. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i]); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

/** A nota de cada um: pontos, segundos no meio, ou dano no chefão (que também vira ponto). */
const medir = (e        , w     ) => { e.notas = w.j.map((j     ) => (e.cfg.modo === MEIO ? Math.floor(j.meio / SEG) : j.pts)); if (e.cfg.modo === TIMES) e.notas.push(...w.pontos); };
const doTime = (e        , t        ) => e.notas[e.gente.length + t] ?? 0;

function largar(e        , agora        ) {
  const w = criar(e.cfg); e.foto = tirarFoto(w); vivas.set(e, { w, mentes: e.gente.map((g) => menteNova(g.jeito)), tarde: [], folga: 0 });
  e.fase = "contagem"; e.prazo = e.t0 = agora + seg(4); medir(e, w);
}
function acabar(e        ) {
  const { w } = viva(e), { modo, giga, lados } = e.cfg; medir(e, w); const nota = e.notas, destaques           = [];
  const ordem = e.gente.map((_, i) => i).filter((i) => i !== giga).sort((a, b) => valor(e, w, b) - valor(e, w, a) || w.j[b].pts - w.j[a].pts || a - b), acabou = sobrou(w);
  const topo = (c        , min        , f                                  ) => { const m = Math.max(...ordem.map((i) => w.j[i][c])); if (m >= min) destaques.push(f(lista(ordem.filter((i) => w.j[i][c] === m).slice(0, 3).map((i) => e.gente[i].nome)), m)); };
  if (modo !== CHEFAO) topo("abates", 1, (q, m) => `🎯 Mais rivais derretidos: ${q}, ${m}`); topo("quebrou", 5, (q, m) => `🧱 Mais blocos quebrados: ${q}, ${m}`); topo("topo", 3, (q, m) => `⭐ Maior nível: ${q}, ${m}`);
  let vencedores           = [], texto        ; const gente = (is          ) => is.flatMap((i) => e.gente[i].id ?? []);
  if (modo === CHEFAO) { if (!w.j[giga].vivo) { vencedores = gente(ordem); texto = "Vocês derreteram o Bolotão!"; } else texto = `${w.cora <= 0 ? "Acabaram os corações." : e.semTempo ? "A partida parou." : "O tempo acabou."} O Bolotão ficou com ${Math.max(1, Math.ceil((w.j[giga].hp * 100) / vidaDoGiga(e)))}% da força.`; }
  else if (modo === TIMES) { const a = doTime(e, 0), b = doTime(e, 1), va = valorDoTime(e, w, 0), vb = valorDoTime(e, w, 1), t = va > vb ? 0 : 1; vencedores = va === vb ? [] : gente(ordem.filter((i) => lados[i] === t)); texto = va === vb ? (va < 1e7 ? "Empate! Os dois times caíram juntos." : `Empate em ${a}!`) : acabou ? `${DOIS_TIMES[t].nome} venceu: o outro time derreteu inteiro!` : `${DOIS_TIMES[t].nome} venceu: ${Math.max(a, b)} a ${Math.min(a, b)}!`; }
  else { // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
    const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, m = nota[contra[0]], topo = valor(e, w, contra[0]), iguais = contra.filter((i) => valor(e, w, i) === topo), fora = topo < 1e7, vale = m || fora || acabou; vencedores = vale ? gente(iguais) : [];
    texto = acabou && !fora ? `${e.gente[iguais[0]].nome} ficou de pé até o fim e venceu!` : fora ? `${lista(iguais.map((i) => e.gente[i].nome))} ${iguais.length > 1 ? "duraram mais e empataram na frente" : "durou mais e venceu"}!` : m ? `${lista(iguais.map((i) => e.gente[i].nome))} ${iguais.length > 1 ? "empataram" : "venceu"} com ${m} ${modo === MEIO ? (m === 1 ? "segundo no meio" : "segundos no meio") : m === 1 ? "ponto" : "pontos"}!` : "O jogo parou antes do primeiro ponto."; if (vale && !vencedores.length) texto += mata(e) ? ` Você ficou em ${ordem.indexOf(pessoas[0]) + 1}º lugar.` : ` ${e.gente[pessoas[0]].nome} ficou em ${ordem.indexOf(pessoas[0]) + 1}º.`;
  }
  e.fim = { ordem, destaques, texto, vencedores, nota: [...nota], canhao: w.j.map((j     ) => j.cl), ...(mata(e) ? { saiu: w.j.map((j     ) => j.saiu) } : {}) }; e.fase = "fim"; e.foto = ""; e.feitas = []; e.fila = []; e.sai = [];
}
const mata = (e        ) => e.cfg.renasce === false;
/** No mata-mata, quem está de pé fica na frente de quem saiu; entre os que saíram, vale quem durou mais. */
const valor = (e        , w     , i        )         => (!mata(e) || w.j[i].vivo ? 1e7 + e.notas[i] : w.j[i].saiu);
const valorDoTime = (e        , w     , t        )         => { const is = e.cfg.lados.flatMap((l, i) => (l === t ? [i] : [])); return !mata(e) || is.some((i) => w.j[i].vivo) ? 1e7 + doTime(e, t) : Math.max(...is.map((i) => w.j[i].saiu)); };
const vidaDoGiga = (e        ) => criar(e.cfg).j[e.cfg.giga].hp;

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { w } = x;
  for (const [i, g] of e.gente.entries()) if (i !== e.cfg.giga && (p + i) % 4 === 0 && (!g.id || e.fora.includes(g.id))) { const m = x.mentes[i], c = pensar(w, i, m, () => s.real()); if (c !== m.era || c >= ESCOLHE) { if (c < ESCOLHE) m.era = c; marcar(e, i, c, p + ADIANTE); } } // robô, ou alguém que caiu da rede
  const vs = daVez(e.fila, p);
  if (vs) { const resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]); e.fila = resta; }
  andar(w, vs); e.passo = p; if (p % 20 === 0) medir(e, w);
  if (p % FOTO === 0) { e.foto = tirarFoto(w); e.feitas = []; }
  if (p % 200 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde nos últimos segundos: a sala volta a andar mais perto
}
/** Mata-mata: sobrou um lado, ou já não há gente de verdade jogando. Espera um instante para todos verem a última queda. */
function sobrouUm(e        , w     )          { const ultimo = Math.max(...w.j.map((j     ) => j.saiu)); return !!ultimo && e.passo - ultimo >= RESPIRO && (sobrou(w) || !e.gente.some((g, i) => g.id && w.j[i].vivo)); }
function decidido(e        , w     )          {
  if (w.fim || (mata(e) && sobrouUm(e, w))) return true; if (!e.semTempo) return e.passo >= e.cfg.dura; if (e.passo % 20 || mata(e)) return false;
  return e.cfg.modo === TIMES ? Math.max(...w.pontos) >= e.meta : e.cfg.modo === CHEFAO ? false : Math.max(...e.notas) >= e.meta;
}

// ---------- as telas ----------
const modoDe = (e        ) => (mata(e) ? { ...MODOS[e.cfg.modo], nota: `Mata-mata: quem derrete sai. Vence ${e.cfg.modo === TIMES ? "o time que" : "quem"} ficar de pé.` } : MODOS[e.cfg.modo]);
const dados = (e        , eu        ) => ({
  cheia: true, fase: e.fase, eu, serie: e.cfg.semente, cfg: e.cfg, tema: e.tema, t0: e.t0, prazo: e.fase === "pronto" && !e.semTempo ? e.prazo : null, semTempo: e.semTempo, meta: e.meta, gente: e.gente.map((g) => ({ id: g.id, nome: g.nome, boneco: g.boneco })),
  times: e.cfg.modo === TIMES ? DOIS_TIMES : null, chefe: eu >= 0 && e.gente[eu].id === e.chefe, prontos: e.gente.map((g) => !g.id || e.prontos.includes(g.id)), modo: modoDe(e),
});
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "tanque", dados: dados(e, eu) });
const relogio = (passos        ) => { const t = Math.floor(passos / SEG); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
const tabela = (e        ) => ({ t: "lista"         , itens: e.fim .ordem.map((i) => ({ texto: `${e.gente[i].nome}${e.gente[i].id ? "" : " 🤖"} · ${CANHOES[e.fim .canhao[i]].nome}`, extra: e.fim .saiu?.[i] ? `saiu com ${relogio(e.fim .saiu[i])}` : e.cfg.modo === MEIO ? `${e.fim .nota[i]} s` : String(e.fim .nota[i]), ...(e.cfg.modo === TIMES ? { cor: DOIS_TIMES[e.cfg.lados[i]].cor } : e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });
function fazer(e        , id               )                {
  const m = modoDe(e);
  if (e.fase === "fim") return { agora: "Veja até onde cada tanque chegou.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam a arena inteira por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  if (e.fase === "pronto") return { agora: e.prontos.includes(id) ? "Pronto! Espere os outros." : "Toque em Pronto.", porque: `${m.nome}: ${m.nota}` };
  if (mata(e)) return { agora: "Quebre blocos, cresça e fique de pé.", porque: "Mata-mata: quem vira massinha sai. Vence quem durar mais." };
  return { agora: ["Quebre blocos, cresça e derreta os rivais.", "Quebre blocos e ajude o seu time.", "Fique dentro do círculo do meio.", "Derretam o Bolotão juntos."][e.cfg.modo], porque: "Um dedo anda, o outro mira e atira. Cresceu? Escolha um canhão." };
}

const base                 = {
  numero: 70,
  preparo,
  times: (_n, op) => ((op.preparo                        )?.modo === TIMES ? DOIS_TIMES : null),
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return e.cfg.modo === TIMES && i >= 0 ? e.cfg.lados[i] : null; },
  iniciar(js, op, s, agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, jeito: 0.55 }));
    let faltam = Math.max(0, (c.robos === 2 ? 12 : c.robos === 1 || js.length === 1 ? (c.modo === CHEFAO ? 4 : 6) : 0) - js.length); if (c.modo === CHEFAO && c.robos === 0) faltam = 0; // contra o Bolotão dá para ir sozinho
    if (c.modo === TIMES && c.robos && (js.length + faltam) % 2 && js.length + faltam < 16) faltam++;
    const nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: livres[i % livres.length] ?? i, jeito: Math.round((c.facil ? 0.05 + s.real() * 0.25 : 0.15 + s.real() * 0.5) * 100) / 100 });
    let giga = -1; if (c.modo === CHEFAO) { giga = gente.length; gente.push({ id: null, nome: "Bolotão", boneco: 7, jeito: 0 }); }
    const times = c.modo === TIMES ? repartir(js, 2, s) : null, lados = gente.map((g, i) => (times ? (g.id ? timeEm(times, g.id)  : -1) : c.modo === CHEFAO ? (i === giga ? 1 : 0) : i));
    if (times) lados.forEach((l, i) => { if (l < 0) lados[i] = lados.filter((q) => q === 0).length <= lados.filter((q) => q === 1).length ? 0 : 1; });
    const n = gente.length, cfg      = { semente: s.int(1, 2 ** 31 - 1), n, modo: c.modo, lados, gente: js.length, facil: gente.map((g) => !!g.id && c.facil), dura: c.minutos * 60 * SEG, manso: c.facil, giga, renasce: c.modo === CHEFAO || c.renasce !== false };
    return {
      js, gente, cfg, tema: c.tema < 0 ? s.int(0, TEMAS.length - 1) : c.tema, prontos: [], semTempo: !!op.semTempo, meta: c.modo === MEIO ? 60 : c.modo === TIMES ? 1500 * n : 4000,
      fase: "pronto", prazo: agora + seg(25), t0: 0, passo: 0, foto: "", feitas: [], fila: [], sai: [], vez: gente.map(() => 0), seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], fora: [], chefe: js[0].id, notas: gente.map(() => 0), fim: null,
    };
  },
  agir(e, id, a) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (a.tipo === "d" && Array.isArray(a.v) && e.fase === "fim") return; // o dedo soltou quando já tinha acabado: não é erro de ninguém
    if (e.fase === "fim") { if (a.tipo === "acabar") return; throw new Recusa("O jogo já acabou."); } // segundo toque em Acabar: não vira aviso em cima dos botões
    if (a.tipo === "facil") {
      if (typeof a.v !== "boolean") throw new Recusa("Escolha sim ou não.");
      if (e.fase === "pronto") { e.cfg.facil[i] = a.v; return; } if (contaDe(e, i) > 10) return;
      marcar(e, i, FACIL + (a.v ? 1 : 0), e.passo + 1); return;
    }
    if (a.tipo === "pronto") { if (e.fase === "pronto" && !e.prontos.includes(id)) e.prontos.push(id); return; } // tocou no instante em que começou
    if (a.tipo === "acabar" || a.tipo === "seguir") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (a.tipo === "seguir") { if (e.fase === "pronto") e.prontos = e.js.map((j) => j.id); return; } if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return acabar(e); }
    if (e.fase === "pronto") throw new Recusa("Ainda não começou.");
    const v = a.v            ; if (a.tipo !== "d" || !Array.isArray(v) || v.length !== 2 || !Number.isInteger(v[0]) || !(vale(v[1]) || (mata(e) && Number.isInteger(v[1]) && v[1] >= JOGA && v[1] < JOGA + GRADE ** 2))) throw new Recusa("Agora não dá.");
    if (!!viva(e).w.j[i].saiu !== v[1] >= JOGA) return; // quem saiu do mata-mata só joga blocos; quem está de pé só dirige
    if (contaDe(e, i) > 14) return; // ninguém mexe tantas vezes assim
    // O dedo vale no passo em que mexeu. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[0] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde; if (tarde && x.tarde.reduce((q, z) => q + z, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[1], Math.min(v[0], e.passo + ATRASO[1] + 10));
  },
  tempo(e, agora, s) {
    if (e.fase === "pronto" && (agora >= e.prazo || e.js.every((j) => e.prontos.includes(j.id) || e.fora.includes(j.id)))) return largar(e, agora);
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "corrida"; e.t0 = e.prazo; }
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu (recarregou, tela apagada): continua de onde parou, sem correr atrás
    const x = viva(e); while (e.passo < ate) { umPasso(e, x, s); if (decidido(e, x.w)) return acabar(e); }
  },
  ritmo: (e) => (e.fase === "corrida" ? PASSO : 0),
  vivo(e, tudo) {
    if (tudo) return e.foto ? { r: e.cfg.semente, s: e.seq, p: e.passo, t: e.t0, f: e.foto, e: [...e.feitas, ...e.fila] } : null;
    if (e.fase !== "corrida" || e.passo - e.mandado < (e.sai.length ? 1 : 3)) return null;
    const v                          = { r: e.cfg.semente, s: ++e.seq, p: e.passo };
    if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo)); // o passo vai como distância: número curto
    if (e.passo - e.conferido >= 60) { e.conferido = e.passo; v.h = resumo(viva(e).w); v.t = e.t0; }
    e.sai = []; e.mandado = e.passo; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id);
    if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    return { titulo: e.cfg.modo === TIMES || e.cfg.modo === CHEFAO || i < 0 ? undefined : `Você ficou em ${e.fim .ordem.indexOf(i) + 1}º lugar`, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)          => (e.cfg.modo === TIMES ? DOIS_TIMES.map((t, i) => ({ nome: t.nome, pontos: doTime(e, i), cor: t.cor })) : e.gente.flatMap((g, i) => (i === e.cfg.giga ? [] : [{ nome: g.nome, pontos: e.notas[i], ...(g.id ? { jogador: g.id } : {}) }]))),
  relogioCorre: (e) => e.fase === "contagem" || e.fase === "corrida",
  espera: (e) => (e.fase === "corrida" ? 1 : e.prazo),
  faltam: (e) => (e.fase === "pronto" ? e.js.filter((j) => !e.prontos.includes(j.id) && !e.fora.includes(j.id)).map((j) => j.id) : e.fase === "corrida" ? null : []),
  continuar(e) { if (e.fase !== "corrida") return false; acabar(e); return true; },
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0) return null;
    if (e.fase === "pronto") return e.prontos.includes(id) ? null : { tipo: "pronto" };
    if (e.fase !== "corrida") return null;
    const x = viva(e); return { tipo: "d", v: [e.passo + 1, pensar(x.w, i, x.mentes[i], () => s.real())] };
  },
};
/** Quantos dedos desta pessoa ainda estão na fila. */
const contaDe = (e        , i        ) => { let n = 0; for (let k = 1; k < e.fila.length; k += 3) if (e.fila[k] === i) n++; return n; };
void LIVRE;
export const jogo = explicar(base, fazer);
