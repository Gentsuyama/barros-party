// 69. Bicho Cresce: coma os menores, fuja dos maiores e suba a escada de bichos até o topo.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/evolui/motor.js): a sala manda só o que cada um apertou, e cada aparelho refaz o lugar.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=2917761bb5";
import { explicar, lista, seg } from "./util.js?v=2917761bb5";
import { DEGRAUS, MUNDOS, TOPO } from "../../especiais/evolui/bichos.js?v=2917761bb5";
import { FACIL, PASSO, valido, validoFora } from "../../especiais/evolui/conta.js?v=2917761bb5";
import { andar, criar, daFoto, mata as semVolta, nota, resumo, tamanho, tirarFoto } from "../../especiais/evolui/motor.js?v=2917761bb5";
import { menteNova, pensar } from "../../especiais/evolui/robos.js?v=2917761bb5";

                                                                                                                  // mundo -1: sorteado
                                                                                
                                                                                                                                             // renasce false: mata-mata; sala guardada antes da opção não tem, e renasce
                                                                                                                           
               
                                                                                                                                                                  
                                                                                                                                       
                                                                                                                                                                       
  
const ATRASO = [2, 9], ADIANTE = 3, FOTO = 150, PARADA = 45, RESPIRO = 45; // passos
const PADRAO           = { mundo: -1, minutos: 5, robos: 1, facil: false, renasce: true };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];

const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "minutos") p.minutos = roda([3, 5, 8]         , p.minutos);
    else if (a.tipo === "robos") p.robos = roda([1, 2, 0]         , p.robos);
    else if (a.tipo === "facil") p.facil = !p.facil;
    else if (a.tipo === "renasce") p.renasce = !p.renasce;
    else if (a.tipo === "mundo" && typeof a.v === "string" && ["-1", "0", "1", "2"].includes(a.v)) p.mundo = Number(a.v);
    else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "escolha", id: "mundo", colunas: 2, marcada: String(p.mundo), opcoes: [{ v: "-1", emoji: "🎲", rotulo: "Sorteado", nota: "Um mundo novo por vez." }, ...MUNDOS.map((m, i) => ({ v: String(i), emoji: m.emoji, rotulo: m.nome, nota: m.nota }))] },
    { t: "botao", id: "minutos", rotulo: `⏱️ Até ${p.minutos} minutos`, nota: "Acaba antes se alguém chegar ao topo." },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? (p.renasce ? "Quem é comido não desce." : "Aguenta duas mordidas. Na terceira, sai.") : "Cada um pode ligar o Fácil para si." },
    { t: "botao", id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce ? "Quem é comido volta logo." : "Mata-mata: quem for comido sai. Vence quem ficar de pé." },
    { t: "botao", id: "robos", rotulo: ["Sem robôs", "🤖 Alguns robôs", "🤖 Muitos robôs"][p.robos], nota: ["Só gente. Sozinho, sempre tem.", "Enchem o lugar de bichos.", "Mais comida e mais perigo."][p.robos] },
  ] }),
  papeis: () => [],
};

// ---------- o lugar vivo: fica fora do estado, e se refaz da foto mais o que foi apertado (o estado continua JSON puro e pequeno) ----------
                                                                      
const vivas = new WeakMap              ();
const daVez = (t          , passo        ) => { let r                            = null; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) (r ??= []).push([t[i + 1], t[i + 2]]); return r; };
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.w.passo === e.passo) return x;
  const w = daFoto(e.cfg, e.foto); while (w.passo < e.passo) andar(w, daVez(e.feitas, w.passo + 1));
  vivas.set(e, x = { w, mentes: e.gente.map((g) => menteNova(g.jeito)), tarde: [], folga: 0 }); return x;
}
/** Marca o que foi apertado para um passo que ainda não aconteceu. Um passo só leva uma mudança de cada pessoa: aperto e soltura rápidos não se perdem. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i] + 1); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

const nomeDo = (e        , n        ) => MUNDOS[e.cfg.mundo].bichos[n].nome;
const mata = (e        ) => semVolta(e.cfg);
const relogio = (passos        ) => { const t = Math.floor((passos * PASSO) / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
/** No mata-mata: sobrou uma pessoa só (ou ninguém), e já deu tempo de ver a última mordida. Sozinho, vai até ser comido. */
function decidido(e        , w     ) {
  if (!mata(e)) return false; let vivas = 0, ultima = 0; for (const [i, g] of e.gente.entries()) if (g.id) { if (w.j[i].saiu) ultima = Math.max(ultima, w.j[i].saiu); else vivas++; }
  return vivas <= (e.js.length > 1 ? 1 : 0) && e.passo >= ultima + RESPIRO;
}
function acabar(e        ) {
  const { w } = viva(e), quem = e.gente.flatMap((g, i) => (g.id ? [i] : [])), dura = (i        ) => w.j[i].saiu || 1e9, ordem = [...quem].sort((a, b) => (b === w.rei ? 1 : 0) - (a === w.rei ? 1 : 0) || dura(b) - dura(a) || nota(w.j[b]) - nota(w.j[a]) || a - b), destaques           = [];
  const topo = (k        , min        , f                                  ) => { const m = Math.max(...quem.map((i) => w.j[i][k])); if (m >= min) destaques.push(f(lista(quem.filter((i) => w.j[i][k] === m).slice(0, 3).map((i) => e.gente[i].nome)), m)); };
  topo("bichos", 1, (q, m) => `😋 Mais bichos comidos: ${q}, ${m}`); topo("comeu", 1, (q, m) => `🍽️ Mais comida achada: ${q}, ${m}`); topo("foi", 2, (q, m) => `🙈 Mais vezes na boca dos outros: ${q}, ${m}`);
  const rei = w.rei >= 0 && e.gente[w.rei].id ? w.rei : -1, um = ordem[0], n = w.j[um].n, B = MUNDOS[e.cfg.mundo].bichos; let vencedores          , texto        ;
  if (rei >= 0) { vencedores = [e.gente[rei].id ]; texto = `${e.gente[rei].nome} chegou ao topo e virou ${nomeDo(e, TOPO)}!`; }
  else if (mata(e)) {
    const nome = (l          ) => (l.length > 4 ? l.length + " pessoas" : lista(l.map((i) => e.gente[i].nome))), dePe = quem.filter((i) => !w.j[i].saiu), iguais = ordem.filter((i) => dura(i) === dura(um) && (w.j[i].saiu || nota(w.j[i]) === nota(w.j[um]))); vencedores = iguais.map((i) => e.gente[i].id );
    if (quem.length === 1) { if (dePe.length) texto = `Você ficou de pé até o fim, como ${nomeDo(e, n)}!`; else { vencedores = []; texto = `Você durou ${relogio(w.j[um].saiu)} e chegou a ${nomeDo(e, n)}. Tente durar mais!`; } }
    else if (dePe.length === 1) texto = `${e.gente[um].nome} ficou de pé até o fim e venceu!`;
    else if (!dePe.length) texto = `${nome(iguais)} ${iguais.length > 1 ? "duraram mais e venceram" : "durou mais e venceu"}!`;
    else texto = iguais.length > 1 ? `${nome(iguais)} ficaram de pé e empataram como ${nomeDo(e, n)}!` : `${e.gente[um].nome} venceu: o maior de pé no fim, ${nomeDo(e, n)}!`;
  } else if (quem.length === 1) { vencedores = []; texto = `Você chegou a ${nomeDo(e, n)}, degrau ${n + 1} de ${DEGRAUS}. Faltou pouco para ${B[TOPO].artigo} ${B[TOPO].nome}!`; if (n < 6) texto = `Você chegou a ${nomeDo(e, n)}, degrau ${n + 1} de ${DEGRAUS}. Tente ir mais longe!`; }
  else { const iguais = ordem.filter((i) => nota(w.j[i]) === nota(w.j[um])); vencedores = iguais.map((i) => e.gente[i].id ); texto = iguais.length > 1 ? `${iguais.length > 4 ? iguais.length + " pessoas" : lista(iguais.map((i) => e.gente[i].nome))} empataram como ${nomeDo(e, n)}!` : `${e.gente[um].nome} venceu: o maior no fim, ${nomeDo(e, n)}!`; }
  e.fim = { ordem, nivel: w.j.map((j     ) => j.n), destaques, texto, vencedores, saiu: w.j.map((j     ) => j.saiu) }; e.nivel = e.fim.nivel; e.fase = "fim"; e.foto = ""; e.feitas = []; e.fila = []; e.sai = []; vivas.delete(e);
}

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { w } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 3 === 0 && (!g.id || e.fora.includes(g.id))) { const c = pensar(w, i, x.mentes[i], () => s.real()); if (c !== (x.mentes[i].era ?? 0)) { x.mentes[i].era = c; marcar(e, i, c, p + ADIANTE); } } // bicho do lugar, ou alguém que caiu da rede
  const vs = daVez(e.fila, p);
  if (vs) { const resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]); e.fila = resta; }
  andar(w, vs); e.passo = p; if (w.ev.length) { for (const v of w.ev) if (v.t === "sobe" || v.t === "comeu") e.nivel = w.j.map((j     ) => j.n); e.rei = w.rei; }
  if (p % FOTO === 0) { e.foto = tirarFoto(w); e.feitas = []; }
  if (p % 240 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde nos últimos segundos: responde mais depressa
}

// ---------- as telas ----------
const dados = (e        , eu        ) => ({ cheia: e.fase !== "fim", fase: e.fase, eu, cfg: e.cfg, t0: e.t0, dura: e.dura, gente: e.gente.map((g) => ({ id: g.id, nome: g.nome, boneco: g.boneco })), chefe: eu >= 0 && e.gente[eu].id === e.chefe, facil: eu >= 0 && e.facil[eu], facilDeTodos: e.c.facil, ...(e.fim ? { ordem: e.fim.ordem, nivel: e.fim.nivel } : {}) });
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "evolui", dados: dados(e, eu) });
const tabela = (e        ) => ({ t: "lista"         , itens: e.fim .ordem.map((i) => ({ texto: e.gente[i].nome, extra: e.fim .saiu?.[i] ? "saiu com " + relogio(e.fim .saiu[i]) : nomeDo(e, e.fim .nivel[i]), jogador: e.gente[i].id  })) });

function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: mata(e) ? "Veja quem ficou de pé." : "Veja até onde cada um chegou.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam todos os bichos por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  return { agora: "Coma os verdes e fuja dos vermelhos.", porque: mata(e) ? "Quem for comido sai. Vence quem ficar de pé." : `Quem chegar primeiro a ${nomeDo(e, TOPO)} vence.` };
}

const base                 = {
  numero: 69,
  preparo,
  lembrar: (e) => [...e.velhos.filter((m) => m !== e.cfg.mundo), e.cfg.mundo].map((m) => "mundo " + m),
  iniciar(js, op, s, agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, jeito: 0.6 }));
    const mesa = c.robos === 2 ? 26 : c.robos === 1 || js.length === 1 ? Math.min(22, 16 + Math.floor(js.length / 2)) : 0;
    while (gente.length < mesa) gente.push({ id: null, nome: "", boneco: 0, jeito: Math.round((c.facil ? 0.05 + s.real() * 0.3 : 0.15 + s.real() * 0.5) * 100) / 100 });
    const velhos = (op.jaUsadas ?? []).map((t) => Number(t.replace("mundo ", ""))).filter((m) => [0, 1, 2].includes(m)); let livres = [0, 1, 2].filter((m) => !velhos.includes(m)); if (!livres.length) livres = [0, 1, 2].filter((m) => m !== velhos.at(-1));
    const n = gente.length, cfg      = { mundo: c.mundo < 0 ? s.um(livres) : c.mundo, semente: s.int(0, 2 ** 31 - 1), n, gente: gente.map((g) => !!g.id), facil: gente.map((g) => !!g.id && c.facil), ...tamanho(Math.max(6, n)), renasce: c.renasce };
    const w = criar(cfg);
    return {
      js, gente, c, cfg, fase: "contagem", prazo: agora + seg(5), t0: agora + seg(5), passo: 0, dura: op.semTempo ? 0 : Math.round((c.minutos * 60_000) / PASSO), rei: -1, foto: tirarFoto(w), feitas: [], fila: [], sai: [], vez: gente.map(() => 0),
      seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], fora: [], chefe: js[0].id, nivel: w.j.map((j     ) => j.n), facil: [...cfg.facil], velhos: velhos.length > 2 ? velhos.slice(-1) : velhos, fim: null,
    };
  },
  agir(e, id, a) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") { if (a.tipo === "b") return; throw new Recusa("O jogo já acabou."); } // o dedo soltou quando a partida já tinha acabado: não é erro de ninguém
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return acabar(e); }
    const v = a.v            ;
    if (a.tipo !== "b" || !Array.isArray(v) || v.length !== 2 || !Number.isInteger(v[0]) || !(valido(v[1]) || (mata(e) && validoFora(v[1]) && viva(e).w.j[i].saiu))) throw new Recusa("Agora não dá.");
    if (v[1] >= FACIL && e.c.facil) throw new Recusa("O Fácil já está ligado para todos.");
    if (v[1] === FACIL || v[1] === FACIL + 1) if (mata(e) && e.fase === "corrida") throw new Recusa("No mata-mata, o Fácil se escolhe antes de começar.");
    let meus = 0; for (let k = 1; k < e.fila.length; k += 3) if (e.fila[k] === i) meus++; if (meus > 10) return; // ninguém aperta tantas vezes assim
    if (v[1] === FACIL || v[1] === FACIL + 1) e.facil[i] = v[1] > FACIL;
    // Vale no passo em que o dedo apertou. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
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
    while (e.passo < ate) { umPasso(e, x, s); if (x.w.fim || (e.dura && e.passo >= e.dura && x.w.rei < 0) || decidido(e, x.w)) return acabar(e); } // quem está no topo sempre termina o seu passeio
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
    const lugar = e.fim .ordem.indexOf(i) + 1;
    return { titulo: lugar && e.js.length > 1 ? `Você ficou em ${lugar}º lugar` : undefined, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, i), tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, -1), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)          => e.gente.flatMap((g, i) => (g.id ? [{ nome: g.nome, pontos: e.nivel[i] + 1, jogador: g.id }] : [])),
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
