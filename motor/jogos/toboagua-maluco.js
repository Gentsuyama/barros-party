// 68. Toboágua Maluco: descida de toboágua em que dá para pular a borda, planar e cair mais embaixo. Uma descida comprida; no Campeonato, várias curtas.
// Como no Último de Pé (63), a corrida é uma conta que dá sempre o mesmo resultado (web/especiais/toboga/motor.js): a sala manda só os botões, e cada aparelho refaz a descida.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=02de06fb7f";
import { explicar, lista, seg } from "./util.js?v=02de06fb7f";
import { andar, CHEGOU, criar, daFoto, DESCE, lugares, PASSO, resumo, RETO, tirarFoto } from "../../especiais/toboga/motor.js?v=02de06fb7f";
import { PERCURSOS, QUANTOS } from "../../especiais/toboga/percursos.js?v=02de06fb7f";
import { menteNova, pensar } from "../../especiais/toboga/robos.js?v=02de06fb7f";

                                                                                                                        
                                                                                
                                                                                  
                                                                                         
                                                                                                                                 
               
                                                                                                                            
                                                                                                                                                                                                          
                                                                                                                                                                     
                                                                                                 
                                                                                                                                                                              
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
export const PONTOS = [10, 8, 6, 5, 4, 3, 2]; // do oitavo lugar em diante, 1 ponto
const ATRASO = [2, 9], ADIANTE = 3, FOTO = 150, PARADA = 45; // passos
const PADRAO           = { partidas: 1, escolha: "sorteio", robos: 8, facil: false };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
/** O que veio guardado de outra noite: a copa de antes ("corridas") não vale mais, então volta para a partida única. */
function escolhas(p         )           { const { corridas: _velha, ...q } = { ...PADRAO, ...(p          ) }                                    ; if (![1, 3, 5].includes(q.partidas)) q.partidas = 1; return q; }

const preparo                    = {
  novo: (_n, _s, antes) => escolhas(antes),
  agir(p, a) {
    if (a.tipo === "partidas") p.partidas = roda([1, 3, 5]         , p.partidas);
    else if (a.tipo === "escolha") p.escolha = roda(["sorteio", "voto", "dono"]         , p.escolha);
    else if (a.tipo === "robos") p.robos = roda([8, 12, 0]         , p.robos);
    else if (a.tipo === "facil") p.facil = !p.facil; else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "partidas", rotulo: p.partidas === 1 ? "🏁 Partida única" : `🏆 Campeonato: ${p.partidas} partidas`, nota: p.partidas === 1 ? "Uma descida comprida, até a piscina." : "Descidas curtas. Os pontos vão somando." },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏊 Normal", nota: p.facil ? "A borda só abre onde dá certo pular." : "Cada um pode ligar o Fácil para si." },
    { t: "botao", id: "escolha", rotulo: { sorteio: "🎲 Toboágua sorteado", voto: "🗳️ Votação", dono: "👉 O anfitrião escolhe" }[p.escolha], nota: { sorteio: "Sem repetir na noite.", voto: "Três opções, todos votam.", dono: "Você escolhe o toboágua." }[p.escolha] },
    { t: "botao", id: "robos", rotulo: p.robos ? `🤖 Robôs até ${p.robos}` : "Sem robôs", nota: p.robos ? `Completam a descida até ${p.robos}.` : "Só gente. Sozinho, é contra o relógio." },
  ] }),
  papeis: () => [],
};

// ---------- a corrida viva: fica fora do estado, e se refaz da foto mais os botões ----------
                                                                                 
const vivas = new WeakMap              ();
const daVez = (t          , passo        ) => { let r                            = null; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) (r ??= []).push([t[i + 1], t[i + 2]]); return r; };
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.r === e.rodada && x.w.passo === e.passo) return x;
  const w = daFoto(e.cfg, e.foto); while (w.passo < e.passo) andar(w, daVez(e.feitas, w.passo + 1));
  vivas.set(e, x = { w, r: e.rodada, mentes: e.gente.map((g) => menteNova(g.jeito)), tarde: [], folga: 0 }); return x;
}
/** Marca o botão para um passo que ainda não aconteceu. Um passo só leva uma mudança de cada pessoa. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i] + 1); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

// ---------- as corridas ----------
const unica = (e        ) => e.c.partidas === 1;
/** Os toboáguas que valem: os compridos na partida única, os curtos no Campeonato. */
const quais = (uma         ) => PERCURSOS.flatMap((p     , i        ) => (p.longo === uma ? [i] : []))            ;
const livres = (e        ) => { const novos = quais(unica(e)).filter((a) => !e.vistas.includes(a) && !e.velhas.includes(a)); return novos.length >= 3 ? novos : [...new Set([...novos, ...e.velhas.filter((a) => !e.vistas.includes(a)), ...e.vistas])].slice(0, 3); };
function abrirPausa(e        , s         , agora        ) {
  const l = s.embaralhar(livres(e)), foi = e.ult ? PERCURSOS[e.ult.percurso].tema : -1; l.sort((a, b) => +(PERCURSOS[a].tema === foi) - +(PERCURSOS[b].tema === foi)); // de preferência, tema diferente do último
  const op           = []; for (const a of l) if (op.length < 3 && !op.some((o) => PERCURSOS[o].tema === PERCURSOS[a].tema)) op.push(a); for (const a of l) if (op.length < 3 && !op.includes(a)) op.push(a);
  e.opcoes = e.c.escolha === "sorteio" ? [op[0]] : op; e.votos = {}; e.prontos = []; e.percurso = op[0]; e.cfg = null; e.foto = ""; e.fase = "pausa"; e.prazo = agora + seg(e.c.escolha === "sorteio" ? (e.ult ? 10 : 8) : 12);
}
function comecarCorrida(e        , s         , agora        ) {
  const votos = Object.values(e.votos); let a = e.percurso;
  if (e.c.escolha === "voto" && votos.length) { const conta = e.opcoes.map((o) => votos.filter((v) => v === o).length), m = Math.max(...conta); a = s.um(e.opcoes.filter((_, i) => conta[i] === m)); } else if (e.c.escolha === "dono" && votos.length) a = votos[0];
  e.percurso = a; if (!e.vistas.includes(a)) e.vistas.push(a);
  // na largada, quem está atrás na copa sai na frente; empate, no sorteio
  const n = e.gente.length, sorte = s.embaralhar(e.gente.map((_, i) => i)), ordem = [...sorte].sort((p, q) => e.pontos[p] - e.pontos[q]), lugar = e.gente.map((_, i) => ordem.indexOf(i));
  e.cfg = { percurso: a, semente: s.int(0, 2 ** 31 - 1), n, gente: e.gente.map((g) => !!g.id && !e.fora.includes(g.id)), facil: e.gente.map((g) => !!g.id && (e.c.facil || e.quer.includes(g.id))), calmo: e.semTempo, lugar };
  e.foto = tirarFoto(criar(e.cfg)); e.feitas = []; e.fila = []; e.sai = []; e.vez = e.gente.map(() => 0); e.passo = 0; e.seq = 0; e.mandado = 0; e.conferido = 0; e.fase = "contagem"; e.prazo = agora + seg(4); e.t0 = e.prazo;
}
const todosProntos = (e        ) => e.js.every((j) => e.prontos.includes(j.id) || e.fora.includes(j.id)) && e.prontos.length > 0;
function fecharCorrida(e        , s         , agora        , vale = true) {
  const { w } = viva(e), lugar = lugares(w)            ; let texto = "Corrida encerrada, sem pontos."; e.ganhou = e.gente.map(() => 0);
  if (vale) {
    e.ganhou = lugar.map((l) => PONTOS[l] ?? 1); texto = `${lista(e.gente.filter((_, i) => lugar[i] === 0).map((g) => g.nome))} chegou primeiro!`;
    e.gente.forEach((_, i) => { e.pontos[i] += e.ganhou[i]; const k = e.contas[i], j = w.j[i]; if (!lugar[i]) k.vit++; k.ata += j.nAta; k.emp += j.nEmp; k.cima += j.nCima; k.err += j.nErr; });
  }
  e.ult = { percurso: e.percurso, lugar, tempos: w.j.map((j     ) => (j.m === CHEGOU ? Math.round((j.T * PASSO) / 100) / 10 : 0)), atalhos: w.j.map((j     ) => j.nAta), texto }; e.sai = []; e.fila = []; e.feitas = [];
  if (e.rodada >= e.c.partidas) return acabar(e); e.rodada++; abrirPausa(e, s, agora);
}
function acabar(e        ) {
  const uma = unica(e) ? e.ult?.lugar : null, ordem = e.gente.map((_, i) => i).sort((a, b) => (uma ? uma[a] - uma[b] : 0) || e.pontos[b] - e.pontos[a] || e.contas[b].vit - e.contas[a].vit || a - b), destaques           = [];
  const topo = (k             , min        , f                                  ) => { const m = Math.max(...e.contas.map((c) => c[k])); if (m >= min) destaques.push(f(lista(e.gente.filter((_, i) => e.contas[i][k] === m).slice(0, 3).map((g) => g.nome)), m)); };
  topo("ata", 1, (q, m) => `🪂 Mais atalhos pelo ar: ${q}, ${m}`); topo("emp", 1, (q, m) => `💥 Mais empurrões: ${q}, ${m}`); topo("cima", 1, (q, m) => `🛟 Mais pousos em cima dos outros: ${q}, ${m}`); if (destaques.length < 3) topo("err", 1, (q, m) => `💦 Mais mergulhos fora: ${q}, ${m}`);
  // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
  const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, m = e.pontos[contra[0]], topoDe = contra.filter((i) => (uma ? uma[i] === uma[contra[0]] : e.pontos[i] === m)), vencedores = m || uma ? topoDe.flatMap((i) => e.gente[i].id ?? []) : [];
  const atras = pessoas.length > 1 && topoDe[0] !== ordem[0]; let texto = m ? `${atras ? "Entre as pessoas, " : ""}${lista(topoDe.map((i) => e.gente[i].nome))} ${topoDe.length > 1 ? "empataram na frente" : "venceu"} com ${m} pontos!` : "O jogo parou antes do primeiro ponto."; if (m && !vencedores.length) texto += ` Você fez ${e.pontos[pessoas[0]]}.`;
  if (unica(e)) texto = uma ? `${atras ? "Entre as pessoas, " : ""}${lista(topoDe.map((i) => e.gente[i].nome))} ${topoDe.length > 1 ? "chegaram juntos na frente" : "venceu a corrida"}!${vencedores.length ? "" : ` Você ficou em ${uma[pessoas[0]] + 1}º lugar.`}` : "O jogo parou antes da largada.";
  e.fim = { ordem, destaques, texto, vencedores }; e.fase = "fim"; e.cfg = null; e.foto = ""; e.feitas = []; e.fila = []; e.sai = [];
}
function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { w } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 4 === 0 && (!g.id || e.fora.includes(g.id))) { const c = pensar(w, i, x.mentes[i], () => s.real()); if (c !== (x.mentes[i].era ?? RETO)) { x.mentes[i].era = c; marcar(e, i, c, p + ADIANTE); } } // robô, ou alguém que caiu da rede
  const vs = daVez(e.fila, p);
  if (vs) { const resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]); e.fila = resta; }
  andar(w, vs); e.passo = p;
  if (p % FOTO === 0) { e.foto = tirarFoto(w); e.feitas = []; }
  if (p % 240 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; }
}

// ---------- as telas ----------
const dados = (e        , eu        ) => ({
  cheia: true, fase: e.fase, eu, r: e.rodada, total: e.c.partidas, percurso: e.percurso, cfg: e.cfg, t0: e.t0, prazo: e.fase === "pausa" && !e.semTempo ? e.prazo : null, gente: e.gente.map((g) => ({ id: g.id, nome: g.nome, boneco: g.boneco })),
  chefe: eu >= 0 && e.gente[eu].id === e.chefe, modo: e.c.escolha, opcoes: e.opcoes, votos: e.votos, prontos: e.prontos, pontos: e.pontos, ganhou: e.ganhou, ult: e.ult, vistas: e.vistas, facil: eu >= 0 && (e.c.facil || e.quer.includes(e.gente[eu].id )), facilDeTodos: e.c.facil,
});
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "toboga", dados: dados(e, eu) });
const tabela = (e        ) => ({ t: "lista"         , itens: e.fim .ordem.map((i) => ({ texto: e.gente[i].nome + (e.gente[i].id ? "" : " 🤖"), extra: unica(e) ? (e.ult?.tempos[i] ? `${e.ult.tempos[i].toFixed(1).replace(".", ",")} s` : "não chegou") : String(e.pontos[i]), ...(e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });
function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: "Veja quem desceu melhor.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam a corrida por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  if (e.fase === "pausa") return e.c.escolha === "voto" ? { agora: "Vote no toboágua.", porque: "Cada um tem as suas curvas e os seus atalhos." } : { agora: "Veja o toboágua da vez.", porque: "Quando todos tocarem em Pronto, começa." };
  return { agora: "Arraste o dedo para os lados.", porque: "Na borda verde dá para pular e cair mais embaixo." };
}

const base                 = {
  numero: 68,
  preparo,
  lembrar: (e) => [...e.velhas.filter((a) => !e.vistas.includes(a)), ...e.vistas].map((a) => "percurso " + (a % QUANTOS)), // o comprido e o curto do mesmo nome contam como um
  iniciar(js, op, s, agora) {
    const c = escolhas(op.preparo), gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, jeito: 0.55 }));
    const faltam = Math.max(0, c.robos - js.length), nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), bonecos = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: bonecos[i] ?? i, jeito: Math.round((c.facil ? 0.05 + s.real() * 0.4 : 0.25 + s.real() * 0.55) * 100) / 100 });
    const e         = {
      js, gente, c, semTempo: !!op.semTempo, quer: [], fase: "pausa", prazo: 0, rodada: 1, vistas: [], velhas: (op.jaUsadas ?? []).map((t) => Number(t.replace("percurso ", "")) + (c.partidas === 1 ? QUANTOS : 0)).filter((a) => quais(c.partidas === 1).includes(a)).slice(-QUANTOS + 3), opcoes: [], votos: {}, prontos: [], percurso: 0,
      cfg: null, t0: 0, passo: 0, foto: "", feitas: [], fila: [], sai: [], vez: [], seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], fora: [], chefe: js[0].id, pontos: gente.map(() => 0), ganhou: gente.map(() => 0), ult: null, contas: gente.map(() => ({ vit: 0, ata: 0, emp: 0, cima: 0, err: 0 })), fim: null,
    };
    abrirPausa(e, s, agora); return e;
  },
  agir(e, id, a, s, agora) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (a.tipo === "b" && Array.isArray(a.v) && Number.isInteger(a.v[0]) && (a.v[0] < e.rodada || a.v[0] === e.rodada && (e.fase === "pausa" || e.fase === "fim"))) return; // o dedo soltou quando a corrida já tinha acabado
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (a.tipo === "facil") { if (typeof a.v !== "boolean") throw new Recusa("Escolha sim ou não."); e.quer = e.quer.filter((q) => q !== id); if (a.v) e.quer.push(id); return; } // vale a partir da próxima corrida
    if (["acabar", "acabarRodada", "seguir"].includes(a.tipo) && id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso.");
    if (["pronto", "voto", "seguir"].includes(a.tipo) && e.fase !== "pausa") return; // tocou no instante em que a corrida começou
    if (a.tipo === "acabar") return unica(e) && e.fase === "corrida" ? fecharCorrida(e, s, agora) : acabar(e); // na partida única, vale a ordem em que cada um está
    if (a.tipo === "acabarRodada") { if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return fecharCorrida(e, s, agora, false); }
    if (e.fase === "pausa") {
      if (a.tipo === "seguir") return comecarCorrida(e, s, agora);
      if (a.tipo === "voto") {
        const v = a.v          ; if (e.c.escolha === "sorteio") throw new Recusa("Os toboáguas são sorteados."); if (!quais(unica(e)).includes(v)) throw new Recusa("Escolha um dos toboáguas.");
        if (e.c.escolha === "dono") { if (id !== e.chefe) throw new Recusa("O anfitrião escolhe o toboágua."); e.percurso = v; e.votos = { [id]: v }; } else { if (!e.opcoes.includes(v)) throw new Recusa("Escolha um dos toboáguas."); e.votos[id] = v; }
        if (!e.prontos.includes(id)) e.prontos.push(id);
      } else if (a.tipo === "pronto") { if (!e.prontos.includes(id)) e.prontos.push(id); } else throw new Recusa("Agora não dá.");
      if (todosProntos(e)) comecarCorrida(e, s, agora); return;
    }
    const v = a.v            ;
    if (a.tipo !== "b" || !Array.isArray(v) || v.length !== 3 || !v.every(Number.isInteger) || v[0] !== e.rodada || v[2] < 0 || (v[2] & ~DESCE) > 8) throw new Recusa("Agora não dá.");
    let meus = 0; for (let k = 1; k < e.fila.length; k += 3) if (e.fila[k] === i) meus++; if (meus > 10) return; // ninguém mexe tantas vezes assim
    // O botão vale no passo em que o dedo mexeu. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[1] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde; if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[2], Math.min(v[1], e.passo + ATRASO[1] + 12));
  },
  tempo(e, agora, s) {
    if (e.fase === "pausa" && agora >= e.prazo) return comecarCorrida(e, s, agora);
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "corrida"; e.t0 = e.prazo; }
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu: continua de onde parou, sem correr atrás
    const x = viva(e);
    while (e.passo < ate) { umPasso(e, x, s); if (x.w.fim) return fecharCorrida(e, s, agora); }
  },
  ritmo: (e) => (e.fase === "corrida" ? PASSO : 0),
  vivo(e, tudo) {
    if (tudo) return e.cfg ? { r: e.rodada, s: e.seq, p: e.passo, f: e.foto, e: [...e.feitas, ...e.fila] } : null;
    if (e.fase !== "corrida" || e.passo - e.mandado < (e.sai.length ? 2 : 4)) return null;
    const v                          = { r: e.rodada, s: ++e.seq, p: e.passo };
    if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo)); // o passo vai como distância: número curto
    if (e.passo - e.conferido >= 90) { e.conferido = e.passo; v.h = resumo(viva(e).w); }
    e.sai = []; e.mandado = e.passo; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id);
    if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    const lugar = i < 0 || unica(e) && !e.ult ? 0 : unica(e) ? e.ult .lugar[i] + 1 : e.gente.filter((_, q) => e.pontos[q] > e.pontos[i]).length + 1;
    return { titulo: lugar ? `Você ficou em ${lugar}º lugar` : undefined, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)                      => (unica(e) ? undefined : e.gente.map((g, i) => ({ nome: g.nome, pontos: e.pontos[i], ...(g.id ? { jogador: g.id } : {}) }))),
  relogioCorre: (e) => e.fase === "contagem" || e.fase === "corrida",
  espera: (e) => (e.fase === "corrida" ? 1 : e.prazo),
  faltam: (e) => (e.fase === "corrida" ? null : e.fase === "pausa" ? e.js.filter((j) => !e.prontos.includes(j.id)).map((j) => j.id) : []),
  continuar(e, agora, s) { if (e.fase !== "corrida") return false; fecharCorrida(e, s, agora); return true; }, // o "Continuar" no meio da descida fecha a corrida na ordem em que cada um está
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0) return null;
    if (e.fase === "pausa") return e.prontos.includes(id) ? null : e.c.escolha === "voto" ? { tipo: "voto", v: s.um(e.opcoes) } : { tipo: "pronto" };
    if (e.fase !== "corrida") return null;
    const x = viva(e); return { tipo: "b", v: [e.rodada, e.passo + 1, pensar(x.w, i, x.mentes[i], () => s.real())] };
  },
};
export const jogo = explicar(base, fazer);
