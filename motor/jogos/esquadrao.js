// 54. Esquadrão Massinha: tiro em primeira pessoa, em 3D, com bonecos de massinha. Cada um joga no próprio aparelho; a tela grande assiste.
// A partida mora em web/especiais/esquadrao/mundo.js (a mesma conta serve à sala e ao aparelho). Aqui ficam as escolhas, o voto do mapa e o que cada tela recebe.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=4ee0696329";
import { EQUIPES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=4ee0696329";
import { ARMAS } from "../../especiais/esquadrao/armas.js?v=4ee0696329";
import { COM_BOMBA, MAPAS } from "../../especiais/esquadrao/mapas.js?v=4ee0696329";
import { assumir, avisarSinal, comprar, corridaDe, criar, encerrar, encomendar, META, MODOS, passo, podeComprar, proximoVivo, receber, TIQUE, torcer, vida } from "../../especiais/esquadrao/mundo.js?v=4ee0696329";
import { desempacota, empacota, fazerLote, paraQuem, paraTv } from "../../especiais/esquadrao/rede.js?v=4ee0696329";
import { NIVEIS, pensar } from "../../especiais/esquadrao/robos.js?v=4ee0696329";

                                                                                                                                                                                                   // mapa: -1 sorteado, -2 votado; partidas e livre só valem na Bomba, dur nos outros
                                                                               
                                                                        
                                                                                                                                                                                                                                                                                 

export const TIMES = [EQUIPES[5], EQUIPES[2]]; // laranja e azul: as duas cores que mais gente distingue
const NOMES = ["Bomba", "Mata-mata em equipes", "Todos contra todos", "Corrida das armas", "Treino"], EMOJI = ["💣", "⚔️", "🌪️", "🏃", "🎯"];
const NOTAS = ["Uma equipe planta a bomba, a outra impede.", "Quem sai volta em 3 segundos. Vale o total da equipe.", "Cada um por si. Quem sai volta em 3 segundos.", "Cada eliminação dá outra arma. A última é a espátula.", "Alvos e robôs, sem pressa e sem fim de pente."];
const UMA_VIDA = ["", "Uma vida só. Vence a equipe que ficar de pé.", "Cada um por si, com uma vida só."];
const DURA = [[], ["3 minutos", "5 minutos", "8 minutos"], ["3 minutos", "5 minutos", "8 minutos"], ["8 armas", "15 armas", "15 armas, até 12 minutos"], ["3 minutos", "5 minutos", "8 minutos"]];
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const PADRAO           = { modo: 1, mapa: -1, partidas: 1, dur: 0, robos: 4, nivel: 1, fogo: false, livre: false, renasce: true };
const COMO                         = { estourou: "plantou e protegeu a bomba", desarmou: "desarmou a bomba", tempo: "defendeu até o fim" };
const roda =    (l              , v   )    => l[(l.indexOf(v) + 1) % l.length];
const semVolta = (c          ) => c.renasce === false && (c.modo === 1 || c.modo === 2); // a Bomba tem regra própria, e na corrida e no treino voltar faz parte
const emEquipe = (m        ) => m === 0 || m === 1;
const escolhas = (p         )           => { const q = { ...PADRAO, ...(p                     ) }; if (![1, 5, 7, 13].includes(q.partidas)) q.partidas = 1; return q; };

const preparo                    = {
  // o que veio guardado de antes da partida única trazia a Bomba em várias rodadas: volta para o jogo contínuo
  novo: (_n, _s, antes) => (antes && !("partidas" in antes) && (antes            ).modo === 0 ? escolhas({ ...(antes          ), modo: PADRAO.modo, dur: PADRAO.dur }) : escolhas(antes)),
  agir(p, a) {
    if (a.tipo === "modo") p.modo = (p.modo + 1) % 5;
    else if (a.tipo === "mapa") p.mapa = p.mapa >= COM_BOMBA - 1 ? -2 : p.mapa + 1;
    else if (a.tipo === "partidas") p.partidas = roda([1, 5, 7, 13]         , p.partidas);
    else if (a.tipo === "dur") p.dur = roda([0, 1, 2]         , p.dur);
    else if (a.tipo === "robos") p.robos = roda([0, 3, 4, 5, 6]         , p.robos);
    else if (a.tipo === "nivel") p.nivel = roda([0, 1, 2, 3]         , p.nivel);
    else if (a.tipo === "fogo") p.fogo = !p.fogo; else if (a.tipo === "livre") p.livre = !p.livre; else if (a.tipo === "renasce") p.renasce = !p.renasce; else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "modo", rotulo: `${EMOJI[p.modo]} ${NOMES[p.modo]}`, nota: semVolta(p) ? UMA_VIDA[p.modo] : NOTAS[p.modo] },
    ...(p.modo === 4 ? [] : [{ t: "botao"         , id: "mapa", rotulo: p.mapa === -1 ? "🎲 Mapa sorteado" : p.mapa === -2 ? "🗳️ Mapa por voto" : `${MAPAS[p.mapa].emoji} ${MAPAS[p.mapa].nome}`, nota: p.mapa === -1 ? "Um dos cinco, ao acaso." : p.mapa === -2 ? "Todos escolhem antes de começar." : MAPAS[p.mapa].diz + "." }]),
    p.modo === 0 ? { t: "botao", id: "partidas", rotulo: p.partidas === 1 ? "🏁 Partida única" : `🏆 Campeonato: melhor de ${p.partidas}`, nota: p.partidas === 1 ? "Quem sai volta logo. Dá para comprar uma arma boa." : "Quem sai espera a próxima. Na metade, trocam de lado." }
    : { t: "botao", id: "dur", rotulo: `⏱️ ${DURA[p.modo][p.dur]}`, nota: p.modo === 3 ? "Vence quem passar por todas." : p.modo === 4 ? "Sem tempo, o anfitrião acaba quando quiser." : semVolta(p) ? "Costuma acabar antes, quando sobra um lado." : `Sem tempo, vale até ${(p.modo === 1 ? META.mata : META.todos)[p.dur]} eliminações.` },
    ...(p.modo === 1 || p.modo === 2 ? [{ t: "botao"         , id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce ? "Quem sai volta em 3 segundos." : "Mata-mata: quem sair não volta. Vence quem ficar de pé." }] : []),
    { t: "botao", id: "robos", rotulo: p.robos ? `🤖 Robôs até ${p.robos} contra ${p.robos}` : "🤖 Sem robôs", nota: p.robos ? "Completam quem faltar." : "Só gente. Sozinho, sempre tem robô." },
    { t: "botao", id: "nivel", rotulo: `🧠 Robôs: ${NIVEIS[p.nivel].nome}`, nota: ["Demoram e erram muito.", "Erram um pouco.", "Miram bem.", "Para quem já joga há tempo."][p.nivel] },
    { t: "botao", id: "fogo", rotulo: p.fogo ? "🔥 Fogo amigo ligado" : "🤝 Sem fogo amigo", nota: p.fogo ? "Cuidado: acerta os companheiros." : "O tiro passa pelos companheiros." },
    ...(p.modo === 0 && p.partidas > 1 ? [{ t: "botao"         , id: "livre", rotulo: p.livre ? "💰 Dinheiro livre" : "🪙 Dinheiro contado", nota: p.livre ? "Todos compram o que quiserem." : "Vencer e eliminar rende mais." }] : []),
  ] }),
  papeis: () => [],
};

function comecar(e        , s         , agora        ) {
  if (e.cfg.modo === 4) e.mapa = COM_BOMBA; else if (e.cfg.mapa >= 0) e.mapa = e.cfg.mapa;
  else { const v = Object.values(e.votos), n = Array.from({ length: COM_BOMBA }, (_, k) => v.filter((x) => x === k).length), topo = Math.max(...n); e.mapa = s.um([...n.keys()].filter((k) => n[k] === topo)); }
  e.w = criar({ mapa: e.mapa, modo: MODOS[e.cfg.modo], renasce: !semVolta(e.cfg), dur: e.cfg.dur, max: e.cfg.partidas, nivel: e.cfg.nivel, fogo: e.cfg.fogo, livre: e.cfg.livre && e.cfg.partidas > 1, semTempo: e.semTempo, gente: e.gente }, s);
  e.fase = "jogo"; e.t0 = agora; e.prazo = 0; acertarFora(e);
}
const acertarFora = (e        ) => { if (e.w) vida(e.w).fora = new Set(e.gente.flatMap((g, i) => (g.id && e.fora.includes(g.id) ? [i] : []))); };

/** Mata-mata: quem ficou de pé vem antes; entre os que saíram, quem durou mais. Robô é companhia: com duas pessoas ou mais, vence a melhor delas. */
function fimSemVolta(e        , gente          )                     {
  const w = e.w, f = w.fim, j = w.j, vivos = [0, 1].map((t) => j.filter((q     ) => q.vivo && q.time === t).length);
  if (emEquipe(e.cfg.modo)) {
    if (f.time < 0) return [[], "Empate! As duas equipes terminaram iguais."]; const o = 1 - f.time;
    return [gente.filter((i) => j[i].time === f.time).map((i) => e.gente[i].id ), `${TIMES[f.time].nome} venceu: ${!vivos[f.time] ? "durou mais" : !vivos[o] ? "a outra equipe saiu inteira" : vivos[0] !== vivos[1] ? `${vivos[f.time]} de pé contra ${vivos[o]}` : w.pl[0] !== w.pl[1] ? `${w.pl[f.time]} eliminações a ${w.pl[o]}` : "durou mais"}!`];
  }
  const v = (gente.length > 1 ? gente : f.ordem)[0], nome = e.gente[v].nome, id = e.gente[v].id;
  return [id ? [id] : [], (j[v].saiu ? `${nome} durou mais e venceu!` : j.filter((q     ) => q.vivo).length === 1 ? `${nome} ficou de pé até o fim e venceu!` : `${nome} ficou de pé e venceu com ${j[v].k} ${j[v].k === 1 ? "eliminação" : "eliminações"}!`) + (id ? "" : ` Você ficou em ${f.ordem.indexOf(gente[0]) + 1}º lugar.`)];
}
const saiuCom = (w     , i        ) => { const s = Math.max(0, Math.floor(((w.j[i].saiu - w.ini) * TIQUE) / 1000)); return `saiu com ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

function acabar(e        ) {
  encerrar(e.w); const w = e.w, f = w.fim, j = w.j, nome = (i        ) => e.gente[i].nome, onde = MAPAS[e.mapa].nome, destaques           = [], gente = f.ordem.filter((i        ) => e.gente[i].id)            ;
  const topo = (k        ) => { const m = Math.max(...j.map((q     ) => q[k])); return m > 0 ? { m, q: lista(j.flatMap((q     , i        ) => (q[k] === m ? [nome(i)] : [])).slice(0, 3)) } : null; };
  const k = topo("k"), a = topo("a"); if (k) destaques.push(`🎯 Mais eliminações: ${k.q}, ${k.m}`); if (a) destaques.push(`🤝 Mais ajudas: ${a.q}, ${a.m}`);
  let vencedores          , texto        ;
  if (semVolta(e.cfg)) [vencedores, texto] = fimSemVolta(e, gente);
  else if (emEquipe(e.cfg.modo)) {
    vencedores = f.time < 0 ? [] : gente.filter((i) => j[i].time === f.time).map((i) => e.gente[i].id );
    texto = f.time < 0 ? `Empate em ${w.pl[0]} a ${w.pl[1]}!` : `${TIMES[f.time].nome} venceu por ${w.pl[f.time]} a ${w.pl[1 - f.time]}!`;
    if (e.cfg.modo === 0 && e.cfg.partidas === 1) texto = f.time < 0 ? "O jogo parou antes do fim." : `${TIMES[f.time].nome} venceu: ${COMO[w.motivo] ?? "levou a melhor"}!`;
  } else if (e.cfg.modo === 4) { vencedores = gente.map((i) => e.gente[i].id ); texto = `Treino feito! ${lista(gente.slice(0, 4).map((i) => `${nome(i)} acertou ${j[i].k}`))}.`; }
  else { // robô é companhia: com duas pessoas ou mais, vence a melhor delas
    const v = (gente.length > 1 ? gente : f.ordem)[0]; vencedores = e.gente[v].id ? [e.gente[v].id ] : [];
    texto = e.cfg.modo === 3 ? `${nome(v)} ${j[v].sub >= corridaDe(w).length ? "passou por todas as armas e venceu" : "foi mais longe na corrida"}!` : `${nome(v)} venceu com ${j[v].k} eliminações!`;
    if (!vencedores.length) texto += ` Você fez ${j[gente[0]].k}.`;
  }
  e.fim = { texto: texto + ` (${onde})`, vencedores, destaques }; e.fase = "fim"; e.prazo = 0;
}

const quemE = (e        , id        ) => e.gente.findIndex((g) => g.id === id);
const dados = (e        , i        ) => ({
  fase: e.fase, eu: i, modo: e.cfg.modo, mapa: e.mapa, dur: e.cfg.dur, partidas: e.cfg.partidas, gente: e.gente, times: emEquipe(e.cfg.modo) ? TIMES : null, chefe: i >= 0 && e.gente[i].id === e.chefe, fogo: e.cfg.fogo, livre: e.cfg.livre && e.cfg.partidas > 1 || e.cfg.modo !== 0, semTempo: e.semTempo, mata: semVolta(e.cfg),
  ...(e.fase === "voto" ? { votos: Array.from({ length: COM_BOMBA }, (_, k) => Object.entries(e.votos).filter(([, v]) => v === k).map(([id]) => id)), prazo: e.prazo } : {}),
});
const especial = (e        , i        ) => ({ t: "especial"         , nome: "esquadrao", dados: dados(e, i) });
const tabela = (e        ) => ({ t: "lista"         , itens: (e.w.fim.ordem            ).map((i) => { const j = e.w.j[i], g = e.gente[i]; return { texto: g.nome + (g.id ? "" : " 🤖"), extra: semVolta(e.cfg) && j.saiu ? saiuCom(e.w, i) : e.cfg.modo === 3 ? `arma ${Math.min(j.sub + 1, corridaDe(e.w).length)}` : `🎯 ${j.k}`, ...(emEquipe(e.cfg.modo) ? { cor: TIMES[g.time].cor } : g.id ? { jogador: g.id } : {}) }; }) });

function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: semVolta(e.cfg) ? "Veja quem ficou de pé." : id ? "Veja como você foi." : "Veja como terminou.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (e.fase === "voto") return { agora: id ? "Escolha o mapa." : "Escolham o mapa no celular.", porque: "O mais votado ganha. No empate, sorteio." };
  if (semVolta(e.cfg) && id) return { agora: emEquipe(e.cfg.modo) ? "Elimine a outra equipe." : "Fique de pé até o fim.", porque: "Uma vida só: quem sair não volta. Longe da briga, a vida se recupera." };
  if (!id) return { agora: "Sigam a partida por aqui.", porque: "A imagem chega 6 segundos atrasada, para não entregar ninguém." };
  return { agora: NOTAS[e.cfg.modo] };
}

const base                 = {
  numero: 54,
  preparo,
  times: (_n, op) => (emEquipe((op.preparo                        )?.modo ?? PADRAO.modo) ? TIMES : null),
  timeDe: (e, id) => { const i = quemE(e, id); return i >= 0 && emEquipe(e.cfg.modo) ? e.gente[i].time : null; },
  iniciar(js, op, s, agora) {
    const cfg = escolhas(op.preparo), eq = emEquipe(cfg.modo), t = eq ? repartir(js, 2, s) : null;
    const gente          = js.map((j, i) => ({ id: j.id, nome: j.nome, boneco: j.boneco, time: t ? timeEm(t, j.id)  : cfg.modo === 4 ? 0 : i }));
    const nomes = s.embaralhar(ROBOS).filter((n) => js.every((j) => j.nome.toLowerCase() !== n.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    const poe = (time        ) => gente.push({ id: null, nome: nomes.pop() , boneco: livres.pop() ?? s.int(0, 15), time });
    if (cfg.modo === 4) for (let i = 0; i < Math.min(8, 14 - js.length); i++) poe(1);
    else if (t) { const cheio = cfg.robos || (js.length === 1 ? 3 : 0); for (const q of [0, 1]) for (let n = t[q].length; n < Math.max(cheio, 1); n++) poe(q); }
    else { const cheio = cfg.robos * 2 || (js.length === 1 ? 6 : 0); while (gente.length < cheio) poe(gente.length); }
    const e         = { js, gente, cfg, semTempo: !!op.semTempo, fase: "voto", prazo: agora + seg(20), t0: agora, votos: {}, mapa: 0, w: null, chefe: js[0].id, fora: [], sinais: {}, fim: null };
    if (cfg.mapa !== -2 || cfg.modo === 4) comecar(e, s, agora);
    return e;
  },
  agir(e, id, a, s, agora) {
    const i = quemE(e, id), v = a.v;
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (e.fase === "voto") {
      if (a.tipo === "e") return; // já apertando antes da hora
      if (a.tipo !== "voto" || !Number.isInteger(v) || (v          ) < 0 || (v          ) >= COM_BOMBA) throw new Recusa("Escolha um dos mapas.");
      e.votos[id] = v          ; if (e.js.every((j) => e.votos[j.id] !== undefined || e.fora.includes(j.id))) comecar(e, s, agora); return;
    }
    const w = e.w, x = vida(w), j = w.j[i];
    if (a.tipo === "e") { const p = desempacota(v); if (!p) throw new Recusa("Agora não dá."); receber(w, x, i, p); return; }
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); return acabar(e); }
    if (a.tipo === "facil") { j.facil = v === true ? 1 : 0; return; }
    if (a.tipo === "olha") { if (w.j[j.corpo].vivo) return; j.olha = proximoVivo(w, i, j.olha, v === -1 ? -1 : 1); return; }
    if (a.tipo === "assume") { const r = assumir(w, x, i); if (r) throw new Recusa(r); return; }
    if (a.tipo === "compra") {
      if (!Number.isInteger(v) || !((v          ) in ARMAS || [30, 31, 32].includes(v          ))) throw new Recusa("Isso não está na loja.");
      const r = podeComprar(w, x, i) ? comprar(w, x, i, v          , s) : encomendar(w, i, v          ); if (r) throw new Recusa(r); return;
    }
    if (a.tipo === "torce") { // quem saiu torce para todos ouvirem; é sempre a mesma palavra, para não virar recado
      if (!semVolta(e.cfg) || !j.saiu) throw new Recusa("Agora não dá."); if (agora - (e.sinais[id] ?? -1e9) < 7500) return; e.sinais[id] = agora; torcer(x, i); return;
    }
    if (a.tipo === "sinal") {
      if (semVolta(e.cfg) && j.saiu) throw new Recusa("Você está fora. Agora é só torcer.");
      const q = Array.isArray(v) ? v : [v]; if (!Number.isInteger(q[0]) || q[0] < 0 || q[0] > 8 || (q.length !== 1 && (q.length !== 4 || !q.every((n) => Number.isInteger(n) && Math.abs(n) < 20_000)))) throw new Recusa("Agora não dá.");
      if (agora - (e.sinais[id] ?? 0) < 1200) return; e.sinais[id] = agora; avisarSinal(x, j.time, i, q); return;
    }
    throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "voto" && agora >= e.prazo) comecar(e, s, agora);
    if (e.fase !== "jogo") return;
    const w = e.w, x = vida(w); let ate = Math.floor((agora - e.t0) / TIQUE);
    if (ate - w.tk > 40) { e.t0 += (ate - w.tk - 40) * TIQUE; ate = w.tk + 40; } // a sala dormiu: continua de onde parou
    while (w.tk < ate && w.fase !== 3) { passo(w, x, s); fazerLote(w, x); }
    if (w.fase === 3) acabar(e);
  },
  ritmo: (e) => (e.fase === "jogo" ? TIQUE : 0),
  vivoDe(e, quem, tudo) {
    if (e.fase !== "jogo") return null; const x = vida(e.w), i = quemE(e, quem), id = i < 0 ? PALCO : quem, faz = (t         ) => (i < 0 ? paraTv(e.w, x, t) : paraQuem(e.w, x, i, t));
    if (tudo) { fazerLote(e.w, x); return faz(true); }
    if (!x.lote) return null; if (x.prontoK !== x.lote.k) { x.prontoK = x.lote.k; x.pronto = new Map(); }
    if (x.pronto.has(id)) return id === PALCO ? x.pronto.get(id) : null; // duas telas grandes recebem o mesmo recado
    const v2 = faz(false); x.pronto.set(id, v2); return v2;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; acertarFora(e); },
  visaoDoJogador(e, id)       {
    const i = quemE(e, id); if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    const j = e.w.j[i]; return { titulo: e.fim .vencedores.includes(id) ? "Vitória!" : undefined, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, { t: "texto", v: `Você: ${j.k} eliminações, ${j.a} ajudas, ${semVolta(e.cfg) ? (j.saiu ? saiuCom(e.w, i) : "de pé até o fim") : `saiu ${j.m} vezes`}.` }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", confete: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar(e)                      {
    if (!e.w) return undefined; if (e.cfg.modo === 0 && e.cfg.partidas === 1) return undefined; if (emEquipe(e.cfg.modo)) return TIMES.map((t, i) => ({ nome: t.nome, pontos: semVolta(e.cfg) ? e.w.j.filter((j     ) => j.vivo && j.time === i).length : e.w.pl[i], cor: t.cor }));
    return e.gente.flatMap((g, i) => (e.cfg.modo === 4 && !g.id ? [] : [{ nome: g.nome, pontos: e.cfg.modo === 3 ? e.w.j[i].sub : e.w.j[i].k, ...(g.id ? { jogador: g.id } : {}) }]));
  },
  relogioCorre: (e) => e.fase === "jogo",
  espera: (e) => (e.fase === "voto" ? e.prazo : 1),
  faltam: (e) => (e.fase === "voto" ? e.js.filter((j) => e.votos[j.id] === undefined).map((j) => j.id) : e.fase === "jogo" ? null : []),
  continuar(e) { if (e.fase !== "jogo") return false; acabar(e); return true; },
  segredos: () => [],
  bot(e, id, s) {
    const i = quemE(e, id); if (i < 0 || e.fase === "fim") return null; if (e.fase === "voto") return { tipo: "voto", v: s.int(0, COM_BOMBA - 1) };
    const w = e.w, x = vida(w), j = w.j[i]; if (j.saiu) return s.real() < 0.05 ? { tipo: "torce" } : null; if (!j.vivo) return s.real() < 0.3 ? { tipo: "olha", v: 1 } : null;
    const c = pensar(w, x, i, s); return { tipo: "e", v: empacota(j.seq + 1, w.tk / 2, Array(8).fill(c)) };
  },
};
export const jogo = explicar(base, fazer);
