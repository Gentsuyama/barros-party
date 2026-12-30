// 52. Cerca Tudo: saia do seu terreno, dê a volta e feche. Tudo que ficou dentro é seu, mas cuidado: quem pisa no seu rastro corta você.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/cerca-motor.js): a sala manda só as viradas, cada aparelho refaz o mapa.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=54c78d4f9d";
import { DOIS_TIMES, explicar, lista, repartir, seg, timeEm } from "./util.js?v=54c78d4f9d";
import { menteNova, pensar,            } from "./conteudo/cerca-robo.js?v=54c78d4f9d";
import { andar, criar, daFoto, DIRS, PASSO, resumo, tirarFoto } from "../../especiais/cerca-motor.js?v=54c78d4f9d";

                                                                                                                                                        
                                                                 
                                                                                         
               
                                                                                                                                                         
                                                                                                                                   
                                                                                                                                                                                                      
                                                                                                                                                
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const MESA = 6, RESTA = 50; // com pouca gente, robôs completam até 6; quem é cortado fica com metade do terreno
const ATRASO = [2, 8], ADIANTE = 3, FOTO = 160, PARADA = 30, RESPIRO = 30, CALMA = 0.8; // passos

const PADRAO           = { minutos: 3, dominio: 0, equipes: false, facil: false, bonus: true, robos: true, renasce: true };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "minutos") p.minutos = roda([2, 3, 5]         , p.minutos);
    else if (a.tipo === "dominio") p.dominio = roda([0, 40, 60]         , p.dominio);
    else if (["equipes", "facil", "bonus", "robos", "renasce"].includes(a.tipo)) { const k = a.tipo                                                       ; p[k] = !p[k]; } else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil" : "🏃 Normal", nota: p.facil ? "Devagar. O próprio rastro não corta." : "Rápido. O próprio rastro corta." },
    { t: "botao", id: "renasce", rotulo: p.renasce ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce ? "Quem é cortado perde metade e já volta." : "Mata-mata: quem é cortado sai. Vence quem ficar de pé." },
    { t: "botao", id: "equipes", rotulo: p.equipes ? "👥 Duas equipes" : "👤 Cada um por si", nota: p.equipes ? "O terreno é da equipe." : "Cada um tem o seu." },
    { t: "botao", id: "minutos", rotulo: `⏱️ ${p.minutos} minutos`, nota: "Vale no jogo com tempo." },
    { t: "botao", id: "dominio", rotulo: p.dominio ? `🏁 Até ${p.dominio}% do mapa` : "🏁 Sem meta", nota: p.dominio ? "Quem chegar lá vence na hora." : "Vai até o fim do tempo." },
    { t: "botao", id: "bonus", rotulo: p.bonus ? "⚡ Com bônus" : "Sem bônus", nota: p.bonus ? "Raio, escudo e gelo no mapa." : "Só cercar e cortar." },
    { t: "botao", id: "robos", rotulo: p.robos ? "🤖 Com robôs" : "Sem robôs", nota: p.robos ? "Completam até 6. Sozinho, sempre tem." : "Só gente. Sozinho, sempre tem." },
  ] }),
  papeis: () => [],
};

// ---------- o mapa vivo: fica fora do estado, e se refaz da foto mais as viradas (o estado continua JSON puro e pequeno) ----------
                                                                        
const vivas = new WeakMap              ();
export function viva(e        )       {
  let x = vivas.get(e);
  if (x && x.v.passo === e.passo) return x;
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
function lugares(lados          , n        , equipes         , s         )             {
  const k = lados.length, r             = Array(k), poe = (i        , a        , raio        ) => { r[i] = [Math.round((n - 1) / 2 + n * raio * Math.cos(a)), Math.round((n - 1) / 2 + n * raio * Math.sin(a))]; };
  if (equipes) for (const t of [0, 1]) { const meus = lados.flatMap((l, i) => (l === t ? [i] : [])), h = Math.ceil(meus.length / 2); meus.forEach((i, q) => { const col = q < h ? 0 : 1, na = col ? meus.length - h : h, y = ((col ? q - h : q) + 1) / (na + 1); r[i] = [Math.round(t ? n - 1 - n * (0.1 + col * 0.16) : n * (0.1 + col * 0.16)), Math.round(n * y)]; }); }
  else { const fora = k > 8 ? Math.ceil(k * 0.64) : k, gira = s.real() * 6.28; s.embaralhar(lados.map((_, i) => i)).forEach((i, q) => (q < fora ? poe(i, gira + (q / fora) * 6.2832, 0.38) : poe(i, gira + 0.4 + ((q - fora) / (k - fora)) * 6.2832, 0.16))); }
  return r;
}

const cem = (e        , lado        ) => (viva(e).v.area[lado] * 100) / e.cfg.n ** 2;
export const emTexto = (x        ) => (x >= 9.95 ? String(Math.round(x)) : x.toFixed(1).replace(".", ",").replace(",0", "")) + "%";
const nomeDoLado = (e        , l        ) => (e.cfg.equipes ? DOIS_TIMES[l].nome : e.gente[l].nome);

const mata = (e        ) => e.cfg.renasce === false;
const dePe = (e        , l        ) => !mata(e) || viva(e).v.p.some((p     , i        ) => e.cfg.lados[i] === l && p.vivo);
/** No mata-mata, quem está de pé fica na frente de quem saiu; entre os que saíram, vale quem durou mais. */
const nota = (e        , l        )         => { const { v } = viva(e); return dePe(e, l) ? 1e7 + v.area[l] : Math.max(...v.p.map((p     , i        ) => (e.cfg.lados[i] === l ? p.saiu : 0))); };
/** Sobrou um lado só, ou já não há gente de verdade jogando. Espera um instante para todos verem o último corte. */
function decidido(e        , x      ) {
  if (!mata(e)) return false;
  const p = x.v.p, ultimo = Math.max(...p.map((q     ) => q.saiu)); if (!ultimo || e.passo - ultimo < RESPIRO) return false;
  return new Set(e.cfg.lados.filter((_, i) => p[i].vivo)).size < 2 || !e.gente.some((g, i) => g.id && p[i].vivo);
}

function acabar(e        ) {
  const { v } = viva(e), n2 = e.cfg.n ** 2, ordem = v.area.map((_        , i        ) => i).sort((a        , b        ) => nota(e, b) - nota(e, a) || a - b)            , sobrou = mata(e) && ordem.filter((l) => dePe(e, l)).length === 1;
  const pct = (x        ) => emTexto((x * 100) / n2), destaques           = [], topo = (k        ) => { const m = Math.max(...v.p.map((p     ) => p[k])); return { m, quem: lista(e.gente.filter((_, i) => v.p[i][k] === m).slice(0, 3).map((g) => g.nome)) }; };
  const maior = topo("maior"), cortes = topo("cortes");
  if (maior.m > 5) destaques.push(`🟢 Maior área de uma vez: ${maior.quem}, ${pct(maior.m)} do mapa`);
  if (cortes.m > 0) destaques.push(`✂️ Mais cortes: ${cortes.quem}, ${cortes.m}`);
  let vencedores          , texto        ;
  if (e.cfg.equipes) {
    const [a, b] = ordem, empate = nota(e, a) === nota(e, b);
    vencedores = empate ? [] : e.gente.filter((g, i) => g.id && e.cfg.lados[i] === a).map((g) => g.id );
    texto = empate ? (dePe(e, a) ? "Empate! As duas equipes cercaram o mesmo tanto." : "Empate! As duas equipes caíram juntas.") : sobrou ? `${DOIS_TIMES[a].nome} venceu: a outra equipe caiu inteira!` : `${DOIS_TIMES[a].nome} venceu: ${pct(v.area[a])} do mapa contra ${pct(v.area[b])}!`;
  } else {
    // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
    const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, melhor = v.area[contra[0]], topoDe = contra.filter((i) => nota(e, i) === nota(e, contra[0])), varios = topoDe.length > 1;
    vencedores = topoDe.flatMap((i) => e.gente[i].id ?? []);
    texto = `${lista(topoDe.map((i) => e.gente[i].nome))} ${topoDe.length > 1 ? "cercaram" : "cercou"} ${pct(melhor)} do mapa e ${topoDe.length > 1 ? "empataram na frente" : "venceu"}!`;
    if (sobrou && dePe(e, topoDe[0])) texto = `${e.gente[topoDe[0]].nome} ficou de pé até o fim e venceu!`;
    else if (!dePe(e, topoDe[0])) texto = `${lista(topoDe.map((i) => e.gente[i].nome))} ${varios ? "duraram mais e empataram na frente" : "durou mais e venceu"}!`;
    if (!vencedores.length && !dePe(e, pessoas[0])) texto += ` Você ficou em ${ordem.indexOf(pessoas[0]) + 1}º lugar.`;
    else if (!vencedores.length) texto += ` Você chegou a ${pct(v.area[pessoas[0]])}.`;
  }
  e.foto = tirarFoto(v); e.feitas = []; e.fila = []; e.sai = [];
  e.pct = v.area.map((_        , i        ) => Math.round(cem(e, i)));
  e.fim = { ordem, destaques, texto, vencedores };
  e.fase = "fim";
}

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { v } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 4 === 0 && (!g.id || e.fora.includes(g.id))) { // robô, ou alguém que caiu: o boneco dele não fica parado no meio do mapa
    const d = pensar(v, i, x.mentes[i], s, ((e.cfg.facil ? 0.05 : 0.2) + ((i * 7) % 10) * (e.cfg.facil ? 0.03 : 0.05)) * (mata(e) ? CALMA : 1)); // sem outra vida, robô se arrisca menos
    if (d !== null) marcar(e, i, d, p + ADIANTE);
  }
  const vs = daVez(e.fila, p), resta           = [];
  for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]);
  e.fila = resta;
  andar(v, vs); e.passo = p;
  if (p % 60 === 0) e.pct = v.area.map((_        , i        ) => Math.round(cem(e, i)));
  if (p % FOTO === 0) { e.foto = tirarFoto(v); e.feitas = []; }
  if (p % 200 === 0 && x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; // ninguém chegou tarde nos últimos segundos: responde mais depressa
  if (p % 200 === 0) x.folga = 0;
}

const dados = (e        , eu        ) => ({
  fase: e.fase, eu, cfg: e.cfg, t0: e.t0, dura: e.dura, dominio: e.dominio, gente: e.gente, times: e.cfg.equipes ? DOIS_TIMES : null,
  chefe: eu >= 0 && e.gente[eu].id === e.chefe, diz: fazer(e, eu < 0 ? null : e.gente[eu].id), ...(e.fase === "fim" ? { foto: e.foto, ordem: e.fim .ordem } : {}),
});
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "cerca", dados: dados(e, eu) });

function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: id ? (mata(e) ? "Veja quem ficou de pé." : "Veja quem cercou mais.") : "Veja como ficou o mapa.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Sigam a partida por aqui.", porque: "Cada um joga olhando o próprio celular." };
  if (e.fase === "contagem") return { agora: "Ache o seu boneco: tem VOCÊ escrito.", porque: "Arraste o dedo na tela para andar." };
  if (mata(e)) return { agora: "Saia, dê a volta e feche no seu terreno.", porque: "Mata-mata: quem é cortado sai. Fique de pé até o fim." };
  return { agora: "Saia, dê a volta e feche no seu terreno.", porque: e.cfg.facil ? "Se um rival pisar no seu rastro, você perde metade." : "Não deixe pisarem no seu rastro. Nem você." };
}

const base                 = {
  numero: 52,
  preparo,
  times: (_n, op) => ((op.preparo                        )?.equipes ? DOIS_TIMES : null),
  timeDe: (e, id) => { const i = e.gente.findIndex((g) => g.id === id); return e.cfg.equipes && i >= 0 ? e.cfg.lados[i] : null; },
  iniciar(js, op, s, agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco }));
    const faltam = js.length === 1 || c.robos ? Math.max(0, MESA - js.length) : 0, nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: livres[i] });
    const times = c.equipes ? repartir(js, 2, s) : null, lados = gente.map((g, i) => (times ? (g.id ? timeEm(times, g.id)  : -1) : i));
    if (times) lados.forEach((l, i) => { if (l < 0) lados[i] = lados.filter((q) => q === 0).length <= lados.filter((q) => q === 1).length ? 0 : 1; });
    const n = Math.max(48, Math.round(Math.sqrt(gente.length * (c.renasce ? 620 : 800)))), cfg = { n, lados, facil: c.facil, bonus: c.bonus, resta: RESTA, equipes: c.equipes, renasce: c.renasce };
    const v = criar({ ...cfg, semente: s.int(0, 2 ** 31), lugares: lugares(lados, n, c.equipes, s) });
    return {
      js, gente, cfg, fase: "contagem", prazo: agora + seg(5), t0: agora + seg(5), passo: 0, dura: op.semTempo ? 0 : (c.minutos * 60_000) / PASSO, dominio: c.dominio, semTempo: !!op.semTempo,
      foto: tirarFoto(v), feitas: [], fila: [], sai: [], seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], vez: gente.map(() => 0), fora: [], chefe: js[0].id, pct: v.area.map((a        ) => Math.round((a * 100) / n ** 2)), fim: null,
    };
  },
  agir(e, id, a) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return acabar(e); }
    const v = a.v            ;
    if (a.tipo !== "vira" || !Array.isArray(v) || v.length !== 2 || !Number.isInteger(v[0]) || !Number.isInteger(v[1]) || v[1] < 0 || v[1] >= DIRS + (mata(e) ? e.cfg.n ** 2 : 0)) throw new Recusa("Agora não dá.");
    if (e.fila.length > 3 * 8 * e.gente.length) return; // ninguém vira tantas vezes assim
    // Quem saiu do mata-mata não vira mais: toca no mapa e joga um bônus na casa v[1] - DIRS.
    if (!!viva(e).v.p[i].saiu !== v[1] >= DIRS) return;
    // A virada vale no passo em que o dedo virou. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[0] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde;
    if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[1], Math.min(v[0], e.passo + ATRASO[1] + 10));
  },
  tempo(e, agora, s) {
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "corrida"; e.t0 = e.prazo; }
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu (recarregou, tela apagada): continua de onde parou, sem correr atrás
    const x = viva(e);
    while (e.passo < ate) {
      umPasso(e, x, s);
      if ((e.dura && e.passo >= e.dura) || (e.dominio && Math.max(...x.v.area) * 100 >= e.dominio * e.cfg.n ** 2) || decidido(e, x)) return acabar(e);
    }
  },
  ritmo: (e) => (e.fase === "corrida" ? PASSO : 0),
  vivo(e, tudo) {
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
    if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    const lugar = e.fim .ordem.indexOf(e.cfg.lados[i]) + 1;
    return { titulo: e.cfg.equipes ? undefined : `Você ficou em ${lugar}º lugar`, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, i), ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, especial(e, -1), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)          => (e.cfg.equipes ? DOIS_TIMES.map((t, i) => ({ nome: t.nome, pontos: e.pct[i], cor: t.cor })) : e.gente.map((g, i) => ({ nome: g.nome, pontos: e.pct[i], ...(g.id ? { jogador: g.id } : {}) }))),
  relogioCorre: (e) => e.fase !== "fim",
  espera: (e) => (e.fase === "contagem" ? e.prazo : 1),
  faltam: (e) => (e.fase === "corrida" ? null : []), // a corrida está andando: o "Continuar" pergunta antes de acabar com ela
  continuar(e) { if (e.fase !== "corrida") return false; acabar(e); return true; },
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (i < 0 || e.fase !== "corrida") return null;
    const x = viva(e), d = pensar(x.v, i, x.mentes[i], s, 0.5);
    return d === null ? null : { tipo: "vira", v: [e.passo + 1, d] };
  },
};
const relogio = (passos        ) => { const t = Math.floor((passos * PASSO) / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
const tabela = (e        ) => ({ t: "lista"         , itens: e.fim .ordem.map((l) => ({ texto: nomeDoLado(e, l) + (!e.cfg.equipes && !e.gente[l].id ? " 🤖" : ""), extra: dePe(e, l) ? emTexto(cem(e, l)) : e.cfg.equipes ? "caiu" : `saiu com ${relogio(viva(e).v.p[l].saiu)}`, ...(e.cfg.equipes ? { cor: DOIS_TIMES[l].cor } : e.gente[l].id ? { jogador: e.gente[l].id  } : {}) })) });

export const jogo = explicar(base, fazer);
