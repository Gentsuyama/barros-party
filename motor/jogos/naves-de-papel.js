// 78. Naves de Papel: aponte com um dedo, a nave atira sozinha em quem está na mira, e cada derrubada melhora a dobradura.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/espaco/motor.js): a sala manda só o que cada um apertou, e cada aparelho refaz o céu. O esqueleto é o do Bicho Cresce (69).
import { PALCO, Recusa,                                                                  } from "./contrato.js?v=f77ef1637f";
import { DOIS_TIMES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=f77ef1637f";
import { FACIL, PASSO, valido } from "../../especiais/espaco/conta.js?v=f77ef1637f";
import { CEUS } from "../../especiais/espaco/dobras.js?v=f77ef1637f";
import { andar, ceuDe, criar, daFoto, lugares, POR_VOLTA, resumo, tirarFoto } from "../../especiais/espaco/motor.js?v=f77ef1637f";
import { menteNova, pensar } from "../../especiais/espaco/robos.js?v=f77ef1637f";

                                                                                                                                // renasce desligado: uma vida só (os arcos não usam)
                                                                                
                                                                                                                                                                                                                                         // vidas: 3 se faltar
                                                                                                                          
               
                                                                                                                                       
                                                                                                                                       
                                                                                                                                                      
  
const ROBOS = ["Origami", "Guardanapo", "Confete", "Recorte", "Purpurina", "Barbante", "Caderno", "Papelão", "Grampo", "Tesourinha", "Cartolina", "Celofane", "Giz", "Carimbo", "Lacinho", "Apontador"];
const MESA = 10, ATRASO = [2, 9], ADIANTE = 3, FOTO = 150, PARADA = 45, VOLTAS = { 2: 3, 3: 5, 4: 7 }; // mesa: com pouca gente, robôs completam até 10. O resto em passos; voltas do percurso de arcos
const PADRAO           = { modo: "ar", minutos: 3, robos: true, facil: false, renasce: true };

const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "minutos") p.minutos = p.minutos === 2 ? 3 : p.minutos === 3 ? 4 : 2;
    else if (a.tipo === "robos" || a.tipo === "facil" || a.tipo === "renasce") p[a.tipo] = !p[a.tipo];
    else if (a.tipo === "modo" && (a.v === "ar" || a.v === "time" || a.v === "arcos")) p.modo = a.v;
    else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "escolha", id: "modo", colunas: 1, marcada: p.modo, opcoes: [{ v: "ar", emoji: "✈️", rotulo: "Último no ar", nota: `Cada um com ${p.renasce ? "3 vidas" : "uma vida só"}. O céu vai encolhendo.` }, { v: "time", emoji: "👥", rotulo: "Duas equipes", nota: "Vence a equipe que sobrar no ar." }, { v: "arcos", emoji: "🎯", rotulo: "Corrida de arcos", nota: "Passe por todos os arcos antes dos outros." }] },
    { t: "botao", id: "minutos", rotulo: p.modo === "arcos" ? `🎯 ${VOLTAS[p.minutos] * POR_VOLTA} arcos` : `⏱️ Até uns ${p.minutos} minutos`, nota: p.modo === "arcos" ? `Perto de ${p.minutos} minutos.` : p.renasce ? "Depois disso, quem cair não volta." : "Depois disso, já vai acabar." },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? "Mira maior e nave mais forte." : "Cada um pode ligar o Fácil para si." },
    ...(p.modo === "arcos" ? [] : [{ t: "botao"         , id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce ? "São 3 vidas. Quem cai volta enquanto tiver." : "Uma vida só: caiu, saiu." }]),
    { t: "botao", id: "robos", rotulo: p.robos ? "🤖 Com robôs" : "Sem robôs", nota: p.robos ? "Completam até 10 naves." : "Só gente. Sozinho, sempre tem." },
  ] }),
  papeis: () => [],
};

// ---------- o céu vivo: fica fora do estado, e se refaz da foto mais o que foi apertado (o estado continua JSON puro e pequeno) ----------
                                                                      
const vivas = new WeakMap              ();
const daVez = (t          , passo        ) => { let r                            = null; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) (r ??= []).push([t[i + 1], t[i + 2]]); return r; };
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.w.passo === e.passo) return x;
  const w = daFoto(e.cfg, e.foto); while (w.passo < e.passo) andar(w, daVez(e.feitas, w.passo + 1));
  vivas.set(e, x = { w, mentes: e.gente.map((g) => menteNova(g.jeito)), tarde: [], folga: 0 }); return x;
}
/** Marca o que foi apertado para um passo que ainda não aconteceu. Um passo só leva uma mudança de cada pessoa. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i] + 1); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

const vezes = (n        , um        , mais        ) => `${n} ${n === 1 ? um : mais}`;
function acabar(e        ) {
  const { w } = viva(e), corrida = e.c.modo === "arcos", equipes = e.cfg.equipes, lugar = lugares(w)            , ordem = e.gente.map((_, i) => i).sort((a, b) => lugar[a] - lugar[b] || a - b), destaques           = [];
  const topo = (v                    , min        , f                                  ) => { const l = w.j.map(v)            , m = Math.max(...l); if (m >= min) destaques.push(f(lista(e.gente.filter((_, i) => l[i] === m).slice(0, 3).map((g) => g.nome)), m)); };
  topo((j) => j.der, 1, (q, m) => `💥 Quem mais derrubou: ${q}, ${m}`); topo((j) => (j.tiros >= 40 ? Math.round((j.acertos * 100) / j.tiros) : 0), 20, (q, m) => `🎯 Melhor mira: ${q}, ${m}% dos tiros`);
  const pessoas = ordem.filter((i) => e.gente[i].id), nome = (i        ) => e.gente[i].nome; let vencedores          , texto        ;
  if (equipes) {
    const nota = [0, 1].map((t) => w.j.reduce((q        , j     , i        ) => (e.cfg.lados[i] === t ? q + j.vidas : q), 0)), der = [0, 1].map((t) => w.j.reduce((q        , j     , i        ) => (e.cfg.lados[i] === t ? q + j.der : q), 0)), v = nota[0] !== nota[1] ? +(nota[1] > nota[0]) : der[0] !== der[1] ? +(der[1] > der[0]) : -1;
    vencedores = v < 0 ? [] : e.gente.flatMap((g, i) => (g.id && e.cfg.lados[i] === v ? [g.id] : [])); texto = v < 0 ? "Empate! As duas equipes ficaram iguais." : `${DOIS_TIMES[v].nome} venceu, com ${e.cfg.vidas === 1 ? vezes(nota[v], "nave no ar", "naves no ar") : vezes(nota[v], "vida sobrando", "vidas sobrando")}!`; ordem.sort((a, b) => (v < 0 ? 0 : +(e.cfg.lados[a] !== v) - +(e.cfg.lados[b] !== v)) || w.j[b].der - w.j[a].der || a - b);
  } else { // robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
    const contra = pessoas.length > 1 ? pessoas : ordem, topoDe = contra.filter((i) => lugar[i] === lugar[contra[0]]); vencedores = topoDe.flatMap((i) => e.gente[i].id ?? []); const abaixo = vencedores.length > 0 && lugar[topoDe[0]] > 0, chegou = w.j[topoDe[0]].chegou;
    texto = `${abaixo ? "Entre as pessoas: " : ""}${topoDe.length > 4 ? topoDe.length + " pessoas" : lista(topoDe.map(nome))} ${topoDe.length > 1 ? "empataram na frente!" : corrida ? (chegou ? "passou por todos os arcos primeiro!" : "foi mais longe nos arcos!") : abaixo ? "ficou mais tempo no ar!" : "é o último no ar!"}`; if (!vencedores.length) texto += ` Você ficou em ${lugar[pessoas[0]] + 1}º de ${e.gente.length}.`;
  }
  e.fim = { ordem, lugar, nota: w.j.map((j     ) => (corrida ? (j.chegou ? "chegou" : `${j.na} de ${e.cfg.arcos}`) : `💥 ${j.der}`)), destaques, texto, vencedores }; e.fase = "fim"; e.foto = ""; e.feitas = []; e.fila = []; e.sai = []; vivas.delete(e);
}

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { w } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 3 === 0 && (!g.id || e.fora.includes(g.id))) { const c = pensar(w, i, x.mentes[i], () => s.real()); if (c !== (x.mentes[i].era ?? 60)) { x.mentes[i].era = c; marcar(e, i, c, p + ADIANTE); } } else if (g.id) delete x.mentes[i].era; // robô, ou alguém que caiu da rede
  const vs = daVez(e.fila, p);
  if (vs) { const resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]); e.fila = resta; }
  andar(w, vs); e.passo = p;
  if (p % FOTO === 0) { e.foto = tirarFoto(w); e.feitas = []; }
  if (p % 240 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde nos últimos segundos: responde mais depressa
}

// ---------- as telas ----------
const dados = (e        , eu        ) => ({ cheia: true, fase: e.fase, eu, cfg: e.cfg, t0: e.t0, gente: e.gente.map((g) => ({ id: g.id, nome: g.nome, boneco: g.boneco })), equipes: e.cfg.equipes ? DOIS_TIMES : null, chefe: eu >= 0 && e.gente[eu].id === e.chefe, facil: eu >= 0 && e.facil[eu], facilDeTodos: e.c.facil });
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "espaco", dados: dados(e, eu) });
const tabela = (e        ) => ({ t: "lista"         , itens: e.fim .ordem.map((i) => ({ texto: (e.cfg.equipes ? "" : `${e.fim .lugar[i] + 1}º `) + e.gente[i].nome + (e.gente[i].id ? "" : " 🤖"), extra: e.fim .nota[i], ...(e.cfg.equipes ? { cor: DOIS_TIMES[e.cfg.lados[i]].cor } : {}), ...(e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });

function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: "Veja quem voou melhor.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam o céu inteiro por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  return e.c.modo === "arcos" ? { agora: "Siga a seta e passe por dentro dos arcos.", porque: "Quem passar por todos primeiro vence." } : { agora: "Aponte para um rival: a nave atira sozinha.", porque: e.c.modo === "time" ? "Vence a equipe que sobrar no ar." : e.cfg.vidas === 1 ? "É uma vida só. O último no ar vence." : "São 3 vidas. O último no ar vence." };
}

const base                 = {
  numero: 78,
  preparo,
  times: (_n, op) => ((op.preparo                        )?.modo === "time" ? DOIS_TIMES : null),
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return e.cfg.equipes && i >= 0 ? e.cfg.lados[i] : null; },
  lembrar: (e) => [...e.velhos.filter((m) => m !== e.cfg.ceu), e.cfg.ceu].map((m) => "céu " + m),
  iniciar(js, op, s, agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, jeito: 0.5 }));
    const faltam = js.length === 1 || c.robos ? Math.max(0, MESA - js.length) : 0, nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), bonecos = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: bonecos[i], jeito: Math.round((c.facil ? s.real() * 0.35 : 0.2 + s.real() * 0.5) * 100) / 100 });
    const n = gente.length, equipes = c.modo === "time" && n > 1, times = equipes ? repartir(js, 2, s) : null, lados = gente.map((g, i) => (times ? (g.id ? timeEm(times, g.id)  : -1) : i));
    if (times) lados.forEach((l, i) => { if (l < 0) lados[i] = lados.filter((q) => q === 0).length <= lados.filter((q) => q === 1).length ? 0 : 1; });
    const velhos = (op.jaUsadas ?? []).map((t) => Number(t.replace("céu ", ""))).filter((m) => Number.isInteger(m) && m >= 0 && m < CEUS.length); let livres = CEUS.map((_         , i        ) => i).filter((m        ) => !velhos.includes(m))            ; if (!livres.length) livres = [0, 1, 2].filter((m) => m !== velhos.at(-1));
    const cfg      = { modo: c.modo, equipes, ceu: s.um(livres), semente: s.int(0, 2 ** 31 - 1), n, gente: gente.map((g) => !!g.id), facil: gente.map((g) => !!g.id && c.facil), erro: gente.map((g) => (g.id ? 0 : Math.round((1 - g.jeito) * 100) / 100)), lados, lugar: s.embaralhar(gente.map((_, i) => i)), raio: ceuDe(n, c.modo), dura: op.semTempo ? 0 : Math.round((c.minutos * 60_000) / PASSO), arcos: VOLTAS[c.minutos] * POR_VOLTA, ...(c.renasce === false && c.modo !== "arcos" ? { vidas: 1 } : {}) };
    return {
      js, gente, c, cfg, fase: "contagem", prazo: agora + seg(5), t0: agora + seg(5), passo: 0, foto: tirarFoto(criar(cfg)), feitas: [], fila: [], sai: [], vez: gente.map(() => 0),
      seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], fora: [], chefe: js[0].id, facil: [...cfg.facil], velhos: velhos.length >= CEUS.length ? velhos.slice(-1) : velhos, fim: null,
    };
  },
  agir(e, id, a) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") { if (a.tipo === "b") return; throw new Recusa("O jogo já acabou."); } // o dedo soltou quando a partida já tinha acabado: não é erro de ninguém
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return acabar(e); }
    const v = a.v            ;
    if (a.tipo !== "b" || !Array.isArray(v) || v.length !== 2 || !Number.isInteger(v[0]) || !valido(v[1])) throw new Recusa("Agora não dá.");
    if (v[1] >= FACIL && e.c.facil) throw new Recusa("O Fácil já está ligado para todos.");
    let meus = 0; for (let k = 1; k < e.fila.length; k += 3) if (e.fila[k] === i) meus++; if (meus > 12) return; // ninguém mexe tantas vezes assim
    if (v[1] >= FACIL) e.facil[i] = v[1] > FACIL;
    // Vale no passo em que o dedo mexeu. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[0] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde; if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[1], Math.min(v[0], e.passo + ATRASO[1] + 12));
  },
  tempo(e, agora, s) {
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
    if (e.fase !== "corrida" || e.passo - e.mandado < (e.sai.length ? 2 : 4)) return null;
    const v                          = { s: ++e.seq, p: e.passo };
    if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo)); // o passo vai como distância: número curto
    if (e.passo - e.conferido >= 90) { e.conferido = e.passo; v.h = resumo(viva(e).w); v.t = e.t0; }
    e.sai = []; e.mandado = e.passo; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id);
    if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    return { titulo: i >= 0 && !e.cfg.equipes ? `Você ficou em ${e.fim .lugar[i] + 1}º lugar` : undefined, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  relogioCorre: (e) => e.fase !== "fim",
  espera: (e) => (e.fase === "contagem" ? e.prazo : 1),
  faltam: (e) => (e.fase === "corrida" ? null : []),
  continuar(e) { if (e.fase !== "corrida") return false; acabar(e); return true; },
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0 || e.fase !== "corrida") return null;
    const x = viva(e); return { tipo: "b", v: [e.passo + 1, pensar(x.w, i, x.mentes[i], () => s.real())] };
  },
};
export const jogo = explicar(base, fazer);
