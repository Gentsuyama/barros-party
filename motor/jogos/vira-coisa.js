// 57. Vira-Coisa: esconde-esconde de objetos, em 3D. Metade vira coisa e se esconde; a outra metade procura com um lançador de massinha.
// A partida mora em web/especiais/esconde/mundo.js, e o que cada aparelho pode saber em rede.js. Aqui ficam as escolhas, os botões e as telas de texto.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=76cacd76d3";
import { EQUIPES, explicar, lista, repartir, timeEm } from "./util.js?v=76cacd76d3";
import { LUGARES } from "../../especiais/esconde/lugares.js?v=76cacd76d3";
import { ACABOU, AJUDANTE, criar, desempacota, empacota, ESCONDER, fazer as botao, passo, PROCURA, procurar, PROCURAR, receber, revelar, REVELAR, rodada, TIQUE, vida } from "../../especiais/esconde/mundo.js?v=76cacd76d3";
import { fazerLote, paraQuem } from "../../especiais/esconde/rede.js?v=76cacd76d3";
import { pensar } from "../../especiais/esconde/robos.js?v=76cacd76d3";

                                                                                                                                                         // lugar: -1 sorteado
                                                                               
                                                                                                                                                                                                                                                     

export const TIMES = [EQUIPES[5], EQUIPES[2]]; // laranja e azul: as duas cores que mais gente distingue
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const PADRAO           = { lugar: -1, tempo: 1, partidas: 1, robos: 6, equipes: false, ajuda: true, facil: false };
const TEMPOS = [[20, 90], [30, 120], [45, 180]], roda =    (l              , v   )    => l[(l.indexOf(v) + 1) % l.length];

/** O que veio guardado de outra noite: o número de "rodadas" de antes não vale mais, então volta para a partida única. */
function escolhas(p         )           { const { rodadas: _velha, ...q } = { ...PADRAO, ...(p          ) }                                   ; if (![1, 2, 4].includes(q.partidas)) q.partidas = 1; return q; }

const preparo                    = {
  novo: (_n, _s, antes) => escolhas(antes),
  agir(p, a) {
    if (a.tipo === "lugar") p.lugar = p.lugar >= LUGARES.length - 1 ? -1 : p.lugar + 1;
    else if (a.tipo === "tempo") p.tempo = roda([0, 1, 2]         , p.tempo);
    else if (a.tipo === "partidas") p.partidas = roda([1, 2, 4]         , p.partidas);
    else if (a.tipo === "robos") p.robos = roda([0, 4, 6, 8]         , p.robos);
    else if (a.tipo === "equipes") p.equipes = !p.equipes; else if (a.tipo === "ajuda") p.ajuda = !p.ajuda; else if (a.tipo === "facil") p.facil = !p.facil; else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "lugar", rotulo: p.lugar < 0 ? "🎲 Lugar sorteado" : `${LUGARES[p.lugar].emoji} ${LUGARES[p.lugar].nome}`, nota: p.lugar < 0 ? `Um dos ${LUGARES.length}, ao acaso.` : "A arrumação muda a cada vez." },
    { t: "botao", id: "tempo", rotulo: ["⏱️ Rapidinho", "⏱️ Tempo normal", "⏱️ Sem pressa"][p.tempo], nota: `${TEMPOS[p.tempo][0]} segundos para esconder e uns ${TEMPOS[p.tempo][1]} para procurar (menos se a turma for grande).` },
    { t: "botao", id: "partidas", rotulo: p.partidas === 1 ? "🏁 Partida única" : `🏆 Campeonato: ${p.partidas} partidas`, nota: p.partidas === 1 ? "Um lado se esconde, o outro procura." : "Os lados trocam a cada partida, e os pontos somam." },
    { t: "botao", id: "robos", rotulo: p.robos ? `🤖 Robôs até ${p.robos}` : "🤖 Sem robôs", nota: p.robos ? "Completam quem faltar." : "Só gente. Sozinho, sempre tem robô." },
    { t: "botao", id: "ajuda", rotulo: p.ajuda ? "🔎 Achado vira ajudante" : "👻 Achado vira fantasma", nota: p.ajuda ? "Quem é achado passa a procurar." : "Quem é achado assiste e faz barulhos falsos." },
    { t: "botao", id: "equipes", rotulo: p.equipes ? "🤝 Em equipes" : "🙋 Cada um por si", nota: p.equipes ? "Os pontos da equipe se somam." : "Os lados são sorteados." },
    { t: "botao", id: "facil", rotulo: p.facil ? "🧸 Fácil para todos" : "🧸 Fácil só para quem quiser", nota: p.facil ? "Dicas mais claras e robôs mais calmos." : "Cada um liga no próprio aparelho." },
  ] }),
  papeis: () => [],
};

const quemE = (e        , id        ) => e.gente.findIndex((g) => g.id === id);
const acertarFora = (e        ) => { vida(e.w).fora = new Set(e.gente.flatMap((g, i) => (g.id && e.fora.includes(g.id) ? [i] : []))); };
const daEquipe = (e        , t        ) => e.gente.reduce((n, g, i) => n + (g.lado === t ? e.w.j[i].pts : 0), 0);

function acabar(e        ) {
  const w = e.w; if (w.fase === PROCURAR) revelar(w); const j = w.j, onde = LUGARES[w.l].nome, gente = e.gente.flatMap((g, i) => (g.id ? [i] : [])), destaques           = [];
  const topo = (k        ) => { const m = Math.max(...j.map((q     ) => q[k])); return m > 0 ? { m, q: lista(j.flatMap((q     , i        ) => (q[k] === m ? [e.gente[i].nome] : [])).slice(0, 3)) } : null; };
  const a = topo("ach"), t = topo("tempo"); if (a) destaques.push(`🔎 Achou mais coisas: ${a.q}, ${a.m}`); if (t) destaques.push(`🪑 Mais tempo sem ser achado: ${t.q}, ${Math.round(t.m * TIQUE / 1000)} segundos`);
  if (w.cfg.nr === 1 && w.res.length) { const s = j.flatMap((q     , i        ) => (q.p === 0 ? [e.gente[i].nome] : [])); destaques.unshift(!s.length ? "🎉 Todo mundo foi achado!" : s.length > 3 ? `🙈 ${s.length} escaparam!` : `🙈 ${s.length > 1 ? "Escaparam" : "Escapou"}: ${lista(s)}`); }
  let vencedores          , texto        ;
  if (e.cfg.equipes) { const p = [daEquipe(e, 0), daEquipe(e, 1)], v = p[0] === p[1] ? -1 : p[0] > p[1] ? 0 : 1; vencedores = v < 0 ? [] : gente.filter((i) => e.gente[i].lado === v).map((i) => e.gente[i].id ); texto = v < 0 ? `Empate em ${p[0]} a ${p[1]}!` : `${TIMES[v].nome} venceu por ${p[v]} a ${p[1 - v]}!`; }
  else { // robô é companhia: com duas pessoas ou mais, vence a melhor delas
    const entre = gente.length > 1 ? gente : e.gente.map((_, i) => i), m = Math.max(...entre.map((i) => j[i].pts)), v = m > 0 ? entre.filter((i) => j[i].pts === m) : []; vencedores = v.flatMap((i) => (e.gente[i].id ? [e.gente[i].id ] : []));
    texto = v.length ? `${lista(v.map((i) => e.gente[i].nome))} ${v.length > 1 ? "empataram na frente" : "venceu"} com ${m} pontos!` : "Ninguém fez ponto desta vez!"; if (v.length && !vencedores.length) texto += ` Você fez ${j[gente[0]].pts}.`;
  }
  e.fim = { texto: `${texto} (${onde})`, vencedores, destaques }; e.fase = "fim"; e.rodada++;
}
/** Pula para a próxima parte: procurar, revelar, a outra rodada. */
function seguir(e        , s         ) {
  const w = e.w, x      = vida(w);
  if (w.fase === ESCONDER) procurar(w, x, s); else if (w.fase === PROCURAR) revelar(w); else if (w.rod >= w.cfg.nr) return acabar(e); else { rodada(w, s, w.rod + 1); acertarFora(e); }
  e.rodada = w.rod * 4 + w.fase;
}
const dados = (e        , i        ) => ({ fase: e.fase, eu: i, lugar: e.w.l, gente: e.gente, times: e.cfg.equipes ? TIMES : null, chefe: i >= 0 && e.gente[i].id === e.chefe, ajuda: e.cfg.ajuda, facil: e.cfg.facil, semTempo: e.semTempo });
const especial = (e        , i        ) => ({ t: "especial"         , nome: "vira-coisa", dados: dados(e, i) });
const tabela = (e        ) => ({ t: "lista"         , itens: e.gente.map((_, i) => i).sort((a, b) => e.w.j[b].pts - e.w.j[a].pts).map((i) => { const g = e.gente[i]; return { texto: g.nome + (g.id ? "" : " 🤖"), extra: String(e.w.j[i].pts), ...(e.cfg.equipes ? { cor: TIMES[g.lado].cor } : g.id ? { jogador: g.id } : {}) }; }) });

function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: id ? "Veja como você foi." : "Veja como terminou.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam quem procura.", porque: "Quem virou coisa só aparece aqui no fim." };
  const j = e.w.j[quemE(e, id)]; if (e.w.fase === REVELAR) return { agora: "Veja quem era o quê.", porque: e.w.rod < e.w.cfg.nr ? "Daqui a pouco os lados trocam." : "Já já vem o resultado." };
  if (j.p === 3) return { agora: "Faça barulhos falsos.", porque: "Quem procura vai atrás da coisa errada." };
  if (j.p) return e.w.fase === ESCONDER ? { agora: "Espere: a turma está se escondendo.", porque: "Já já você procura." } : { agora: "Ache quem virou coisa.", porque: "Atire massinha. Errar cansa." };
  return e.w.fase === ESCONDER ? { agora: "Vire uma coisa e se esconda.", porque: "Toque em Pronto quando estiver bom." } : { agora: "Fique quieto e não seja achado.", porque: "Quem escapa ganha mais pontos." };
}

const base                 = {
  numero: 57,
  preparo,
  times: (_n, op) => ((op.preparo                        )?.equipes ? TIMES : null),
  timeDe: (e, id) => { const i = quemE(e, id); return i >= 0 && e.cfg.equipes ? e.gente[i].lado : null; },
  iniciar(js, op, s, agora) {
    const cfg = escolhas(op.preparo), t = repartir(cfg.equipes ? js : js.map(({ time: _t, ...j }) => j), 2, s);
    const gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, lado: timeEm(t, j.id)  }));
    const nomes = s.embaralhar(ROBOS).filter((n) => js.every((j) => j.nome.toLowerCase() !== n.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    const cheio = Math.max(cfg.robos, js.length === 1 ? 4 : 2) / 2; for (const q of [0, 1]) { const alvo = cfg.robos || js.length === 1 ? Math.max(cheio, t[1 - q].length) : 1; for (let n = t[q].length; n < Math.min(8, alvo); n++) gente.push({ id: null, nome: nomes.pop() ?? "Robô", boneco: livres.pop() ?? s.int(0, 15), lado: q }); }
    const l = cfg.lugar >= 0 && cfg.lugar < LUGARES.length ? cfg.lugar : s.int(0, LUGARES.length - 1), [esc, proc] = TEMPOS[cfg.tempo];
    // sem troca de lados, achar vale mais: medido com robôs para os dois lados terem chance parecida (3 pontos davam 9 em 10 para quem se esconde)
    const w = criar({ l, esc, proc: Math.round(proc * LUGARES[l].k), nr: cfg.partidas, ...(cfg.partidas === 1 ? { vale: !cfg.equipes ? 5 : gente.length > 8 ? 9 : gente.length > 6 ? 7 : 6 } : {}), ajuda: cfg.ajuda ? 1 : 0, facil: cfg.facil ? 1 : 0, semTempo: op.semTempo ? 1 : 0 }, gente.map((g) => ({ id: g.id, lado: g.lado })), s);
    return { js, gente, cfg, semTempo: !!op.semTempo, fase: "jogo", rodada: 4, t0: agora, w, chefe: js[0].id, fora: [], fim: null };
  },
  agir(e, id, a, s) {
    const i = quemE(e, id), v      = a.v; if (id === PALCO && a.tipo === "segue" && e.fase !== "fim") { // a tela principal escolhe quem seguir: só quem procura
      const j = Number.isInteger(v) ? e.w.j[v] : null; if (v !== -1 && !(j && (j.p === PROCURA || j.p === AJUDANTE))) throw new Recusa("Agora não dá."); (vida(e.w)       ).tv = v; return;
    }
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo."); if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    const w = e.w, x      = vida(w), j = w.j[i], tenta = (tipo        , q          ) => { const r = botao(w, x, i, tipo, q, s); if (r) throw new Recusa(r); };
    if (a.tipo === "e") { const p = desempacota(v); if (!p) throw new Recusa("Agora não dá."); receber(w, x, i, p); return; }
    if (a.tipo === "vira") { // o aparelho diz o número que recebeu; o que ele é de verdade só a sala sabe
      if (!Number.isInteger(v)) throw new Recusa("Escolha uma coisa."); let o      = null; for (const [c, d] of x.telas.get(i)?.ids ?? []) if (d.id === v) { const n = +c.slice(1); o = c[0] === "r" ? x.reais[n] : c[0] === "i" ? w.isc[n] : w.j[n]; } return tenta("vira", o);
    }
    if (a.tipo === "trava" || a.tipo === "pronto") { if (typeof v !== "boolean") throw new Recusa("Agora não dá."); return tenta(a.tipo, v); }
    if (a.tipo === "gira" || a.tipo === "olha") { if (v !== 1 && v !== -1) throw new Recusa("Agora não dá."); return tenta(a.tipo, v); }
    if (["isca", "provoca", "fareja", "assombra"].includes(a.tipo)) return tenta(a.tipo);
    if (a.tipo === "facil") { if (typeof v !== "boolean") throw new Recusa("Agora não dá."); j.fac = v || e.cfg.facil ? 1 : 0; return; }
    if (a.tipo === "seguir") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); return seguir(e, s); }
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); return acabar(e); }
    throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase !== "jogo") return; const w = e.w; let ate = Math.floor((agora - e.t0) / TIQUE);
    if (ate - w.tk > 40) { e.t0 += (ate - w.tk - 40) * TIQUE; ate = w.tk + 40; } // a sala dormiu: continua de onde parou
    while (w.tk < ate && w.fase !== ACABOU) { const x = vida(w); passo(w, x, s, pensar); fazerLote(w, vida(w)); }
    e.rodada = w.rod * 4 + w.fase; if (w.fase === ACABOU) acabar(e);
  },
  ritmo: (e) => (e.fase === "jogo" ? TIQUE : 0),
  vivoDe(e, quem, tudo) {
    if (e.fase !== "jogo") return null; const x      = vida(e.w), i = quemE(e, quem), id = i < 0 ? PALCO : quem; if (!x.lote) fazerLote(e.w, x);
    if (x.prontoK !== x.lote.k) { x.prontoK = x.lote.k; x.pronto = new Map(); }
    if (tudo && i < 0) { const t = x.telas.get(-1); if (t) t.refaz = true; return null; } // duas telas grandes recebem o mesmo recado: o próximo vai inteiro para todas
    if (x.pronto.has(id) && !tudo) return id === PALCO ? x.pronto.get(id) : null;
    const r = paraQuem(e.w, x, i, !!tudo); x.pronto.set(id, r); return r;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; acertarFora(e); },
  visaoDoJogador(e, id)       {
    const i = quemE(e, id); if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    const j = e.w.j[i]; return { titulo: e.fim .vencedores.includes(id) ? "Vitória!" : undefined, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, { t: "texto", v: `Você fez ${j.pts} ${j.pts === 1 ? "ponto" : "pontos"} e achou ${j.ach}.` }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", confete: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)          => (e.cfg.equipes ? TIMES.map((t, i) => ({ nome: t.nome, pontos: daEquipe(e, i), cor: t.cor })) : e.gente.map((g, i) => ({ nome: g.nome, pontos: e.w.j[i].pts, ...(g.id ? { jogador: g.id } : {}) }))),
  relogioCorre: (e) => e.fase === "jogo",
  espera: () => 1,
  faltam: (e) => (e.fase === "jogo" && e.w.fase === ESCONDER ? e.w.j.flatMap((j     ) => (j.id && !j.p && !j.ok ? [j.id] : [])) : e.fase === "jogo" ? null : []),
  continuar(e, _agora, s) { if (e.fase !== "jogo") return false; seguir(e, s); return true; },
  segredos: () => [], // o segredo daqui não é texto: é lugar. testes/vira-coisa.test.ts confere os recados
  bot(e, id, s) {
    const i = quemE(e, id); if (i < 0 || e.fase === "fim") return null; const w = e.w, x      = vida(w), j = w.j[i]; if (w.fase > PROCURAR) return null;
    const r      = pensar(w, x, i, s); if (!r) return null; if (r.a) { const [tipo, v] = r.a; if (tipo !== "vira") return { tipo, ...(v === undefined ? {} : { v }) }; const d = x.telas.get(i)?.ids.get("r" + x.reais.indexOf(v)); return d ? { tipo, v: d.id } : null; }
    return r.c ? { tipo: "e", v: empacota(j.seq + 1, Array(4).fill(r.c)) } : null;
  },
};
export const jogo = explicar(base, fazer);
