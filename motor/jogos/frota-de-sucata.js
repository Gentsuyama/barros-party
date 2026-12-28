// 75. Frota de Sucata: a jangada vira navio com as peças que a pessoa junta, e o golpe arranca a peça onde acertou.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/sucata/motor.js): a sala manda só os botões de cada um, e cada aparelho refaz o mar.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=76cacd76d3";
import { DOIS_TIMES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=76cacd76d3";
import { FACIL, JOGA, PASSO, vale } from "../../especiais/sucata/conta.js?v=76cacd76d3";
import { andar, criar, daFoto, mata, resumo, tirarFoto } from "../../especiais/sucata/motor.js?v=76cacd76d3";
import { menteNova, pensar } from "../../especiais/sucata/robos.js?v=76cacd76d3";

                                                                                                                   
                                                                                               
                                                                                                                                        
                                                                                                                                                                             
               
                                                                                                                                         
                                                                                                                          
                                                                                                                                 
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const ATRASO = [2, 9], ADIANTE = 3, FOTO = 150, PARADA = 45, RESPIRO = 45; // passos
export const META = 15, META_FROTA = 9; // sem tempo: o tamanho que acaba o jogo; em frotas, por navio

const PADRAO           = { frotas: false, minutos: 5, facil: false, robos: 1, renasce: true };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "minutos") p.minutos = roda([4, 5, 6]         , p.minutos);
    else if (a.tipo === "robos") p.robos = roda([1, 2, 0]         , p.robos);
    else if (a.tipo === "facil" || a.tipo === "frotas" || a.tipo === "renasce") p[a.tipo] = !p[a.tipo]; else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "frotas", rotulo: p.frotas ? "👥 Duas frotas" : "👤 Cada um por si", nota: p.frotas ? "Soma os navios. Amigo não acerta amigo." : "O maior navio no fim vence." },
    { t: "botao", id: "minutos", rotulo: `⏱️ ${p.minutos} minutos`, nota: "Vale no jogo com tempo." },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? "O navio aguenta o dobro e os piratas são fracos." : "Cada um pode ligar o Fácil só para si." },
    { t: "botao", id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce ? "Quem afunda volta já, com 2 peças novas." : "Mata-mata: quem afunda sai. Vence quem ficar de pé." },
    { t: "botao", id: "robos", rotulo: ["Sem robôs", "🤖 Alguns robôs", "🤖 Muitos robôs"][p.robos], nota: ["Só gente. Sozinho, sempre tem.", "Completam até 8.", "Completam até 12."][p.robos] },
  ] }),
  papeis: () => [],
};

// ---------- o mar vivo: fica fora do estado, e se refaz da foto mais os botões (o estado continua JSON puro e pequeno) ----------
                                                                      
const vivas = new WeakMap              ();
const daVez = (t          , passo        ) => { let r                            = null; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) (r ??= []).push([t[i + 1], t[i + 2]]); return r; };
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.w.passo === e.passo) return x;
  const w = daFoto(e.cfg, e.foto); while (w.passo < e.passo) andar(w, daVez(e.feitas, w.passo + 1));
  vivas.set(e, x = { w, mentes: e.gente.map((g, i) => ({ ...menteNova(g.jeito, g.gosto), c: w.j[i].c })), tarde: [], folga: 0 }); return x;
}
/** Marca um botão para um passo que ainda não aconteceu. Um passo só leva uma mudança de cada pessoa: aperto e soltura rápidos não se perdem. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i] + 1); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

/** Quem está navegando fica na frente de quem já saiu; entre os que saíram, vale quem durou mais. No modo de sempre é só o tamanho. */
const notas = (e        , js       )           => js.map((j) => (mata(e) ? (j.saiu ? j.saiu : 1e7 + j.tam) : j.tam));
/** Mata-mata: sobrou um lado só, ou já não há gente de verdade no mar. Espera um instante para todos verem o último navio afundar. */
function decidido(e        , w     ) {
  if (!mata(e)) return false; const js = w.j.slice(0, e.gente.length), ultimo = Math.max(...js.map((j     ) => j.saiu)); if (!ultimo || e.passo - ultimo < RESPIRO) return false;
  return new Set(e.cfg.lados.filter((_, i) => !js[i].saiu)).size < 2 || !e.gente.some((g, i) => g.id && !js[i].saiu);
}
const somaDe = (e        , tam          , t        ) => tam.reduce((q, v, i) => q + (e.cfg.lados[i] === t ? v : 0), 0);
function acabar(e        ) {
  const { w } = viva(e), n = e.gente.length, js = w.j.slice(0, n), tam = js.map((j     ) => j.tam)            , nota = notas(e, js), saiu = js.map((j     ) => j.saiu)            , destaques           = [], ordem = [...Array(n).keys()].sort((a, b) => nota[b] - nota[a] || js[b].pico - js[a].pico || a - b);
  const topo = (k        , min        , f                                  ) => { const m = Math.max(...js.map((j     ) => j[k])); if (m >= min) destaques.push(f(lista(e.gente.filter((_, i) => js[i][k] === m).slice(0, 3).map((g) => g.nome)), m)); };
  topo("pico", 2, (q, m) => `🚢 Maior navio da partida: ${q}, ${m}`); topo("arr", 1, (q, m) => `💥 Mais peças arrancadas: ${q}, ${m}`); topo("cx", 1, (q, m) => `📦 Mais caixotes: ${q}, ${m}`);
  let vencedores           = [], texto        ; const gente = (is          ) => is.flatMap((i) => e.gente[i].id ?? []);
  if (mata(e)) {
    const { lados } = e.cfg, inteiro = (l        ) => lados.some((q, i) => q === l && !saiu[i]);
    if (e.cfg.times && [0, 1].every(inteiro)) { const a = somaDe(e, tam, 0), b = somaDe(e, tam, 1), t = a > b ? 0 : 1; vencedores = a === b ? [] : gente(ordem.filter((i) => lados[i] === t)); texto = a === b ? `Empate em ${a}! As duas frotas ficaram de pé.` : `${DOIS_TIMES[t].nome} venceu: ${Math.max(a, b)} a ${Math.min(a, b)} em peças!`; }
    else if (e.cfg.times) { const dura = [0, 1].map((l) => Math.max(...ordem.filter((i) => lados[i] === l).map((i) => nota[i]))), t = dura[0] > dura[1] ? 0 : 1, empate = dura[0] === dura[1]; vencedores = empate ? [] : gente(ordem.filter((i) => lados[i] === t)); texto = empate ? "Empate! As duas frotas afundaram juntas." : `${DOIS_TIMES[t].nome} venceu: a outra frota afundou inteira!`; }
    else { // robô é só companhia, como no modo de sempre
      const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, m = contra[0], iguais = contra.filter((i) => nota[i] === nota[m]), nomes = lista(iguais.slice(0, 4).map((i) => e.gente[i].nome)), varios = iguais.length > 1; vencedores = gente(iguais);
      texto = saiu[m] ? `${nomes} ${varios ? "duraram mais e empataram na frente" : "durou mais e venceu"}!` : saiu.filter((x) => !x).length === 1 ? `${nomes} ficou de pé até o fim e venceu!` : `${nomes} ${varios ? "ficaram de pé e empataram" : "ficou de pé e venceu"} com navio de tamanho ${tam[m]}!`; if (!vencedores.length) texto += ` Você ficou em ${ordem.indexOf(pessoas[0]) + 1}º lugar.`;
    }
  } else if (e.cfg.times) { const a = somaDe(e, tam, 0), b = somaDe(e, tam, 1), t = a > b ? 0 : 1; vencedores = a === b ? [] : gente(ordem.filter((i) => e.cfg.lados[i] === t)); texto = a === b ? `Empate em ${a}!` : `${DOIS_TIMES[t].nome} venceu: ${Math.max(a, b)} a ${Math.min(a, b)} em peças!`; }
  else { // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
    const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, m = tam[contra[0]], iguais = contra.filter((i) => tam[i] === m); vencedores = m ? gente(iguais) : [];
    texto = m ? `${lista(iguais.slice(0, 4).map((i) => e.gente[i].nome))} ${iguais.length > 1 ? "empataram" : "venceu"} com navio de tamanho ${m}!` : "Acabou, e ninguém ficou com peça no navio."; if (m && !vencedores.length) texto += ` Você ficou em ${ordem.indexOf(pessoas[0]) + 1}º.`;
  }
  e.fim = { ordem, destaques, texto, vencedores, tam, nota, saiu }; e.tam = tam; e.fase = "fim"; e.foto = ""; e.feitas = []; e.fila = []; e.sai = [];
}

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { w } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 3 === 0 && (!g.id || e.fora.includes(g.id))) { const m = x.mentes[i], era = m.era ?? w.j[i].c, c = pensar(w, i, m, () => s.real()); if (c >= 64) marcar(e, i, c, p + ADIANTE); else if (c !== era) { m.era = c; marcar(e, i, c, p + ADIANTE); } } // robô, ou alguém que caiu da rede
  const vs = daVez(e.fila, p); if (vs) { const resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]); e.fila = resta; }
  andar(w, vs); e.passo = p; if (p % 15 === 0) e.tam = w.j.slice(0, e.gente.length).map((j     ) => j.tam);
  if (p % FOTO === 0) { e.foto = tirarFoto(w); e.feitas = []; }
  if (p % 240 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde nos últimos segundos: responde mais depressa
}

const dados = (e        , eu        ) => ({ cheia: true, fase: e.fase, eu, r: e.serie, cfg: e.cfg, t0: e.t0, gente: e.gente.map((g) => ({ id: g.id, nome: g.nome, boneco: g.boneco })), times: e.cfg.times ? DOIS_TIMES : null, chefe: eu >= 0 && e.gente[eu].id === e.chefe });
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "sucata", dados: dados(e, eu) });
const relogio = (passos        ) => { const t = Math.floor((passos * PASSO) / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
const tabela = (e        ) => ({ t: "lista"         , itens: e.cfg.times ? [0, 1].sort((a, b) => somaDe(e, e.fim .tam, b) - somaDe(e, e.fim .tam, a)).map((t) => ({ texto: DOIS_TIMES[t].nome, extra: String(somaDe(e, e.fim .tam, t)), cor: DOIS_TIMES[t].cor })) : e.fim .ordem.map((i) => ({ texto: e.gente[i].nome + (e.gente[i].id ? "" : " 🤖"), extra: e.fim .saiu?.[i] ? `saiu com ${relogio(e.fim .saiu[i])}` : String(e.fim .tam[i]), ...(e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });

function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: mata(e) ? "Veja quem ficou de pé." : "Veja quem terminou com o maior navio.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam o mar inteiro por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  if (mata(e)) return { agora: "Monte o seu navio e não afunde.", porque: "Mata-mata: quem afunda sai. Vence quem ficar de pé." };
  return { agora: "Navegue até os caixotes e monte o seu navio.", porque: "Os canhões atiram sozinhos. O golpe arranca a peça onde acertou." };
}

const base                 = {
  numero: 75,
  preparo,
  times: (_n, op) => ((op.preparo                        )?.frotas ? DOIS_TIMES : null),
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return e.cfg.times && i >= 0 ? e.cfg.lados[i] : null; },
  iniciar(js, op, s, agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, jeito: 0.6, gosto: 0 }));
    let faltam = Math.max(0, (c.robos === 2 ? 12 : c.robos === 1 || js.length === 1 ? 8 : 0) - js.length); if (c.frotas && c.robos && (js.length + faltam) % 2) faltam++;
    const nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), bonecos = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: bonecos[i % bonecos.length], jeito: Math.round((c.facil ? 0.05 + s.real() * 0.35 : 0.25 + s.real() * 0.55) * 100) / 100, gosto: s.int(0, 3) });
    const times = c.frotas ? repartir(js, 2, s) : null, lados = gente.map((g, i) => (times ? (g.id ? timeEm(times, g.id)  : -1) : i));
    if (times) lados.forEach((l, i) => { if (l < 0) lados[i] = lados.filter((q) => q === 0).length <= lados.filter((q) => q === 1).length ? 0 : 1; });
    const n = gente.length, cfg      = { semente: s.int(0, 2 ** 31 - 1), n, lados, facil: gente.map((g) => !!g.id && c.facil), dura: op.semTempo ? 0 : Math.round((c.minutos * 60_000) / PASSO), meta: c.frotas ? META_FROTA * Math.ceil(n / 2) : META, times: c.frotas, manso: c.facil, lugar: s.embaralhar(gente.map((_, i) => i)), renasce: c.renasce };
    const t0 = agora + seg(4); return { js, gente, cfg, serie: s.int(1, 1e9), fase: "contagem", prazo: t0, t0, passo: 0, foto: tirarFoto(criar(cfg)), feitas: [], fila: [], sai: [], vez: gente.map(() => 0), seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], fora: [], chefe: js[0].id, tam: gente.map(() => 0), fim: null };
  },
  agir(e, id, a) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") { if (a.tipo === "b") return; throw new Recusa("O jogo já acabou."); } // o dedo soltou quando já tinha acabado: não é erro de ninguém
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return acabar(e); }
    const v = a.v            ; if (a.tipo !== "b" || !Array.isArray(v) || v.length !== 3 || !v.every(Number.isInteger) || v[0] !== e.serie || !vale(v[2])) throw new Recusa("Agora não dá.");
    if (mata(e) ? !!viva(e).w.j[i].saiu !== v[2] >= JOGA : v[2] >= JOGA) return; // quem saiu do mata-mata só joga caixotes; quem navega não joga
    let meus = 0; for (let k = 1; k < e.fila.length; k += 3) if (e.fila[k] === i) meus++; if (meus > 10) return; // ninguém aperta tantas vezes assim
    if (v[2] === FACIL || v[2] === FACIL + 1) e.cfg = { ...e.cfg, facil: e.cfg.facil.map((f, q) => (q === i ? v[2] > FACIL : f)) };
    // O botão vale no passo em que o dedo apertou. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[1] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde; if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[2], Math.min(v[1], e.passo + ATRASO[1] + 12));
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
    if (tudo) return e.foto ? { r: e.serie, s: e.seq, p: e.passo, t: e.t0, f: e.foto, e: [...e.feitas, ...e.fila] } : null;
    if (e.fase !== "corrida" || e.passo - e.mandado < (e.sai.length ? 2 : 4)) return null;
    const v                          = { r: e.serie, s: ++e.seq, p: e.passo };
    if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo)); // o passo vai como distância: número curto
    if (e.passo - e.conferido >= 90) { e.conferido = e.passo; v.h = resumo(viva(e).w); v.t = e.t0; }
    e.sai = []; e.mandado = e.passo; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id);
    if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    return { titulo: e.cfg.times || i < 0 ? undefined : `Você ficou em ${e.gente.filter((_, q) => (e.fim .nota ?? e.fim .tam)[q] > (e.fim .nota ?? e.fim .tam)[i]).length + 1}º lugar`, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)          => (e.cfg.times ? DOIS_TIMES.map((t, i) => ({ nome: t.nome, pontos: somaDe(e, e.tam, i), cor: t.cor })) : e.gente.map((g, i) => ({ nome: g.nome, pontos: e.tam[i], ...(g.id ? { jogador: g.id } : {}) }))),
  relogioCorre: () => true,
  espera: (e) => (e.fase === "contagem" ? e.prazo : 1),
  faltam: (e) => (e.fase === "corrida" ? null : []),
  continuar(e) { if (e.fase !== "corrida") return false; acabar(e); return true; },
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0 || e.fase !== "corrida") return null;
    const x = viva(e); if (x.w.j[i].saiu) return { tipo: "b", v: [e.serie, e.passo + 1, JOGA + s.int(0, 4095)] }; return { tipo: "b", v: [e.serie, e.passo + 1, pensar(x.w, i, x.mentes[i], () => s.real())] };
  },
};
export const jogo = explicar(base, fazer);
