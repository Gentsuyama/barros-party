// 63. Último de Pé: o chão vai caindo e vence quem sobrar. Uma partida só, com vidas, numa arena com a sua regra; o Campeonato soma várias, curtas e de uma vida.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/ultimo/motor.js): a sala manda só os botões de cada um, e cada aparelho refaz a arena.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=76cacd76d3";
import { botoesPartida, guardadas, tocouPartida } from "./conteudo/partida-unica.js?v=76cacd76d3";
import { DOIS_TIMES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=76cacd76d3";
import { ARENAS } from "../../especiais/ultimo/arenas.js?v=76cacd76d3";
import { PASSO } from "../../especiais/ultimo/conta.js?v=76cacd76d3";
import { andar, criar, daFoto, lugares, noJogo, resumo, tirarFoto } from "../../especiais/ultimo/motor.js?v=76cacd76d3";
import { menteNova, pensar } from "../../especiais/ultimo/robos.js?v=76cacd76d3";

                                                                                                                                                                                           // renasce desligado: uma vida só na partida única
                                                                                
                                                                                    
                                                                                         
                                                                                                                                                                                                                   // mata: uma vida só, no ritmo da partida longa
               
                                                                                                                                             
                                                                                                                                                                                                       
                                                                                                                                                                      
                                                                                                 
                                                                                                                                                                         
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const MESA = 8, PONTOS = [5, 4, 3, 2]; // com pouca gente, robôs completam até 8; do quinto lugar em diante, 1 ponto
const ATRASO = [2, 9], ADIANTE = 3, FOTO = 150, PARADA = 45; // passos
const QUANTAS = [3, 5, 7, 10], VIDAS = 3; // na partida única cada um tem três vidas (mais nas arenas de queda fácil); no Campeonato, uma por partida
const PADRAO           = { partidas: 1, escolha: "sorteio", familia: false, equipes: false, poderes: true, robos: true, facil: false, renasce: true };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];

const limpas = (antes         ) => { const p = guardadas(PADRAO, antes, QUANTAS); if (!["sorteio", "voto", "dono"].includes(p.escolha)) p.escolha = "sorteio"; return p; };

const preparo                    = {
  novo: (_n, _s, antes) => limpas(antes),
  agir(p, a) {
    if (tocouPartida(p, a, QUANTAS, 5)) return;
    if (a.tipo === "escolha") p.escolha = roda(["sorteio", "voto", "dono"]         , p.escolha);
    else if (["familia", "equipes", "poderes", "robos", "facil", "renasce"].includes(a.tipo)) { const k = a.tipo             ; p[k] = !p[k]; } else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "familia", rotulo: p.familia ? "💛 Família" : "🧍 Último de pé", nota: p.familia ? "Todos voltam sempre. Ganha quem cair menos." : "Quem sai de vez vira nuvem: ajuda ou atrapalha." },
    ...botoesPartida(p, p.familia ? "Uma arena só, perto de 2 minutos e meio." : p.renasce ? "Vidas para voltar, numa arena só. Perto de 2 minutos e meio." : "Uma vida só, numa arena só. Perto de 2 minutos.", "Partidas curtas de uma vida só, cada uma numa arena. Soma pontos."),
    { t: "botao", id: "escolha", rotulo: { sorteio: "🎲 Arena sorteada", voto: "🗳️ Arena votada", dono: "👉 O anfitrião escolhe" }[p.escolha], nota: { sorteio: "Sem repetir na noite.", voto: "Três opções para a turma.", dono: "Você escolhe a arena." }[p.escolha] },
    { t: "botao", id: "equipes", rotulo: p.equipes ? "👥 Duas equipes" : "👤 Cada um por si", nota: p.equipes ? "Vence a equipe que sobrar." : "Vence quem sobrar." },
    { t: "botao", id: "poderes", rotulo: p.poderes ? "⚡ Com poderes" : "Sem poderes", nota: p.poderes ? "Pulo alto, pé firme, balão e corrida." : "Só andar, pular e empurrar." },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? "A primeira queda não vale." : "Cada um pode ligar o Fácil para si." },
    ...(p.partidas > 1 || p.familia ? [] : [{ t: "botao"         , id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce ? "São 3 vidas ou mais, conforme a arena." : "Uma vida só: caiu, saiu." }]),
    { t: "botao", id: "robos", rotulo: p.robos ? "🤖 Com robôs" : "Sem robôs", nota: p.robos ? "Completam até 8. Sozinho, sempre tem." : "Só gente. Sozinho, sempre tem." },
  ] }),
  papeis: () => [],
};

// ---------- a arena viva: fica fora do estado, e se refaz da foto mais os botões (o estado continua JSON puro e pequeno) ----------
                                                                                 
const vivas = new WeakMap              ();
const daVez = (t          , passo        ) => { let r                            = null; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) (r ??= []).push([t[i + 1], t[i + 2]]); return r; };
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.r === e.rodada && x.w.passo === e.passo) return x;
  const w = daFoto(e.cfg, e.foto); while (w.passo < e.passo) andar(w, daVez(e.feitas, w.passo + 1));
  vivas.set(e, x = { w, r: e.rodada, mentes: e.gente.map((g) => menteNova(g.jeito)), tarde: [], folga: 0 }); return x;
}
/** Marca os botões para um passo que ainda não aconteceu. Um passo só leva uma mudança de cada pessoa: aperto e soltura rápidos não se perdem. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i] + 1); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

// ---------- as partidas ----------
const unica = (e        ) => e.c.partidas === 1, mata = (e        ) => unica(e) && !e.c.familia && e.c.renasce === false;
const livres = (e        ) => { const todas = ARENAS.map((_         , i        ) => i)            , novas = todas.filter((a) => !e.vistas.includes(a) && !e.velhas.includes(a)); return novas.length >= 3 ? novas : [...novas, ...e.velhas.filter((a) => !e.vistas.includes(a)), ...e.vistas].filter((a, i, l) => l.indexOf(a) === i).slice(0, 3); };
function abrirPausa(e        , s         , agora        ) {
  const l = s.embaralhar(livres(e)); // três opções, de preferência de temas diferentes
  const op           = []; for (const a of l) if (op.length < 3 && !op.some((o) => ARENAS[o].tema === ARENAS[a].tema)) op.push(a); for (const a of l) if (op.length < 3 && !op.includes(a)) op.push(a);
  e.opcoes = e.c.escolha === "sorteio" ? [op[0]] : op; e.votos = {}; e.prontos = []; e.arena = op[0]; e.cfg = null; e.foto = ""; e.fase = "pausa"; e.prazo = agora + seg(e.c.escolha === "sorteio" ? (e.ult ? 9 : 8) : 12);
}
function comecarRodada(e        , s         , agora        ) {
  const votos = Object.values(e.votos); let a = e.arena;
  if (e.c.escolha === "voto" && votos.length) { const conta = e.opcoes.map((o) => votos.filter((v) => v === o).length), m = Math.max(...conta); a = s.um(e.opcoes.filter((_, i) => conta[i] === m)); } else if (e.c.escolha === "dono" && votos.length) a = votos[0];
  e.arena = a; if (!e.vistas.includes(a)) e.vistas.push(a);
  const n = e.gente.length; e.cfg = { arena: a, semente: s.int(0, 2 ** 31 - 1), n, lados: e.lados, gente: e.gente.map((g) => !!g.id && !e.fora.includes(g.id)), facil: e.gente.map((g) => !!g.id && (e.c.facil || e.quer.includes(g.id))), familia: e.c.familia, poderes: e.c.poderes, calmo: e.semTempo, lugar: s.embaralhar(e.gente.map((_, i) => i)), vidas: unica(e) && !mata(e) ? ARENAS[a].vidas ?? VIDAS : 1, ...(mata(e) ? { mata: true } : {}) };
  e.foto = tirarFoto(criar(e.cfg)); e.feitas = []; e.fila = []; e.sai = []; e.vez = e.gente.map(() => 0); e.passo = 0; e.seq = 0; e.mandado = 0; e.conferido = 0; e.fase = "contagem"; e.prazo = agora + seg(4); e.t0 = e.prazo;
}
const todosProntos = (e        ) => e.js.every((j) => e.prontos.includes(j.id) || e.fora.includes(j.id)) && e.prontos.length > 0;
function fecharRodada(e        , s         , agora        , vale = true) {
  const { w } = viva(e), lugar = lugares(w)            , quedas = w.j.map((j     ) => j.quedas)            ; let texto        ;
  e.ganhou = e.gente.map(() => 0);
  if (vale) {
    if (e.c.equipes) {
      const nota = [0, 1].map((t) => { const l = w.j.filter((_     , i        ) => e.lados[i] === t); return e.c.familia ? -l.reduce((q        , j     ) => q + j.quedas, 0) / Math.max(1, l.length) : Math.max(...l.map((j     ) => (noJogo(j) ? 1e6 : j.saiu))); }), m = Math.max(...nota), foi = [0, 1].filter((t) => nota[t] === m);
      for (const t of foi) e.times[t]++; e.ganhou = e.gente.map((_, i) => (foi.includes(e.lados[i]) ? 1 : 0)); texto = foi.length > 1 ? unica(e) ? "Empate!" : "Empate! Um ponto para cada equipe." : `${DOIS_TIMES[foi[0]].nome} ${e.c.familia ? "caiu menos" : "ficou de pé"}!`;
    } else {
      e.ganhou = lugar.map((l) => (unica(e) ? e.gente.length - l : PONTOS[l] ?? 1)); const v = e.gente.filter((_, i) => lugar[i] === 0).map((g) => g.nome);
      texto = e.c.familia ? (v.length > 4 ? `${v.length} empataram com menos quedas!` : `${lista(v)} ${v.length > 1 ? "caíram" : "caiu"} menos!`) : v.length > 4 ? `${v.length} saíram juntos: empate!` : `${lista(v)} ${v.length > 1 ? "saíram juntos: empate!" : "ficou de pé!"}`;
    }
    e.gente.forEach((_, i) => { e.pontos[i] += e.ganhou[i]; const k = e.contas[i], j = w.j[i]; if (!lugar[i]) k.vit++; k.emp += j.nEmp; k.der += j.nDer; k.pul += j.nPul; k.quedas += j.quedas; });
  } else texto = "Partida encerrada, sem pontos.";
  e.ult = { arena: e.arena, lugar, quedas, texto }; e.sai = []; e.fila = []; e.feitas = [];
  if (e.rodada >= e.c.partidas) return acabar(e); e.rodada++; abrirPausa(e, s, agora);
}
function acabar(e        ) {
  const nota = (i        ) => (e.c.equipes ? e.times[e.lados[i]] * 1000 + e.contas[i].vit : e.pontos[i]), ordem = e.gente.map((_, i) => i).sort((a, b) => nota(b) - nota(a) || e.contas[b].vit - e.contas[a].vit || a - b), destaques           = [];
  const topo = (k             , min        , f                                  ) => { const m = Math.max(...e.contas.map((c) => c[k])); if (m >= min) destaques.push(f(lista(e.gente.filter((_, i) => e.contas[i][k] === m).slice(0, 3).map((g) => g.nome)), m)); };
  if (!unica(e)) topo("vit", 1, (q, m) => `🏆 Mais partidas ganhas: ${q}, ${m}`); topo("emp", 1, (q, m) => `✋ Mais empurrões: ${q}, ${m}`); topo("pul", 1, (q, m) => `🐸 Mais pulos: ${q}, ${m}`);
  let vencedores          , texto        ;
  if (e.c.equipes) { const [a, b] = e.times, v = a === b ? -1 : a > b ? 0 : 1; vencedores = v < 0 ? [] : e.gente.flatMap((g, i) => (g.id && e.lados[i] === v ? [g.id] : [])); texto = v < 0 ? `Empate! ${a} a ${b}.` : `${DOIS_TIMES[v].nome} venceu por ${Math.max(a, b)} a ${Math.min(a, b)}!`; if (unica(e)) texto = !a && !b ? "A partida parou antes do fim." : v < 0 ? "As equipes empataram!" : `${DOIS_TIMES[v].nome} ${e.c.familia ? "caiu menos" : "ficou de pé"} e venceu!`; }
  else { // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
    const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, m = e.pontos[contra[0]], topoDe = contra.filter((i) => e.pontos[i] === m); vencedores = m ? topoDe.flatMap((i) => e.gente[i].id ?? []) : [];
    texto = m ? `${lista(topoDe.map((i) => e.gente[i].nome))} ${topoDe.length > 1 ? "empataram na frente" : "venceu"} com ${m} ${m === 1 ? "ponto" : "pontos"}!` : "O jogo parou antes do primeiro ponto."; if (m && !vencedores.length) texto += ` Você fez ${e.pontos[pessoas[0]]}.`;
    if (unica(e)) { // na partida única não há pontos: conta quem ficou de pé por último
      const nomes = lista(topoDe.map((i) => e.gente[i].nome)), feito = e.c.familia ? "caiu menos" : "ficou de pé"; texto = !m ? "A partida parou antes do fim." : topoDe.length > 1 ? `${nomes} empataram!` : e.pontos[ordem[0]] > m ? `${e.gente[ordem[0]].nome} ${feito}. Entre as pessoas, venceu ${nomes}!` : `${nomes} ${feito} e venceu!`;
    }
  }
  e.fim = { ordem, destaques, texto, vencedores }; e.fase = "fim"; e.cfg = null; e.foto = ""; e.feitas = []; e.fila = []; e.sai = [];
}

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { w } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 3 === 0 && (!g.id || e.fora.includes(g.id))) { const c = pensar(w, i, x.mentes[i], () => s.real()); if (c !== (x.mentes[i].era ?? 0)) { x.mentes[i].era = c; marcar(e, i, c, p + ADIANTE); } } // robô, ou alguém que caiu da rede
  const vs = daVez(e.fila, p);
  if (vs) { const resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]); e.fila = resta; }
  andar(w, vs); e.passo = p;
  if (p % FOTO === 0) { e.foto = tirarFoto(w); e.feitas = []; }
  if (p % 240 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde nos últimos segundos: responde mais depressa
}

// ---------- as telas ----------
const dados = (e        , eu        ) => ({
  fase: e.fase, eu, r: e.rodada, total: e.c.partidas, arena: e.arena, cfg: e.cfg, t0: e.t0, prazo: e.fase === "pausa" && !e.semTempo ? e.prazo : null, gente: e.gente.map((g) => ({ id: g.id, nome: g.nome, boneco: g.boneco })), lados: e.lados, equipes: e.c.equipes ? DOIS_TIMES : null, familia: e.c.familia,
  chefe: eu >= 0 && e.gente[eu].id === e.chefe, modo: e.c.escolha, opcoes: e.opcoes, votos: e.votos, prontos: e.prontos, pontos: e.pontos, times: e.times, ganhou: e.ganhou, ult: e.ult, vistas: e.vistas, facil: eu >= 0 && (e.c.facil || e.quer.includes(e.gente[eu].id )), facilDeTodos: e.c.facil, mata: mata(e),
});
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "ultimo", dados: dados(e, eu) });
const tabela = (e        ) => ({ t: "lista"         , itens: e.c.equipes ? [0, 1].sort((a, b) => e.times[b] - e.times[a]).map((t) => ({ texto: DOIS_TIMES[t].nome, extra: unica(e) ? (e.times[t] ? "🏆" : "") : String(e.times[t]), cor: DOIS_TIMES[t].cor })) : e.fim .ordem.map((i) => ({ texto: e.gente[i].nome + (e.gente[i].id ? "" : " 🤖"), extra: unica(e) ? (e.contas[i].quedas === 1 ? "1 queda" : `${e.contas[i].quedas} quedas`) : String(e.pontos[i]), ...(e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });

function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: id ? "Veja quem ficou mais tempo de pé." : "Veja quem ficou mais tempo de pé.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam a arena inteira por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  if (e.fase === "pausa") return e.c.escolha === "voto" ? { agora: "Vote na arena.", porque: "Cada arena tem uma regra diferente." } : { agora: "Leia a regra da arena.", porque: "Quando todos tocarem em Pronto, começa." };
  return { agora: "Fique de pé: o chão vai cair.", porque: e.c.familia ? "Quem cai volta. Ganha quem cair menos." : "Quem sai de vez vira nuvem e ainda ajuda ou atrapalha." };
}

const base                 = {
  numero: 63,
  preparo,
  times: (_n, op) => ((op.preparo                        )?.equipes ? DOIS_TIMES : null),
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return e.c.equipes && i >= 0 ? e.lados[i] : null; },
  lembrar: (e) => [...e.velhas.filter((a) => !e.vistas.includes(a)), ...e.vistas].map((a) => "arena " + a), // a sala guarda só a última lista: vai a noite inteira
  iniciar(js, op, s, agora) {
    const c           = limpas(op.preparo), gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, jeito: 0.55 }));
    const faltam = js.length === 1 || c.robos ? Math.max(0, MESA - js.length) : 0, nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), bonecos = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: bonecos[i], jeito: Math.round((c.facil ? 0.1 + s.real() * 0.35 : 0.3 + s.real() * 0.5) * 100) / 100 });
    const times = c.equipes ? repartir(js, 2, s) : null, lados = gente.map((g, i) => (times ? (g.id ? timeEm(times, g.id)  : -1) : i));
    if (times) lados.forEach((l, i) => { if (l < 0) lados[i] = lados.filter((q) => q === 0).length <= lados.filter((q) => q === 1).length ? 0 : 1; });
    const e         = {
      js, gente, c, semTempo: !!op.semTempo, lados, quer: [], fase: "pausa", prazo: 0, rodada: 1, vistas: [], velhas: (op.jaUsadas ?? []).map((t) => Number(t.replace("arena ", ""))).filter((a) => Number.isInteger(a) && a >= 0 && a < ARENAS.length).slice(-ARENAS.length + 3), opcoes: [], votos: {}, prontos: [], arena: 0,
      cfg: null, t0: 0, passo: 0, foto: "", feitas: [], fila: [], sai: [], vez: [], seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], fora: [], chefe: js[0].id, pontos: gente.map(() => 0), times: [0, 0], ganhou: gente.map(() => 0), ult: null, contas: gente.map(() => ({ vit: 0, emp: 0, der: 0, pul: 0, quedas: 0 })), fim: null,
    };
    abrirPausa(e, s, agora); return e;
  },
  agir(e, id, a, s, agora) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (a.tipo === "b" && Array.isArray(a.v) && Number.isInteger(a.v[0]) && (a.v[0] < e.rodada || a.v[0] === e.rodada && (e.fase === "pausa" || e.fase === "fim"))) return; // o dedo soltou quando a rodada já tinha acabado: não é erro de ninguém
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (a.tipo === "facil") { if (typeof a.v !== "boolean") throw new Recusa("Escolha sim ou não."); e.quer = e.quer.filter((q) => q !== id); if (a.v) e.quer.push(id); return; } // vale a partir da próxima arena
    if (["acabar", "acabarRodada", "seguir"].includes(a.tipo) && id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso.");
    if (["pronto", "voto", "seguir"].includes(a.tipo) && e.fase !== "pausa") return; // tocou no instante em que a rodada começou
    if (a.tipo === "acabar") return acabar(e);
    if (a.tipo === "acabarRodada") { if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return fecharRodada(e, s, agora, false); }
    if (e.fase === "pausa") {
      if (a.tipo === "seguir") return comecarRodada(e, s, agora);
      if (a.tipo === "voto") {
        const v = a.v          ; if (e.c.escolha === "sorteio") throw new Recusa("As arenas são sorteadas."); if (!Number.isInteger(v) || v < 0 || v >= ARENAS.length) throw new Recusa("Escolha uma das arenas.");
        if (e.c.escolha === "dono") { if (id !== e.chefe) throw new Recusa("O anfitrião escolhe a arena."); e.arena = v; e.votos = { [id]: v }; } else { if (!e.opcoes.includes(v)) throw new Recusa("Escolha uma das arenas."); e.votos[id] = v; }
        if (!e.prontos.includes(id)) e.prontos.push(id);
      } else if (a.tipo === "pronto") { if (!e.prontos.includes(id)) e.prontos.push(id); } else throw new Recusa("Agora não dá.");
      if (todosProntos(e)) comecarRodada(e, s, agora); return;
    }
    const v = a.v            ;
    if (a.tipo !== "b" || !Array.isArray(v) || v.length !== 3 || !v.every(Number.isInteger) || v[0] !== e.rodada || v[2] < 0 || v[2] > 255 || (v[2] & 31) > 24) throw new Recusa("Agora não dá.");
    let meus = 0; for (let k = 1; k < e.fila.length; k += 3) if (e.fila[k] === i) meus++; if (meus > 10) return; // ninguém aperta tantas vezes assim
    // O botão vale no passo em que o dedo apertou. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[1] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde; if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[2], Math.min(v[1], e.passo + ATRASO[1] + 12));
  },
  tempo(e, agora, s) {
    if (e.fase === "pausa" && agora >= e.prazo) return comecarRodada(e, s, agora);
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "corrida"; e.t0 = e.prazo; }
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu (recarregou, tela apagada): continua de onde parou, sem correr atrás
    const x = viva(e);
    while (e.passo < ate) { umPasso(e, x, s); if (x.w.fim) return fecharRodada(e, s, agora); }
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
    const lugar = e.c.equipes || i < 0 ? 0 : e.gente.filter((_, q) => e.pontos[q] > e.pontos[i]).length + 1;
    return { titulo: lugar ? `Você ficou em ${lugar}º lugar` : undefined, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)                      => unica(e) ? undefined : (e.c.equipes ? DOIS_TIMES.map((t, i) => ({ nome: t.nome, pontos: e.times[i], cor: t.cor })) : e.gente.map((g, i) => ({ nome: g.nome, pontos: e.pontos[i], ...(g.id ? { jogador: g.id } : {}) }))),
  relogioCorre: (e) => e.fase === "contagem" || e.fase === "corrida",
  espera: (e) => (e.fase === "corrida" ? 1 : e.prazo),
  faltam: (e) => (e.fase === "corrida" ? null : e.fase === "pausa" ? e.js.filter((j) => !e.prontos.includes(j.id)).map((j) => j.id) : []),
  continuar(e, agora, s) { if (e.fase !== "corrida") return false; fecharRodada(e, s, agora); return true; }, // o "Continuar" no meio da arena fecha a rodada com quem está de pé
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0) return null;
    if (e.fase === "pausa") return e.prontos.includes(id) ? null : e.c.escolha === "voto" ? { tipo: "voto", v: s.um(e.opcoes) } : { tipo: "pronto" };
    if (e.fase !== "corrida") return null;
    const x = viva(e); return { tipo: "b", v: [e.rodada, e.passo + 1, pensar(x.w, i, x.mentes[i], () => s.real())] };
  },
};
export const jogo = explicar(base, fazer);
