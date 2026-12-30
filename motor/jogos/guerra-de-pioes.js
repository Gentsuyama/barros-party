// 74. Guerra de Piões: puxe, solte e derrube os outros da arena. Último girando vence. Uma partida só, com sete vidas; o Campeonato soma várias, curtas e de uma vida.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/piao/motor.js): a sala manda só os impulsos, e cada aparelho refaz a arena.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=02de06fb7f";
import { botoesPartida, guardadas, tocouPartida } from "./conteudo/partida-unica.js?v=02de06fb7f";
import { explicar, lista, seg } from "./util.js?v=02de06fb7f";
import { ARENAS } from "../../especiais/piao/arenas.js?v=02de06fb7f";
import { PIOES } from "../../especiais/piao/pioes.js?v=02de06fb7f";
import { andar, criar, daFoto, FORCAS, lugares, resumo, tirarFoto, VOLTAS } from "../../especiais/piao/motor.js?v=02de06fb7f";
import { menteNova, pensar } from "../../especiais/piao/robos.js?v=02de06fb7f";
import { PASSO } from "../../especiais/ultimo/conta.js?v=02de06fb7f";

                                                                                                                 // renasce desligado: uma vida só na partida única
                                                                                
                                                      
                                                                                         
                                                                                                                                                                                                 // mata: uma vida só, no ritmo da partida longa
               
                                                                                                                                                                            
                                                                                                                                                      
                                                                                                                                                                        
                                                                                                 
                                                                                                                                                     
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const MESA = 8, PONTOS = [5, 4, 3, 2]; // com pouca gente, robôs completam até 8; do quinto lugar em diante, 1 ponto. Cada derrubada vale mais 1.
const ATRASO = [2, 9], ADIANTE = 3, FOTO = 150, PARADA = 45; // passos
const QUANTAS = [3, 5, 8], VIDAS = 7; // na partida única cada um tem sete vidas, e derrubar devolve uma; no Campeonato, uma por partida
const PADRAO           = { partidas: 1, familia: false, robos: true, facil: false, renasce: true };

const preparo                    = {
  novo: (_n, _s, antes) => guardadas(PADRAO, antes, QUANTAS),
  agir(p, a) {
    if (tocouPartida(p, a, QUANTAS, 5)) return;
    if (["familia", "robos", "facil", "renasce"].includes(a.tipo)) { const k = a.tipo             ; p[k] = !p[k]; } else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "familia", rotulo: p.familia ? "💛 Família" : "🌀 Último girando", nota: p.familia ? "Todos voltam sempre. Conta quem derruba mais e cai menos." : "Quem sai de vez vira bolinha de gude e ainda empurra." },
    ...botoesPartida(p, p.familia ? "Dois minutos sem parar." : p.renasce ? "Sete vidas, sem parar até o fim. Perto de 2 minutos e meio." : "20 segundos de aquecimento, e depois uma vida só. Perto de 1 minuto e meio.", "Partidas curtas de uma vida só, cada uma numa arena. Soma pontos."),
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? "Robôs calmos. A primeira queda não vale." : "Cada um pode ligar o Fácil para si." },
    ...(p.partidas > 1 || p.familia ? [] : [{ t: "botao"         , id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce ? "São 7 vidas, e derrubar alguém devolve uma." : "Uma vida só: caiu, saiu." }]),
    { t: "botao", id: "robos", rotulo: p.robos ? "🤖 Com robôs" : "Sem robôs", nota: p.robos ? "Completam até 8. Sozinho, sempre tem." : "Só gente. Sozinho, sempre tem." },
  ] }),
  papeis: () => [],
};

// ---------- a arena viva: fica fora do estado, e se refaz da foto mais os impulsos (o estado continua JSON puro e pequeno) ----------
                                                                                 
const vivas = new WeakMap              ();
const daVez = (t          , passo        ) => { let r                            = null; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) (r ??= []).push([t[i + 1], t[i + 2]]); return r; };
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.r === e.rodada && x.w.passo === e.passo) return x;
  const w = daFoto(e.cfg, e.foto); while (w.passo < e.passo) andar(w, daVez(e.feitas, w.passo + 1));
  vivas.set(e, x = { w, r: e.rodada, mentes: e.gente.map((g) => menteNova(g.jeito)), tarde: [], folga: 0 }); return x;
}
/** Marca um impulso para um passo que ainda não aconteceu, um por passo de cada pessoa. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i] + 1); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

// ---------- as partidas ----------
const unica = (e        ) => e.c.partidas === 1, mata = (e        ) => unica(e) && !e.c.familia && e.c.renasce === false;
function abrirPausa(e        , s         , agora        ) {
  const todas = ARENAS.map((_         , i        ) => i)            , novas = todas.filter((a) => !e.vistas.includes(a)), frescas = novas.filter((a) => !e.velhas.includes(a)), l = frescas.length ? frescas : novas.length ? novas : todas.filter((a) => a !== e.arena);
  e.arena = !e.ult && l.includes(0) ? 0 : s.um(l); // a primeira da noite é a mesa lisa: dá para aprender
  e.prontos = []; e.cfg = null; e.foto = ""; e.fase = "pausa"; e.prazo = agora + seg(e.ult ? 10 : 12);
  e.gente.forEach((g, i) => { if (!g.id) e.pioes[i] = s.int(0, PIOES.length - 1); });
}
function comecarRodada(e        , s         , agora        ) {
  if (!e.vistas.includes(e.arena)) e.vistas.push(e.arena); const n = e.gente.length;
  e.cfg = { arena: e.arena, semente: s.int(0, 2 ** 31 - 1), n, pioes: [...e.pioes], gente: e.gente.map((g) => !!g.id && !e.fora.includes(g.id)), facil: e.gente.map((g) => !!g.id && (e.c.facil || e.quer.includes(g.id))), familia: e.c.familia, calmo: e.semTempo, lugar: s.embaralhar(e.gente.map((_, i) => i)), vidas: unica(e) && !mata(e) ? VIDAS : 1, ...(mata(e) ? { mata: true } : {}) };
  e.foto = tirarFoto(criar(e.cfg)); e.feitas = []; e.fila = []; e.sai = []; e.vez = e.gente.map(() => 0); e.passo = 0; e.seq = 0; e.mandado = 0; e.conferido = 0; e.fase = "contagem"; e.prazo = agora + seg(3.5); e.t0 = e.prazo;
}
const todosProntos = (e        ) => e.js.every((j) => e.prontos.includes(j.id) || e.fora.includes(j.id)) && e.prontos.length > 0;
function fecharRodada(e        , s         , agora        , vale = true) {
  const { w } = viva(e), lugar = lugares(w)            , der = w.j.map((j     ) => j.der)            ; let texto = "Partida encerrada, sem pontos."; e.ganhou = e.gente.map(() => 0);
  if (vale) {
    e.ganhou = lugar.map((l, i) => unica(e) ? e.gente.length - l : (PONTOS[l] ?? 1) + (e.c.familia ? 0 : der[i])); const v = e.gente.filter((_, i) => lugar[i] === 0).map((g) => g.nome);
    texto = v.length > 4 ? `${v.length} empataram na frente!` : `${lista(v)} ${v.length > 1 ? "empataram na frente!" : e.c.familia ? "foi melhor!" : "ficou girando!"}`;
    e.gente.forEach((_, i) => { e.pontos[i] += e.ganhou[i]; const k = e.contas[i]; if (!lugar[i]) k.vit++; k.der += der[i]; k.tr += w.j[i].tr; });
  }
  e.ult = { arena: e.arena, lugar, der, texto }; e.sai = []; e.fila = []; e.feitas = [];
  if (e.rodada >= e.c.partidas) return acabar(e); e.rodada++; abrirPausa(e, s, agora);
}
function acabar(e        ) {
  const ordem = e.gente.map((_, i) => i).sort((a, b) => e.pontos[b] - e.pontos[a] || e.contas[b].vit - e.contas[a].vit || a - b), destaques           = [];
  const topo = (k             , f                                  ) => { const m = Math.max(...e.contas.map((c) => c[k])); if (m >= 1) destaques.push(f(lista(e.gente.filter((_, i) => e.contas[i][k] === m).slice(0, 3).map((g) => g.nome)), m)); };
  if (!unica(e)) topo("vit", (q, m) => `🏆 Mais partidas ganhas: ${q}, ${m}`); topo("der", (q, m) => `💥 Mais derrubadas: ${q}, ${m}`); topo("tr", (q, m) => `✨ Mais pancadas boas: ${q}, ${m}`);
  // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
  const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, m = e.pontos[contra[0]], topoDe = contra.filter((i) => e.pontos[i] === m), vencedores = m ? topoDe.flatMap((i) => e.gente[i].id ?? []) : [];
  let texto = m ? `${lista(topoDe.map((i) => e.gente[i].nome))} ${topoDe.length > 1 ? "empataram na frente" : "venceu"} com ${m} ${m === 1 ? "ponto" : "pontos"}!` : "O jogo parou antes do primeiro ponto."; if (m && !vencedores.length) texto += ` Você fez ${e.pontos[pessoas[0]]}.`;
  if (unica(e)) { // na partida única não há pontos: conta quem ficou girando por último
    const nomes = lista(topoDe.map((i) => e.gente[i].nome)), feito = e.c.familia ? "foi melhor" : "ficou girando"; texto = !m ? "A partida parou antes do fim." : topoDe.length > 1 ? `${nomes} empataram!` : e.pontos[ordem[0]] > m ? `${e.gente[ordem[0]].nome} ${feito}. Entre as pessoas, venceu ${nomes}!` : `${nomes} ${feito} e venceu!`;
  }
  e.fim = { ordem, destaques, texto, vencedores }; e.fase = "fim"; e.cfg = null; e.foto = ""; e.feitas = []; e.fila = []; e.sai = [];
}

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { w } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 3 === 0 && (!g.id || e.fora.includes(g.id))) { const c = pensar(w, i, x.mentes[i], () => s.real()); if (c) marcar(e, i, c, p + ADIANTE); } // robô, ou alguém que caiu da rede
  const vs = daVez(e.fila, p);
  if (vs) { const resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]); e.fila = resta; }
  andar(w, vs); e.passo = p;
  if (p % FOTO === 0) { e.foto = tirarFoto(w); e.feitas = []; }
  if (p % 240 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde nos últimos segundos: responde mais depressa
}

// ---------- as telas ----------
const dados = (e        , eu        ) => ({
  cheia: true, fase: e.fase, eu, r: e.rodada, total: e.c.partidas, arena: e.arena, cfg: e.cfg, t0: e.t0, prazo: e.fase === "pausa" && !e.semTempo ? e.prazo : null, gente: e.gente.map((g) => ({ id: g.id, nome: g.nome, boneco: g.boneco })), familia: e.c.familia,
  chefe: eu >= 0 && e.gente[eu].id === e.chefe, prontos: e.prontos, pioes: e.pioes, pontos: e.pontos, ganhou: e.ganhou, ult: e.ult, facil: eu >= 0 && (e.c.facil || e.quer.includes(e.gente[eu].id )), facilDeTodos: e.c.facil, mata: mata(e),
});
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "piao", dados: dados(e, eu) });
const tabela = (e        ) => ({ t: "lista"         , itens: e.fim .ordem.map((i) => ({ texto: e.gente[i].nome + (e.gente[i].id ? "" : " 🤖"), extra: unica(e) ? `💥 ${e.contas[i].der}` : String(e.pontos[i]), ...(e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });

function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: "Veja quem girou por mais tempo.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam a arena inteira por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  if (e.fase === "pausa") return { agora: "Escolha o seu pião e toque em Pronto.", porque: "Cada pião tem um jeito. Nenhum é melhor que os outros." };
  return { agora: "Arraste para onde quer ir e solte.", porque: e.c.familia ? "Derrube os outros. Quem cai volta logo." : "Derrube os outros e pegue as cordinhas para girar mais." };
}

const base                 = {
  numero: 74,
  preparo,
  lembrar: (e) => { const l = [...e.velhas.filter((a) => !e.vistas.includes(a)), ...e.vistas]; return (l.length >= ARENAS.length ? e.vistas.slice(-4) : l).map((a) => "arena " + a); }, // viu todas: recomeça, sem repetir as últimas
  iniciar(js, op, s, agora) {
    const c           = guardadas(PADRAO, op.preparo, QUANTAS), gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, jeito: 0.55 }));
    const faltam = js.length === 1 || c.robos ? Math.max(0, MESA - js.length) : 0, nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), bonecos = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: bonecos[i], jeito: Math.round((c.facil ? s.real() * 0.3 : 0.2 + s.real() * 0.5) * 100) / 100 });
    const e         = {
      js, gente, c, semTempo: !!op.semTempo, quer: [], pioes: gente.map(() => s.int(0, PIOES.length - 1)), fase: "pausa", prazo: 0, rodada: 1, vistas: [], velhas: (op.jaUsadas ?? []).map((t) => Number(t.replace("arena ", ""))).filter((a) => Number.isInteger(a) && a >= 0 && a < ARENAS.length), prontos: [], arena: 0,
      cfg: null, t0: 0, passo: 0, foto: "", feitas: [], fila: [], sai: [], vez: [], seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], fora: [], chefe: js[0].id, pontos: gente.map(() => 0), ganhou: gente.map(() => 0), ult: null, contas: gente.map(() => ({ vit: 0, der: 0, tr: 0 })), fim: null,
    };
    abrirPausa(e, s, agora); return e;
  },
  agir(e, id, a, s, agora) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (a.tipo === "d" && Array.isArray(a.v) && Number.isInteger(a.v[0]) && (a.v[0] < e.rodada || a.v[0] === e.rodada && (e.fase === "pausa" || e.fase === "fim"))) return; // o dedo soltou quando a rodada já tinha acabado: não é erro de ninguém
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (a.tipo === "facil") { if (typeof a.v !== "boolean") throw new Recusa("Escolha sim ou não."); e.quer = e.quer.filter((q) => q !== id); if (a.v) e.quer.push(id); return; } // vale a partir da próxima arena
    if (a.tipo === "piao") { if (!Number.isInteger(a.v) || (a.v          ) < 0 || (a.v          ) >= PIOES.length) throw new Recusa("Escolha um dos piões."); e.pioes[i] = a.v          ; return; } // idem
    if (["acabar", "acabarRodada", "seguir"].includes(a.tipo) && id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso.");
    if (["pronto", "seguir"].includes(a.tipo) && e.fase !== "pausa") return; // tocou no instante em que a rodada começou
    if (a.tipo === "acabar") return acabar(e);
    if (a.tipo === "acabarRodada") { if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return fecharRodada(e, s, agora, false); }
    if (e.fase === "pausa") {
      if (a.tipo === "seguir") return comecarRodada(e, s, agora); if (a.tipo !== "pronto") throw new Recusa("Agora não dá.");
      if (!e.prontos.includes(id)) e.prontos.push(id); if (todosProntos(e)) comecarRodada(e, s, agora); return;
    }
    const v = a.v            ;
    if (a.tipo !== "d" || e.fase !== "corrida" || !Array.isArray(v) || v.length !== 3 || !v.every(Number.isInteger) || v[0] !== e.rodada || v[2] < 0 || v[2] >= VOLTAS * FORCAS || v[2] % FORCAS < 1) throw new Recusa("Agora não dá.");
    let meus = 0; for (let k = 1; k < e.fila.length; k += 3) if (e.fila[k] === i) meus++; if (meus > 3) return; // ninguém solta tantas vezes assim; a recarga do pião é conferida no motor
    // O impulso vale no passo em que o dedo soltou. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = v[1] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 12) x.tarde.shift(); x.folga += tarde; if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 3 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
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
    return { titulo: i < 0 ? undefined : `Você ficou em ${e.gente.filter((_, q) => e.pontos[q] > e.pontos[i]).length + 1}º lugar`, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)                      => unica(e) ? undefined : e.gente.map((g, i) => ({ nome: g.nome, pontos: e.pontos[i], ...(g.id ? { jogador: g.id } : {}) })),
  relogioCorre: (e) => e.fase === "contagem" || e.fase === "corrida",
  espera: (e) => (e.fase === "corrida" ? 1 : e.prazo),
  faltam: (e) => (e.fase === "corrida" ? null : e.fase === "pausa" ? e.js.filter((j) => !e.prontos.includes(j.id)).map((j) => j.id) : []),
  continuar(e, agora, s) { if (e.fase !== "corrida") return false; fecharRodada(e, s, agora); return true; }, // o "Continuar" no meio da arena fecha a rodada com quem está girando
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0) return null;
    if (e.fase === "pausa") return e.prontos.includes(id) ? null : s.real() < 0.3 ? { tipo: "piao", v: s.int(0, PIOES.length - 1) } : { tipo: "pronto" };
    if (e.fase !== "corrida") return null;
    const x = viva(e), c = pensar(x.w, i, x.mentes[i], () => s.real()); return c ? { tipo: "d", v: [e.rodada, e.passo + 1, c] } : null;
  },
};
export const jogo = explicar(base, fazer);
