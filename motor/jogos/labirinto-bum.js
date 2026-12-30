// 62. Labirinto Bum: solte bombas de massinha, abra caminho, pegue os bônus e fique por último no labirinto.
// A conta da partida é a mesma na sala e nos aparelhos (web/especiais/bombas/motor.js): a sala manda só os comandos de cada um, no passo em que valem.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=f77ef1637f";
import { botoesPartida, guardadas, tocouPartida } from "./conteudo/partida-unica.js?v=f77ef1637f";
import { EQUIPES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=f77ef1637f";
import { menteNova, pensar,            } from "./conteudo/bombas-robo.js?v=f77ef1637f";
import { andar, clonar, CODIGOS, criar, daFoto, noJogo, PASSO, pedras, resumo, tirarFoto } from "../../especiais/bombas/motor.js?v=f77ef1637f";
import { AVENTURA, FASES, tamanho, TEMAS } from "../../especiais/bombas/fases.js?v=f77ef1637f";

const MODOS = ["todos", "duplas", "tesouro", "aventura"]         ;
                                                                                                                                                                                                                            // renasce desligado: uma vida só na partida única, e ninguém volta da borda
                                                                 
                                                                               
                      
                                                                                                                              
                                                                                                                                                                           
                                                                                                                                        
                                                                                                                                                   
                                                                                                                                         
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const NIVEIS = ["Sem robôs", "Robôs calminhos", "Robôs espertos", "Robôs feras", "Robôs mestres"];
const MESA = 4, META = 12, TENTATIVAS = 3, ATRASO = [2, 8], ADIANTE = 3, FOTO = 160, PARADA = 30;

const QUANTAS = [3, 5], VIDAS = 3; // na partida única cada um tem três vidas; no Campeonato, uma por partida
const PADRAO           = { modo: "todos", partidas: 1, capitulo: 1, tema: -1, fase: -1, robos: 2, volta: true, bonus: true, facil: false, renasce: true };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
const doTema = (t        ) => FASES.flatMap((f, i) => (t < 0 || f.tema === t ? [i] : []));
const limpas = (antes         ) => { const p = guardadas(PADRAO, antes, QUANTAS); if (!MODOS.includes(p.modo)) p.modo = "todos"; return p; };
const preparo                    = {
  novo: (_n, _s, antes) => limpas(antes),
  agir(p, a) {
    if (tocouPartida(p, a, QUANTAS, 5)) return;
    if (a.tipo === "modo") p.modo = roda(MODOS, p.modo);
    else if (a.tipo === "capitulo") p.capitulo = roda([1, 2, 3, 0]         , p.capitulo);
    else if (a.tipo === "tema") { p.tema = p.tema + 1 >= TEMAS.length ? -1 : p.tema + 1; p.fase = -1; }
    else if (a.tipo === "planta") p.fase = roda([-1, ...doTema(p.tema)], p.fase);
    else if (a.tipo === "robos") p.robos = roda([0, 1, 2, 3, 4]         , p.robos);
    else if (a.tipo === "volta" || a.tipo === "bonus" || a.tipo === "facil" || a.tipo === "renasce") p[a.tipo] = !p[a.tipo]; else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "modo", rotulo: { todos: "👤 Cada um por si", duplas: "👥 Em duplas", tesouro: "💎 Caça ao tesouro", aventura: "🗺️ Aventura juntos" }[p.modo], nota: { todos: "Quem fica por último vence.", duplas: "A bomba do parceiro não pega você.", tesouro: `Junte ${META} pedras. Quem cai volta logo.`, aventura: "Todos contra os monstrinhos." }[p.modo] },
    ...(p.modo === "aventura" ? [{ t: "botao"         , id: "capitulo", rotulo: p.capitulo ? `📖 Capítulo ${p.capitulo}` : "📖 As 15 fases", nota: p.capitulo ? `Fases ${p.capitulo * 5 - 4} a ${p.capitulo * 5}, com um chefão no fim.` : "Três capítulos e três chefões." }]
      : [...(p.modo === "tesouro" ? [] : botoesPartida(p, p.renasce ? "Três vidas, sem parar até o fim. Perto de 2 minutos e meio." : "Uma vida só, sem parar até o fim. Perto de 2 minutos.", `Uma vida em cada partida. Vence quem fizer ${(p.partidas + 1) / 2} estrelas.`)),
        { t: "botao"         , id: "tema", rotulo: p.tema < 0 ? "🎲 Todos os lugares" : TEMAS[p.tema][1], nota: "Onde fica o labirinto." },
        { t: "botao"         , id: "planta", rotulo: p.fase < 0 ? "🎲 Fase sorteada" : `🧱 ${FASES[p.fase].nome}`, nota: p.fase < 0 ? "Cada labirinto tem uma regra." : FASES[p.fase].dica }]),
    { t: "botao", id: "robos", rotulo: "🤖 " + NIVEIS[p.robos], nota: p.robos ? "Completam a mesa." : "Sozinho, sempre tem." },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐣 Ajuda para todos" : "🐣 Ajuda só para quem pedir", nota: "Com ajuda: escudo, e a própria bomba não pega." },
    ...((p.modo === "todos" || p.modo === "duplas") && p.partidas === 1 ? [{ t: "botao"         , id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce ? "São 3 vidas. Quem cai volta enquanto tiver." : "Uma vida só: caiu, saiu." }] : []),
    ...((p.modo === "todos" || p.modo === "duplas") && (p.renasce || p.partidas > 1) ? [{ t: "botao"         , id: "volta", rotulo: p.volta ? "🎈 Dá para voltar" : "🎈 Quem sai não volta", nota: p.volta ? "Sem vidas? Da borda, acerte alguém e volte uma vez." : "Da borda, o confete só deixa tonto." }] : []),
    { t: "botao", id: "bonus", rotulo: p.bonus ? "🎁 Com bônus e azares" : "🎁 Sem bônus", nota: p.bonus ? "Estão escondidos nos blocos." : "Só bomba e esperteza." },
  ] }),
  papeis: () => [],
};

// ---------- o labirinto vivo: fora do estado, e se refaz da foto mais os comandos ----------
                                                                        
const vivas = new WeakMap              ();
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.v.passo === e.passo && x.v.c === e.cfg) return x;
  const v = daFoto(e.cfg, e.foto); while (v.passo < e.passo) andar(v, daVez(e.feitas, v.passo + 1));
  vivas.set(e, x = { v, mentes: e.gente.map(menteNova), tarde: [], folga: 0 }); return x;
}
const daVez = (t          , passo        ) => { const r                     = []; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) r.push([t[i + 1], t[i + 2]]); return r; };
function marcar(e        , i        , k        , passo        ) { const p = Math.max(passo, e.passo + 1, i < 0 ? 0 : e.vez[i]); if (i >= 0) e.vez[i] = p; e.fila.push(p, i, k); e.sai.push(p, i, k); }

const emDupla = (n        , c          ) => { const total = Math.max(n, c.robos || n === 1 ? MESA : n); return Math.max(2, Math.ceil(total / 2)); };
const nomeLado = (e        , l        ) => (e.esc.modo === "duplas" ? EQUIPES[l].nome : e.gente[l].nome);
const deGente = (e        , i        ) => !!e.gente[i].id;
const unica = (e        ) => e.esc.partidas === 1 && briga(e), briga = (e        ) => e.esc.modo === "todos" || e.esc.modo === "duplas", mata = (e        ) => unica(e) && e.esc.renasce === false;
const aventura = (e                   ) => e.esc.modo === "aventura";

function novaRodada(e        , s         , agora        ) {
  const n = tamanho(e.gente.length), modo = e.esc.modo, av = e.fases[Math.min(e.rodada, e.fases.length - 1)], A = AVENTURA[av]                                  ;
  const semente = s.int(1, 2 ** 30), base = { n, lados: e.lados, semente, modo, facil: [...e.facil], bonus: e.esc.bonus, volta: e.esc.volta && !mata(e) && (modo === "todos" || modo === "duplas"), meta: META, limite: e.semTempo ? 0 : modo === "aventura" || modo === "tesouro" ? 3600 : unica(e) ? 2700 : n > 13 ? 1400 : 1200, vidas: unica(e) && !mata(e) ? VIDAS : 1, ...(mata(e) ? { mata: true } : {}) };
  // Cada um sai de um canto sorteado. Na dupla, os parceiros saem longe um do outro.
  e.cfg = { ...base, f: modo === "aventura" ? A.f : av, vagas: s.embaralhar(e.gente.map((_, i) => i)), ...(modo === "aventura" ? { av, ...(A.chefe ? { chefe: true } : {}) } : {}) };
  recriar(e); e.fase = "contagem"; e.prazo = e.t0 = agora + seg(e.rodada ? 3 : 4); e.ult = null;
}
function recriar(e        ) { e.foto = tirarFoto(criar(e.cfg)); e.passo = 0; e.feitas = []; e.fila = []; e.sai = []; e.seq = e.mandado = e.conferido = 0; e.vez = e.gente.map(() => 0); vivas.delete(e); }

function acabarRodada(e        , agora        , s         ) {
  const { v } = viva(e), f = v.fim                                       , modo = e.esc.modo;
  v.p.forEach((p     , i        ) => { const c = e.conta[i]; c.abates += p.abates; c.quedas += +(p.caiu > 0); c.blocos += p.blocos; c.gemas += p.gemas; });
  e.foto = tirarFoto(v); e.feitas = []; e.fila = []; e.sai = []; e.rodada++;
  if (modo === "aventura") {
    const passou = f?.l === 0; if (passou) { e.feitasAv++; e.tentativas = 0; } else { e.tentativas++; e.rodada--; }
    if (e.tentativas >= TENTATIVAS || e.rodada >= e.fases.length || !f) return acabar(e);
    e.ult = { lado: passou ? 0 : -1, texto: passou ? "Labirinto limpo!" : `Quase! Ainda dá para tentar ${TENTATIVAS - e.tentativas === 1 ? "mais uma vez" : `${TENTATIVAS - e.tentativas} vezes`}.` };
  } else if (modo === "tesouro") { e.parcial = pedras(v); for (const l of e.parcial.flatMap((x, i) => (x === Math.max(...e.parcial) && x ? [i] : []))) e.estrelas[l]++; return acabar(e); }
  else if (unica(e)) { // uma partida só: o lugar de cada lado é a hora em que ele saiu de vez
    const nota = e.estrelas.map((_, l) => Math.max(...v.p.map((p     , i        ) => (e.lados[i] !== l ? -1 : f?.l === l || (!f && noJogo(v, p)) ? 1e9 : p.caiu)))); e.parcial = nota.map((x) => nota.filter((o) => o <= x).length); return acabar(e);
  } else {
    const l = f?.l ?? -1; if (l >= 0) e.estrelas[l]++; e.parcial = [...e.estrelas];
    const topo = Math.max(...e.estrelas), lideres = e.estrelas.filter((x) => x === topo).length;
    if (topo >= (e.total + 1) / 2 || (e.rodada >= e.total && lideres === 1) || e.rodada >= e.total + 2) return acabar(e);
    e.ult = { lado: l, texto: l < 0 ? "Bum duplo! Ninguém ganhou esta." : `${nomeLado(e, l)} ganhou a partida!` };
  }
  e.fase = "rodada"; e.prazo = agora + seg(5); void s;
}
function acabar(e        ) {
  const topoDe = (k             ) => { const m = Math.max(...e.conta.map((c) => c[k])); return { m, quem: lista(e.gente.filter((_, i) => e.conta[i][k] === m).slice(0, 3).map((g) => g.nome)) }; }, destaques           = [];
  const ab = topoDe("abates"), bl = topoDe("blocos"); if (ab.m && !aventura(e)) destaques.push(`💥 Mais acertos: ${ab.quem}, ${ab.m}`); if (bl.m) destaques.push(`🧱 Quebrou mais blocos: ${bl.quem}, ${bl.m}`);
  let vencedores          , texto        , ordem = e.estrelas.map((_, l) => l);
  if (aventura(e)) {
    const tudo = e.rodada >= e.fases.length; vencedores = tudo ? e.js.map((j) => j.id) : [];
    texto = tudo ? `Vocês limparam ${e.fases.length} labirintos e venceram o chefão!` : e.feitasAv ? `Vocês passaram de ${e.feitasAv} ${e.feitasAv === 1 ? "labirinto" : "labirintos"}. Boa aventura!` : "Os monstrinhos ganharam desta vez. Tentem de novo!"; ordem = [];
  } else {
    const de = (l        , k             ) => e.lados.reduce((t, x, i) => t + (x === l ? e.conta[i][k] : 0), 0), valor = (l        ) => (e.esc.modo === "tesouro" ? (e.parcial[l] ?? 0) * 1000 : unica(e) ? e.parcial[l] : e.estrelas[l] * 1000 + Math.min(999, de(l, "abates")));
    ordem.sort((a, b) => valor(b) - valor(a) || a - b);
    // Robô é companhia: com dois lados de gente ou mais, vence o melhor deles. Um lado só precisa passar os robôs.
    const nossos = ordem.filter((l) => e.lados.some((x, i) => x === l && deGente(e, i))), contra = nossos.length > 1 ? nossos : ordem, topo = contra.filter((l) => valor(l) === valor(contra[0]) && valor(l) > 0);
    vencedores = e.gente.flatMap((g, i) => (g.id && topo.includes(e.lados[i]) ? [g.id] : []));
    const quanto = (l        ) => (e.esc.modo === "tesouro" ? `${e.parcial[l]} ${e.parcial[l] === 1 ? "pedra" : "pedras"}` : `${e.estrelas[l]} ${e.estrelas[l] === 1 ? "estrela" : "estrelas"}`);
    texto = !topo.length ? "Ninguém pontuou desta vez. Que confusão!" : topo.length > 1 ? `${lista(topo.map((l) => nomeLado(e, l)))} empataram na frente, com ${quanto(topo[0])}!` : `${nomeLado(e, topo[0])} venceu com ${quanto(topo[0])}!`;
    if (unica(e)) texto = !topo.length ? "A partida parou antes do fim." : topo.length > 1 ? `${lista(topo.map((l) => nomeLado(e, l)))} empataram!` : valor(ordem[0]) > valor(topo[0]) ? `${nomeLado(e, ordem[0])} ficou por último. Entre as pessoas, venceu ${nomeLado(e, topo[0])}!` : `${nomeLado(e, topo[0])} ficou por último e venceu!`;
  }
  e.fim = { vencedores, texto, ordem, destaques }; e.fase = "fim"; e.foto = ""; e.fila = []; e.feitas = []; e.sai = [];
}

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { v } = x, nivel = Math.max(0, (e.esc.robos || 2) - 1); let w      = null;
  for (const [i, g] of e.gente.entries()) if (!g.id || e.fora.includes(g.id)) { // robô, ou alguém que caiu da rede: o boneco não fica parado
    if (p + ADIANTE - 1 - x.mentes[i].pensou < 2) continue;
    if (!w) { w = clonar(v); for (let k = 0; k < ADIANTE; k++) andar(w, daVez(e.fila, p + k)); } // pensa no labirinto do instante em que o comando vai valer
    for (const k of pensar(w, i, x.mentes[i], nivel, s)) marcar(e, i, k, p + ADIANTE);
  }
  const cs = daVez(e.fila, p), resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]);
  e.fila = resta; andar(v, cs); e.passo = p;
  if (p % FOTO === 0) { e.foto = tirarFoto(v); e.feitas = []; }
  if (p % 40 === 0 && e.esc.modo === "tesouro") e.parcial = pedras(v);
  // Só sobraram robôs: ninguém precisa esperar a briga deles até o fim.
  if (p % 20 === 0 && !v.aperto && (e.esc.modo === "todos" || e.esc.modo === "duplas") && !v.p.some((q     , i        ) => deGente(e, i) && noJogo(v, q))) { const ultima = Math.max(...v.p.map((q     , i        ) => (deGente(e, i) ? q.caiu : 0))); if (p - ultima >= (e.cfg.volta ? 300 : 60)) marcar(e, -1, 0, p + ADIANTE); }
  if (p % 200 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; }
}

const especial = (e        , eu        ) => ({ t: "especial"         , nome: "bombas", dados: {
  fase: e.fase, eu, cfg: e.cfg, t0: e.t0, gente: e.gente, modo: e.esc.modo, rodada: e.rodada, total: aventura(e) ? e.fases.length : e.total, estrelas: e.estrelas, times: e.esc.modo === "duplas" ? EQUIPES.slice(0, e.nLados) : null,
  chefe: eu >= 0 && e.gente[eu].id === e.chefe, semTempo: e.semTempo, ult: e.ult, facil: e.facil, diz: fazer(e, eu < 0 ? null : e.gente[eu].id),
} });
function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: id ? "Veja como foi o jogo." : "Veja quem venceu.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Acompanhem o labirinto por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  if (e.fase === "rodada") return { agora: "Respire. Já vem outro labirinto.", porque: "Cada labirinto tem uma regra própria." };
  if (e.esc.modo === "tesouro") return { agora: "Quebre os blocos e junte as pedras.", porque: `Quem juntar ${META} primeiro vence. Quem cai perde metade.` };
  if (aventura(e)) return { agora: "Acerte todos os monstrinhos.", porque: "Encoste na bolha de um amigo para trazer ele de volta." };
  return { agora: "Solte a bomba e saia de perto.", porque: e.esc.modo === "duplas" ? "Vence a última dupla de pé." : "Vence o último de pé." };
}

const base                 = {
  numero: 62, preparo,
  times: (n, op) => { const c = limpas(op.preparo); return c.modo === "duplas" ? EQUIPES.slice(0, emDupla(n, c)) : null; },
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return e.esc.modo === "duplas" && i >= 0 ? e.lados[i] : null; },
  iniciar(js, op, s, agora) {
    const c           = limpas(op.preparo), gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco })), dupla = c.modo === "duplas", nT = emDupla(js.length, c);
    const mesa = c.modo === "aventura" ? 2 : MESA, faltam = c.robos || js.length === 1 ? (dupla ? nT * 2 - js.length : Math.max(0, mesa - js.length)) : 0;
    const nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: livres[i % livres.length] });
    const times = dupla ? repartir(js, nT, s) : null, lados = gente.map((g, i) => (c.modo === "aventura" ? 0 : times ? (g.id ? timeEm(times, g.id)  : -1) : i));
    if (times) lados.forEach((l, i) => { if (l < 0) { const q = Array.from({ length: nT }, (_, t) => lados.filter((x) => x === t).length); lados[i] = q.indexOf(Math.min(...q)); } });
    const nLados = c.modo === "aventura" ? 1 : dupla ? nT : gente.length, daqui = doTema(c.tema);
    const fases = c.modo === "aventura" ? (c.capitulo ? [0, 1, 2, 3, 4].map((k) => (c.capitulo - 1) * 5 + k) : AVENTURA.map((_, k) => k)) : c.fase >= 0 ? [c.fase] : [...s.embaralhar(daqui), ...s.embaralhar(daqui), ...s.embaralhar(daqui)].slice(0, 8);
    const e = { js, gente, esc: c, cfg: null, lados, nLados, facil: gente.map((g) => +(c.facil && !!g.id)), semTempo: !!op.semTempo, fase: "contagem", prazo: 0, rodada: 0, total: c.modo === "tesouro" ? 1 : c.partidas, fases, estrelas: Array(nLados).fill(0), tentativas: 0, feitasAv: 0, t0: 0, passo: 0, foto: "", feitas: [], fila: [], sai: [], seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], vez: [], fora: [], chefe: js[0].id, parcial: Array(nLados).fill(0), conta: gente.map(() => ({ abates: 0, quedas: 0, blocos: 0, gemas: 0 })), ult: null, fim: null }          ;
    novaRodada(e, s, agora); return e;
  },
  agir(e, id, a, s, agora) {
    const i = e.gente.findIndex((g) => g.id === id); if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo."); if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    const mando = () => { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); };
    if (a.tipo === "acabar") { mando(); return acabarTudo(e); }
    if (a.tipo === "apertar") { mando(); if (e.fase !== "corrida" || aventura(e) || e.esc.modo === "tesouro") throw new Recusa("Agora não dá."); if (!viva(e).v.aperto) marcar(e, -1, 0, e.passo + ADIANTE); return; }
    if (a.tipo === "proxima") { mando(); if (e.fase !== "rodada") throw new Recusa("Agora não dá."); return novaRodada(e, s, agora); }
    if (a.tipo === "facil") { if (e.fase === "corrida") throw new Recusa("Agora não dá: mude antes de começar."); e.facil[i] = 1 - e.facil[i]; if (e.fase === "contagem") { e.cfg = { ...e.cfg, facil: [...e.facil] }; recriar(e); } return; }
    const v = a.v            ; if (a.tipo !== "cmd" || !Array.isArray(v) || v.length !== 2 || !Number.isInteger(v[0]) || !Number.isInteger(v[1]) || v[1] < 0 || v[1] >= CODIGOS || (v[1] < 25 && (v[1] % 5) * ((v[1] / 5) | 0) === 0 && v[1] > 4)) throw new Recusa("Agora não dá.");
    if (e.fase === "rodada" || e.fila.length > 3 * 12 * e.gente.length) return;
    // O comando vale no passo em que o dedo mandou. Se a sala já passou dele, vale agora; se isso é comum, a sala espera um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[0] <= e.passo ? 1 : 0; x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde;
    if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[1], Math.min(v[0], e.passo + ATRASO[1] + 10));
  },
  tempo(e, agora, s) {
    if (e.fase === "rodada" && agora >= e.prazo) return novaRodada(e, s, agora);
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "corrida"; e.t0 = e.prazo; }
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu: continua de onde parou
    const x = viva(e); while (e.passo < ate) { umPasso(e, x, s); if (x.v.fim) return acabarRodada(e, agora, s); }
  },
  ritmo: (e) => (e.fase === "corrida" ? PASSO : 0),
  vivo(e, tudo) {
    if (e.fase === "fim") return null; if (tudo) return { r: e.rodada * 10 + e.tentativas, s: e.seq, p: e.passo, f: e.foto, e: [...e.feitas, ...e.fila] };
    if (e.fase !== "corrida" || (!e.sai.length && e.passo - e.mandado < 2)) return null;
    const v                          = { s: ++e.seq, p: e.passo }; if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo));
    if (e.passo - e.conferido >= 60) { e.conferido = e.passo; v.h = resumo(viva(e).v); } e.sai = []; e.mandado = e.passo; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id); if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    return { ...(e.fim .vencedores.includes(id) ? { titulo: "Você venceu!", confete: "fim" } : {}), blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), ...tabela(e)] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", confete: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), ...tabela(e)] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)                      => (aventura(e) || unica(e) ? undefined : e.esc.modo === "duplas" ? EQUIPES.slice(0, e.nLados).map((t, l) => ({ nome: t.nome, pontos: e.parcial[l], cor: t.cor })) : e.gente.map((g, l) => ({ nome: g.nome, pontos: e.parcial[l], ...(g.id ? { jogador: g.id } : {}) }))),
  relogioCorre: (e) => e.fase === "contagem" || e.fase === "corrida",
  espera: (e) => (e.fase === "corrida" ? 1 + e.rodada * 2 + +(viva(e).v.aperto > 0) : e.prazo),
  faltam: (e) => (e.fase === "corrida" ? null : []),
  continuar(e, agora, s) {
    if (e.fase !== "corrida") return false; const x = viva(e), briga = e.esc.modo === "todos" || e.esc.modo === "duplas";
    if (briga && !x.v.aperto && !daVezDaSala(e)) marcar(e, -1, 0, e.passo + ADIANTE); else acabarRodada(e, agora, s); return true;
  },
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0 || e.fase !== "corrida") return null; const x = viva(e), k = pensar(x.v, i, x.mentes[i], 2, s); return k.length ? { tipo: "cmd", v: [e.passo + 1, k[0]] } : null;
  },
};
const daVezDaSala = (e        ) => { for (let i = 1; i < e.fila.length; i += 3) if (e.fila[i] === -1) return true; return false; };
function acabarTudo(e        ) { if (e.esc.modo === "tesouro" && e.fase === "corrida") e.parcial = pedras(viva(e).v); acabar(e); }
const tabela = (e        ) => (aventura(e) ? [] : [{ t: "lista"         , itens: e.fim .ordem.map((l) => ({ texto: nomeLado(e, l) + (e.esc.modo !== "duplas" && !e.gente[l].id ? " 🤖" : ""), extra: (e.esc.modo === "tesouro" ? "💎 " + e.parcial[l] : unica(e) ? "💥 " + e.lados.reduce((t, x, i) => t + (x === l ? e.conta[i].abates : 0), 0) : "⭐ " + e.estrelas[l]), ...(e.esc.modo === "duplas" ? { cor: EQUIPES[l].cor } : e.gente[l].id ? { jogador: e.gente[l].id  } : {}) })) }]);

export const jogo = explicar(base, fazer);
