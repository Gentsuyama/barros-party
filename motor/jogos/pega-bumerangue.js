// 77. Pega Bumerangue: uma plataforma sobre a água, um bumerangue que vai e volta, três vidas. Uma partida só, sem parar, até sobrar uma pessoa seca.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/empurra/motor.js): a sala manda só os botões de cada um, e cada aparelho refaz a plataforma. O esqueleto é o do Bola de Neve (67).
import { PALCO, Recusa,                                                                  } from "./contrato.js?v=76cacd76d3";
import { explicar, lista, seg } from "./util.js?v=76cacd76d3";
import { andar, criar, daFoto, FACIL, lugares, resumo, tirarFoto, TODOS, VIDAS } from "../../especiais/empurra/motor.js?v=76cacd76d3";
import { PLATAFORMAS } from "../../especiais/empurra/plataformas.js?v=76cacd76d3";
import { menteNova, pensar } from "../../especiais/empurra/robos.js?v=76cacd76d3";
import { DIRS, PASSO } from "../../especiais/ultimo/conta.js?v=76cacd76d3";

                                                                             // renasce desligado: uma vida só
                                                                                
                                                                                                                         
                                                                                                                                             
               
                                                                                  
                                                                                                                                 
                                                                                                                                                               
                                                                                                                  
  
const ROBOS = ["Coquinho", "Marola", "Siri", "Canoa", "Pitanga", "Remo", "Concha", "Tatuí", "Boinha", "Farol", "Caju", "Areia", "Peteca", "Sardinha", "Bambu", "Ventinho"];
const MESA = 8, ATRASO = [2, 9], ADIANTE = 3, FOTO = 150, PARADA = 45; // com pouca gente, robôs completam até 8. Os outros, em passos
const PADRAO           = { robos: true, facil: false, renasce: true };

const preparo                    = {
  novo: (_n, _s, antes) => ({ robos: antes?.robos ?? PADRAO.robos, facil: antes?.facil ?? PADRAO.facil, renasce: antes?.renasce ?? PADRAO.renasce }),
  agir(p, a) { if (a.tipo === "robos" || a.tipo === "facil" || a.tipo === "renasce") p[a.tipo] = !p[a.tipo]; else throw new Recusa("Escolha uma das opções."); },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? "Mira ajudada, empurrão fraco e a primeira queda não vale." : "Cada um pode ligar o Fácil para si durante o jogo." },
    { t: "botao", id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce ? "São 3 vidas: quem cai volta enquanto tiver." : "Uma vida só: caiu, saiu." },
    { t: "botao", id: "robos", rotulo: p.robos ? "🤖 Com robôs" : "Sem robôs", nota: p.robos ? "Completam até 8. Sozinho, sempre tem." : "Só gente. Sozinho, sempre tem." },
  ] }),
  papeis: () => [],
};

// ---------- a plataforma viva: fica fora do estado, e se refaz da foto mais os botões ----------
                                                                      
const vivas = new WeakMap              ();
const daVez = (t          , passo        ) => { let r                            = null; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) (r ??= []).push([t[i + 1], t[i + 2]]); return r; };
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.w.passo === e.passo) return x;
  const w = daFoto(e.cfg, e.foto); while (w.passo < e.passo) andar(w, daVez(e.feitas, w.passo + 1));
  vivas.set(e, x = { w, mentes: e.gente.map((g) => menteNova(g.jeito)), tarde: [], folga: 0 }); return x;
}
/** Marca os botões para um passo que ainda não aconteceu. Um passo só leva uma mudança de cada pessoa: toque rápido não se perde. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i] + 1); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

function acabar(e        ) {
  const { w } = viva(e), lugar = lugares(w)            , der = w.j.map((j     ) => j.nDer)            , ordem = e.gente.map((_, i) => i).sort((a, b) => lugar[a] - lugar[b] || der[b] - der[a] || a - b), destaques           = [];
  const topo = (k        , min        , f                                  ) => { const v = w.j.map((j     ) => j[k])            , m = Math.max(...v); if (m >= min) destaques.push(f(lista(e.gente.filter((_, i) => v[i] === m).slice(0, 3).map((g) => g.nome)), m)); };
  topo("nDer", 1, (q, m) => `💦 Quem mais derrubou: ${q}, ${m}`); topo("nVolta", 3, (q, m) => `🌀 Mais acertos na volta: ${q}, ${m}`); topo("nPega", 5, (q, m) => `🪃 Mais vezes pegou de volta: ${q}, ${m}`);
  // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
  const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, m = lugar[contra[0]], topoDe = contra.filter((i) => lugar[i] === m), valeu = e.passo > 0, vencedores = valeu ? topoDe.flatMap((i) => e.gente[i].id ?? []) : [];
  const nomes = lista(topoDe.map((i) => e.gente[i].nome)); let texto = !valeu ? "O jogo parou antes de começar." : topoDe.length > 1 ? `${m > 0 ? "Entre as pessoas, " : ""}${nomes}: empate!` : m > 0 ? `Entre as pessoas, ${nomes} foi mais longe!` : `${nomes} ficou de pé até o fim!`;
  if (valeu && !vencedores.length) texto += ` Você ficou em ${lugar[pessoas[0]] + 1}º lugar.`;
  e.fim = { ordem, lugar, der, destaques, texto, vencedores }; e.fase = "fim"; e.feitas = []; e.fila = []; e.sai = []; e.foto = "";
}
function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { w } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 3 === 0 && (!g.id || e.fora.includes(g.id))) { const c = pensar(w, i, x.mentes[i], () => s.real()) | (g.id && w.j[i].facil ? FACIL : 0); if (c !== (x.mentes[i].era ?? 0)) { x.mentes[i].era = c; marcar(e, i, c, p + ADIANTE); } } // robô, ou alguém que caiu da rede
  const vs = daVez(e.fila, p);
  if (vs) { const resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]); e.fila = resta; }
  andar(w, vs); e.passo = p;
  if (p % FOTO === 0) { e.foto = tirarFoto(w); e.feitas = []; }
  if (p % 240 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde nos últimos segundos: responde mais depressa
}

// ---------- as telas ----------
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "empurra", dados: { cheia: true, fase: e.fase, eu, r: e.serie, cfg: e.cfg, t0: e.t0, gente: e.gente.map((g) => ({ id: g.id, nome: g.nome, boneco: g.boneco })), chefe: eu >= 0 && e.gente[eu].id === e.chefe, facilDeTodos: e.c.facil } });
const final = (e        )                 => [{ t: "texto", v: e.fim .texto, tom: "grande" }, { t: "lista", itens: e.fim .ordem.map((i) => ({ texto: `${e.fim .lugar[i] + 1}º ${e.gente[i].nome}${e.gente[i].id ? "" : " 🤖"}`, extra: e.fim .der[i] ? `💦 ${e.fim .der[i]}` : "", ...(e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))];
function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: "Veja quem ficou mais tempo seco.", porque: "Quem abriu a sala pode jogar de novo ou trocar de jogo." };
  if (!id) return { agora: "Sigam a plataforma inteira por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  return { agora: "Arraste para andar. Toque para lançar o bumerangue!", porque: "Ele vai, volta e joga na água quem estiver no caminho." };
}

const base                 = {
  numero: 77,
  preparo,
  lembrar: (e) => [...e.velhas.filter((a) => a !== e.cfg.arena), e.cfg.arena].map((a) => "plataforma " + a),
  iniciar(js, op, s, agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, jeito: 0.4 }));
    const faltam = js.length === 1 || c.robos ? Math.max(0, MESA - js.length) : 0, nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), bonecos = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: bonecos[i], jeito: Math.round((c.facil ? s.real() * 0.25 : 0.15 + s.real() * 0.45) * 100) / 100 });
    const todas = PLATAFORMAS.map((_         , i        ) => i)            , velhas = [...new Set((op.jaUsadas ?? []).map((t) => Number(t.replace("plataforma ", ""))).filter((a) => todas.includes(a)))].slice(-todas.length + 1), n = gente.length; // não repete plataforma até passar pelas oito
    const cfg      = { arena: s.um(todas.filter((a) => !velhas.includes(a))), semente: s.int(0, 2 ** 31 - 1), n, gente: gente.map((g) => !!g.id), facil: gente.map((g) => !!g.id && c.facil), calmo: !!op.semTempo, lugar: s.embaralhar(gente.map((_, i) => i)), vidas: c.renasce === false ? 1 : VIDAS }, prazo = agora + seg(6);
    return { js, gente, c, semTempo: !!op.semTempo, velhas, fase: "contagem", prazo, serie: s.int(1, 999_999), cfg, t0: prazo, passo: 0, foto: tirarFoto(criar(cfg)), feitas: [], fila: [], sai: [], vez: gente.map(() => 0), seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], fora: [], chefe: js[0].id, fim: null };
  },
  agir(e, id, a) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    const v = a.v            , bom = a.tipo === "b" && Array.isArray(v) && v.length === 3 && v.every(Number.isSafeInteger) && v[2] >= 0 && !(v[2] & ~TODOS) && v[2] <= TODOS && (v[2] & 31) <= DIRS;
    if (e.fase === "fim") { if (bom && v[0] === e.serie) return; throw new Recusa("O jogo já acabou."); } // o dedo soltou quando já tinha acabado: não é erro de ninguém
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); return acabar(e); }
    if (!bom || v[0] !== e.serie) throw new Recusa("Agora não dá.");
    let meus = 0; for (let k = 1; k < e.fila.length; k += 3) if (e.fila[k] === i) meus++; if (meus > 10) return; // ninguém mexe tantas vezes assim
    // O botão vale no passo em que o dedo mexeu. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[1] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde; if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[2], Math.min(v[1], e.passo + ATRASO[1] + 12));
  },
  tempo(e, agora, s) {
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "corrida"; e.t0 = e.prazo; }
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu: continua de onde parou, sem correr atrás
    const x = viva(e); while (e.passo < ate) { umPasso(e, x, s); if (x.w.fim) return acabar(e); }
  },
  ritmo: (e) => (e.fase === "corrida" ? PASSO : 0),
  vivo(e, tudo) {
    if (e.fase === "fim") return null;
    if (tudo) return { r: e.serie, s: e.seq, p: e.passo, f: e.foto, e: [...e.feitas, ...e.fila] };
    if (e.fase !== "corrida" || e.passo - e.mandado < (e.sai.length ? 2 : 4)) return null;
    const v                          = { r: e.serie, s: ++e.seq, p: e.passo };
    if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo)); // o passo vai como distância: número curto
    if (e.passo - e.conferido >= 90) { e.conferido = e.passo; v.h = resumo(viva(e).w); }
    e.sai = []; e.mandado = e.passo; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id);
    if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    return { titulo: i >= 0 ? `Você ficou em ${e.fim .lugar[i] + 1}º lugar` : undefined, blocos: final(e) };
  },
  visaoDoPalco: (e)       => (e.fase !== "fim" ? { blocos: [especial(e, -1)] } : { fundo: "festa", som: "fim", blocos: final(e) }),
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  relogioCorre: (e) => e.fase !== "fim",
  espera: (e) => (e.fase === "corrida" ? 1 : e.prazo),
  faltam: () => null,
  continuar(e) { if (e.fase !== "corrida") return false; acabar(e); return true; }, // o "Continuar" no meio da partida fecha com o lugar de cada um agora
  segredos: () => [],
  bot(e, id, s) { const i = e.gente.findIndex((g) => g.id === id); if (i < 0 || e.fase !== "corrida") return null; const x = viva(e); return { tipo: "b", v: [e.serie, e.passo + 1, pensar(x.w, i, x.mentes[i], () => s.real()) | (x.w.j[i].facil ? FACIL : 0)] }; },
};
export const jogo = explicar(base, fazer);
