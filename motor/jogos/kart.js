// 55. Kart de Massinha: corrida em 3D com derrapagem, poderes e copa. Cada um corre no próprio aparelho; a TV só assiste.
// A corrida é uma conta que dá sempre o mesmo resultado (web/especiais/kart/motor.js): pela rede passam só os comandos de cada um, e os robôs nem isso.
import { PALCO, Recusa,                                                                                           } from "./contrato.js?v=e68027fb61";
import { DOIS_TIMES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=e68027fb61";
import { andar, AUTO, criar, daFoto, FACIL, KARTS, LARGA, palpite, PASSO, PILOTOS, resumo, tirarFoto } from "../../especiais/kart/motor.js?v=e68027fb61";
import { ARENAS, PISTAS, TODAS } from "../../especiais/kart/pistas.js?v=e68027fb61";

                                                       
                                                                                                                                                                      
                                                                                                                                               
                                                                                                                                                                                                                                                                                  
                                                                                         
               
                                                                                                                                                   
                                                                                                                                                                                                                         
                                                                                                                                                                                                                                                               
                                                 
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
export const PONTOS = [20, 16, 13, 11, 9, 7, 6, 5, 4, 3, 2, 1];
const ATRASO = [2, 8], ADIANTE = 3, FOTO = 160, PARADA = 50, SUMIU = 375, SINAIS = 6; // em passos; sumiu: 15 s sem mexer em nada, um robô dirige até a pessoa voltar
const ESPERA = seg(45), TABELA = seg(14), BATALHA = 150; // segundos de batalha

const PADRAO           = { modo: "corrida", pista: "sorteio", qual: 0, nivel: 3, robos: 8, equipes: false, facil: false };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
const NIVEL = ["🤖 Robôs calmos", "🤖 Robôs médios", "🤖 Robôs craques", "🤖 Robôs misturados"];
const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "modo") { if (!["corrida", "copa", "relogio", "batalha"].includes(a.v          )) throw new Recusa("Escolha uma das opções."); p.modo = a.v        ; }
    else if (a.tipo === "pista") p.pista = roda(["sorteio", "voto", "escolho"]         , p.pista);
    else if (a.tipo === "qual") { const q = typeof a.v === "string" ? TODAS.findIndex((x) => x.id === a.v) : -1; if (q < 0 || (p.modo === "batalha") !== !!TODAS[q].arena) throw new Recusa("Escolha uma das pistas."); p.qual = q; }
    else if (a.tipo === "nivel") p.nivel = roda([0, 1, 2, 3]         , p.nivel);
    else if (a.tipo === "robos") p.robos = roda([8, 12, 0]         , p.robos);
    else if (a.tipo === "equipes" || a.tipo === "facil") p[a.tipo] = !p[a.tipo]; else throw new Recusa("Escolha uma das opções.");
  },
  tela(p) {
    const arena = p.modo === "batalha", lugares = arena ? ARENAS : PISTAS, base = arena ? PISTAS.length : 0, copa = p.modo === "copa";
    return { blocos: [
      { t: "escolha", id: "modo", colunas: 2, marcada: p.modo, opcoes: [
        { v: "corrida", rotulo: "🏁 Uma corrida", nota: "3 voltas. Uns 2 minutos." }, { v: "copa", rotulo: "🏆 Copa", nota: "4 corridas valendo pontos." },
        { v: "relogio", rotulo: "⏱️ Contra o relógio", nota: "Sem batida, com fantasma." }, { v: "batalha", rotulo: "🎈 Batalha de balões", nota: "Estoure os balões dos outros." }] },
      ...(copa && p.pista === "escolho" ? [{ t: "botao"         , id: "pista", rotulo: "🗺️ Pistas sorteadas", nota: "Na copa, sorteio ou votação." }] : [{ t: "botao"         , id: "pista", rotulo: p.pista === "sorteio" ? "🎲 Pista sorteada" : p.pista === "voto" ? "🗳️ Votar na pista" : "👉 Eu escolho a pista", nota: p.pista === "sorteio" ? "Sem repetir na mesma noite." : p.pista === "voto" ? "Cada um vota em uma de três." : "Toque em uma aqui embaixo." }]),
      ...(p.pista === "escolho" && !copa ? [{ t: "escolha"         , id: "qual", colunas: 2         , marcada: TODAS[p.qual]?.arena === (arena || undefined) ? TODAS[p.qual].id : lugares[0].id, opcoes: lugares.map((x     , i        ) => ({ v: TODAS[base + i].id, rotulo: `${x.emoji} ${x.nome}` })) }] : []),
      { t: "botao", id: "equipes", rotulo: p.equipes ? "👥 Duas equipes" : "👤 Cada um por si", nota: p.equipes ? "Somam os pontos. Um não atrapalha o outro." : "Vence quem fizer mais." },
      { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🙋 Fácil: cada um decide", nota: "O Fácil ajuda a não sair da pista." },
      { t: "botao", id: "robos", rotulo: p.robos ? `🤖 Robôs completam ${p.robos}` : "Sem robôs", nota: p.robos ? "Para a pista ficar cheia." : "Só gente. Sozinho, sempre tem." },
      { t: "botao", id: "nivel", rotulo: NIVEL[p.nivel], nota: ["Bons para quem está aprendendo.", "Correm bem.", "Derrapam e cortam caminho.", "Tem de tudo."][p.nivel] },
    ] };
  },
  papeis: () => [],
};

// ---------- a corrida viva: fora do estado, refeita da foto mais os comandos ----------
                                                       
const vivas = new WeakMap              ();
const daVez = (t          , passo        ) => { const r                     = []; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) r.push([t[i + 1], t[i + 2]]); return r; };
export function viva(e        )       {
  let x = vivas.get(e);
  if (x && x.v.passo === e.passo && x.v.cfg === e.cfg) return x;
  const v = daFoto(e.cfg, e.foto); while (v.passo < e.passo) andar(v, daVez(e.feitas, v.passo + 1));
  vivas.set(e, x = { v, tarde: [], folga: 0 }); return x;
}
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i]); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

const livre = (modo      ) => (modo === "batalha" ? ARENAS.map((_, i) => PISTAS.length + i) : PISTAS.map((_, i) => i));
/** Três pistas para votar, ou a próxima da fila sorteada. */
function candidatas(e        , s         ) { const novas = livre(e.modo).filter((q) => !e.jaFoi.includes(q)), resto = novas.length >= 3 ? novas : livre(e.modo); e.cands = e.voto ? s.varios(resto, 3) : []; }
function escolhida(e        , s         )         {
  if (e.voto) { const n = e.cands.map((_, i) => e.gente.filter((g) => g.id && g.voto === i).length), m = Math.max(...n); return e.cands[s.um(n.flatMap((x, i) => (x === m ? [i] : [])))]; }
  return e.fila3[e.etapa];
}
function largar(e        , s         , agora        ) {
  const pista = escolhida(e, s), n = e.gente.length, arena = !!TODAS[pista].arena, modo = arena ? "batalha" : e.modo === "relogio" ? "relogio" : "corrida";
  // Na primeira, sorteio. Depois, quem tem menos pontos larga na frente.
  const fila = s.embaralhar(e.gente.map((_, i) => i)); if (e.etapa) fila.sort((a, b) => e.soma[a] - e.soma[b]); const grade           = Array(n); fila.forEach((i, l) => { grade[i] = l; });
  const comprimento = arena ? 0 : 1100;
  e.cfg = { pista, voltas: arena ? 0 : (TODAS[pista]       ).voltas, modo, semente: s.int(1, 2 ** 31), grade, lados: e.equipes ? e.lados : null, gente: e.gente.map((g) => ({ k: g.k, p: g.p, fa: g.fa ? 1 : 0, nv: g.nv, hum: !!g.id })), espera: e.semTempo ? 0 : seg(35) / PASSO, max: arena ? 90_000 : LARGA + Math.round(((comprimento * 3) / 6) * 1000 / PASSO), dura: arena && !e.semTempo ? seg(BATALHA) / PASSO : 0, meta: arena && e.semTempo ? 10 : 0 };
  const v = criar(e.cfg); e.fase = "corrida"; e.t0 = agora + 400; e.passo = 0; e.foto = tirarFoto(v); e.feitas = []; e.fila = []; e.sai = []; e.sinais = []; e.mandado = e.conferido = 0; e.seq++; e.atraso = ATRASO[0]; e.vez = e.gente.map(() => 0); e.ult = e.gente.map(() => LARGA); e.auto = e.gente.map((g) => !g.id); e.jaFoi.push(pista);
}
/** Acabou a corrida: conta os pontos e mostra a tabela, ou o fim. */
function encerrar(e        , s         , agora        ) {
  const { v } = viva(e), ks = v.k         , bat = e.cfg .modo === "batalha"; e.ordem = [...ks].sort((a, b) => a.pos - b.pos).map((k) => k.le);
  e.ganho = ks.map((k) => (bat ? k.pt : e.gente.length > 1 ? PONTOS[k.pos] ?? 1 : 1)); e.soma = e.soma.map((x, i) => x + e.ganho[i]); e.tempos = ks.map((k) => (k.fim ? (k.fim - LARGA) * PASSO : 0)); e.melhor = ks.map((k) => k.mv * PASSO); e.acertos = e.acertos.map((x, i) => x + ks[i].pt);
  e.foto = tirarFoto(v); e.feitas = []; e.fila = []; e.sai = []; e.etapa++; for (const g of e.gente) { g.pronto = false; g.voto = -1; }
  if (e.etapa < e.etapas) { e.fase = "tabela"; e.prazo = agora + TABELA; candidatas(e, s); return; }
  e.fase = "fim"; e.prazo = agora; e.fim = resultado(e);
}
const MODOS = { corrida: "a corrida", copa: "a copa", relogio: "a prova", batalha: "a batalha" };
export const tempoTexto = (ms        ) => `${Math.floor(ms / 60000)}:${(Math.floor(ms / 1000) % 60).toString().padStart(2, "0")},${(Math.floor(ms / 10) % 100).toString().padStart(2, "0")}`;
function resultado(e        )      {
  const copa = e.modo === "copa", ordem = copa ? e.soma.map((_, i) => i).sort((a, b) => e.soma[b] - e.soma[a] || e.ordem.indexOf(a) - e.ordem.indexOf(b)) : e.ordem, d           = [];
  let vencedores          , texto        ;
  if (e.equipes) {
    const t = [0, 1].map((l) => e.soma.reduce((a, x, i) => a + (e.lados[i] === l ? x : 0), 0)), g = t[0] === t[1] ? -1 : t[0] > t[1] ? 0 : 1;
    vencedores = g < 0 ? [] : e.gente.filter((x, i) => x.id && e.lados[i] === g).map((x) => x.id ); texto = g < 0 ? `Empate! ${t[0]} pontos para cada equipe.` : `${DOIS_TIMES[g].nome} venceu ${MODOS[e.modo]}: ${t[g]} a ${t[1 - g]}!`;
  } else { // robô é só companhia: com duas pessoas ou mais, vence a melhor delas
    const pessoas = ordem.filter((i) => e.gente[i].id), melhor = pessoas.length > 1 ? pessoas[0] : ordem[0]; vencedores = e.gente[melhor].id ? [e.gente[melhor].id ] : [];
    const lugar = ordem.indexOf(melhor) + 1, feito = copa || e.modo === "batalha" ? `${e.soma[melhor]} ${e.soma[melhor] === 1 ? "ponto" : "pontos"}` : e.tempos[melhor] ? tempoTexto(e.tempos[melhor]) : "";
    if (e.modo === "relogio" && ordem.length > 1 && pessoas.length === 1) { const i = pessoas[0], o = ordem.find((x) => x !== i) ; texto = e.tempos[i] ? `${e.gente[i].nome} fez ${tempoTexto(e.tempos[i])}${lugar === 1 && melhor === i ? " e ganhou do Fantasma!" : e.tempos[o] ? `. O Fantasma fez ${tempoTexto(e.tempos[o])}.` : "."}` : `${e.gente[i].nome} não chegou desta vez. Dá para tentar de novo!`; return fechar(); }
    texto = lugar > 1 ? `${e.gente[melhor].nome} foi quem ficou na frente entre vocês: ${lugar}º lugar${feito ? `, com ${feito}` : ""}.` : `${e.gente[melhor].nome} venceu ${MODOS[e.modo]}${copa ? ` com ${e.soma[melhor]} pontos` : e.modo === "batalha" ? ` com ${e.soma[melhor]} ${e.soma[melhor] === 1 ? "ponto" : "pontos"}` : e.tempos[melhor] ? ` em ${tempoTexto(e.tempos[melhor])}` : ""}!`;
    if (!vencedores.length) texto += ` ${e.gente[pessoas[0]].nome} ficou em ${ordem.indexOf(pessoas[0]) + 1}º lugar.`;
  }
  return fechar();
  function fechar()      {
  const v = e.melhor.map((x, i) => [x, i]).filter(([x]) => x > 0).sort((a, b) => a[0] - b[0])[0]; if (v) d.push(`⏱️ Volta mais rápida: ${e.gente[v[1]].nome}, ${tempoTexto(v[0])}`);
  const m = Math.max(...e.acertos); if (m > 0 && e.modo !== "batalha" && e.modo !== "relogio") d.push(`🎯 Mais acertos com poder: ${lista(e.gente.filter((_, i) => e.acertos[i] === m).slice(0, 3).map((g) => g.nome))}, ${m}`);
  return { ordem, texto, vencedores, destaques: d };
  }
}

function umPasso(e        , x      ) {
  const p = e.passo + 1;
  for (const [i, g] of e.gente.entries()) if (g.id) { const quer = e.fora.includes(g.id) || p - e.ult[i] > SUMIU; if (quer !== e.auto[i]) { e.auto[i] = quer; marcar(e, i, AUTO + (quer ? 1 : 0), p + ADIANTE); } }
  const vs = daVez(e.fila, p), resta           = [];
  for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]);
  e.fila = resta; andar(x.v, vs); e.passo = p;
  if (p % FOTO === 0) { e.foto = tirarFoto(x.v); e.feitas = []; }
  if (p % 200 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; }
}
const aqui = (e        ) => e.gente.filter((g) => g.id && !e.fora.includes(g.id));

/** Com duas pessoas ou mais, o pódio é das pessoas; robô só completa. */
const podio = (e        ) => { const o = e.fim .ordem, g = o.filter((i) => e.gente[i].id); return (g.length > 1 ? [...g, ...o.filter((i) => !e.gente[i].id)] : o).slice(0, 3); };
const dados = (e        , eu        ) => ({
  cheia: e.fase !== "fim", fase: e.fase, eu, modo: e.modo, equipes: e.equipes, lados: e.lados, times: e.equipes ? DOIS_TIMES : null, semTempo: e.semTempo, chefe: eu >= 0 && e.gente[eu].id === e.chefe, prazo: e.semTempo ? 0 : e.prazo,
  gente: e.gente, etapa: e.etapa, etapas: e.etapas, cands: e.cands, ...(e.fase === "corrida" ? { cfg: e.cfg, t0: e.t0, soma: e.soma } : {}),
  ...(e.fase === "tabela" || e.fase === "fim" ? { cfg: e.cfg, ordem: e.ordem, soma: e.soma, ganho: e.ganho, tempos: e.tempos, melhor: e.melhor } : {}), ...(e.fase === "fim" ? { podio: podio(e) } : {}),
  proxima: e.fase !== "corrida" && !e.voto ? e.fila3[e.etapa] ?? -1 : -1,
});
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "kart", dados: dados(e, eu) });
function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: id ? "Veja quem chegou na frente." : "Veja o pódio.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (e.fase === "escolha") return id ? { agora: "Escolha o piloto e o kart.", porque: "Todos prontos? A corrida começa na hora." } : { agora: "Escolham piloto e kart no aparelho de cada um.", porque: "Todos prontos? A corrida começa na hora." };
  if (e.fase === "tabela") return { agora: "Veja os pontos.", porque: "Toque em Pronto para a próxima corrida." };
  if (!id) return { agora: "Torçam por aqui.", porque: "Cada um corre olhando o próprio aparelho." };
  return e.modo === "batalha" ? { agora: "Pegue caixas e estoure balões.", porque: "Cada balão dos outros vale um ponto." } : { agora: "Vire com o dedo. O kart acelera sozinho.", porque: "Segure o botão de derrapar na curva e solte para ganhar turbo." };
}

const base                 = {
  numero: 55,
  preparo,
  times: (_n, op) => ((op.preparo                        )?.equipes ? DOIS_TIMES : null),
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return e.equipes && i >= 0 ? e.lados[i] : null; },
  lembrar: (e) => e.jaFoi.map((q) => TODAS[q].id),
  iniciar(js, op        , s, agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, sos = c.modo === "relogio", total = js.length === 1 && !c.robos && !sos ? 6 : c.robos || 0;
    const faltam = sos ? (js.length === 1 ? 1 : 0) : Math.max(0, total - js.length), nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), bonecos = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    const gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, k: j.boneco % 8, p: (j.boneco * 3 + 1) % 8, fa: c.facil, nv: 1, voto: -1, pronto: false }));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: sos ? "Fantasma" : nomes[i], boneco: bonecos[i % bonecos.length], k: s.int(0, 7), p: s.int(0, 7), fa: false, nv: sos ? 1 : c.nivel === 3 ? i % 3 : c.nivel, voto: -1, pronto: true });
    const times = c.equipes ? repartir(js, 2, s) : null, lados = gente.map((g, i) => (times ? (g.id ? timeEm(times, g.id)  : -1) : i));
    if (times) lados.forEach((l, i) => { if (l < 0) lados[i] = lados.filter((q) => q === 0).length <= lados.filter((q) => q === 1).length ? 0 : 1; });
    const etapas = c.modo === "copa" ? 4 : 1, todas = livre(c.modo), usadas = new Set(op.jaUsadas ?? []), novas = s.embaralhar(todas.filter((q) => !usadas.has(TODAS[q].id))), fila3 = [...novas, ...s.embaralhar(todas.filter((q) => !novas.includes(q)))].slice(0, etapas);
    if (c.pista === "escolho" && c.modo !== "copa") fila3[0] = todas.includes(c.qual) ? c.qual : todas[0];
    const e         = { js, gente, modo: c.modo, equipes: c.equipes, lados, semTempo: !!op.semTempo, voto: c.pista === "voto", fila3, cands: [], fase: "escolha", prazo: agora + ESPERA, etapa: 0, etapas, jaFoi: [], soma: gente.map(() => 0), ganho: [], ordem: [], tempos: [], melhor: [], acertos: gente.map(() => 0),
      cfg: null, t0: 0, passo: 0, foto: "", feitas: [], fila: [], sai: [], seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], vez: [], ult: [], auto: [], sinais: [], falou: gente.map(() => 0), fora: [], chefe: js[0].id, fim: null };
    e.jaFoi = todas.filter((q) => usadas.has(TODAS[q].id)); if (e.jaFoi.length > todas.length - 3) e.jaFoi = []; candidatas(e, s); return e;
  },
  agir(e, id, a, s, agora) {
    const i = e.gente.findIndex((g) => g.id === id), g = e.gente[i];
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    const v = a.v, inteiro = (n        ) => { if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v >= n) throw new Recusa("Escolha uma das opções."); return v; };
    if (e.fase === "corrida") {
      if (a.tipo === "guia") {
        const w = v            ; if (!Array.isArray(w) || w.length !== 2 || !Number.isInteger(w[0]) || !Number.isInteger(w[1]) || w[1] < 0 || w[1] > 511) throw new Recusa("Agora não dá.");
        if (e.fila.length > 3 * 12 * e.gente.length || e.fila.reduce((n, x, k) => n + (k % 3 === 1 && x === i ? 1 : 0), 0) > 24) return; // ninguém mexe tantas vezes assim
        // Vale no passo em que o dedo mexeu. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
        const x = viva(e), tarde = w[0] <= e.passo ? 1 : 0; x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde;
        if (tarde && x.tarde.reduce((q, y) => q + y, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
        const p = Math.min(w[0], e.passo + ATRASO[1] + 10); e.ult[i] = Math.max(e.passo, LARGA); if (e.auto[i]) { e.auto[i] = false; marcar(e, i, AUTO, p); } marcar(e, i, w[1], p); return;
      }
      if (a.tipo === "facil") { if (typeof v !== "boolean") throw new Recusa("Escolha uma das opções."); g.fa = v; marcar(e, i, FACIL + (v ? 1 : 0), e.passo + ADIANTE); return; }
      if (a.tipo === "sinal") { const n = inteiro(SINAIS); if (agora - e.falou[i] < 1500) return; e.falou[i] = agora; e.sinais.push(i, n); return; }
      if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); return encerrar(e, s, agora); }
      throw new Recusa("Agora não dá.");
    }
    if (a.tipo === "voto") { if (!e.cands.length) throw new Recusa("Agora não dá."); g.voto = inteiro(e.cands.length); return; }
    if (a.tipo === "pronto") { if (v !== undefined && typeof v !== "boolean") throw new Recusa("Agora não dá."); g.pronto = v !== false; if (aqui(e).every((x) => x.pronto)) largar(e, s, agora); return; }
    if (e.fase === "escolha" && a.tipo === "kart") { g.k = inteiro(KARTS.length); return; } if (e.fase === "escolha" && a.tipo === "piloto") { g.p = inteiro(PILOTOS.length); return; }
    if (a.tipo === "facil") { if (typeof v !== "boolean") throw new Recusa("Escolha uma das opções."); g.fa = v; return; }
    throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "escolha" || e.fase === "tabela") { const g = aqui(e); if (agora >= e.prazo || (g.length && g.every((x) => x.pronto))) largar(e, s, agora); return; }
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu: continua de onde parou
    const x = viva(e); while (e.passo < ate) { umPasso(e, x); if (x.v.acabou) return encerrar(e, s, agora); }
  },
  ritmo: (e) => (e.fase === "corrida" ? PASSO : 0),
  vivo(e, tudo) {
    if (e.fase !== "corrida") return null;
    if (tudo) return { s: e.seq, p: e.passo, f: e.foto, e: [...e.feitas, ...e.fila], c: e.etapa };
    if (!e.sinais.length && e.passo - e.mandado < 2) return null;
    const v                          = { s: ++e.seq, p: e.passo };
    if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo)); if (e.sinais.length) v.z = e.sinais;
    if (e.passo - e.conferido >= 125) { e.conferido = e.passo; v.h = resumo(viva(e).v); }
    e.sai = []; e.sinais = []; e.mandado = e.passo; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id); if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    return { titulo: e.equipes ? undefined : `Você ficou em ${e.fim .ordem.indexOf(i) + 1}º lugar`, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, i), ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", confete: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, -1), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar(e)                      { if (e.modo === "corrida" || e.modo === "relogio") return undefined; return e.equipes ? DOIS_TIMES.map((t, l) => ({ nome: t.nome, cor: t.cor, pontos: e.soma.reduce((a, x, i) => a + (e.lados[i] === l ? x : 0), 0) })) : e.gente.map((g, i) => ({ nome: g.nome, pontos: e.soma[i], ...(g.id ? { jogador: g.id } : {}) })); },
  relogioCorre: (e) => e.fase === "corrida",
  espera: (e) => (e.fase === "corrida" ? 1 : e.fase === "fim" ? null : e.prazo),
  faltam: (e) => (e.fase === "corrida" ? null : aqui(e).filter((g) => !g.pronto).map((g) => g.id )),
  continuar(e, agora, s) { if (e.fase === "corrida") { encerrar(e, s, agora); return true; } if (e.fase === "escolha" || e.fase === "tabela") { largar(e, s, agora); return true; } return false; },
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0 || e.fase === "fim") return null;
    if (e.fase === "corrida") return e.passo ? { tipo: "guia", v: [e.passo + 1, palpite(viva(e).v, i) & 511] } : null;
    const r = s.real(); if (e.fase === "escolha" && r < 0.3) return { tipo: "kart", v: s.int(0, 7) }; if (e.fase === "escolha" && r < 0.6) return { tipo: "piloto", v: s.int(0, 7) }; if (e.cands.length && r < 0.8) return { tipo: "voto", v: s.int(0, 2) }; return { tipo: "pronto" };
  },
};
const tabela = (e        ) => ({ t: "lista"         , itens: e.fim .ordem.map((i) => ({ texto: e.gente[i].nome + (e.gente[i].id ? "" : " 🤖"), extra: e.modo === "copa" || e.modo === "batalha" ? `${e.soma[i]} pontos` : e.tempos[i] ? tempoTexto(e.tempos[i]) : "não chegou", ...(e.equipes ? { cor: DOIS_TIMES[e.lados[i]].cor } : e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });

export const jogo = explicar(base, fazer);
