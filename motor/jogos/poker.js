// 66. Poker de Brinquedo: Texas Hold'em, Omaha, 5 cartas com troca e uma versão Família. As fichas são de brinquedo e só existem nesta partida.
// A mesa (apostas, potes) mora em conteudo/poker-mesa.ts, os robôs em conteudo/poker-robo.ts e o valor das mãos em web/especiais/poker/cartas.js.
// SEGREDO: as cartas de cada um saem só em `sec`, na visão do dono. Baralho, sorteio, trocas e jogadas adiantadas nunca saem daqui.
import { Recusa,                                                                              } from "./contrato.js?v=4ee0696329";
import { explicar, lista, seg } from "./util.js?v=4ee0696329";
import { abrirMaos, criarMesa, FAM, ganhosDe, horaDaTroca, joga, jogar, maxTroca, misturar, naMao, noPote, novaMao, novaRua, pagarPotes, podeFazer, trocar, VARIANTES, vivos,                                                                } from "./conteudo/poker-mesa.js?v=4ee0696329";
import { ESTILOS, NIVEIS, pensar, pensarTroca, vistaDe } from "./conteudo/poker-robo.js?v=4ee0696329";
import { forca, nomeDaMao, potes } from "../../especiais/poker/cartas.js?v=4ee0696329";

                                                                                                                                                                                                                  
                                                                                                          
                      
                                                                                                                                                                                                                   
                                                                                                                                                                                              
                                                                                                                                                        
                                                                                
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const FICHAS = 1000, BLINDS = [[10, 20], [15, 30], [25, 50], [40, 80], [60, 120], [100, 200], [150, 300], [200, 400], [300, 600], [500, 1000]];
export const blindsDe = (k        )                   => { const b = BLINDS[Math.min(k, BLINDS.length - 1)], x = 2 ** Math.max(0, k - BLINDS.length + 1); return [b[0] * x, b[1] * x]; };
export const fichas = (v        ) => String(Math.abs(v)).replace(/\B(?=(\d{3})+$)/g, ".");
const comSinal = (v        ) => (v < 0 ? "-" : "") + fichas(v);

const PADRAO           = { variante: "texas", modo: "rapido", maos: 10, sobe: "6m", robos: 6, nivel: 0, tempo: 30, ajuda: true, cores4: false };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];
const modosDe = (v          ) => (v === "familia" ? (["rapido", "solta"]         ) : (["rapido", "torneio", "solta"]         ));
const SOBE = { "6m": "a cada 6 mãos", "10m": "a cada 10 mãos", "4t": "a cada 4 minutos", "8t": "a cada 8 minutos" };
const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    switch (a.tipo) {
      case "variante": p.variante = roda(["texas", "omaha", "troca", "familia"]         , p.variante); if (!(modosDe(p.variante)                     ).includes(p.modo)) p.modo = "rapido"; return;
      case "modo": p.modo = roda                  (modosDe(p.variante), p.modo); return;
      case "maos": p.maos = roda([6, 10, 20], p.maos); return;
      case "sobe": p.sobe = roda(["6m", "10m", "4t", "8t"]         , p.sobe); return;
      case "robos": p.robos = roda([0, 4, 6, 8, 10], p.robos); return;
      case "nivel": p.nivel = roda([0, 1, 2, 3, 4], p.nivel); return;
      case "tempo": p.tempo = roda([20, 30, 60], p.tempo); return;
      case "ajuda": p.ajuda = !p.ajuda; return;
      case "cores4": p.cores4 = !p.cores4; return;
      default: throw new Recusa("Escolha uma das opções.");
    }
  },
  tela(p) {
    const b = (id        , rotulo        , nota        )        => ({ t: "botao", id, rotulo, nota });
    return { blocos: [
      b("variante", { texas: "🃏 Texas Hold'em", omaha: "🃏 Omaha", troca: "🃏 5 cartas com troca", familia: "🧸 Família" }[p.variante], { texas: "2 cartas suas e 5 na mesa.", omaha: "4 cartas suas: use 2, mais 3 da mesa.", troca: "5 cartas só suas. Troque até 3.", familia: "Para aprender: poucas cartas e aposta fixa." }[p.variante]),
      b("modo", { rapido: "⚡ Jogo rápido", torneio: "🏆 Torneio", solta: "🛋️ Partida solta" }[p.modo], { rapido: "Quem tiver mais fichas no fim vence.", torneio: "Sem fichas, está fora. Fica um só.", solta: "Sem fim marcado. Acabou? Pegue mais fichas." }[p.modo]),
      ...(p.modo === "rapido" ? [b("maos", `🔢 ${p.maos} mãos`, "Depois delas, o jogo acaba.")] : []),
      ...(p.modo === "torneio" ? [b("sobe", p.sobe.endsWith("t") ? `📈 Sobe em ${p.sobe[0]} min` : `📈 Sobe em ${parseInt(p.sobe)} mãos`, p.sobe.endsWith("t") ? "A aposta obrigatória. Sem tempo: em 6 mãos." : "A aposta obrigatória de cada mão.")] : []),
      b("robos", p.robos ? `🤖 Mesa de ${p.robos}` : "🤖 Sem robôs", p.robos ? "Robôs ocupam os lugares vazios." : "Só gente. Sozinho, sempre tem."),
      b("nivel", p.nivel ? `🎯 ${NIVEIS[p.nivel]}` : "🎯 Níveis misturados", p.nivel ? `Robôs no nível ${p.nivel} de 4.` : "Um robô de cada nível."),
      b("tempo", `⏱️ ${p.tempo} segundos`, "Para cada jogada, no jogo com tempo."),
      b("ajuda", p.ajuda ? "💡 Com ajuda" : "💡 Sem ajuda", p.ajuda ? "Cada um pode ver a própria chance." : "Ninguém vê a chance de ganhar."),
      b("cores4", p.cores4 ? "🎨 4 cores" : "🎨 2 cores", p.cores4 ? "Ouros azul e paus verde." : "Cada um pode trocar no seu celular."),
    ] };
  },
  papeis: () => [],
};

// ---------- a partida ----------
const lugarDe = (e        , id               ) => (id === null ? -1 : e.m.lugares.findIndex((l) => l.id === id));
const saldo = (l       ) => l.fichas + l.pos - l.comprou;
const nomes = (e        , is          ) => lista(is.map((i) => e.m.lugares[i].nome));
/** Está na sala agora. */
const aqui = (e        , l       ) => !!l.id && !e.fora.includes(l.id);
/** Tem alguém de verdade nesta mão? Se não, os robôs jogam depressa. */
const temGente = (e        ) => e.m.lugares.some((l) => l.id && naMao(l));

function completar(l       , ate        ) { l.comprou += ate - l.fichas; l.fichas = ate; }
function comecarMao(e        , agora        , s         ) {
  const { m, cfg } = e, solto = cfg.modo !== "torneio";
  for (const l of m.lugares) {
    l.pausa = solto && !!l.id && e.fora.includes(l.id);
    if (cfg.variante === "familia" ? l.fichas < FAM.piso : !l.fichas && (cfg.modo === "rapido" || (cfg.modo === "solta" && !l.id))) completar(l, e.ini);
  }
  // Falta quem jogue: quem ficou sem fichas ganha outras, e quem caiu volta a receber cartas (a vez dele passa sozinha).
  if (solto && m.lugares.filter(joga).length < 2) for (const l of m.lugares) if (!l.fichas) completar(l, e.ini);
  if (solto && m.lugares.filter(joga).length < 2) for (const l of m.lugares) l.pausa = false;
  if (cfg.variante !== "familia") {
    const porTempo = cfg.sobe.endsWith("t") && !e.semTempo, passo = parseInt(cfg.sobe);
    e.degrau = cfg.modo !== "torneio" ? (cfg.modo === "rapido" ? 1 : 0) : porTempo ? Math.max(e.degrau, Math.floor((agora - e.t0) / (passo * 60_000))) : Math.floor(m.mao / (cfg.sobe.endsWith("t") ? 6 : passo));
    [m.pequeno, m.grande] = cfg.modo === "rapido" ? [20, 40] : blindsDe(e.degrau);
  }
  e.antes = m.lugares.map((l) => l.fichas); e.adianta = {}; e.segue = []; e.trocas = {}; e.palpites = {}; e.parados++;
  const d = novaMao(m, s, agora); e.rodada = m.mao;
  depois(e, d, agora, s);
}

/** A mesa andou: de quem é a vez, ou o que se abre agora. */
function depois(e        , d        , agora        , s         ) {
  const { m } = e;
  e.turno++; e.vez = m.vez; e.caiu = false;
  if (d === "vez") {
    const l = m.lugares[m.vez]; e.fase = "aposta";
    if (!l.id) { e.dura = temGente(e) ? s.int(900, 2300) : s.int(350, 650); e.prazo = agora + e.dura; return; } // o tempo de pensar é sorteado antes de olhar as cartas: demora não conta nada
    const quer = e.adianta[l.id]; delete e.adianta[l.id];
    if (quer) { const p = podeFazer(m, m.vez); if (p.passar || quer === "pd") return depois(e, jogar(m, m.vez, { a: p.passar ? "passar" : "desistir" }), agora, s); }
    return darTempo(e, l, agora);
  }
  if (d === "rua") {
    if (horaDaTroca(m)) {
      e.fase = "troca"; e.dura = seg(e.cfg.tempo + 5); e.prazo = agora + e.dura;
      for (const i of vivos(m)) if (!m.lugares[i].id) e.trocas["r" + i] = pensarTroca(vistaDe(m, i), s);
      return conferirTroca(e, agora);
    }
    abrirMaos(m); e.fase = "vira"; e.dura = m.corre ? 2200 : temGente(e) ? 1100 : 600; e.prazo = agora + e.dura; return;
  }
  // Acabou a mão.
  const abertas = m.corre; pagarPotes(m); e.fase = "mostra"; e.vez = -1;
  const total = m.potes.reduce((t, p) => t + p.v, 0), donos = m.potes[0].ganha;
  if (!e.maior || total > e.maior.v) e.maior = { v: total, quem: nomes(e, donos) };
  if (m.disputa) for (const i of m.ordem) if (m.lugares[i].mostrou) { const v = forca(m.lugares[i].cartas, m.mesa, m.variante)          ; if (!e.mao || v > e.mao.v) e.mao = { v, quem: m.lugares[i].nome }; }
  for (const [id, i] of Object.entries(e.palpites)) if (donos.includes(i)) e.acertos[id] = (e.acertos[id] ?? 0) + 1;
  if (e.cfg.modo === "torneio") { // quem ficou sem fichas saiu; na mesma mão, fica na frente quem começou com mais
    const saem = m.lugares.flatMap((l, i) => (!l.fichas && !l.caiuEm ? [i] : [])).sort((a, b) => e.antes[a] - e.antes[b]);
    saem.forEach((i, k) => { m.lugares[i].caiuEm = k && e.antes[i] === e.antes[saem[k - 1]] ? m.lugares[saem[k - 1]].caiuEm : m.mao * 20 + k; });
  }
  e.dura = seg(!temGenteNaSala(e) || !viuAlgo(e) ? 3 : m.disputa ? 7 + m.ordem.filter((i) => m.lugares[i].mostrou).length + (abertas ? 1 : 0) : 5); e.prazo = agora + e.dura;
}
const temGenteNaSala = (e        ) => e.m.lugares.some((l) => aqui(e, l));
const viuAlgo = (e        ) => e.m.disputa || e.m.lugares.some((l) => l.id && l.st !== "fora");
function darTempo(e        , l       , agora        ) {
  e.caiu = !aqui(e, l); e.dura = e.caiu ? 3500 : e.ausente.includes(l.id ) ? seg(8) : seg(e.cfg.tempo); e.prazo = agora + e.dura;
}
function conferirTroca(e        , agora        , acabou = false) {
  const { m } = e, na = vivos(m), chave = (i        ) => m.lugares[i].id ?? "r" + i;
  if (!acabou && na.some((i) => !(chave(i) in e.trocas) && aqui(e, m.lugares[i]))) return;
  trocar(m, Object.fromEntries(na.map((i) => [i, e.trocas[chave(i)] ?? []]))); e.trocas = {}; e.turno++;
  abrirMaos(m); e.fase = "vira"; e.dura = m.corre ? 3000 : 1800; e.prazo = agora + e.dura;
}
/** Passou o tempo da pessoa: passa se for de graça; senão, desiste. */
function vencerVez(e        , agora        , s         ) {
  const { m } = e, l = m.lugares[m.vez], p = podeFazer(m, m.vez);
  if (!e.semTempo && !e.caiu && !e.ausente.includes(l.id )) e.ausente.push(l.id );
  depois(e, jogar(m, m.vez, { a: p.passar ? "passar" : "desistir" }), agora, s);
}
function proximaMao(e        , agora        , s         ) {
  const { m, cfg } = e, dentro = m.lugares.filter((l) => l.fichas > 0);
  const acabou = e.ultima || (cfg.modo === "rapido" ? m.mao >= cfg.maos : cfg.modo === "torneio" ? dentro.length < 2 || !dentro.some((l) => l.id) : m.mao >= 300 || e.parados >= 8);
  if (acabou) acabar(e); else comecarMao(e, agora, s);
}
function acabar(e        ) {
  const { m, cfg } = e, L = m.lugares, t = cfg.modo === "torneio", vale = L.map((l) => (t && l.caiuEm ? l.caiuEm - 1e9 : saldo(l)));
  const ordem = L.map((_, i) => i).sort((a, b) => vale[b] - vale[a] || a - b), posto = L.map((_, i) => 1 + vale.filter((v) => v > vale[i]).length);
  // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
  const gente = ordem.filter((i) => L[i].id), contra = gente.length > 1 ? gente : ordem, topo = contra.filter((i) => vale[i] === vale[contra[0]]), vencedores = topo.flatMap((i) => L[i].id ?? []);
  const a = contra[0], varios = topo.length > 1, robo = ordem[0] !== a && L[ordem[0]].id === null && vale[ordem[0]] > vale[a];
  let texto = t && !L[a].caiuEm && L.filter((l) => !l.caiuEm).length === 1 ? `${nomes(e, topo)} venceu o torneio!` : `${nomes(e, topo)} ${varios ? "terminaram empatados na frente" : robo ? "foi a melhor pessoa da mesa" : "terminou na frente"}${t && L[a].caiuEm ? "" : `, com ${comSinal(vale[a])} fichas`}!`;
  if (!vencedores.length) texto += ` Você ficou em ${posto[gente[0]]}º lugar.`;
  const destaques           = [];
  if (e.maior) destaques.push(`🪙 Maior pote: ${fichas(e.maior.v)}, de ${e.maior.quem}`);
  if (e.mao) destaques.push(`🃏 Melhor mão mostrada: ${nomeDaMao(e.mao.v)}, de ${e.mao.quem}`);
  const ac = Object.entries(e.acertos).sort((x, y) => y[1] - x[1]); if (ac.length) destaques.push(`🔮 Melhor palpite: ${lista(ac.filter((x) => x[1] === ac[0][1]).map((x) => L[lugarDe(e, x[0])].nome))}, ${ac[0][1]} ${ac[0][1] > 1 ? "acertos" : "acerto"}`);
  e.fim = { ordem, posto, vencedores, texto, destaques }; e.fase = "fim"; e.vez = -1;
}

// ---------- o que cada aparelho vê ----------
const podePalpitar = (e        , l       ) => l.st === "fora" && e.fase !== "mostra" && e.fase !== "fim" && !e.m.corre && e.m.mesa.length <= 3 && !e.m.trocaFeita;
const podeRecomprar = (e        , l       ) => e.cfg.modo === "solta" && e.cfg.variante !== "familia" && !!l.id && !l.fichas && !l.pos && e.fase !== "fim";
function dados(e        , eu        )                          {
  const { m, cfg } = e, L = m.lugares, ganhos = e.fase === "mostra" ? ganhosDe(m) : [], l = L[eu], minhaVez = e.fase === "aposta" && eu >= 0 && m.vez === eu;
  const d                          = {
    fase: e.fase, eu, mao: m.mao, maos: cfg.modo === "rapido" ? cfg.maos : 0, turno: e.turno, modo: cfg.modo, variante: cfg.variante, cores4: cfg.cores4, ajuda: cfg.ajuda, tela: e.tela && !e.longe, ultima: e.ultima, chefe: eu >= 0 && l.id === e.chefe,
    botao: m.botao, sb: m.sb, bb: m.bb, blinds: cfg.variante === "familia" ? null : [m.pequeno, m.grande], sobe: cfg.modo === "torneio" ? (cfg.sobe.endsWith("t") && !e.semTempo ? SOBE[cfg.sobe] : cfg.sobe.endsWith("t") ? SOBE["6m"] : SOBE[cfg.sobe]) : null, vez: e.fase === "aposta" ? m.vez : -1, prazo: e.fase === "vira" ? undefined : e.prazo, dura: e.dura,
    mesa: m.mesa, corre: m.corre, aposta: m.aposta, ficha: m.ficha, pote: e.fase === "mostra" ? m.potes.reduce((t, p) => t + p.v, 0) : noPote(m),
    potes: e.fase === "mostra" ? m.potes.map((p) => ({ v: p.v, de: p.de.length, g: p.ganha })) : potes(L.map((x) => ({ pos: x.pos - x.na, vivo: naMao(x) }))).map((p                             ) => ({ v: p.v, de: p.de.length })),
    ordem: e.fase === "mostra" && m.disputa && !m.corre ? m.ordem.filter((i) => L[i].mostrou) : [], disputa: e.fase === "mostra" && m.disputa,
    lugares: L.map((x, i) => ({
      n: x.nome, b: x.boneco, ...(x.id ? { j: x.id } : { r: x.nivel, e: x.estilo }), f: x.fichas, a: x.na, s: x.st, d: x.diz, c: x.mostrou ? x.cartas : x.cartas.length, ...(ganhos[i] ? { g: ganhos[i] } : {}),
      ...(x.trocou >= 0 ? { t: x.trocou } : {}), ...(x.id && e.fora.includes(x.id) ? { fora: 1 } : {}), ...(x.caiuEm ? { saiu: 1 + L.filter((o) => !o.caiuEm || o.caiuEm > x.caiuEm).length } : {}),
      ...(e.fase === "troca" && naMao(x) ? { ja: (x.id ?? "r" + i) in e.trocas ? 1 : 0 } : {}),
    })),
  };
  if (eu < 0) return d;
  if (l.cartas.length) d.sec = "mao " + l.cartas.join(".");
  if (minhaVez) Object.assign(d, { pode: podeFazer(m, eu), acao: true });
  else if (l.st === "vivo" && ["aposta", "vira"].includes(e.fase) && !m.corre) d.adianta = e.adianta[l.id ] ?? "";
  if (e.fase === "troca" && naMao(l)) Object.assign(d, { trocar: maxTroca(m), troquei: e.trocas[l.id ] ?? null, acao: !(l.id  in e.trocas) });
  if (e.fase === "mostra") Object.assign(d, { segui: e.segue.includes(l.id ), faltam: L.filter((x) => aqui(e, x) && !e.segue.includes(x.id )).length, podeMostrar: l.cartas.length > 0 && !l.mostrou });
  if (podeRecomprar(e, l)) d.recompra = e.ini;
  if (podePalpitar(e, l)) d.palpitar = true;
  if (l.st === "fora") Object.assign(d, { palpite: e.palpites[l.id ] ?? -1, acertos: e.acertos[l.id ] ?? 0 });
  return d;
}
const especial = (e        , eu        )        => { const f = fazer(e, eu < 0 ? null : e.m.lugares[eu].id) ; return { t: "especial", nome: "poker", dados: { ...dados(e, eu), diz: [f.agora, f.porque] } }; };

function fazer(e        , id               )                {
  const { m } = e, i = lugarDe(e, id), l = m.lugares[i], V = m.lugares[m.vez]?.nome, fam = e.cfg.variante === "familia";
  if (e.fase === "fim") return { agora: "Veja como cada um terminou.", porque: e.cfg.modo === "torneio" ? "As fichas são de brinquedo e acabam aqui." : "Quem pegou mais fichas no meio do jogo tem o tanto descontado." };
  if (e.fase === "mostra") { const g = m.potes[0].ganha, eu = g.includes(i); return { agora: `${eu && g.length === 1 ? "Você" : nomes(e, g)} ${g.length > 1 ? "dividiram" : "levou"} o pote.`, porque: m.disputa ? "Ganha a melhor mão entre as que ficaram." : "Todos os outros desistiram." }; }
  if (e.fase === "vira") return m.corre ? { agora: "Mãos abertas! Torça pelas cartas que faltam.", porque: "Ninguém mais pode apostar." } : { agora: "Mais cartas na mesa...", porque: "Depois vem outra rodada de apostas." };
  if (l && l.st === "fora") return e.cfg.modo === "torneio" ? { agora: podePalpitar(e, l) ? "Palpite: quem ganha esta mão?" : "Assista. Já vem outro palpite.", porque: "Você saiu do torneio, mas ainda ganha acertos." } : { agora: podeRecomprar(e, l) ? "Pegue mais fichas para voltar." : "Você entra na próxima mão.", porque: "Enquanto isso, dê um palpite." };
  if (e.fase === "troca") return l && naMao(l) ? (l.id  in e.trocas ? { agora: "Troca escolhida. Espere os outros.", porque: "Dá para mudar até todos escolherem." } : { agora: `Toque nas cartas que quer trocar, até ${maxTroca(m)}.`, porque: "Guarde as iguais. Trocar nenhuma também vale." }) : { agora: "Cada um troca as cartas de que não gostou.", porque: "Depois vem a última rodada de apostas." };
  if (l && l.st === "saiu") return { agora: `Você desistiu desta mão. Vez de ${V}.`, porque: "Repare em quem aposta: já vem outra." };
  if (l && l.st === "tudo") return { agora: "Você pôs tudo! Agora é torcer.", porque: "Você só disputa a parte do pote que cobriu." };
  if (i >= 0 && m.vez === i) { const p = podeFazer(m, i); return p.passar ? { agora: "Sua vez: passe de graça ou aposte.", porque: fam ? "Apostou? Quem ficar tem de pagar 2." : "Quem aposta pode fazer os outros desistirem." } : { agora: `Sua vez: pague ${fichas(p.pagar)}${p.max ? ", aumente" : ""} ou desista.`, porque: "Desistir não custa mais nada nesta mão." }; }
  return { agora: `Vez de ${V}.`, porque: id ? "Segure as suas cartas para espiar." : "Cada um vê as próprias cartas no celular." };
}

const base                 = {
  numero: 66,
  preparo,
  iniciar(js, op, s, agora) {
    const cfg           = { ...PADRAO, ...(op.preparo                        ) }; if (!(modosDe(cfg.variante)                     ).includes(cfg.modo)) cfg.modo = "rapido";
    const cabem = Math.max(cfg.robos, js.length === 1 ? 4 : 2), nomesR = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    const niveis = s.embaralhar([1, 2, 3, 4]), estilos = s.embaralhar(ESTILOS.map((_, i) => i));
    const gente = [...js.map((j) => ({ id: j.id                 , nome: j.nome, boneco: j.boneco, nivel: 0, estilo: 0 })),
      ...Array.from({ length: Math.max(0, Math.min(10, cabem) - js.length) }, (_, i) => ({ id: null, nome: nomesR[i], boneco: livres[i], nivel: cfg.nivel || niveis[i % 4], estilo: estilos[i % 4] }))];
    const ini = cfg.variante === "familia" ? 30 : FICHAS, m = criarMesa(cfg.variante, s.embaralhar(gente), ini, cfg.variante === "familia" ? 1 : 5, s);
    const e         = { js, m, cfg, ini, fase: "vira", rodada: 0, turno: 0, vez: -1, prazo: agora, dura: 0, t0: agora, semTempo: !!op.semTempo, adianta: {}, trocas: {}, segue: [], ausente: [], caiu: false, parados: 0, ultima: false, antes: [], degrau: 0,
      palpites: {}, acertos: {}, maior: null, mao: null, fora: [], chefe: js[0].id, tela: op.modo === "festa", longe: op.modo === "a-distancia", fim: null };
    comecarMao(e, agora, s);
    return e;
  },
  agir(e, id, a, s, agora) {
    const i = lugarDe(e, id), { m } = e, l = m.lugares[i], v = a.v       ;
    if (i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    switch (a.tipo) {
      case "joga": {
        if (e.fase !== "aposta" || m.vez !== i) throw new Recusa("Não é a sua vez.");
        if (!v || typeof v !== "object" || v.t !== e.turno) throw new Recusa("A mesa mudou. Escolha de novo.");
        const d = jogar(m, i, { a: v.a, v: v.v }          ); // recusa antes de mudar
        misturar(m, agora); e.parados = 0; e.ausente = e.ausente.filter((x) => x !== id);
        return depois(e, d, agora, s);
      }
      case "adianta":
        if (l.st !== "vivo" || m.vez === i || m.corre || !["aposta", "vira"].includes(e.fase)) throw new Recusa("Agora não dá.");
        if (v === "pd" || v === "p") e.adianta[id] = v; else if (v === "") delete e.adianta[id]; else throw new Recusa("Escolha uma das opções.");
        return;
      case "troca": {
        if (e.fase !== "troca" || !naMao(l)) throw new Recusa("Agora não dá.");
        if (!Array.isArray(v) || v.length > maxTroca(m) || new Set(v).size !== v.length || !v.every((x) => Number.isInteger(x) && x >= 0 && x < 5)) throw new Recusa(`Escolha até ${maxTroca(m)} cartas.`);
        e.trocas[id] = [...v]; misturar(m, agora); e.parados = 0; return conferirTroca(e, agora);
      }
      case "segue":
        if (e.fase !== "mostra") throw new Recusa("Agora não dá.");
        if (!e.segue.includes(id)) e.segue.push(id);
        e.parados = 0; misturar(m, agora);
        if (m.lugares.every((x) => !aqui(e, x) || e.segue.includes(x.id ))) proximaMao(e, agora, s);
        return;
      case "mostrar": if (e.fase !== "mostra" || !l.cartas.length || l.mostrou) throw new Recusa("Agora não dá."); l.mostrou = true; return;
      case "recompra": if (!podeRecomprar(e, l)) throw new Recusa("Você ainda tem fichas."); completar(l, e.ini); e.parados = 0; return;
      case "palpite": if (!podePalpitar(e, l)) throw new Recusa("Este palpite já fechou."); if (!Number.isInteger(v) || !m.lugares[v] || !naMao(m.lugares[v])) throw new Recusa("Escolha quem está na mão."); e.palpites[id] = v; e.parados = 0; return;
      case "encerrar": if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); e.ultima = v === true; return;
      default: throw new Recusa("Agora não dá.");
    }
  },
  tempo(e, agora, s) {
    if (e.fase === "fim") return;
    const { m } = e, l = m.lugares[m.vez];
    if (e.fase === "aposta" && l.id) { // caiu na própria vez: a mesa espera só um pouco. Voltou: ganha o tempo de novo
      if (!e.caiu && !aqui(e, l)) { e.caiu = true; e.dura = 3500; e.prazo = Math.min(e.prazo, agora + 3500); } else if (e.caiu && aqui(e, l)) darTempo(e, l, agora);
    }
    if (e.fase === "troca") { conferirTroca(e, agora); if (e.fase !== "troca") return; }
    if (e.fase === "mostra" && temGenteNaSala(e) && m.lugares.every((x) => !aqui(e, x) || e.segue.includes(x.id ))) return proximaMao(e, agora, s);
    if (agora < e.prazo) return;
    if (e.fase === "aposta") return l.id ? vencerVez(e, agora, s) : depois(e, jogar(m, m.vez, pensar(vistaDe(m, m.vez), s)), agora, s);
    if (e.fase === "vira") return depois(e, m.rua === VARIANTES[m.variante].ruas.length - 1 ? "mostrar" : novaRua(m), agora, s);
    if (e.fase === "troca") return conferirTroca(e, agora, true);
    proximaMao(e, agora, s);
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; e.tela = !!t.temTela; },
  visaoDoJogador(e, id)       {
    if (e.fase !== "fim") return { blocos: [especial(e, lugarDe(e, id))], semMesa: true };
    return { titulo: e.fim .vencedores.includes(id) ? "Você venceu!" : `Você ficou em ${e.fim .posto[lugarDe(e, id)]}º lugar`, semMesa: true, blocos: final(e) };
  },
  visaoDoPalco: (e)       => (e.fase === "fim" ? { titulo: "Fim do poker", fundo: "festa", som: "fim", blocos: final(e) } : { blocos: [especial(e, -1)] }),
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e) => e.m.lugares.map((l) => ({ nome: l.nome, pontos: saldo(l), ...(l.id ? { jogador: l.id } : {}) })),
  relogioCorre: (e) => e.fase === "vira" || (e.fase === "aposta" && !aqui(e, e.m.lugares[e.m.vez])) || (e.fase === "mostra" && !temGenteNaSala(e)),
  espera: (e) => (e.fase === "mostra" || e.fase === "troca" || (e.fase === "aposta" && aqui(e, e.m.lugares[e.m.vez])) ? e.prazo : null),
  faltam: (e) => (e.fase === "aposta" ? [e.m.lugares[e.m.vez].id ].filter(Boolean) : e.fase === "troca" ? vivos(e.m).flatMap((i) => { const x = e.m.lugares[i]; return x.id && !(x.id in e.trocas) ? [x.id] : []; }) : []),
  segredos: (e) => (e.fase === "fim" ? [] : e.m.lugares.flatMap((l) => (l.id && l.cartas.length ? [{ texto: "mao " + l.cartas.join("."), podem: [l.id] }] : []))),
  bot(e, id, s) {
    const i = lugarDe(e, id), l = e.m.lugares[i]; if (i < 0) return null;
    if (e.fase === "aposta" && e.m.vez === i) { const j = pensar({ ...vistaDe(e.m, i), nivel: 1 }, s); return { tipo: "joga", v: { ...j, t: e.turno } }; }
    if (e.fase === "troca" && naMao(l) && !(id in e.trocas)) return { tipo: "troca", v: pensarTroca(vistaDe(e.m, i), s) };
    if (e.fase === "mostra") return podeRecomprar(e, l) ? { tipo: "recompra" } : { tipo: s.real() < 0.1 && !l.mostrou && l.cartas.length ? "mostrar" : "segue" };
    if (podePalpitar(e, l)) return { tipo: "palpite", v: s.um(vivos(e.m)) };
    return l.st === "vivo" && s.real() < 0.05 ? { tipo: "adianta", v: s.um(["pd", "p", ""]) } : null;
  },
};
const final = (e        )          => [{ t: "texto", v: e.fim .texto, tom: "grande" }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v })),
  { t: "lista", itens: e.fim .ordem.map((i) => { const l = e.m.lugares[i], v = saldo(l); return { texto: `${e.fim .posto[i]}º ${l.nome}${l.id ? "" : " 🤖"}`, extra: e.cfg.modo === "torneio" ? (l.caiuEm ? "saiu" : fichas(v)) : comSinal(v), ...(l.id ? { jogador: l.id } : {}) }; }) }];

export const jogo = explicar(base, fazer);
