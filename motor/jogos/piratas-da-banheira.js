// 72. Piratas da Banheira: navio de brinquedo que junta tesouro, leva ao porto, melhora e atira espuma de lado. Quem afunda solta parte do tesouro e volta logo.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/navios/motor.js): a sala manda só o que cada um apertou, e cada aparelho refaz o mar.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=33adc944dd";
import { DOIS_TIMES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=33adc944dd";
import { codigoBom, GRADE, JOGA, MELHORA, PASSO, SEG } from "../../especiais/navios/conta.js?v=33adc944dd";
import { MARES } from "../../especiais/navios/mares.js?v=33adc944dd";
import { andar, criar, daFoto, FROTAS, POLVO, resumo, sobrou, somas, tirarFoto } from "../../especiais/navios/motor.js?v=33adc944dd";
import { menteNova, pensar } from "../../especiais/navios/robos.js?v=33adc944dd";

                                                                                                                                 // mar -1: sorteado
                                                                                               
                                                                                                                                                       
                                                                                                                         
               
                                                                                                                          
                                                                                                                                       
                                                                                                                                                  
  
const ROBOS = ["Barba de Espuma", "Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro"];
const MODOS = [
  { nome: "Cada um por si", emoji: "💰", nota: "Quem guardar mais tesouro no porto vence." },
  { nome: "Duas frotas", emoji: "👥", nota: "Vale a soma da frota. Amigo não leva espuma." },
  { nome: "Polvo gigante", emoji: "🐙", nota: "Todos juntos: tentáculos primeiro, depois a cabeça." },
]         ;
const ATRASO = [2, 9], ADIANTE = 3, FOTO = 150, PARADA = 45, RESPIRO = 45; // passos
const PADRAO           = { modo: 0, mar: -1, minutos: 4, facil: false, robos: 1, renasce: true };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];

const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "minutos") p.minutos = roda([3, 4, 6]         , p.minutos);
    else if (a.tipo === "robos") p.robos = roda([1, 2, 0]         , p.robos);
    else if (a.tipo === "facil") p.facil = !p.facil;
    else if (a.tipo === "renasce") p.renasce = !p.renasce;
    else if (a.tipo === "modo" && typeof a.v === "string" && /^[0-2]$/.test(a.v)) p.modo = Number(a.v)                    ;
    else if (a.tipo === "mar" && typeof a.v === "string" && /^(-1|[0-5])$/.test(a.v)) p.mar = Number(a.v);
    else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "escolha", id: "modo", colunas: 1, marcada: String(p.modo), opcoes: MODOS.map((m, i) => ({ v: String(i), emoji: m.emoji, rotulo: m.nome, nota: m.nota })) },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? "O canhão atira sozinho e o casco aguenta o dobro." : "Cada um pode ligar o Fácil só para si." },
    ...(p.modo === POLVO ? [] : [{ t: "botao"         , id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce ? "Quem afunda volta logo, no porto." : "Mata-mata: quem afunda sai. Vence quem ficar de pé." }]), // contra o polvo já valem as boias
    { t: "botao", id: "minutos", rotulo: `⏱️ ${p.minutos} minutos`, nota: "Vale no jogo com tempo." },
    { t: "botao", id: "robos", rotulo: ["Sem robôs", "🤖 Alguns robôs", "🤖 Muitos robôs"][p.robos], nota: ["Só gente. Sozinho, sempre tem.", "Completam até 8.", "Completam até 12."][p.robos] },
    { t: "texto", v: p.mar < 0 ? "🎲 Mar sorteado" : `${MARES[p.mar].emoji} ${MARES[p.mar].nome}: ${MARES[p.mar].regra}` },
    { t: "escolha", id: "mar", colunas: 2, marcada: String(p.mar), opcoes: [{ v: "-1", emoji: "🎲", rotulo: "Sorteado" }, ...MARES.map((a, i) => ({ v: String(i), emoji: a.emoji, rotulo: a.nome }))] },
  ] }),
  papeis: () => [],
};

// ---------- o mar vivo: fica fora do estado, e se refaz da foto mais o que foi apertado (o estado continua JSON puro e pequeno) ----------
                                                                                     
const vivas = new WeakMap              ();
const daVez = (t          , passo        ) => { let r                            = null; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) (r ??= []).push([t[i + 1], t[i + 2]]); return r; };
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.w.passo === e.passo) return x;
  const w = daFoto(e.cfg, e.foto); while (w.passo < e.passo) andar(w, daVez(e.feitas, w.passo + 1));
  vivas.set(e, x = { w, mentes: e.gente.map((g) => menteNova(g.arte, g.estilo)), era: w.j.map((j     ) => j.c), tarde: [], folga: 0 }); return x;
}
/** Marca o que foi apertado para um passo que ainda não aconteceu. Cada passo leva uma mudança de cada pessoa: toque rápido não se perde. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i] + 1); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }
function medir(e        , w     ) { e.tem = w.j.map((j     ) => j.banco); e.somas = e.cfg.modo === FROTAS ? somas(w) : []; }
const mata = (e        ) => e.cfg.renasce === false;
/** No mata-mata, quem flutua fica na frente de quem afundou; entre os que afundaram, vale quem durou mais. */
const valor = (e        , w     , i        )         => (!mata(e) || w.j[i].vivo ? 1e7 + e.tem[i] : w.j[i].saiu);
const valorDaFrota = (e        , w     , t        )         => { const is = e.cfg.lados.flatMap((l, i) => (l === t ? [i] : [])); return !mata(e) || is.some((i) => w.j[i].vivo) ? 1e7 + e.somas[t] : Math.max(...is.map((i) => w.j[i].saiu)); };
/** Sobrou um lado, ou já não há gente de verdade jogando. Espera um instante para todos verem o último navio afundar. */
function decidido(e        , w     )          { if (!mata(e)) return false; const ultimo = Math.max(...w.j.map((j     ) => j.saiu)); return !!ultimo && e.passo - ultimo >= RESPIRO && (sobrou(w) || !e.gente.some((g, i) => g.id && w.j[i].vivo)); }

function acabar(e        ) {
  const { w } = viva(e), js = w.j         , destaques           = [], modo = e.cfg.modo;
  if (modo !== POLVO) for (const j of js) { const sobra = Math.floor(j.carga / 2); j.banco += sobra; j.carga = 0; } // o que ficou no porão vale metade
  medir(e, w); const ordem = js.map((_, i) => i).sort((a, b) => valor(e, w, b) - valor(e, w, a) || js[b].af - js[a].af || a - b), acabou = sobrou(w);
  const topo = (k        , min        , f                                  ) => { const m = Math.max(...js.map((j) => j[k])); if (m >= min) destaques.push(f(lista(js.flatMap((j, i) => (j[k] === m ? [e.gente[i].nome] : [])).slice(0, 3)), m)); };
  topo("maior", 1, (q, m) => `🏴‍☠️ Maior carga entregue: ${q}, ${m}`); if (modo === POLVO) topo("certo", 1, (q, m) => `🐙 Mais espuma no polvo: ${q}, ${m}`); else topo("af", 1, (q, m) => `🫧 Mais navios afundados: ${q}, ${m}`); topo("caiu", 2, (q, m) => `🛟 Mais banhos: ${q}, ${m}`);
  let vencedores           = [], texto        ; const gente = (l          ) => l.flatMap((i) => e.gente[i].id ?? []);
  if (modo === POLVO) {
    if (w.fim === 3) { vencedores = gente(ordem); texto = "O polvo riu tanto que foi embora! Vocês venceram!"; }
    else texto = `${w.fim === 4 ? "Acabaram as boias." : w.fim === 1 ? "O tempo acabou." : "A partida parou."} O polvo ficou com ${Math.ceil((w.p.hp * 100) / w.p.max)}% da força.`;
  } else if (modo === FROTAS) {
    const [a, b] = e.somas, va = valorDaFrota(e, w, 0), vb = valorDaFrota(e, w, 1), t = va > vb ? 0 : 1; vencedores = va === vb ? [] : gente(ordem.filter((i) => e.cfg.lados[i] === t)); texto = va === vb ? (va < 1e7 ? "Empate! As duas frotas afundaram juntas." : `Empate em ${a}!`) : acabou ? `${DOIS_TIMES[t].nome} venceu: a outra frota afundou inteira!` : `${DOIS_TIMES[t].nome} venceu: ${Math.max(a, b)} a ${Math.min(a, b)} em tesouro!`;
  } else { // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
    const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, m = e.tem[contra[0]], alto = valor(e, w, contra[0]), topoDe = contra.filter((i) => valor(e, w, i) === alto), fora = alto < 1e7, vale = m || fora || acabou; vencedores = vale ? gente(topoDe) : [];
    texto = acabou && !fora ? `${e.gente[topoDe[0]].nome} ficou de pé até o fim e venceu!` : fora ? `${lista(topoDe.map((i) => e.gente[i].nome))} ${topoDe.length > 1 ? "duraram mais e empataram na frente" : "durou mais e venceu"}!` : m ? `${lista(topoDe.map((i) => e.gente[i].nome))} ${topoDe.length > 1 ? "empataram" : "venceu"} com ${m} de tesouro!` : "Ninguém guardou tesouro desta vez."; if (vale && !vencedores.length) texto += mata(e) ? ` Você ficou em ${ordem.indexOf(pessoas[0]) + 1}º lugar.` : ` Você ficou em ${ordem.indexOf(pessoas[0]) + 1}º, com ${e.tem[pessoas[0]]}.`;
  }
  e.fim = { ordem, tem: [...e.tem], destaques, texto, vencedores, ...(mata(e) ? { saiu: js.map((j) => j.saiu) } : {}) }; e.fase = "fim"; e.foto = ""; e.feitas = []; e.fila = []; e.sai = [];
}

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { w } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 3 === 0 && (!g.id || e.fora.includes(g.id))) { const c = pensar(w, i, x.mentes[i], () => s.real()); if (c !== x.era[i]) { if (c < MELHORA) x.era[i] = c; marcar(e, i, c, p + ADIANTE); } } // robô, ou alguém que caiu da rede
  const vs = daVez(e.fila, p);
  if (vs) { const resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]); e.fila = resta; }
  andar(w, vs); e.passo = p; if (p % 30 === 0) medir(e, w);
  if (p % FOTO === 0) { e.foto = tirarFoto(w); e.feitas = []; }
  if (p % 240 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde nos últimos segundos: responde mais depressa
}

// ---------- as telas ----------
const dados = (e        , eu        ) => ({ cheia: true, fase: e.fase, eu, cfg: e.cfg, t0: e.t0, gente: e.gente.map((g) => ({ id: g.id, nome: g.nome, boneco: g.boneco })), equipes: e.cfg.modo === FROTAS ? DOIS_TIMES : null, chefe: eu >= 0 && e.gente[eu].id === e.chefe });
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "navios", dados: dados(e, eu) });
const relogio = (passos        ) => { const t = Math.floor(passos / SEG); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
const tabela = (e        ) => ({ t: "lista"         , itens: e.fim .ordem.map((i) => ({ texto: e.gente[i].nome + (e.gente[i].id ? "" : " 🤖"), extra: e.fim .saiu?.[i] ? `saiu com ${relogio(e.fim .saiu[i])}` : String(e.fim .tem[i]), ...(e.cfg.modo === FROTAS ? { cor: DOIS_TIMES[e.cfg.lados[i]].cor } : e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });

function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: mata(e) ? "Veja quem ficou de pé." : "Veja quanto cada um guardou.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam a banheira inteira por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  if (mata(e)) return { agora: "Atire de lado e não afunde.", porque: "Mata-mata: quem afunda sai. O porto protege só 5 segundos." };
  return e.cfg.modo === POLVO ? { agora: "Acerte os tentáculos e depois a cabeça.", porque: "Tesouro no porto melhora o seu navio." } : { agora: "Pegue tesouro e leve ao porto.", porque: "Só vale o que chega ao porto. Lá você melhora o navio." };
}

const base                 = {
  numero: 72,
  preparo,
  times: (_n, op) => ((op.preparo                        )?.modo === FROTAS ? DOIS_TIMES : null),
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return e.cfg.modo === FROTAS && i >= 0 ? e.cfg.lados[i] : null; },
  lembrar: (e) => ["mar " + e.cfg.mar],
  iniciar(js, op, s, agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, arte: 0.45, estilo: 2 }));
    let faltam = Math.max(0, (c.robos === 2 ? 12 : c.robos === 1 || js.length === 1 ? (c.modo === POLVO ? 6 : 8) : 0) - js.length); if (js.length === 1 && c.robos === 0) faltam = c.modo === POLVO ? 2 : 3;
    if (c.modo === FROTAS && c.robos && (js.length + faltam) % 2 && js.length + faltam < 16) faltam++;
    const nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), bonecos = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b))), virada = s.int(0, 2);
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: bonecos[i % bonecos.length] ?? i, arte: Math.round((c.facil ? s.real() * 0.2 : 0.12 + s.real() * 0.45) * 100) / 100, estilo: (i + virada) % 3 });
    const times = c.modo === FROTAS ? repartir(js, 2, s) : null, lados = gente.map((g, i) => (times ? (g.id ? timeEm(times, g.id)  : -1) : c.modo === POLVO ? 0 : i));
    if (times) lados.forEach((l, i) => { if (l < 0) lados[i] = lados.filter((q) => q === 0).length <= lados.filter((q) => q === 1).length ? 0 : 1; });
    const visto = (op.jaUsadas ?? []).map((t) => Number(t.replace("mar ", ""))), mares = MARES.map((_         , i        ) => i).filter((i        ) => !visto.includes(i)), n = gente.length;
    const cfg      = { n, modo: c.modo, mar: c.mar < 0 ? s.um(mares)           : c.mar, semente: s.int(0, 2 ** 31 - 1), lados, facil: gente.map((g) => !!g.id && c.facil), dura: op.semTempo ? 0 : Math.round((c.minutos * 60_000) / PASSO), meta: op.semTempo ? (c.modo === FROTAS ? 55 * n : 140) : 0, renasce: c.modo === POLVO || c.renasce !== false };
    const w = criar(cfg), prazo = agora + seg(6);
    const e         = { js, gente, cfg, fase: "contagem", prazo, t0: prazo, passo: 0, foto: tirarFoto(w), feitas: [], fila: [], sai: [], vez: gente.map(() => 0), seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], fora: [], chefe: js[0].id, tem: gente.map(() => 0), somas: c.modo === FROTAS ? [0, 0] : [], fim: null };
    return e;
  },
  agir(e, id, a) {
    const i = e.gente.findIndex((g) => g.id === id), v = a.v            ;
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    const bom = a.tipo === "b" && Array.isArray(v) && v.length === 3 && v.every(Number.isInteger) && (codigoBom(v[2]) || (mata(e) && v[2] >= JOGA && v[2] < JOGA + GRADE ** 2));
    if (bom && (v[0] !== e.cfg.semente || e.fase === "fim")) return; // o dedo soltou quando a partida já tinha acabado: não é erro de ninguém
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return acabar(e); }
    if (!bom) throw new Recusa("Agora não dá.");
    if (!!viva(e).w.j[i].saiu !== v[2] >= JOGA) return; // quem saiu do mata-mata só joga baús; quem flutua só navega
    let meus = 0; for (let k = 1; k < e.fila.length; k += 3) if (e.fila[k] === i) meus++; if (meus > 10) return; // ninguém aperta tantas vezes assim
    // Vale no passo em que o dedo apertou. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[1] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde; if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[2], Math.min(v[1], e.passo + ATRASO[1] + 12)); if (v[2] < MELHORA) x.era[i] = v[2];
  },
  tempo(e, agora, s) {
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "corrida"; e.t0 = e.prazo; }
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu (recarregou, tela apagada): continua de onde parou, sem correr atrás
    const x = viva(e); while (e.passo < ate) { umPasso(e, x, s); if (x.w.fim || decidido(e, x.w)) return acabar(e); }
  },
  ritmo: (e) => (e.fase === "corrida" ? PASSO : 0),
  vivo(e, tudo) {
    const k = e.cfg.semente; if (tudo) return e.foto ? { k, s: e.seq, p: e.passo, t: e.t0, f: e.foto, e: [...e.feitas, ...e.fila] } : null;
    if (e.fase !== "corrida" || e.passo - e.mandado < (e.sai.length ? 2 : 4)) return null;
    const v                          = { k, s: ++e.seq, p: e.passo };
    if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo)); // o passo vai como distância: número curto
    if (e.passo - e.conferido >= 90) { e.conferido = e.passo; v.h = resumo(viva(e).w); v.t = e.t0; }
    e.sai = []; e.mandado = e.passo; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id);
    if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    const lugar = e.cfg.modo || i < 0 ? 0 : mata(e) ? e.fim .ordem.indexOf(i) + 1 : e.gente.filter((_, q) => e.tem[q] > e.tem[i]).length + 1;
    return { titulo: lugar ? `Você ficou em ${lugar}º lugar` : undefined, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)          => (e.cfg.modo === FROTAS ? DOIS_TIMES.map((t, i) => ({ nome: t.nome, pontos: e.somas[i], cor: t.cor })) : e.gente.map((g, i) => ({ nome: g.nome, pontos: e.tem[i], ...(g.id ? { jogador: g.id } : {}) }))),
  relogioCorre: (e) => e.fase === "contagem" || e.fase === "corrida",
  espera: (e) => (e.fase === "contagem" ? e.prazo : 1),
  faltam: (e) => (e.fase === "corrida" ? null : []),
  continuar(e) { if (e.fase !== "corrida") return false; acabar(e); return true; }, // o "Continuar" no meio do mar fecha a partida com o que cada um guardou
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0 || e.fase !== "corrida") return null;
    const x = viva(e); return { tipo: "b", v: [e.cfg.semente, e.passo + 1, pensar(x.w, i, x.mentes[i], () => s.real())] };
  },
};
export const jogo = explicar(base, fazer);
