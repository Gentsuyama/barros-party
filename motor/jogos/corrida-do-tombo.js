// 56. Corrida do Tombo: um percurso maluco e comprido, com gente caindo, se empurrando e levantando. No Campeonato, vários percursos curtos, um atrás do outro.
// A sala anda o mesmo motor que os aparelhos (web/especiais/obstaculos/motor.js), uns passos atrás, para dar tempo de os comandos chegarem.
// Quais portas e pisos são falsos (M.falsas) só a sala sabe: nunca vai em tela nem em recado.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=33adc944dd";
import { DOIS_TIMES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=33adc944dd";
import { CHEGOU, empacotar, progresso, SAIU, TIQUE } from "../../especiais/obstaculos/motor.js?v=33adc944dd";
import { COMPRIDO, objetivoDe, percursoDe, PERCURSOS, TIPOS } from "../../especiais/obstaculos/percursos.js?v=33adc944dd";
import { menteNova } from "../../especiais/obstaculos/robos.js?v=33adc944dd";
import { classificar, comandoDoRobo, daEquipe, iniciarRodada, ligar, passoRodada, trotar } from "../../especiais/obstaculos/regras.js?v=33adc944dd";

                                                                                                                                                                                              
                                                                 
                                                                                                                                                                                                                        
                                                                                         
               
                                                                                                            
                                                                                                                        
                                                                                                                                                                                                                         
                                                                                                                                                             
                                                                   
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju", "Pamonha", "Batatinha", "Moranga", "Caqui", "Pitanga", "Amendoim", "Goiaba", "Rapadura"];
export const SINAIS = ["👋", "😂", "😱", "💪", "👏", "❤️"];
const ATRASO = [2, 9], PARADA = 30, PREPARA = 7, CONTA = 3; // passos, passos, segundos
const PADRAO           = { modo: "elimina", partidas: 1, escolha: "sorteio", mesa: 12, nivel: 1, facil: false };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
/** O que veio guardado de outra noite: as "rodadas" de antes não valem mais, então volta para a partida única. */
function escolhas(p         )           { const { rodadas: _velha, ...q } = { ...PADRAO, ...(p          ) }                                   ; if (![1, 3, 5].includes(q.partidas)) q.partidas = 1; return q; }

const preparo                    = {
  novo: (_n, _s, antes) => escolhas(antes),
  agir(p, a) {
    if (a.tipo === "partidas") p.partidas = roda([1, 3, 5]         , p.partidas);
    else if (a.tipo === "modo") p.modo = p.partidas > 1 ? roda(["elimina", "familia", "equipes"]         , p.modo) : p.modo === "equipes" ? "elimina" : "equipes"; // numa partida só, ninguém sai
    else if (a.tipo === "escolha") p.escolha = roda(["sorteio", "votar", "lista"]         , p.escolha);
    else if (a.tipo === "mesa") p.mesa = roda([0, 8, 12, 16, 24]         , p.mesa);
    else if (a.tipo === "nivel") p.nivel = roda([0, 1, 2]         , p.nivel);
    else if (a.tipo === "facil") p.facil = !p.facil; else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "partidas", rotulo: p.partidas > 1 ? `🏆 Campeonato: ${p.partidas} partidas` : "🏁 Partida única", nota: p.partidas > 1 ? "Percursos curtos. O último é a final." : "Um percurso comprido, do começo ao fim." },
    p.partidas === 1 ? { t: "botao", id: "modo", rotulo: p.modo === "equipes" ? "👥 Duas equipes" : "🙋 Cada um por si", nota: p.modo === "equipes" ? "Ganha a equipe que chegar melhor." : "Quem chegar primeiro vence." }
    : { t: "botao", id: "modo", rotulo: { elimina: "👑 Com eliminação", familia: "🏡 Família: ninguém sai", equipes: "👥 Duas equipes" }[p.modo], nota: { elimina: "A cada percurso, os últimos saem.", familia: "Todos jogam tudo e somam pontos.", equipes: "Os pontos são da equipe. Ninguém sai." }[p.modo] },
    { t: "botao", id: "escolha", rotulo: { sorteio: "🎲 Percurso sorteado", votar: "🗳️ Votação", lista: "📜 Eu escolho na lista" }[p.escolha], nota: { sorteio: "Não repete na mesma noite.", votar: "Três opções, todos votam.", lista: p.partidas > 1 ? "São 100 percursos para escolher." : "São 43 percursos para escolher." }[p.escolha] },
    { t: "botao", id: "mesa", rotulo: p.mesa ? `🤖 Robôs até ${p.mesa}` : "Sem robôs", nota: p.mesa ? "Eles completam a turma." : "Só gente." },
    { t: "botao", id: "nivel", rotulo: ["🤖 Robôs calmos", "🤖 Robôs espertos", "🤖 Robôs feras"][p.nivel], nota: "O jeito de jogar dos robôs." },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? "Tombo curto e ajuda para subir." : "Cada um pode ligar o Fácil no jogo." },
  ] }),
  papeis: () => [],
};

// ---------- fora do estado: a cabeça dos robôs e o que já foi mandado (se refazem sozinhos) ----------
                                                                                    
const vivas = new WeakMap              ();
function viva(e        )       {
  let x = vivas.get(e); if (!x || x.M !== e.M) vivas.set(e, (x = { mentes: e.gente.map((_, i) => menteNova(i, e.rodada * 97 + e.M.id)), M: e.M, foi: {}, tarde: [] }));
  if (!e.M.pista) ligar(e.M); return x;
}
const ePessoa = (e        , i        ) => !!e.gente[i].id;
const pessoas = (e        ) => e.gente.flatMap((g, i) => (g.id && !e.fora.includes(g.id) ? [i] : []));
const ultima = (e        ) => e.rodada === e.cfg.partidas - 1, unica = (e        ) => e.cfg.partidas === 1;

/** Quantos seguem depois de cada percurso: cai aos poucos, até sobrar um grupo pequeno para a final. */
export function cotaDe(n        , rodada        , rodadas        ) { if (rodada >= rodadas - 1) return 1; const f = Math.min(n, Math.max(2, Math.round(n * 0.4))); return Math.max(f, Math.round(n * (f / n) ** ((rodada + 1) / (rodadas - 1)))); }

/** Percursos que servem para agora, sem repetir na noite; se acabaram, voltam os mais antigos. Na partida única o número é o da corrida em que o comprido começa. */
function servem(e        , tipo        , usados          ) {
  const n = e.vivos.length, teto = e.cfg.facil || (!unica(e) && !e.rodada && tipo !== "final") ? 2 : 3, ok = PERCURSOS.filter((d     ) => d.tipo === tipo && d.dif <= teto && !(d.regra === "rabo" && n < 3)), novos = ok.filter((d     ) => !usados.includes(d.id));
  return (novos.length ? novos : [...ok].sort((a     , b     ) => usados.lastIndexOf(a.id) - usados.lastIndexOf(b.id)).slice(0, 4)).map((d     ) => d.id          );
}
function tiposDe(e        , s         )           {
  if (unica(e)) return ["corrida"]; if (ultima(e)) return ["final"]; const n = e.vivos.length, era = e.feitas.map((r) => PERCURSOS[r.id - 1].tipo), l = ["sobreviver", "memoria", "pontos", ...(n >= 4 ? ["equipe"] : [])];
  if (!era.length || era.at(-1) !== "corrida") return ["corrida", ...s.embaralhar(l)]; const novos = l.filter((t) => !era.includes(t)); return [...s.embaralhar(novos.length ? novos : l), "corrida"];
}
function proxima(e        , s         , agora        ) {
  e.prontos = []; e.votos = {}; const tipos = tiposDe(e, s), quantos = e.cfg.escolha === "votar" ? 3 : 1, l           = [];
  if (unica(e)) { const q = servem(e, "corrida", e.usados); l.push(...s.varios(q, quantos).map((k) => COMPRIDO + k)); }
  for (let i = 0; l.length < quantos && i < 20; i++) { const q = servem(e, tipos[i % tipos.length], [...e.usados, ...l]).filter((x) => !l.includes(x)); if (q.length) l.push(s.um(q)); }
  e.opcoes = l; if (e.cfg.escolha === "sorteio") return largar(e, l[0], s, agora);
  e.fase = "escolha"; e.prazo = agora + seg(e.cfg.escolha === "lista" ? 45 : 14);
}
function largar(e        , id        , s         , agora        ) {
  const d = percursoDe(id), k = id % COMPRIDO; let times                  = e.lados; if (!times && d.tipo === "equipe") { times = e.gente.map(() => 0); s.embaralhar(e.vivos).forEach((i, q) => { times [i] = q % 2; }); }
  e.usados = [...e.usados.filter((x) => x !== k), k]; e.prontos = []; e.fase = "largada"; e.prazo = agora + seg(PREPARA + CONTA); e.t0 = e.prazo;
  e.M = iniciarRodada({ id, n: e.gente.length, vivos: e.vivos, faceis: e.facil, times, cota: e.cfg.modo === "elimina" && !unica(e) ? cotaDe(e.gente.length, e.rodada, e.cfg.partidas) : 0, semTempo: e.semTempo, s }); e.M.gente = pessoas(e);
  e.cmd = e.gente.map(() => 0); e.fila = e.gente.map(() => []); e.seq = 0; e.mandado = 0; e.ev = []; e.mud = []; e.pint = []; e.sinal = e.gente.map(() => -99);
}

function fecharRodada(e        , agora        ) {
  const M = e.M, ordem           = classificar(M), n = ordem.length, equipe                  = daEquipe(M), dobro = ultima(e) ? 2 : 1, topo = Math.max(10, 0), ganhou = e.gente.map(() => 0);
  ordem.forEach((i, q) => { ganhou[i] = Math.max(1, topo - Math.round((q * 9) / Math.max(1, Math.max(n - 1, 5)))) * dobro; });
  if (e.lados && equipe) for (const i of ordem) { const t = e.lados[i], d = equipe[t] - equipe[1 - t]; ganhou[i] = (d > 0 ? 10 : d < 0 ? 4 : 7) * dobro; }
  for (const i of ordem) { e.pontos[i] += ganhou[i]; e.caiu[i] += M.quedas[i]; }
  let raspando = -1; const passou = e.cfg.modo === "elimina" && !ultima(e) ? ordem.slice(0, Math.min(n, M.cota)) : ultima(e) && e.cfg.modo === "elimina" ? ordem.slice(0, 1) : ordem;
  if (e.cfg.modo === "elimina" && !ultima(e) && !e.salvou && !passou.some((i) => ePessoa(e, i))) { const m = ordem.find((i) => ePessoa(e, i)); if (m !== undefined) { e.salvou = true; raspando = m; passou[passou.length - 1] = m; } } // uma vez por partida, a melhor pessoa passa raspando no lugar de um robô
  for (const i of e.vivos) if (!passou.includes(i)) e.saiuEm[i] = e.rodada;
  e.vivos = e.vivos.filter((i) => passou.includes(i)); e.feitas.push({ id: M.id, cheg: M.chegou.length, ordem, passou, ganhou, equipe, raspando, pts: M.pts.map((x        ) => Math.round(x)) }); e.prontos = []; if (unica(e)) return acabar(e); e.fase = "placar"; e.prazo = agora + seg(9);
}
/** Do primeiro ao último da partida inteira. */
function geral(e        )           {
  const u = e.feitas.at(-1), pos = (i        ) => (u && u.ordem.includes(i) ? u.ordem.indexOf(i) : 99);
  const naRodada = (i        ) => { const r = e.feitas[e.saiuEm[i]]; return r ? r.ordem.indexOf(i) : pos(i); }, l = e.gente.map((_, i) => i);
  return e.cfg.modo === "elimina" ? l.sort((a, b) => e.saiuEm[b] - e.saiuEm[a] || naRodada(a) - naRodada(b)) : l.sort((a, b) => e.pontos[b] - e.pontos[a] || pos(a) - pos(b));
}
const daTurma = (e        ) => [0, 1].map((t) => { const l = e.gente.flatMap((_, i) => (e.lados?.[i] === t ? [e.pontos[i]] : [])); return l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 0; });
function acabar(e        ) {
  const ordem = geral(e), destaques           = []; const mais = (v          , txt                                  , min        ) => { const m = Math.max(...v); if (m >= min) destaques.push(txt(lista(e.gente.filter((_, i) => v[i] === m).slice(0, 3).map((g) => g.nome)), m)); };
  mais(e.tombos, (n, k) => `🤕 Rei do tombo: ${n}, ${k} vezes no chão`, 3); mais(e.caiu, (n, k) => `🕳️ Mais caiu da pista: ${n}, ${k} vezes`, 2);
  let vencedores          , texto        ;
  if (e.lados) { const p = daTurma(e), a = p[1] > p[0] ? 1 : 0; vencedores = p[0] === p[1] ? [] : e.gente.flatMap((g, i) => (g.id && e.lados [i] === a ? [g.id] : [])); texto = p[0] === p[1] ? "Empate! As duas equipes correram igual." : `${DOIS_TIMES[a].nome} venceu: ${p[a]} pontos contra ${p[1 - a]}!`; }
  else {
    // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
    const gente = ordem.filter((i) => ePessoa(e, i)), contra = gente.length > 1 ? gente : ordem, w = contra[0], lugar = ordem.indexOf(gente[0]) + 1; vencedores = e.gente[w].id ? [e.gente[w].id ] : [];
    texto = unica(e) ? `${e.gente[w].nome} venceu a corrida!` : e.cfg.modo === "elimina" ? `${e.gente[w].nome} ficou com a coroa!` : `${e.gente[w].nome} venceu com ${e.pontos[w]} pontos!`; if (!vencedores.length) texto += ` Você ficou em ${lugar}º lugar.`;
  }
  e.fim = { ordem, destaques, texto, vencedores }; e.fase = "fim"; e.M = null; e.fila = []; e.ev = [];
}
function seguir(e        , s         , agora        ) {
  if (ultima(e) || e.vivos.length < 1 || (e.cfg.modo === "elimina" && !e.vivos.some((i) => ePessoa(e, i)))) return acabar(e); // sem gente na pista, a festa não espera os robôs
  e.rodada++; proxima(e, s, agora);
}
function decidir(e        , s         , agora        ) { const n = e.opcoes.map((id) => Object.values(e.votos).filter((v) => v === id).length), m = Math.max(...n); largar(e, s.um(e.opcoes.filter((_, i) => n[i] === m)), s, agora); }

const MUDAM = "eqxou", MANDA = "qfxozyuGrhRjw"; // acontecimentos que mudam uma peça; e os que o aparelho não tem como adivinhar
/** O robô que abriu muita frente para no descanso e espera um pouco: a corrida fica junta, e quem joga tem com quem disputar. */
function esperaGente(e        , m     , c     , melhor        )          {
  if (e.cfg.nivel > 1 || melhor < 0 || c.st !== 0 || c.ch !== 0) return false; const P = e.M.pista, s = progresso(P, c), d = s - P.cps[c.cp].s; if (m.parou !== e.rodada * 100 + c.cp) { m.parou = e.rodada * 100 + c.cp; m.resto = c.cp && !P.cps[c.cp].fim ? 150 - e.cfg.nivel * 40 : 0; }
  if (m.resto <= 0 || d < -0.6 || d > 1.6 || s - melhor < 11 + (m.humor ?? 0.5) * 8) return false; m.resto--; return true;
}
function umPasso(e        , x      , s         )          {
  const M = e.M, p = M.p + 1; let melhor = -1; if (!M.pista.arena) for (const i of pessoas(e)) if (M.vivos.includes(i) && M.c[i].st < CHEGOU) melhor = Math.max(melhor, progresso(M.pista, M.c[i]));
  for (const [i, g] of e.gente.entries()) {
    if (M.c[i].st >= CHEGOU) { e.cmd[i] = 0; continue; }
    if (!g.id || e.fora.includes(g.id)) { e.cmd[i] = !g.id && esperaGente(e, x.mentes[i], M.c[i], melhor) ? 0 : comandoDoRobo(M, i, x.mentes[i], g.id ? 1 : Math.max(0, e.cfg.nivel - (i % 3 === 0 ? 1 : 0))); continue; } // quem caiu da rede: um robô segura o lugar
    const f = e.fila[i]; let mexeu = false; while (f.length && f[0][0] <= p) { const b = f[0][1] >> 6; if (mexeu && b !== e.cmd[i] >> 6) break; if (b !== e.cmd[i] >> 6) mexeu = true; e.cmd[i] = f.shift() [1]; } // um aperto por passo: o pulo curtinho não se perde
  }
  M.gente = pessoas(e); const fim = passoRodada(M, e.cmd, s);
  for (const q of M.ev) { if (MUDAM.includes(q[0])) e.mud.push(q[2]); if (q[0] === "i") e.pint.push(q[2]); if (q[0] === "t") e.tombos[q[1]]++; if (MANDA.includes(q[0])) e.ev.push(q); }
  if (p % 150 === 0) { if (!x.tarde.length && e.atraso > ATRASO[0]) e.atraso--; x.tarde = []; }
  return fim;
}

// ---------- o que vai para os aparelhos ----------
const extras = (M     ) => ({ rabos: M.rabos, leva: M.leva, gols: M.times ? daEquipe(M) : undefined, pts: M.pts.map((x        ) => Math.round(x)), chegou: M.chegou, fora: M.fora, cham: M.cham, tr: M.tr, roda: M.roda, dura: M.fecha ? M.dura : undefined });
const corpos = (M     ) => M.c.map(empacotar).join("");
const redondo = (q          ) => q.map((v) => Math.round(v * 100) / 100);
function foto(e        ) { const M = e.M; if (!M.pista) ligar(M); return { s: e.seq, p: M.p, id: M.id, n: e.rodada, a: e.atraso, b: corpos(M), g: M.din, q: M.bolas.map(redondo), m: Object.entries(M.est).flatMap(([k, v]) => [Number(k), v]), i: M.dono ? Object.entries(M.dono).flatMap(([k, v]) => [Number(k), v]) : undefined, x: extras(M) }; }

const dados = (e        , eu        ) => ({
  fase: e.fase, eu, gente: e.gente, facil: e.facil, modo: e.cfg.modo, salaFacil: e.cfg.facil, rodada: e.rodada, rodadas: e.cfg.partidas, lados: e.lados, times: DOIS_TIMES, chefe: eu >= 0 && e.gente[eu].id === e.chefe, prontos: e.prontos, vivos: e.vivos, pontos: e.pontos, saiuEm: e.saiuEm,
  ...(e.fase === "escolha" ? { opcoes: e.cfg.escolha === "lista" ? [] : e.opcoes, lista: e.cfg.escolha === "lista", tipo: unica(e) ? "corrida" : ultima(e) ? "final" : null, usados: e.usados, votos: Object.fromEntries(Object.entries(e.votos)), prazo: e.prazo } : {}),
  ...(e.fase === "largada" || e.fase === "corre" ? { id: e.M.id, t0: e.t0, dura: e.M.dura, cota: e.M.cota, meta: e.M.meta, tm: e.M.times, correm: e.M.vivos } : {}), ...(e.fase === "largada" ? { foto: foto(e) } : {}),
  ...(e.fase === "placar" ? { ult: e.feitas.at(-1), prazo: e.prazo } : {}), ...(e.fase === "fim" ? { fim: e.fim, feitas: e.feitas.map((r) => r.id), turma: e.lados ? daTurma(e) : null } : {}),
  diz: fazer(e, eu < 0 ? null : e.gente[eu].id),
});
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "obstaculos", dados: dados(e, eu) });

function fazer(e        , id               )                {
  const i = e.gente.findIndex((g) => g.id === id), fora = i >= 0 && e.cfg.modo === "elimina" && e.saiuEm[i] < 90;
  if (e.fase === "fim") return { agora: id ? "Veja quem levou a coroa." : "Veja como ficou a corrida.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam a corrida por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  if (e.fase === "escolha") return e.cfg.escolha === "lista" ? { agora: id === e.chefe ? "Escolha o percurso." : "O anfitrião escolhe o percurso.", porque: "Cada um é de um jeito." } : { agora: "Vote no percurso.", porque: "O mais votado é o que vamos correr." };
  if (e.fase === "placar") return { agora: fora ? "Você saiu, mas pode atrapalhar!" : "Toque em Pronto para seguir.", porque: fora ? "Solte sabão, vento e balão de água na pista." : "Quando todos tocam, o próximo percurso começa." };
  if (fora) return { agora: "Atrapalhe de leve quem está correndo!", porque: "Escolha alguém e solte sabão, vento ou balão de água." };
  if (unica(e)) return { agora: objetivoDe(percursoDe(e.M.id)), porque: "Caiu? Volta na hora, do último descanso." };
  return { agora: objetivoDe(PERCURSOS[e.M.id - 1]), porque: e.cfg.modo === "elimina" && !ultima(e) ? `Passam os ${e.M.cota} melhores.` : "Quanto melhor o lugar, mais pontos." };
}

const base                 = {
  numero: 56,
  preparo,
  times: (_n, op) => ((op.preparo                        )?.modo === "equipes" ? DOIS_TIMES : null),
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return e.lados && i >= 0 ? e.lados[i] : null; },
  iniciar(js, op, s, agora) {
    const cfg = escolhas(op.preparo), gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco }));
    const nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; gente.length < cfg.mesa; i++) gente.push({ id: null, nome: nomes[i], boneco: livres.length ? livres[i % livres.length] : i % 16 });
    let lados                  = null; if (cfg.modo === "equipes") { const t = repartir(js, 2, s); lados = gente.map((g) => (g.id ? timeEm(t, g.id)  : -1)); lados.forEach((l, i) => { if (l < 0) lados [i] = lados .filter((q) => q === 0).length <= lados .filter((q) => q === 1).length ? 0 : 1; }); }
    const z = () => gente.map(() => 0), usados = (op.jaUsadas ?? []).map(Number).filter((x) => Number.isInteger(x) && x >= 1 && x <= PERCURSOS.length);
    const e         = { js, gente, facil: gente.map((g) => (g.id ? cfg.facil : false)), lados, cfg, semTempo: !!op.semTempo, fase: "escolha", prazo: agora, t0: 0, rodada: 0, usados, opcoes: [], votos: {}, prontos: [], vivos: gente.map((_, i) => i), pontos: z(), saiuEm: gente.map(() => 99), tombos: z(), caiu: z(), M: null, cmd: [], fila: [], atraso: 3, seq: 0, mandado: 0, ev: [], mud: [], pint: [], sinal: z(), fora: [], chefe: js[0].id, feitas: [], fim: null };
    proxima(e, s, agora); return e;
  },
  agir(e, id, a, s, agora) {
    const i = e.gente.findIndex((g) => g.id === id), v = a.v; if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo."); if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (a.tipo === "c") {
      const l = v            ; if (e.fase === "placar") return; /* apertou bem na hora em que acabou */ if (e.fase !== "corre") throw new Recusa("Espere a largada."); if (!Array.isArray(l) || l.length !== 2 || !l.every(Number.isInteger)) throw new Recusa("Agora não dá.");
      const [passo, c] = l, d = c & 63, M = e.M; if (c < 0 || d > 32 || c >> 6 > 15) throw new Recusa("Agora não dá."); if (M.c[i].st >= CHEGOU) return; const f = e.fila[i]; if (f.length > 40) return;
      const x = viva(e), tarde = M.p + 1 - passo; if (tarde > 0) { x.tarde.push(tarde); if (x.tarde.length >= 3 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; } }
      f.push([Math.max(M.p + 1, f.at(-1)?.[0] ?? 0, Math.min(passo, M.p + 20)), c]); return;
    }
    if (a.tipo === "sinal") { if (typeof v !== "number" || !Number.isInteger(v) || v < 0 || v >= SINAIS.length) throw new Recusa("Agora não dá."); if (e.fase !== "corre") throw new Recusa("Espere a largada."); if (e.M.p - e.sinal[i] < 45) return; e.sinal[i] = e.M.p; e.ev.push(["w", i, v]); return; }
    if (a.tipo === "trote") {
      const l = v            ; if (e.fase !== "corre" || e.M.c[i].st < CHEGOU) throw new Recusa("Só quem já saiu ou chegou."); if (!Array.isArray(l) || l.length !== 2 || !l.every(Number.isInteger) || l[0] < 0 || l[0] > 2 || l[1] === i || !e.M.c[l[1]]) throw new Recusa("Escolha alguém.");
      if (!e.M.pista) ligar(e.M); if (!trotar(e.M, i, l[0], l[1])) throw new Recusa("Espere um pouquinho."); return;
    }
    if (a.tipo === "facil") { if (typeof v !== "boolean") throw new Recusa("Agora não dá."); e.facil[i] = v; if (e.M && e.fase !== "corre") e.M.c[i].f = v ? 1 : 0; return; }
    if (a.tipo === "vota") { if (e.fase !== "escolha" || e.cfg.escolha !== "votar" || !e.opcoes.includes(v          )) throw new Recusa("Escolha uma das opções."); e.votos[id] = v          ; if (pessoas(e).every((q) => e.votos[e.gente[q].id ])) decidir(e, s, agora); return; }
    if (a.tipo === "escolhe") { if (e.fase !== "escolha" || e.cfg.escolha !== "lista") throw new Recusa("Agora não dá."); if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (!Number.isInteger(v) || (v          ) < 1 || (v          ) > PERCURSOS.length) throw new Recusa("Escolha um da lista."); const d = PERCURSOS[(v          ) - 1]; if (unica(e)) { if (d.tipo !== "corrida") throw new Recusa("Escolha uma das corridas."); return largar(e, COMPRIDO + d.id, s, agora); } if (d.tipo === "equipe" && e.vivos.length < 2 || d.regra === "rabo" && e.vivos.length < 3) throw new Recusa("Esse pede mais gente."); return largar(e, d.id, s, agora); }
    if (a.tipo === "pronto") {
      if (e.fase !== "largada" && e.fase !== "placar") throw new Recusa("Agora não dá."); if (!e.prontos.includes(id)) e.prontos.push(id); if (!pessoas(e).every((q) => e.prontos.includes(e.gente[q].id ))) return;
      if (e.fase === "placar") return seguir(e, s, agora); if (e.prazo - agora > seg(CONTA)) { e.prazo = agora + seg(CONTA); e.t0 = e.prazo; } return;
    }
    if (a.tipo === "seguir") { // o anfitrião não precisa esperar ninguém
      if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.fase === "escolha") return decidir(e, s, agora); if (e.fase === "placar") return seguir(e, s, agora);
      if (e.fase === "largada") { if (e.prazo - agora > seg(CONTA)) { e.prazo = agora + seg(CONTA); e.t0 = e.prazo; } return; } if (!e.M.pista) ligar(e.M); return fecharRodada(e, agora);
    }
    throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "fim") return;
    if (e.fase === "escolha") { if (agora >= e.prazo) decidir(e, s, agora); return; }
    if (e.fase === "placar") { if (agora >= e.prazo) seguir(e, s, agora); return; }
    if (e.fase === "largada") { if (agora < e.prazo) return; e.fase = "corre"; e.t0 = e.prazo; e.prontos = []; }
    let ate = Math.floor((agora - e.t0) / TIQUE) - e.atraso; if (ate - e.M.p > PARADA) { e.t0 += (ate - e.M.p - PARADA) * TIQUE; ate = e.M.p + PARADA; } // a sala dormiu: continua de onde parou
    const x = viva(e); while (e.M.p < ate) if (umPasso(e, x, s)) return fecharRodada(e, agora);
  },
  ritmo: (e) => (e.fase === "corre" ? TIQUE : 0),
  vivo(e, tudo) {
    if (!e.M || e.fase === "placar") return null; if (tudo) return foto(e); const M = e.M; if (e.fase !== "corre" || M.p - e.mandado < (M.vivos.length > 12 ? 3 : 2)) return null;
    const x = viva(e), v                          = { s: ++e.seq, p: M.p, b: corpos(M) }, novo                          = {}; let tem = false; if (e.seq % 20 === 1) { v.a = e.atraso; v.n = e.rodada; }
    for (const [k, q] of Object.entries(extras(M))) { if (q === undefined) continue; const t = JSON.stringify(q); if (x.foi[k] !== t) { x.foi[k] = t; novo[k] = q; tem = true; } }
    if (tem) v.x = novo; if (M.pista.gangs.length) v.g = M.din; if (M.bolas.length) v.q = M.bolas.map(redondo); if (e.ev.length) v.e = e.ev; if (e.mud.length) v.m = [...new Set(e.mud)].flatMap((k) => [k, M.est[k]]); if (e.pint.length) v.i = [...new Set(e.pint)].flatMap((k) => [k, M.dono[k]]);
    e.ev = []; e.mud = []; e.pint = []; e.mandado = M.p; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id); if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    return { titulo: e.lados ? undefined : `Você ficou em ${e.fim .ordem.indexOf(i) + 1}º lugar`, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, i), ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  visaoDoPalco(e)       { if (e.fase !== "fim") return { blocos: [especial(e, -1)] }; return { fundo: "festa", som: "fim", confete: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, -1), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] }; },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)                      => (unica(e) && !e.lados ? undefined : e.lados ? daTurma(e).map((p, i) => ({ nome: DOIS_TIMES[i].nome, pontos: p, cor: DOIS_TIMES[i].cor })) : e.gente.map((g, i) => ({ nome: g.nome, pontos: e.pontos[i], ...(g.id ? { jogador: g.id } : {}) }))),
  lembrar: (e) => e.usados.slice(-90).map(String),
  relogioCorre: (e) => e.fase === "largada" || e.fase === "corre",
  espera: (e) => (e.fase === "fim" ? null : e.fase === "corre" ? 1 : e.prazo),
  faltam(e) { if (e.fase === "corre") return null; const falta = (ok                         ) => pessoas(e).map((i) => e.gente[i].id ).filter((q) => !ok(q)); if (e.fase === "escolha") return e.cfg.escolha === "lista" ? (e.fora.includes(e.chefe) ? [] : e.gente.some((g) => g.id === e.chefe) ? [e.chefe] : []) : falta((q) => !!e.votos[q]); return e.fase === "placar" || e.fase === "largada" ? falta((q) => e.prontos.includes(q)) : []; },
  continuar(e, agora) { if (e.fase !== "corre") return false; if (!e.M.pista) ligar(e.M); fecharRodada(e, agora); return true; },
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0) return null;
    if (e.fase === "escolha") return e.cfg.escolha === "lista" ? (id === e.chefe ? { tipo: "escolhe", v: s.um(e.opcoes) % COMPRIDO } : null) : e.votos[id] ? null : { tipo: "vota", v: s.um(e.opcoes) };
    if (e.fase === "largada" || e.fase === "placar") return e.prontos.includes(id) || s.real() < 0.5 ? null : { tipo: "pronto" }; if (e.fase !== "corre") return null; const x = viva(e);
    if (e.M.c[i].st >= CHEGOU) { const vivos = e.M.vivos.filter((q        ) => q !== i && e.M.c[q].st < 4); return vivos.length && s.real() < 0.1 ? { tipo: "sinal", v: s.int(0, 5) } : null; }
    x.mentes[i].prox = 0; return { tipo: "c", v: [e.M.p + 1, comandoDoRobo(e.M, i, x.mentes[i], 1)] };
  },
};
const tabela = (e        ) => ({ t: "lista"         , itens: e.lados ? daTurma(e).map((p, t) => ({ texto: DOIS_TIMES[t].nome, extra: `${p} pontos`, cor: DOIS_TIMES[t].cor })) : e.fim .ordem.map((i, q) => ({ texto: `${q + 1}º ${e.gente[i].nome}${e.gente[i].id ? "" : " 🤖"}`, extra: unica(e) ? (q < e.feitas[0].cheg ? "🏁" : "") : `${e.pontos[i]}`, ...(e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });
void SAIU; void TIPOS;
export const jogo = explicar(base, fazer);
