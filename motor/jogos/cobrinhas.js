// 61. Cobrinhas: cresce comendo e tenta cercar os outros. Quem bate no corpo de alguém vira comida e já volta.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/cobrinhas/motor.js): a sala manda só as viradas, cada aparelho refaz o resto.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=02de06fb7f";
import { DOIS_TIMES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=02de06fb7f";
import { menteNova, pensar,            } from "./conteudo/cobrinhas-robo.js?v=02de06fb7f";
import { ARENAS } from "../../especiais/cobrinhas/arenas.js?v=02de06fb7f";
import { andar, contaVidas, criar, daFoto, FACIL, PASSO, resumo, tirarFoto } from "../../especiais/cobrinhas/motor.js?v=02de06fb7f";
import { ENFEITES } from "../../especiais/cobrinhas/enfeites.js?v=02de06fb7f";

                                                                                                                                                             // arena -1: sorteada
                                                                 
                                                                                                                         
                                                                                                                                                                                         
               
                                                                                                  
                                                                                                                        
                                                                                                                             
                                                                                                                                                                  
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const MODOS = [
  { nome: "Cada um por si", emoji: "🐍", nota: "A maior cobrinha no fim vence." },
  { nome: "Duas equipes", emoji: "👥", nota: "Soma o tamanho da equipe. Amigo não derruba." },
  { nome: "Pega-frutas", emoji: "🍍", nota: "Pegue a fruta da outra equipe e traga para a sua cesta." },
  { nome: "Arena que encolhe", emoji: "⭕", nota: "Duas vidas. O último em pé vence." },
  { nome: "Cobra gigante", emoji: "🐲", nota: "Todos juntos: morda a ponta do rabo dela." },
]         ;
const ATRASO = [2, 8], ADIANTE = 3, FOTO = 160, PARADA = 30, FRUTAS = 4, RESPIRO = 30; // passos
const TIMES = [DOIS_TIMES[0], DOIS_TIMES[1]];

const PADRAO           = { modo: 0, arena: -1, minutos: 3, facil: false, poderes: true, robos: 1, renasce: true };
/** Nas frutas e contra a gigante todos precisam voltar: ali não há mata-mata. */
const podeMata = (p          ) => p.modo === 0 || p.modo === 1 || p.modo === 3;
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "minutos") p.minutos = roda([2, 3, 5]         , p.minutos);
    else if (a.tipo === "robos") p.robos = roda([1, 2, 0]         , p.robos);
    else if (a.tipo === "facil" || a.tipo === "poderes" || a.tipo === "renasce") p[a.tipo] = !p[a.tipo];
    else if (a.tipo === "modo" && typeof a.v === "string" && /^[0-4]$/.test(a.v)) p.modo = Number(a.v)                    ;
    else if (a.tipo === "arena" && typeof a.v === "string" && (a.v === "-1" || (/^\d{1,2}$/.test(a.v) && Number(a.v) < ARENAS.length))) p.arena = Number(a.v);
    else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "escolha", id: "modo", colunas: 2, marcada: String(p.modo), opcoes: MODOS.map((m, i) => ({ v: String(i), emoji: m.emoji, rotulo: m.nome, nota: m.nota })) },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? (podeMata(p) && !p.renasce ? "Aguenta duas batidas. Na terceira, sai." : "Bater só encolhe.") : "Cada um pode ligar o Fácil só para si." },
    ...(podeMata(p) ? [{ t: "botao"         , id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.modo === 3 ? (p.renasce ? "Duas vidas para cada um." : "Uma vida só: caiu, saiu.") : p.renasce ? "Quem bate volta logo, um pouco menor." : "Mata-mata: quem bate sai. Vence quem ficar de pé." }] : []),
    { t: "botao", id: "minutos", rotulo: `⏱️ ${p.minutos} minutos`, nota: "Vale no jogo com tempo." },
    { t: "botao", id: "poderes", rotulo: p.poderes ? "✨ Com poderes" : "Sem poderes", nota: p.poderes ? "Ímã, escudo, turbo e outros." : "Só comida." },
    { t: "botao", id: "robos", rotulo: ["Sem robôs", "🤖 Alguns robôs", "🤖 Muitos robôs"][p.robos], nota: ["Só gente. Sozinho, sempre tem.", "Completam até 6.", "Completam até 12."][p.robos] },
    { t: "texto", v: p.arena < 0 ? "🎲 Arena sorteada" : `${ARENAS[p.arena].emoji} ${ARENAS[p.arena].nome}: ${ARENAS[p.arena].regra}` },
    { t: "escolha", id: "arena", colunas: 2, marcada: String(p.arena), opcoes: [{ v: "-1", emoji: "🎲", rotulo: "Sorteada" }, ...ARENAS.map((a, i) => ({ v: String(i), emoji: a.emoji, rotulo: a.nome }))] },
  ] }),
  papeis: () => [],
};

// ---------- a arena viva: fica fora do estado, e se refaz da foto mais as viradas (o estado continua JSON puro e pequeno) ----------
                                                                        
const vivas = new WeakMap              ();
export function viva(e        )       {
  let x = vivas.get(e);
  if (x && x.v.passo === e.passo) return x;
  const v = daFoto(e.cfg, e.foto);
  while (v.passo < e.passo) andar(v, daVez(e.feitas, v.passo + 1));
  vivas.set(e, x = { v, mentes: e.gente.map(menteNova), tarde: [], folga: 0 });
  return x;
}
const daVez = (t          , passo        ) => { const r                     = []; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) r.push([t[i + 1], t[i + 2]]); return r; };
/** Marca uma virada para um passo que ainda não aconteceu. Os aparelhos ficam sabendo antes de a sala chegar lá. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i]); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

const emTime = (e        ) => e.cfg.modo === 1 || e.cfg.modo === 2;
const nomeLado = (e        , l        ) => (emTime(e) ? TIMES[l].nome : e.gente[l].nome);
const mata = (e        ) => e.cfg.renasce === false;
const saiu = (p     ) => p.fant || p.vidas <= 0;
/** Os tamanhos de cada lado: da pessoa ou da soma da equipe. Quem saiu da arena que encolhe vale zero. */
function medir(e        , v     ) {
  const vale = (p     ) => (contaVidas(e.cfg) && saiu(p) ? 0 : p.m);
  e.tam = v.p.map(vale); e.pontos = e.cfg.modo === 2 ? [...v.pontos] : e.cfg.modo === 1 ? [0, 1].map((t) => v.p.reduce((s        , p     , i        ) => s + (e.cfg.lados[i] === t ? vale(p) : 0), 0)) : e.tam;
}

function largar(e        , agora        ) {
  const v = criar(e.cfg, e.semente); e.foto = tirarFoto(v); vivas.set(e, { v, mentes: e.gente.map(menteNova), tarde: [], folga: 0 });
  e.fase = "contagem"; e.prazo = e.t0 = agora + seg(4); medir(e, v);
}

function acabar(e        ) {
  const { v } = viva(e), k = e.gente.length, destaques           = []; medir(e, v);
  const fora = (i        ) => (contaVidas(e.cfg) && !e.tam[i] ? v.p[i].saiu : 1e9);
  const ordem = [...Array(k).keys()].filter((i) => i !== e.cfg.giga).sort((a, b) => fora(b) - fora(a) || e.tam[b] - e.tam[a] || v.p[b].maior - v.p[a].maior || a - b);
  const topo = (c        , que = ordem) => { const m = Math.max(...que.map((i) => v.p[i][c])); return { m, quem: lista(que.filter((i) => v.p[i][c] === m).slice(0, 3).map((i) => e.gente[i].nome)) }; };
  const maior = topo("maior"), cerca = topo("cercou"), firme = topo("caiu");
  destaques.push(`📏 Maior tamanho: ${maior.quem}, ${maior.m}`);
  if (cerca.m > 0) destaques.push(e.cfg.modo === 4 ? `😬 Mais mordidas: ${cerca.quem}, ${cerca.m}` : `🌀 Mais cercadas: ${cerca.quem}, ${cerca.m}`);
  if (firme.m > 1) destaques.push(`💫 Mais trombadas: ${firme.quem}, ${firme.m}`);
  let vencedores           = [], texto        ; const gente = (is          ) => is.flatMap((i) => e.gente[i].id ?? []);
  if (e.cfg.modo === 4) {
    const g = v.p[e.cfg.giga]; if (!g.vivo) { vencedores = gente(ordem); texto = "Vocês venceram a cobra gigante!"; }
    else texto = `${v.cora <= 0 ? "Acabaram os corações." : e.dura && e.passo >= e.dura ? "O tempo acabou." : "A partida parou."} A gigante ficou com ${Math.ceil((g.m * 100) / v.vidaG)}% da força.`;
  } else if (emTime(e)) {
    const [a, b] = e.pontos, dura = [0, 1].map((l) => Math.max(...ordem.filter((i) => e.cfg.lados[i] === l).map(fora))), caiu = mata(e) && dura[0] !== dura[1], t = caiu ? (dura[0] > dura[1] ? 0 : 1) : a > b ? 0 : 1, empate = a === b && !caiu; vencedores = empate ? [] : gente(ordem.filter((i) => e.cfg.lados[i] === t));
    texto = empate ? `Empate em ${a}!` : caiu ? `${TIMES[t].nome} venceu: a outra equipe caiu inteira!` : `${TIMES[t].nome} venceu: ${Math.max(a, b)} a ${Math.min(a, b)}${e.cfg.modo === 2 ? " em frutas" : ""}!`;
  } else {
    // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
    const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, um = contra[0];
    const iguais = e.cfg.modo === 3 ? [um] : contra.filter((i) => e.tam[i] === e.tam[um] && fora(i) === fora(um)); vencedores = gente(iguais);
    texto = e.cfg.modo === 3 ? `${e.gente[um].nome} aguentou mais que todo mundo e venceu!` : `${lista(iguais.map((i) => e.gente[i].nome))} ${iguais.length > 1 ? "empataram" : "venceu"} com tamanho ${e.tam[um]}!`;
    if (mata(e) && fora(um) < 1e9) texto = `${lista(iguais.map((i) => e.gente[i].nome))} ${iguais.length > 1 ? "duraram mais e empataram na frente" : "durou mais e venceu"}!`;
    else if (mata(e) && ordem.filter((i) => fora(i) === 1e9).length === 1) texto = `${e.gente[um].nome} ficou de pé até o fim e venceu!`;
    if (!vencedores.length) texto += ` Você ficou em ${ordem.indexOf(pessoas[0]) + 1}º${mata(e) ? " lugar" : ""}.`;
  }
  e.fim = { ordem, destaques, texto, vencedores, tam: [...e.tam], ...(mata(e) ? { saiu: v.p.map((p     ) => (saiu(p) ? p.saiu : 0)) } : {}) };
  e.foto = null; e.feitas = []; e.fila = []; e.sai = []; e.fase = "fim";
}

const ARTE = (e        , i        ) => (mata(e) ? 0.15 : 0) + // sem outra vida, robô se distrai menos
   (e.cfg.manso ? 0.1 : 0.2) + ((i * 5) % 8) * (e.cfg.manso ? 0.03 : 0.07);
function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { v } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 3 === 0 && (!g.id || e.fora.includes(g.id))) { // robô, ou alguém que caiu da sala
    const c = pensar(v, i, x.mentes[i], s, ARTE(e, i)); if (c !== null) marcar(e, i, c, p + ADIANTE);
  }
  const vs = daVez(e.fila, p), resta           = [];
  for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]);
  e.fila = resta;
  andar(v, vs); e.passo = p;
  if (p % 40 === 0) medir(e, v);
  if (p % FOTO === 0) { e.foto = tirarFoto(v); e.feitas = []; }
  if (p % 200 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde nos últimos segundos: a sala volta a andar mais perto
}
/** Já acabou? */
function decidido(e        , v     )          {
  const { modo, lados, giga } = e.cfg;
  if (modo === 4) return !v.p[giga].vivo || v.cora <= 0 || !!(e.dura && e.passo >= e.dura);
  if (modo === 3) { const de = v.p.filter((p     ) => p.vidas > 0 && !p.fant).length; return de <= 1 || (v.p.length > 1 && v.p.slice(0, e.cfg.gente).every((p     ) => p.vidas <= 0 || p.fant) && e.passo % 400 === 0) || e.passo >= e.cfg.dura + 800; }
  if (mata(e)) { // sobrou um lado só, ou já não há gente de verdade: espera um instante para todos verem a última batida
    const vivos = v.p.map((p     ) => !saiu(p)), ultimo = Math.max(...v.p.map((p     ) => p.saiu)); if (e.dura && e.passo >= e.dura) return true;
    return ultimo > 0 && e.passo - ultimo >= RESPIRO && (new Set(lados.filter((_, i) => vivos[i])).size < 2 || !vivos.slice(0, e.cfg.gente).some(Boolean));
  }
  if (modo === 2) return Math.max(...v.pontos) >= FRUTAS || !!(e.dura && e.passo >= e.dura);
  if (e.dura) return e.passo >= e.dura;
  if (e.passo % 20) return false;
  if (modo === 1) return [0, 1].some((t) => v.p.reduce((s        , p     , i        ) => s + (lados[i] === t ? p.m : 0), 0) >= e.meta);
  return v.p.some((p     ) => p.m >= e.meta);
}

const dados = (e        , eu        ) => ({
  fase: e.fase, eu, cfg: e.cfg, t0: e.t0, dura: e.dura, meta: e.meta, frutas: FRUTAS, gente: e.gente, visual: e.visual, times: emTime(e) ? TIMES : null, chefe: eu >= 0 && e.gente[eu].id === e.chefe,
  prontos: e.gente.map((g) => !g.id || e.prontos.includes(g.id)), ...(e.fase === "fim" ? { ordem: e.fim .ordem, tam: e.fim .tam, ...(e.fim .saiu ? { saiu: e.fim .saiu.map((p) => (p ? relogio(p) : "")) } : {}) } : {}),
});
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "cobrinhas", dados: dados(e, eu) });

function fazer(e        , id               )                {
  const m = MODOS[e.cfg.modo];
  if (e.fase === "fim") return { agora: mata(e) ? "Veja quem ficou de pé." : "Veja como ficou cada cobrinha.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (e.fase === "vestir") return id ? { agora: e.prontos.includes(id) ? "Pronto! Espere os outros." : "Enfeite a sua cobrinha e toque em Pronto.", porque: "É só enfeite: todas andam igual." } : { agora: "Cada um enfeita a sua cobrinha no celular.", porque: `${m.nome}: ${m.nota}` };
  if (!id) return { agora: "Sigam a partida por aqui.", porque: "Cada um joga olhando o próprio celular." };
  if (mata(e)) return { agora: e.cfg.modo === 3 ? "Fique dentro da arena e não bata." : "Coma para crescer e cerque os outros.", porque: "Mata-mata: quem bate sai. Fique de pé até o fim." };
  return { agora: ["Coma para crescer e cerque os outros.", "Coma para crescer. Ajude a sua equipe.", "Pegue a fruta da outra equipe e volte para a sua cesta.", "Fique dentro da arena e não bata.", "Morda a ponta do rabo que brilha."][e.cfg.modo], porque: "Arraste para virar. Segure parado para correr." };
}

const base                 = {
  numero: 61,
  preparo,
  times: (_n, op) => ([1, 2].includes((op.preparo                        )?.modo ?? 0) ? TIMES : null),
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return emTime(e) && i >= 0 ? e.cfg.lados[i] : null; },
  iniciar(js, op, s, agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco })), time = c.modo === 1 || c.modo === 2;
    let faltam = Math.max(0, (c.robos === 2 ? 12 : c.robos === 1 || js.length === 1 ? (c.modo === 4 ? 4 : 6) : 0) - js.length);
    if (c.modo === 4 && c.robos === 0) faltam = 0; // contra a gigante dá para ir sozinho
    if (time && c.robos && (js.length + faltam) % 2 && js.length + faltam < 16) faltam++;
    const nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: livres[i % livres.length] ?? i });
    let giga = -1; if (c.modo === 4) { giga = gente.length; gente.push({ id: null, nome: "Gigantona", boneco: 13 }); }
    const times = time ? repartir(js, 2, s) : null, lados = gente.map((g, i) => (times ? (g.id ? timeEm(times, g.id)  : -1) : c.modo === 4 ? (i === giga ? 1 : 0) : i));
    if (times) lados.forEach((l, i) => { if (l < 0) lados[i] = lados.filter((q) => q === 0).length <= lados.filter((q) => q === 1).length ? 0 : 1; });
    const renasce = c.renasce || !podeMata(c), k = gente.length, passos = (c.minutos * 60_000) / PASSO, arena = c.arena < 0 ? s.int(0, ARENAS.length - 1) : c.arena;
    const n = 2 * Math.round((c.modo === 4 ? 50 + 4 * k : renasce ? 18 + 21 * Math.sqrt(k) : 42 + 17 * Math.sqrt(k)) / 2); // no mata-mata, mais espaço para fugir
    const cfg      = { n, modo: c.modo, arena, lados, facil: gente.map((g) => !!g.id && c.facil), gente: js.length, giga, poderes: c.poderes, dura: passos, manso: c.facil, renasce };
    const visual = gente.map((g, i) => (i === giga ? [8, 9, 0, 4] : [g.boneco % ENFEITES.cores.length, ...(g.id ? [0, 0, 0] : [s.int(0, ENFEITES.estampas.length - 1), s.int(0, ENFEITES.chapeus.length - 1), s.int(0, ENFEITES.rostos.length - 1)])]));
    return {
      js, gente, cfg, visual, prontos: [], semente: s.int(0, 2 ** 31), fase: "vestir", prazo: agora + seg(40), t0: 0, passo: 0, dura: op.semTempo ? 0 : passos, meta: c.modo === 1 ? 110 * k : 220,
      foto: null, feitas: [], fila: [], sai: [], trocas: [], seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], vez: gente.map(() => 0), fora: [], chefe: js[0].id, tam: gente.map(() => 12), pontos: time ? [0, 0] : gente.map(() => 12), fim: null,
    };
  },
  agir(e, id, a) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (a.tipo === "enfeite") {
      const v = a.v            , max = [ENFEITES.cores, ENFEITES.estampas, ENFEITES.chapeus, ENFEITES.rostos].map((l) => l.length);
      if (!Array.isArray(v) || v.length !== 4 || !v.every((q, k) => Number.isInteger(q) && q >= 0 && q < max[k])) throw new Recusa("Escolha um dos enfeites.");
      e.visual[i] = [...v]; if (e.fase === "corrida" && e.trocas.length < 32) e.trocas.push([i, ...v]); return;
    }
    if (a.tipo === "facil") {
      if (typeof a.v !== "boolean") throw new Recusa("Agora não dá.");
      if (e.fase === "vestir") { e.cfg.facil[i] = a.v; return; }
      if (e.fase !== "corrida" || contaVidas(e.cfg)) throw new Recusa(contaVidas(e.cfg) ? "Nesta partida, escolha o Fácil antes de começar." : "Espere a largada.");
      if (e.fila.length > 24 * e.gente.length) return;
      e.cfg.facil[i] = a.v; return marcar(e, i, FACIL + (a.v ? 1 : 0), e.passo + 1);
    }
    if (a.tipo === "pronto") { if (e.fase !== "vestir") throw new Recusa("Já começou."); if (!e.prontos.includes(id)) e.prontos.push(id); return; }
    if (e.fase === "vestir") throw new Recusa("Ainda não começou.");
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return acabar(e); }
    const v = a.v            ;
    if (a.tipo !== "vira" || !Array.isArray(v) || v.length !== 2 || !Number.isInteger(v[0]) || !Number.isInteger(v[1]) || v[1] < 0 || v[1] >= FACIL) throw new Recusa("Agora não dá.");
    if (e.fila.reduce((q, w, k) => q + (k % 3 === 1 && w === i ? 1 : 0), 0) > 10) return; // ninguém vira tantas vezes assim
    // A virada vale no passo em que o dedo virou. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[0] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde;
    if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[1], Math.min(v[0], e.passo + ATRASO[1] + 10));
  },
  tempo(e, agora, s) {
    if (e.fase === "vestir" && (agora >= e.prazo || e.js.every((j) => e.prontos.includes(j.id) || e.fora.includes(j.id)))) return largar(e, agora);
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "corrida"; e.t0 = e.prazo; }
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu: continua de onde parou, sem correr atrás
    const x = viva(e);
    while (e.passo < ate) { umPasso(e, x, s); if (decidido(e, x.v)) return acabar(e); }
  },
  ritmo: (e) => (e.fase === "corrida" ? PASSO : 0),
  vivo(e, tudo) {
    if (tudo) return e.foto ? { s: e.seq, p: e.passo, t: e.t0, f: e.foto, e: [...e.feitas, ...e.fila], g: e.visual.map((q, i) => [i, ...q]) } : null;
    if (e.fase !== "corrida" || (!e.sai.length && !e.trocas.length && e.passo - e.mandado < 2)) return null;
    const v                          = { s: ++e.seq, p: e.passo };
    if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo)); // o passo vai como distância: número curto
    if (e.trocas.length) v.g = e.trocas;
    if (e.passo - e.conferido >= 100) { e.conferido = e.passo; v.h = resumo(viva(e).v); v.t = e.t0; }
    e.sai = []; e.trocas = []; e.mandado = e.passo;
    return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id);
    if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    return { titulo: e.cfg.modo === 4 || emTime(e) ? undefined : `Você ficou em ${e.fim .ordem.indexOf(i) + 1}º lugar`, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, i), ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, -1), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)          => (emTime(e) ? TIMES.map((t, i) => ({ nome: t.nome, pontos: e.pontos[i], cor: t.cor })) : e.gente.flatMap((g, i) => (i === e.cfg.giga ? [] : [{ nome: g.nome, pontos: e.tam[i], ...(g.id ? { jogador: g.id } : {}) }]))),
  relogioCorre: (e) => e.fase === "contagem" || e.fase === "corrida",
  espera: (e) => (e.fase === "vestir" || e.fase === "contagem" ? e.prazo : 1),
  faltam: (e) => (e.fase === "vestir" ? e.js.filter((j) => !e.prontos.includes(j.id) && !e.fora.includes(j.id)).map((j) => j.id) : e.fase === "corrida" ? null : []),
  continuar(e) { if (e.fase !== "corrida") return false; acabar(e); return true; },
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0) return null;
    if (e.fase === "vestir") return s.real() < 0.5 ? { tipo: "pronto" } : { tipo: "enfeite", v: [s.int(0, 11), s.int(0, 9), s.int(0, 11), s.int(0, 7)] };
    if (e.fase !== "corrida") return null;
    const x = viva(e), c = pensar(x.v, i, x.mentes[i], s, 0.5);
    return c === null ? null : { tipo: "vira", v: [e.passo + 1, c] };
  },
};
const relogio = (passos        ) => { const t = Math.floor((passos * PASSO) / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
const tabela = (e        ) => ({ t: "lista"         , itens: e.fim .ordem.map((i) => ({ texto: e.gente[i].nome + (e.gente[i].id ? "" : " 🤖"), extra: e.fim .saiu?.[i] ? `saiu com ${relogio(e.fim .saiu[i])}` : String(e.fim .tam[i]), ...(emTime(e) ? { cor: TIMES[e.cfg.lados[i]].cor } : e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });

export const jogo = explicar(base, fazer);
