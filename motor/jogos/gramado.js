// 65. Craque da Vez: futebol em que cada pessoa comanda um jogador por vez, e o comando passa sozinho para quem recebe a bola.
// A sala joga a partida inteira (web/especiais/gramado/motor.js) e manda uma foto do campo 15 vezes por segundo. O aparelho só adianta o próprio jogador.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=4ee0696329";
import { explicar, lista, repartir, seg, timeEm } from "./util.js?v=4ee0696329";
import { acabar, criar, DT, passo, PEDE, sair, vencedor } from "../../especiais/gramado/motor.js?v=4ee0696329";
import { desempacota, empacota, foto, SEQ } from "../../especiais/gramado/rede.js?v=4ee0696329";
import { apelido, CAMPOS, claro, ESQUEMAS, NIVEIS, TIMES } from "../../especiais/gramado/times.js?v=4ee0696329";

                                                                                                                                                                                                                                       
                                                       // time, time, gols, gols, quem passou (0, 1 ou -1)
                                                                                                              
               
                                                                                                                                                                                   
                                                                                                                                                                                                                                                                                         
                                                                           
  
const MS = 1000 * DT, FILA = 4, PARADA = 45, SINAIS = 6;
export const CASA = [{ nome: "Da casa", cor: "#4aa8ff" }, { nome: "Visitante", cor: "#ff5a4f" }];
const PADRAO           = { modo: "amistoso", tam: 5, divididos: true, minutos: 4, nivel: 1, faltas: true, cartoes: true, imped: true, desempate: true };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
const MODOS = { amistoso: ["🤝 Amistoso", "Uma partida só."], copa: ["🏆 Copa da Família", "Todos no mesmo time. Três jogos até a taça."], campeonato: ["📅 Campeonato", "Todos no mesmo time. Quatro times, três rodadas."], penaltis: ["🥅 Só pênaltis", "Cinco cobranças para cada lado."] }         ;
const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "modo") p.modo = roda(["amistoso", "copa", "campeonato", "penaltis"]         , p.modo); else if (a.tipo === "tam") p.tam = roda([5, 7, 11]         , p.tam); else if (a.tipo === "minutos") p.minutos = roda([2, 4, 6]         , p.minutos); else if (a.tipo === "nivel") p.nivel = roda([0, 1, 2, 3]         , p.nivel);
    else if (["divididos", "faltas", "cartoes", "imped", "desempate"].includes(a.tipo)) { const k = a.tipo                                                              ; p[k] = !p[k]; } else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => { const torneio = p.modo === "copa" || p.modo === "campeonato"; return { blocos: [
    { t: "botao", id: "modo", rotulo: MODOS[p.modo][0], nota: MODOS[p.modo][1] },
    ...(torneio ? [] : [{ t: "botao"         , id: "divididos", rotulo: p.divididos ? "⚔️ Família dividida" : "👨‍👩‍👧 Todos juntos", nota: p.divididos ? "Uns contra os outros. Robôs completam." : "Todos no mesmo time, contra robôs." }]),
    ...(p.modo === "penaltis" ? [] : [{ t: "botao"         , id: "tam", rotulo: `👟 ${p.tam} contra ${p.tam}`, nota: p.tam === 5 ? "Campo pequeno, jogadores grandes na tela." : p.tam === 7 ? "Campo médio." : "Campo inteiro. Melhor deitado ou no computador." }, { t: "botao"         , id: "minutos", rotulo: `⏱️ ${p.minutos} minutos`, nota: "Vale no jogo com tempo. Sem tempo, vence quem fizer 3 gols." }]),
    { t: "botao", id: "nivel", rotulo: `🤖 Robôs: ${NIVEIS[p.nivel]}`, nota: ["Bem devagar, para começar.", "Tranquilos.", "Marcam de perto.", "Quase não erram."][p.nivel] },
    ...(p.modo === "penaltis" ? [] : [{ t: "botao"         , id: "faltas", rotulo: p.faltas ? "🟢 Com faltas" : "⚪ Sem faltas", nota: p.faltas ? "Carrinho por trás para o jogo." : "Trombou, segue o jogo." },
      { t: "botao"         , id: "cartoes", rotulo: p.cartoes ? "🟨 Com cartões" : "⚪ Sem cartões", nota: p.cartoes ? "Dois amarelos: o jogador sai." : "Ninguém é expulso.", off: !p.faltas },
      { t: "botao"         , id: "imped", rotulo: p.imped ? "🚩 Com impedimento" : "⚪ Sem impedimento", nota: p.tam === 5 ? "No 5 contra 5 nunca tem." : p.imped ? "Não vale esperar atrás da defesa." : "Pode ficar na frente." },
      ...(p.modo === "amistoso" ? [{ t: "botao"         , id: "desempate", rotulo: p.desempate ? "⚖️ Empate vai a pênaltis" : "⚖️ Empate vale", nota: p.desempate ? "Antes, um tempo extra curto." : "Acaba empatado." }] : [])]),
  ] }; },
  papeis: () => [],
};

const juntos = (op          , n        ) => n < 2 || !op.divididos || op.modo === "copa" || op.modo === "campeonato";
const presentes = (e        ) => e.js.filter((j) => !e.fora.includes(j.id)).map((j) => j.id);
const quem = (e        , id        ) => e.js.findIndex((j) => j.id === id);
/** Nomes para a narração: a pessoa que comanda, ou o apelido do robô. */
const nomeNoGol = (e        , g          ) => (g[2] >= 0 ? e.js[g[2]].nome : apelido(e.times[g[0]], g[4] ? 0 : e.w.j[g[1]].n));

function comecar(e        , agora        , s         ) {
  const o = e.op, todos = juntos(o, e.js.length), dif = o.nivel + (e.tor && o.modo === "copa" && e.tor.rodada === 2 ? 1 : 0), rival = Math.min(3, dif);
  e.w = criar({ tam: o.modo === "penaltis" ? 5 : o.tam, times: e.times, esquemas: e.esq, niveis: todos ? [Math.min(3, o.nivel + 2), rival] : [o.nivel, o.nivel], dura: e.semTempo ? 0 : o.minutos * 30, meta: e.semTempo ? 3 : 0, faltas: o.faltas, cartoes: o.faltas && o.cartoes, imped: o.imped && o.tam > 5, campo: e.campo, semente: s.int(1, 2 ** 31), desempate: o.modo === "copa" || (o.modo === "amistoso" && o.desempate), soPenaltis: o.modo === "penaltis", pessoas: e.js.map((_, i) => ({ t: e.lado[i], facil: e.facil[i], modo: e.troca[i] })) });
  for (const [i, j] of e.js.entries()) if (e.fora.includes(j.id)) sair(e.w, i, true);
  e.fase = "jogo"; e.t0 = agora; e.fila = e.js.map(() => []); e.sai = []; e.mandado = 0; e.pulou = []; e.serie++;
}
/** O jogo dos outros, no torneio: decidido pela força e pela sorte. */
function deLonge(a        , b        , s         , decide         )        { const f = (k        ) => TIMES[k].forca.reduce((x        , y        ) => x + y, 0) / 9, g = (x        , y        ) => { let n = 0; for (let i = 0; i < 5; i++) if (s.real() < 0.3 * (x / y)) n++; return n; }; const x = g(f(a), f(b)), y = g(f(b), f(a)); return [a, b, x, y, x > y ? 0 : y > x ? 1 : decide ? s.int(0, 1) : -1]; }
export function tabela(t         ) { const l = t.times.map((k) => ({ k, p: 0, s: 0, g: 0, j: 0 })), de = (k        ) => l.find((x) => x.k === k) ; for (const [a, b, x, y] of t.feitos.flat()) { const A = de(a), B = de(b); A.j++; B.j++; A.g += x; B.g += y; A.s += x - y; B.s += y - x; if (x > y) A.p += 3; else if (y > x) B.p += 3; else { A.p++; B.p++; } } return l.sort((a, b) => b.p - a.p || b.s - a.s || b.g - a.g || a.k - b.k); }

function acabouPartida(e        , agora        , s         ) {
  const w = e.w, o = e.op, v = vencedor(w); w.p.forEach((p     , i        ) => { e.soma[i].gols += p.gols; e.soma[i].pas += p.pas; e.soma[i].rou += p.rou; });
  if (e.tor) {
    const t = e.tor, meu = e.times[0], decide = o.modo === "copa", v2 = v < 0 && decide ? s.int(0, 1) : v; const r          = [[e.times[0], e.times[1], w.pl[0], w.pl[1], v2]];
    if (decide) { const vivos = t.rodada === 0 ? t.times : t.feitos[t.rodada - 1].map((j) => j[j[4]]); for (let i = 2; i < vivos.length; i += 2) r.push(deLonge(vivos[i], vivos[i + 1], s, true)); t.feitos.push(r); if (v2 !== 0) t.vivo = false; }
    else { const out = t.times.filter((k) => k !== meu && k !== e.times[1]); r.push(deLonge(out[0], out[1], s, false)); t.feitos.push(r); }
    t.rodada++; if (t.vivo && t.rodada < 3) { t.agora = decide ? [meu, t.feitos[t.rodada - 1][1][t.feitos[t.rodada - 1][1][4]]] : [meu, t.times[t.rodada + 1]]; e.fase = "entre"; e.prazo = agora + seg(25); e.prontos = []; return; }
  }
  terminar(e, v);
}
function terminar(e        , v        ) {
  const w = e.w, o = e.op, A = TIMES[e.times[0]].nome, B = TIMES[e.times[1]].nome, pl = `${w.pl[0]} a ${w.pl[1]}`, pen = w.pen ? w.pen.r.map((r          ) => r.reduce((x, y) => x + y, 0)) : null; let texto        , ganhou = v;
  if (e.tor) { if (o.modo === "copa") { ganhou = e.tor.vivo ? 0 : 1; texto = e.tor.vivo ? `${A} é campeão da Copa da Família!` : `${A} parou ${["nas quartas", "na semifinal", "na final"][e.tor.rodada - 1]}, contra ${B}.`; } else { const t = tabela(e.tor), l = t.findIndex((x) => x.k === e.times[0]); ganhou = l === 0 ? 0 : 1; texto = l === 0 ? `${A} é campeão, com ${t[0].p} pontos!` : `${A} ficou em ${l + 1}º lugar. Campeão: ${TIMES[t[0].k].nome}.`; } }
  else if (v < 0) texto = `Empate: ${A} ${pl} ${B}.`; else texto = pen ? `${v ? B : A} venceu nos pênaltis por ${Math.max(...pen)} a ${Math.min(...pen)}!${o.modo === "penaltis" ? "" : ` No jogo: ${pl}.`}` : `${v ? B : A} venceu por ${Math.max(...w.pl)} a ${Math.min(...w.pl)}!`;
  const d           = [], topo = (k                        ) => { const m = Math.max(...e.soma.map((x) => x[k])); return { m, q: lista(e.js.filter((_, i) => e.soma[i][k] === m).slice(0, 3).map((j) => j.nome)) }; }, g = topo("gols"), p = topo("pas"), r = topo("rou");
  if (g.m) d.push(`⚽ Artilharia: ${g.q}, ${g.m} ${g.m > 1 ? "gols" : "gol"}`); if (p.m > 1) d.push(`🎯 Mais passes certos: ${p.q}, ${p.m}`); if (r.m > 1) d.push(`🛡️ Mais bolas roubadas: ${r.q}, ${r.m}`);
  if (!pen || o.modo !== "penaltis") { const x = w.n.posse[0] + w.n.posse[1] || 1; d.push(`📊 Posse de bola: ${Math.round((100 * w.n.posse[0]) / x)}% e ${100 - Math.round((100 * w.n.posse[0]) / x)}%. Chutes: ${w.n.chutes[0]} e ${w.n.chutes[1]}`); }
  e.fim = { texto, destaques: d, vencedores: ganhou < 0 ? [] : e.js.filter((_, i) => e.lado[i] === ganhou).map((j) => j.id) }; e.fase = "fim"; e.fila = []; e.sai = [];
}

function umPasso(e        ) {
  const cmds = e.fila.map((f, i) => { if (!f.length) return null; let c = f.shift(); e.w.p[i].ack = c.s; if (f.length > FILA) { const d = f.shift(); e.w.p[i].ack = d.s; c = { ...d, a: d.a || c.a, p: d.a ? d.p : c.p }; } return c; }); // fila comprida: a rede engasgou, alcança sem perder o botão
  passo(e.w, cmds); if (e.w.ev.length) { e.sai.push(...e.w.ev); e.w.ev = []; if (e.sai.length > 40) e.sai.splice(0, e.sai.length - 40); }
}
const dados = (e        , eu        ) => ({
  fase: e.fase, eu, chefe: eu >= 0 && e.js[eu].id === e.chefe, tam: e.op.modo === "penaltis" ? 5 : e.op.tam, modo: e.op.modo, times: e.times, esq: e.esq, campo: e.campo, meta: e.semTempo && e.op.modo !== "penaltis" ? 3 : 0, dura: e.semTempo ? 0 : e.op.minutos * 30, imped: e.op.imped && e.op.tam > 5, nivel: e.op.nivel, juntos: juntos(e.op, e.js.length), partida: e.tor?.rodada ?? 0,
  gente: e.js.map((j, i) => ({ id: j.id, nome: j.nome, boneco: j.boneco, t: e.lado[i], facil: e.facil[i], troca: e.troca[i] })), ...(e.fase === "vestiario" ? { prontos: e.prontos, prazo: e.prazo } : {}), ...(e.fase === "entre" ? { prontos: e.prontos, prazo: e.prazo, ultimo: [e.w.pl[0], e.w.pl[1]] } : {}), ...(e.tor ? { tor: e.tor, tabela: e.op.modo === "campeonato" ? tabela(e.tor) : null } : {}), diz: fazer(e, eu < 0 ? null : e.js[eu].id),
});
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "gramado", dados: dados(e, eu) });
function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: "Fim de jogo!", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (e.fase === "vestiario") return id ? { agora: "Escolha o time e toque em Pronto.", porque: "Quando todos estiverem prontos, a bola rola." } : { agora: "Os times estão no vestiário.", porque: "Cada um escolhe no próprio celular." };
  if (e.fase === "entre") return { agora: "Veja o próximo jogo.", porque: "Toque em Pronto para entrar em campo." };
  if (!id) return { agora: "Sigam a partida por aqui.", porque: "Cada um joga olhando o próprio celular." };
  return { agora: "Leve a bola até o gol do outro lado.", porque: "O seu jogador tem uma seta e o seu nome." };
}
const inteiro = (v         , max        )              => Number.isInteger(v) && (v          ) >= 0 && (v          ) < max;

const base                 = {
  numero: 65, preparo,
  times: (n, op) => (juntos({ ...PADRAO, ...(op.preparo                        ) }, n) ? null : CASA),
  timeDe: (e, id) => { const i = quem(e, id); return i >= 0 && !juntos(e.op, e.js.length) ? e.lado[i] : null; },
  iniciar(js, opc, s, agora) {
    const op           = { ...PADRAO, ...(opc.preparo                        ) }, todos = juntos(op, js.length), eq = todos ? null : repartir(js, 2, s), sorteados = s.varios(TIMES.map((_         , i        ) => i), 8), torneio = op.modo === "copa" || op.modo === "campeonato";
    return { js, op, semTempo: !!opc.semTempo, fase: "vestiario", prazo: agora + seg(45), lado: js.map((j) => (eq ? timeEm(eq, j.id)  : 0)), facil: js.map(() => 0), troca: js.map(() => 0), prontos: [], times: [sorteados[0], sorteados[1]], esq: [0, 0], campo: s.int(0, 1) ? 0 : s.int(0, CAMPOS.length - 1), w: null, t0: 0, fila: [], sai: [], serie: 0, mandado: 0, pulou: [], sinal: js.map(() => 0), fora: [], chefe: js[0].id, tor: torneio ? { times: sorteados.slice(0, op.modo === "copa" ? 8 : 4), rodada: 0, feitos: [], agora: [sorteados[0], sorteados[1]], vivo: true } : null, soma: js.map(() => ({ gols: 0, pas: 0, rou: 0 })), fim: null };
  },
  agir(e, id, a, s, agora) {
    const i = quem(e, id), v = a.v       ; if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo."); if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (a.tipo === "ajuste") { if (!Array.isArray(v) || v.length !== 2 || !inteiro(v[0], 2) || !inteiro(v[1], 3)) throw new Recusa("Agora não dá."); e.facil[i] = v[0]; e.troca[i] = v[1]; if (e.fase === "jogo") { e.w.p[i].facil = v[0]; e.w.p[i].modo = v[1]; } return; }
    if (a.tipo === "pronto" && (e.fase === "vestiario" || e.fase === "entre")) { if (e.prontos.includes(id)) e.prontos = e.prontos.filter((x) => x !== id); else e.prontos.push(id); if (presentes(e).every((x) => e.prontos.includes(x))) entrar(e, agora, s); return; }
    if (e.fase === "vestiario") {
      if (a.tipo === "time") { const todos = juntos(e.op, e.js.length); if (!Array.isArray(v) || !inteiro(v[0], 2) || !inteiro(v[1], TIMES.length)) throw new Recusa("Escolha um dos times."); if (v[0] !== e.lado[i] && !(todos && !e.tor)) throw new Recusa("Esse time é do outro lado."); if (e.times[1 - v[0]] === v[1] && !e.tor) throw new Recusa("O outro lado já pegou esse time."); trocarTime(e, v[0], v[1]); return; }
      if (a.tipo === "esquema") { if (!inteiro(v, ESQUEMAS[e.op.tam     ].length)) throw new Recusa("Escolha um dos esquemas."); e.esq[e.lado[i]] = v; return; }
      if (a.tipo === "campo") { if (id !== e.chefe) throw new Recusa("Só o anfitrião escolhe o campo."); if (!inteiro(v, CAMPOS.length)) throw new Recusa("Escolha um dos campos."); e.campo = v; return; }
      throw new Recusa("Agora não dá.");
    }
    if (a.tipo === "c" && e.fase === "entre") return; // o último comando ainda estava no caminho
    if (e.fase !== "jogo") throw new Recusa("Agora não dá.");
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.w.fs !== "fim") { acabar(e.w); e.w.ft = 55; } return; } // o apito chega a todos antes de a tela mudar: nenhum comando atrasado vira aviso de erro
    if (a.tipo === "pular") { if (!e.pulou.includes(id)) e.pulou.push(id); return; }
    if (a.tipo === "sinal") { if (!inteiro(v, SINAIS)) throw new Recusa("Agora não dá."); if (agora - e.sinal[i] < 1500) return; e.sinal[i] = agora; e.sai.push([50, i, v]); return; }
    const p = a.tipo === "c" ? desempacota(v) : null; if (!p || p.c.some((c     ) => c.a > PEDE.ESPACO)) throw new Recusa("Agora não dá.");
    const f = e.fila[i], ult = f.length ? f.at(-1).s : e.w.p[i].ack; p.c.forEach((c     , k        ) => { const n = (p.seq + k) % SEQ; if (ult && (n - ult + SEQ) % SEQ > SEQ / 2) return; if (ult && n === ult) return; f.push({ ...c, s: n }); }); if (f.length > 16) f.splice(0, f.length - 16);
  },
  tempo(e, agora, s) {
    if ((e.fase === "vestiario" || e.fase === "entre") && agora >= e.prazo) return entrar(e, agora, s);
    if (e.fase !== "jogo") return; const w = e.w; let ate = Math.floor((agora - e.t0) / MS); if (ate - w.tk > PARADA) { e.t0 += (ate - w.tk - PARADA) * MS; ate = w.tk + PARADA; } // a sala dormiu: continua de onde parou
    if (e.pulou.length && presentes(e).every((x) => e.pulou.includes(x))) { w.pular = 1; e.pulou = []; } else if (w.fs === "jogo" || w.fs === "saida") { e.pulou = []; w.pular = 0; }
    while (w.tk < ate) { umPasso(e); if (w.fs === "fim" && w.ft > 100) return acabouPartida(e, agora, s); }
  },
  ritmo: (e) => (e.fase === "jogo" ? MS : 0),
  vivo(e, tudo) {
    if (e.fase !== "jogo") return null; const w = e.w; if (!tudo && w.tk - e.mandado < 2) return null; const v                          = { s: e.serie, f: foto(w) };
    if (w.pen) v.n = [w.pen.r, w.pen.quem, w.pen.cob, w.pen.def, w.pen.est, w.pen.v]; if (tudo) { v.g = w.gols; return v; } if (e.sai.length) v.e = e.sai; e.sai = []; e.mandado = w.tk; return v;
  },
  turma(e, t) { e.chefe = t.anfitriao; if (JSON.stringify(e.fora) === JSON.stringify(t.fora)) return; e.fora = t.fora; if (e.fase === "jogo") e.js.forEach((j, i) => { const f = t.fora.includes(j.id); if (f) e.fila[i] = []; sair(e.w, i, f); }); },
  visaoDoJogador(e, id)       { const i = quem(e, id); if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true }; return { titulo: e.fim .vencedores.includes(id) ? "Você venceu!" : undefined, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, i), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] }; },
  visaoDoPalco(e)       { if (e.fase !== "fim") return { blocos: [especial(e, -1)] }; return { fundo: "festa", som: "fim", ...(e.fim .vencedores.length ? { confete: "fim" } : {}), blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, -1), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] }; },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)                      => (e.w ? [0, 1].map((t) => ({ nome: TIMES[e.times[t]].nome, pontos: e.op.modo === "penaltis" ? e.w.pen.r[t].reduce((x        , y        ) => x + y, 0) : e.w.pl[t], cor: claro(TIMES[e.times[t]].c1) })) : undefined),
  relogioCorre: (e) => e.fase === "jogo",
  espera: (e) => (e.fase === "jogo" ? 1 : e.prazo),
  faltam: (e) => (e.fase === "jogo" ? null : presentes(e).filter((x) => !e.prontos.includes(x))),
  continuar(e, agora, s) { if (e.fase !== "jogo") return false; encerrar(e, agora, s); return true; },
  segredos: () => [],
  bot(e, id, s) {
    const i = quem(e, id); if (i < 0 || e.fase === "fim") return null; if (e.fase !== "jogo") return s.real() < 0.3 && !e.prontos.includes(id) ? { tipo: "pronto" } : null;
    const w = e.w, p = w.p[i], j = w.j[p.j]; if (!j) return null; const com = w.b.q === p.j, alvo = com ? [(j.t ? -1 : 1) * 40 - j.x, -j.z] : [w.b.x - j.x, w.b.z - j.z], d = ((Math.round((Math.atan2(alvo[1], alvo[0]) * 32) / 6.2832) + 32) % 32) + 1, perto = com && Math.abs(alvo[0]) < 28;
    const f = e.fila[i], seq = ((f.length ? f.at(-1).s : p.ack) + 1) % SEQ; return { tipo: "c", v: empacota(seq, [{ d, c: 1, a: s.real() < 0.5 ? 0 : perto ? PEDE.FORTE : com ? PEDE.PASSE : PEDE.BOTE, p: 0.5 }]) };
  },
};
function trocarTime(e        , l        , k        ) { if (e.tor) { const q = e.tor.times.indexOf(k); if (q >= 0) e.tor.times[q] = e.tor.times[0]; e.tor.times[0] = k; e.times = [k, e.tor.times[1]]; e.tor.agora = [...e.times]; } else e.times[l] = k; }
function entrar(e        , agora        , s         ) { if (e.fase === "entre") { e.times = [...e.tor .agora]; e.esq[1] = s.int(0, 3); e.campo = s.int(0, CAMPOS.length - 1); } else if (juntos(e.op, e.js.length)) e.esq[1] = s.int(0, 3); comecar(e, agora, s); }
/** O anfitrião quer acabar já. Empate que precisa de vencedor vai ao sorteio. */
function encerrar(e        , agora        , s         ) { if (e.w.fs !== "fim") acabar(e.w); e.w.ev = []; acabouPartida(e, agora, s); }
export const jogo = explicar(base, fazer);
