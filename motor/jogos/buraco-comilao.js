// 53. Buraco Comilão: você é um buraco. Coma o que couber, cresça e engula o prédio, o navio, a pirâmide e quem for menor.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/buraco/motor.js): a sala manda só as viradas, e o mapa nasce de uma semente em cada aparelho.
import { PALCO, Recusa,                                                                                          } from "./contrato.js?v=4dcc2e86f7";
import { DOIS_TIMES, explicar, lerEscolha, lista, quemFalta, repartir, seg, timeEm } from "./util.js?v=4dcc2e86f7";
import { menteNova, pensar,            } from "./conteudo/buraco-robo.js?v=4dcc2e86f7";
import { BIOMAS, doId } from "../../especiais/buraco/biomas.js?v=4dcc2e86f7";
import { andar, criar, daFoto, DIRS, GRADE, limpo, nivelDe, PARADO, PASSO, resumo, tirarFoto } from "../../especiais/buraco/motor.js?v=4dcc2e86f7";

                                                                                                                                                                                                                                                                          
                                                                 
                                                                                                                                                                
                                                                                         
               
                                                                                                                                                                                                                 
                                                                                                                                               
                                                                                                                                                                                                                                                         
                                                                                                                                                                                                                                                        
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const MESA = 6, ATRASO = [2, 8], ADIANTE = 3, FOTO = 160, PARADA = 30, NUNCA = 1e9, RESPIRO = 30; // com pouca gente, robôs completam até 6; o resto é em passos

const PADRAO           = { cenario: "sorteado", bioma: "ny", muda: false, rodadas: 1, minutos: 2, modo: "todos", meta: 85, facil: false, bonus: true, robos: true, renasce: true };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
/** Onde ninguém engole ninguém, ou os pontos vão somando no campeonato, não há mata-mata. */
const podeMata = (p          ) => !p.facil && p.modo !== "juntos" && p.rodadas === 1;
const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    switch (a.tipo) {
      case "cenario": p.cenario = roda(["sorteado", "escolhido", "votado"]         , p.cenario); break;
      case "bioma": p.bioma = lerEscolha(a, BIOMAS.map((b) => b.id)); break;
      case "rodadas": p.rodadas = roda([1, 3, 5]         , p.rodadas); break;
      case "minutos": p.minutos = roda([2, 3, 5]         , p.minutos); break;
      case "modo": p.modo = roda(["todos", "equipes", "juntos"]         , p.modo); break;
      case "meta": p.meta = roda([70, 85, 95]         , p.meta); break;
      case "muda": case "facil": case "bonus": case "robos": case "renasce": p[a.tipo] = !p[a.tipo]; break;
      default: throw new Recusa("Escolha uma das opções.");
    }
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "cenario", rotulo: { sorteado: "🎲 Cenário sorteado", escolhido: "🗺️ Eu escolho o cenário", votado: "🗳️ Cenário por votação" }[p.cenario], nota: { sorteado: `Um dos ${BIOMAS.length}, sem repetir.`, escolhido: "Toque num da lista.", votado: "Antes de cada rodada, todos votam entre 3." }[p.cenario] },
    ...(p.cenario === "escolhido" ? [{ t: "escolha"         , id: "bioma", colunas: 2         , marcada: p.bioma, opcoes: BIOMAS.map((b) => ({ v: b.id, rotulo: b.nome, emoji: b.emoji })) }] : []),
    { t: "botao", id: "muda", rotulo: p.muda ? "🔀 Muda durante o jogo" : "📍 Um cenário só", nota: p.muda ? "O lugar troca no meio e o buraco continua grande." : "O lugar é o mesmo até o fim." },
    { t: "botao", id: "modo", rotulo: { todos: "👤 Cada um por si", equipes: "👥 Duas equipes", juntos: "🤝 Todos juntos" }[p.modo], nota: { todos: "Vence quem comer mais.", equipes: "Os pontos são da equipe.", juntos: `Limpem ${p.meta}% do mapa. Ninguém engole ninguém.` }[p.modo] },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil" : "🏃 Normal", nota: p.facil ? "Devagar. Ninguém engole ninguém." : "Buraco maior engole o menor." },
    ...(podeMata(p) ? [{ t: "botao"         , id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce ? "Quem é engolido volta logo, um pouco menor." : "Mata-mata: quem é engolido sai. Vence quem ficar de pé." }] : []),
    { t: "botao", id: "rodadas", rotulo: p.rodadas === 1 ? "🏁 Partida única" : `🏆 Campeonato: ${p.rodadas} partidas`, nota: p.rodadas === 1 ? "Uma partida e pronto." : "Os pontos vão somando." },
    { t: "botao", id: "minutos", rotulo: `⏱️ ${p.minutos} minutos`, nota: "No jogo com tempo." },
    { t: "botao", id: "meta", rotulo: `🧹 Limpar ${p.meta}%`, nota: "Vale em Todos juntos e no jogo sem tempo." },
    { t: "botao", id: "bonus", rotulo: p.bonus ? "⚡ Com bônus" : "Sem bônus", nota: p.bonus ? "Raio, ímã e fermento no mapa." : "Só comer e crescer." },
    { t: "botao", id: "robos", rotulo: p.robos ? "🤖 Com robôs" : "Sem robôs", nota: p.robos ? "Completam até 6. Sozinho, sempre tem." : "Só gente. Sozinho, sempre tem." },
  ] }),
  papeis: () => [],
};

// ---------- o mapa vivo: fica fora do estado, e se refaz da foto mais as viradas (o estado continua JSON puro e pequeno) ----------
                                                                        
const vivas = new WeakMap              ();
export function viva(e        )       {
  let x = vivas.get(e);
  if (x && x.v.passo === e.passo && x.v.semente === e.cfg.semente) return x;
  const v = daFoto(e.cfg, e.foto);
  while (v.passo < e.passo) andar(v, daVez(e.feitas, v.passo + 1));
  vivas.set(e, x = { v, mentes: e.gente.map(menteNova), tarde: [], folga: 0 });
  return x;
}
const daVez = (t          , passo        ) => { const r                     = []; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) r.push([t[i + 1], t[i + 2]]); return r; };
/** Marca uma virada para um passo que ainda não aconteceu. Os aparelhos ficam sabendo antes de a sala chegar lá. */
function marcar(e        , i        , d        , passo        ) {
  const p = Math.max(passo, e.passo + 1, e.vez[i]); e.vez[i] = p;
  e.fila.push(p, i, d); e.sai.push(p, i, d);
}

/** Em roda, longe uns dos outros. Em equipe, cada uma de um lado do mapa. */
function lugares(e        , meia        , s         )                     {
  const k = e.lados.length, r                     = Array(k), c = (x        ) => Math.round(x * 64) / 64;
  if (e.esc.modo === "equipes") for (const t of [0, 1]) { const meus = e.lados.flatMap((l, i) => (l === t ? [i] : [])); meus.forEach((i, q) => { r[i] = [c((t ? 1 : -1) * meia * (q % 2 ? 0.55 : 0.8)), c(((q + 1) / (meus.length + 1) - 0.5) * 1.8 * meia)]; }); }
  else { const fora = k > 8 ? Math.ceil(k * 0.66) : k, gira = s.real() * 6.28; s.embaralhar(e.lados.map((_, i) => i)).forEach((i, q) => { const a = q < fora ? gira + (q / fora) * 6.2832 : gira + 0.4 + ((q - fora) / (k - fora)) * 6.2832, d = meia * (q < fora ? 0.76 : 0.34); r[i] = [c(Math.cos(a) * d), c(Math.sin(a) * d)]; }); }
  return r;
}
const tresDe = (e        , s         ) => { const livres = BIOMAS.map((_, i) => i).filter((i) => !e.usados.includes(i)); return s.varios(livres.length >= 3 ? livres : BIOMAS.map((_, i) => i), 3); };
const nomeDe = (b        ) => `${BIOMAS[b].emoji} ${BIOMAS[b].nome}`;
const juntos = (e        ) => e.esc.modo === "juntos";
/** Quem fica com o lugar mais votado; no empate, sorteio. */
function apurar(e        , s         ) { const t = e.opcoes.map((b) => Object.values(e.votos).filter((v) => v === BIOMAS[b].id).length), topo = Math.max(...t); return s.um(e.opcoes.filter((_, i) => t[i] === topo)); }

/** Depois do placar da rodada (ou logo no começo): o próximo cenário já fica decidido, para todos verem o nome antes. */
function escolher(e        , s         ) {
  if (e.esc.cenario === "votado") { e.opcoes = tresDe(e, s); e.votos = {}; return; }
  e.proximo = e.esc.cenario === "escolhido" ? doId(e.esc.bioma) : tresDe(e, s)[0];
}
function largar(e        , s         , agora        ) {
  if (e.esc.cenario === "votado") e.proximo = apurar(e, s);
  const c = e.esc, k = e.gente.length, passos = (c.minutos * 60_000) / PASSO, semente = () => s.int(1, 2 ** 31 - 1), mapas = [e.proximo, semente(), 0];
  e.usados.push(e.proximo);
  // Troca de cenário: a cada minuto, mais ou menos. Sem troca, um mapa quase vazio enche de novo com outra planta, para o tempo render até o fim.
  const trocas = c.muda ? c.minutos : juntos(e) || e.semTempo ? 0 : 2;
  for (let i = 1; i <= trocas; i++) { const b = c.muda ? tresDe(e, s)[0] : e.proximo; if (c.muda) e.usados.push(b); mapas.push(b, semente(), c.muda && !e.semTempo ? Math.round((passos * i) / (trocas + 1)) : NUNCA); }
  const renasce = c.renasce || !podeMata(c), meia = Math.round(Math.max(58, Math.min(130, (juntos(e) ? 66 * Math.sqrt(c.minutos / 2) : renasce ? 85 : 60) * Math.sqrt(k / 6)))); // no mata-mata o mapa é menor: os buracos se encontram
  const cfg      = { meia, lados: e.lados, manso: c.facil || juntos(e), facil: c.facil, bonus: c.bonus, cedo: trocas ? (c.muda ? 70 : 90) : 0, mapas, semente: s.int(1, 2 ** 31 - 1), renasce };
  const v = criar({ ...cfg, lugares: lugares(e, meia, s) });
  Object.assign(e, { cfg, fase: "contagem", prazo: agora + seg(5), t0: agora + seg(5), passo: 0, dura: e.semTempo ? 0 : passos, foto: tirarFoto(v), feitas: [], fila: [], sai: [], mandado: 0, conferido: 0, vez: e.gente.map(() => 0), pontos: e.gente.map(() => 0), pct: 0 });
  vivas.delete(e);
}
const doLado = (e        , l        ) => e.soma.reduce((q, p, i) => q + (e.lados[i] === l ? p + e.pontos[i] : 0), 0);
const total = (e        , i        ) => e.soma[i] + e.pontos[i];
/** Quanto do que havia já foi comido. Com troca de cenário no meio, vale o de agora. */
const meta = (e        ) => ((juntos(e) || e.semTempo) && !(e.esc.muda && !juntos(e)) ? e.esc.meta : 0);

const mata = (e        ) => e.cfg.renasce === false;
const saidas = (e        )           => e.saiu ?? viva(e).v.p.map((q     ) => q.saiu);
const membros = (e        , l        ) => (e.esc.modo === "equipes" ? e.lados.flatMap((x, i) => (x === l ? [i] : [])) : [l]);
const dePe = (e        , l        ) => { if (!mata(e)) return true; const s = saidas(e); return membros(e, l).some((i) => !s[i]); };
/** No mata-mata, quem está de pé fica na frente de quem saiu; entre os que saíram, vale quem durou mais. `l`: a pessoa ou a equipe. */
const nota = (e        , l        )         => { const pontos = e.esc.modo === "equipes" ? doLado(e, l) : total(e, l); if (!mata(e)) return pontos; const s = saidas(e); return dePe(e, l) ? 1e7 + pontos : Math.max(...membros(e, l).map((i) => s[i])); };
/** Sobrou um lado só, ou já não há gente de verdade jogando. Espera um instante para todos verem o último engolido. */
function decidido(e        , x      ) {
  if (!mata(e)) return false;
  const p = x.v.p, ultimo = Math.max(...p.map((q     ) => q.saiu)); if (!ultimo || e.passo - ultimo < RESPIRO) return false;
  return new Set(e.lados.filter((_, i) => p[i].vivo)).size < 2 || !e.gente.some((g, i) => g.id && p[i].vivo);
}
const relogio = (passos        ) => { const t = Math.floor((passos * PASSO) / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };

function acabarRodada(e        , s         , agora        ) {
  const { v } = viva(e);
  e.pontos = v.p.map((q     ) => q.pontos); e.pct = Math.floor(limpo(v)); e.limpas.push(e.pct); // a troca de cenário zera a limpeza: em Todos juntos quem conta é o último
  for (const [i, f] of e.fez.entries()) { f.comeu += v.p[i].comeu; f.engoliu += v.p[i].engoliu; f.massa = Math.max(f.massa, v.p[i].massa); }
  if (mata(e)) e.saiu = v.p.map((q     ) => q.saiu);
  e.soma = e.soma.map((p, i) => p + e.pontos[i]); e.foto = ""; e.feitas = []; e.fila = []; e.sai = []; e.pontos = e.gente.map(() => 0);
  if (e.rodada >= e.esc.rodadas) return acabar(e);
  e.fase = e.esc.cenario === "votado" ? "voto" : "intervalo"; e.prazo = agora + seg(e.fase === "voto" ? 15 : 10); escolher(e, s); e.rodada++;
}
function acabar(e        ) {
  const ordem = e.soma.map((_, i) => i).sort((a, b) => nota(e, b) - nota(e, a) || a - b), destaques           = [];
  const topo = (k                               ) => { const m = Math.max(...e.fez.map((f) => f[k])); return { m, quem: lista(e.gente.filter((_, i) => e.fez[i][k] === m).slice(0, 3).map((g) => g.nome)) }; };
  const maior = topo("massa"), comeu = topo("comeu"), engoliu = topo("engoliu");
  if (maior.m > 0) destaques.push(`🕳️ Maior buraco: ${maior.quem}, tamanho ${nivelDe(maior.m) + 1}`);
  if (comeu.m > 0) destaques.push(`🍽️ Mais coisas comidas: ${comeu.quem}, ${comeu.m}`);
  if (engoliu.m > 0) destaques.push(`😮 Mais buracos engolidos: ${engoliu.quem}, ${engoliu.m}`);
  let vencedores          , texto        ;
  if (juntos(e)) {
    const boas = e.limpas.filter((p) => p >= e.esc.meta).length, n = e.limpas.length, venceu = boas * 2 > n;
    vencedores = venceu ? e.js.map((j) => j.id) : [];
    texto = n > 1 ? `Vocês limparam o mapa em ${boas} de ${n} partidas. ${venceu ? "A turma venceu!" : "Na próxima vai!"}` : venceu ? `A turma venceu: ${e.limpas[0]}% do mapa limpo!` : `Vocês limparam ${e.limpas[0]}% do mapa. Faltou chegar a ${e.esc.meta}%.`;
  } else if (e.esc.modo === "equipes") {
    const [a, b] = [doLado(e, 0), doLado(e, 1)], g = nota(e, 0) > nota(e, 1) ? 0 : 1, empate = nota(e, 0) === nota(e, 1);
    vencedores = empate ? [] : e.gente.filter((q, i) => q.id && e.lados[i] === g).map((q) => q.id );
    texto = empate ? "Empate! As duas equipes comeram o mesmo tanto." : !dePe(e, 1 - g) ? `${DOIS_TIMES[g].nome} venceu: a outra equipe foi toda engolida!` : `${DOIS_TIMES[g].nome} venceu: ${Math.max(a, b)} pontos contra ${Math.min(a, b)}!`;
  } else {
    // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
    const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, melhor = e.soma[contra[0]], quais = melhor || mata(e) ? contra.filter((i) => nota(e, i) === nota(e, contra[0])) : [], varios = quais.length > 1;
    vencedores = quais.flatMap((i) => e.gente[i].id ?? []);
    texto = !quais.length ? "Ninguém comeu nada desta vez." : `${lista(quais.map((i) => e.gente[i].nome))} ${quais.length > 1 ? "comeram" : "comeu"} ${melhor} pontos e ${quais.length > 1 ? "empataram na frente" : "venceu"}!`;
    if (mata(e) && dePe(e, contra[0]) && ordem.filter((i) => dePe(e, i)).length === 1) texto = `${e.gente[contra[0]].nome} ficou de pé até o fim e venceu!`;
    else if (!dePe(e, contra[0])) texto = `${lista(quais.map((i) => e.gente[i].nome))} ${varios ? "duraram mais e empataram na frente" : "durou mais e venceu"}!`;
    if (!vencedores.length && !dePe(e, pessoas[0])) texto += ` Você ficou em ${ordem.indexOf(pessoas[0]) + 1}º lugar.`;
    else if (quais.length && !vencedores.length) texto += ` Você fez ${e.soma[pessoas[0]]}.`;
  }
  e.fim = { ordem, destaques, texto, vencedores }; e.fase = "fim";
}

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { v } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 4 === 0 && (!g.id || e.fora.includes(g.id))) { // robô, ou alguém que caiu: o buraco dele não fica parado no meio do mapa
    const d = pensar(v, i, x.mentes[i], s, (e.esc.facil ? 0 : 0.15) + ((i * 7) % 10) * (e.esc.facil ? 0.03 : 0.045), e.esc.facil ? 0.72 + (i % 3) * 0.08 : 0.4 + (i % 4) * 0.13);
    if (d !== null) marcar(e, i, d, p + ADIANTE);
  }
  const vs = daVez(e.fila, p), resta           = [];
  for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]);
  e.fila = resta;
  andar(v, vs); e.passo = p;
  if (p % 20 === 0) { e.pontos = v.p.map((q     ) => q.pontos); e.pct = Math.floor(limpo(v)); }
  if (p % FOTO === 0) { e.foto = tirarFoto(v); e.feitas = []; }
  if (p % 200 === 0 && x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; // ninguém chegou tarde nos últimos segundos: responde mais depressa
  if (p % 200 === 0) x.folga = 0;
}

const especial = (e        , eu        )        => ({ t: "especial", nome: "buraco", dados: {
  fase: e.fase, eu, cfg: e.cfg, t0: e.t0, dura: e.dura, meta: meta(e), juntos: juntos(e), rodada: e.rodada, rodadas: e.esc.rodadas, soma: e.soma, gente: e.gente, times: e.esc.modo === "equipes" ? DOIS_TIMES : null, chefe: eu >= 0 && e.gente[eu].id === e.chefe,
} });
const tabela = (e        )        => ({ t: "lista", itens: e.esc.modo === "equipes" ? [0, 1].sort((a, b) => nota(e, b) - nota(e, a)).map((l) => ({ texto: DOIS_TIMES[l].nome, extra: dePe(e, l) ? String(doLado(e, l)) : "caiu", cor: DOIS_TIMES[l].cor }))
  : e.gente.map((_, i) => i).sort((a, b) => nota(e, b) - nota(e, a) || a - b).map((i) => ({ texto: e.gente[i].nome + (e.gente[i].id ? "" : " 🤖"), extra: dePe(e, i) ? String(total(e, i)) : `saiu com ${relogio(saidas(e)[i])}`, ...(e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });
const votacao = (e        , id               )        => (id ? { t: "escolha", id: "voto", colunas: 1, marcada: e.votos[id], opcoes: e.opcoes.map((b) => ({ v: BIOMAS[b].id, rotulo: BIOMAS[b].nome, emoji: BIOMAS[b].emoji })) }
  : { t: "lista", itens: e.opcoes.map((b) => { const n = Object.values(e.votos).filter((v) => v === BIOMAS[b].id).length; return { texto: nomeDe(b), extra: n === 1 ? "1 voto" : `${n} votos` }; }) });
const comoFoi = (e        ) => (juntos(e) ? `Vocês limparam ${e.limpas.at(-1)}% do mapa.` : `Fim da partida ${e.rodada - 1} de ${e.esc.rodadas}.`);

function fazer(e        , id               )                {
  const engole = !e.esc.facil && !juntos(e);
  if (e.fase === "fim") return { agora: id ? (mata(e) ? "Veja quem ficou de pé." : "Veja quem comeu mais.") : "Veja como a turma foi.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (e.fase === "voto") return id ? { agora: e.votos[id] ? "Voto feito. Ainda dá para trocar." : "Escolha onde vai ser.", porque: "O lugar mais votado ganha. Se empatar, é sorteio." } : { agora: "Votem no próximo cenário, no celular.", porque: "O lugar mais votado ganha. Se empatar, é sorteio." };
  if (e.fase === "intervalo") return { agora: `Já vem a partida ${e.rodada} de ${e.esc.rodadas}: ${nomeDe(e.proximo)}.`, porque: "Os pontos continuam somando." };
  if (!id) return { agora: "Sigam a partida por aqui.", porque: "Cada um joga olhando o próprio celular." };
  if (e.fase === "contagem") return { agora: "Ache o seu buraco: tem VOCÊ escrito.", porque: "Arraste o dedo na tela para andar." };
  if (mata(e)) return { agora: "Passe por baixo do que couber em você.", porque: "Mata-mata: quem é engolido sai. Fuja de quem for maior." };
  return { agora: "Passe por baixo do que couber em você.", porque: engole ? "Quanto maior, mais coisa cabe. Fuja de quem for maior." : "Quanto maior, mais coisa cabe." };
}

const base                 = {
  numero: 53,
  preparo,
  times: (_n, op) => ((op.preparo                        )?.modo === "equipes" ? DOIS_TIMES : null),
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return e.esc.modo === "equipes" && i >= 0 ? e.lados[i] : null; },
  iniciar(js, op, s, agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco }));
    const faltam = js.length === 1 || c.robos ? Math.max(0, MESA - js.length) : 0, nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: livres[i] });
    const times = c.modo === "equipes" ? repartir(js, 2, s) : null, lados = gente.map((g, i) => (times ? (g.id ? timeEm(times, g.id)  : -1) : c.modo === "juntos" ? 0 : i));
    if (times) lados.forEach((l, i) => { if (l < 0) lados[i] = lados.filter((q) => q === 0).length <= lados.filter((q) => q === 1).length ? 0 : 1; });
    const zero = () => gente.map(() => 0), e         = {
      js, gente, lados, esc: c, semTempo: !!op.semTempo, rodada: 1, soma: zero(), fez: gente.map(() => ({ comeu: 0, engoliu: 0, massa: 0 })), limpas: [], usados: [], fase: "voto", prazo: agora + seg(15), opcoes: [], votos: {}, proximo: 0,
      cfg: { meia: 0, lados, manso: false, facil: false, bonus: false, cedo: 0, mapas: [], semente: 0 }, t0: 0, passo: 0, dura: 0, foto: "", feitas: [], fila: [], sai: [], seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], vez: zero(), fora: [], chefe: js[0].id, pontos: zero(), pct: 0, fim: null,
    };
    escolher(e, s); if (c.cenario !== "votado") largar(e, s, agora);
    return e;
  },
  agir(e, id, a, s, agora) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (e.fase === "voto") { if (a.tipo !== "voto") throw new Recusa("Agora é hora de votar."); e.votos[id] = lerEscolha(a, e.opcoes.map((b) => BIOMAS[b].id)); if (e.js.every((j) => e.votos[j.id] || e.fora.includes(j.id))) largar(e, s, agora); return; }
    if (e.fase === "intervalo") throw new Recusa("Já vem a próxima partida.");
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return acabarRodada(e, s, agora); }
    const v = a.v            ;
    if (a.tipo !== "vira" || !Array.isArray(v) || v.length !== 2 || !Number.isInteger(v[0]) || !Number.isInteger(v[1]) || v[1] < 0 || v[1] > DIRS + (mata(e) ? GRADE * GRADE : 0)) throw new Recusa("Agora não dá.");
    if (e.fila.length > 3 * 8 * e.gente.length) return; // ninguém vira tantas vezes assim
    if (!!viva(e).v.p[i].saiu !== v[1] > DIRS) return; // quem saiu do mata-mata não anda mais: joga um bônus na casa v[1] - DIRS - 1
    // A virada vale no passo em que o dedo virou. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[0] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde;
    if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[1], Math.min(v[0], e.passo + ATRASO[1] + 10));
  },
  tempo(e, agora, s) {
    if ((e.fase === "voto" || e.fase === "intervalo") && agora >= e.prazo) return largar(e, s, agora);
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "corrida"; e.t0 = e.prazo; }
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu (recarregou, tela apagada): continua de onde parou, sem correr atrás
    const x = viva(e), m = meta(e);
    while (e.passo < ate) {
      umPasso(e, x, s);
      if ((e.dura && e.passo >= e.dura) || limpo(x.v) >= (m || 100) || decidido(e, x)) return acabarRodada(e, s, agora);
    }
  },
  ritmo: (e) => (e.fase === "corrida" ? PASSO : 0),
  vivo(e, tudo) {
    if (e.fase !== "corrida" && e.fase !== "contagem") return null;
    if (tudo) return { s: e.seq, p: e.passo, f: e.foto, e: [...e.feitas, ...e.fila] };
    if (e.fase !== "corrida" || (!e.sai.length && e.passo - e.mandado < 2)) return null;
    const v                          = { s: ++e.seq, p: e.passo };
    if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo)); // o passo vai como distância: número curto
    if (e.passo - e.conferido >= 100) { e.conferido = e.passo; v.h = resumo(viva(e).v); }
    e.sai = []; e.mandado = e.passo;
    return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id);
    if (e.fase === "contagem" || e.fase === "corrida") return { blocos: [especial(e, i)], semMesa: true };
    if (e.fase === "voto") return { titulo: e.rodada > 1 ? comoFoi(e) : "Onde vai ser?", prazo: e.prazo, blocos: [votacao(e, id), ...(e.rodada > 1 && !juntos(e) ? [tabela(e)] : [])], semMesa: true };
    if (e.fase === "intervalo") return { titulo: comoFoi(e), prazo: e.prazo, blocos: [{ t: "texto", v: `Agora: ${nomeDe(e.proximo)}`, tom: "grande" }, tabela(e)], semMesa: true };
    const lugar = e.fim .ordem.indexOf(i) + 1;
    return { titulo: e.esc.modo === "todos" ? `Você ficou em ${lugar}º lugar` : undefined, semMesa: true, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "contagem" || e.fase === "corrida") return { blocos: [especial(e, -1)] };
    if (e.fase === "voto") return { titulo: "Onde vai ser?", prazo: e.prazo, blocos: [...(e.rodada > 1 ? [{ t: "texto"         , v: comoFoi(e) }] : []), votacao(e, null), quemFalta(e.js, (id) => !!e.votos[id])] };
    if (e.fase === "intervalo") return { titulo: comoFoi(e), prazo: e.prazo, som: "aplauso:" + e.rodada, blocos: [{ t: "texto", v: `Agora: ${nomeDe(e.proximo)}`, tom: "grande" }, tabela(e)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)          => (e.esc.modo === "equipes" ? DOIS_TIMES.map((t, i) => ({ nome: t.nome, pontos: doLado(e, i), cor: t.cor })) : e.gente.map((g, i) => ({ nome: g.nome, pontos: total(e, i), ...(g.id ? { jogador: g.id } : {}) }))),
  relogioCorre: (e) => e.fase === "contagem" || e.fase === "corrida",
  espera: (e) => (e.fase === "corrida" ? 1 : e.fase === "fim" ? null : e.prazo),
  faltam: (e) => (e.fase === "corrida" ? null : e.fase === "voto" ? e.js.filter((j) => !e.votos[j.id]).map((j) => j.id) : []), // a corrida está andando: o "Continuar" pergunta antes de acabar com ela
  continuar(e, agora, s) { if (e.fase !== "corrida") return false; acabarRodada(e, s, agora); return true; },
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (i < 0 || e.fase !== "corrida") return null;
    const x = viva(e), d = pensar(x.v, i, x.mentes[i], s, 0.5);
    return d === null ? null : { tipo: "vira", v: [e.passo + 1, d] };
  },
};
export { PARADO };
export const jogo = explicar(base, fazer);
