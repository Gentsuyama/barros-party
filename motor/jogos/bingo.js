// 80. Bingo: cada um com a sua cartela no celular; a TV canta a bola. Bateu, ainda dá tempo de quem completou junto dividir a vitória.
import { Recusa,                                                                  } from "./contrato.js?v=76cacd76d3";
import { explicar, lista, nomeDe, seg } from "./util.js?v=76cacd76d3";
// @ts-ignore: JS puro, o mesmo arquivo da página
import { FIGURAS } from "../../especiais/bingo-figuras.js?v=76cacd76d3";

                                                                                                                     
               
                                                                                                                               
                                                                                                                                                         
  
const PADRAO           = { figuras: false, vence: "linha", sozinha: false, ritmo: 1 };
const RITMO = [8, 5.5, 3.5], VENCE = ["linha", "cantos", "cheia"]         , JUNTO = seg(7);
const FALTA_O_QUE = { linha: "uma linha inteira", cantos: "os quatro cantos", cheia: "a cartela inteira" };

const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "vence") { if (!VENCE.includes(a.v           )) throw new Recusa("Escolha uma das opções."); p.vence = a.v           ; }
    else if (a.tipo === "ritmo") p.ritmo = ((p.ritmo + 1) % 3)             ;
    else if (a.tipo === "figuras" || a.tipo === "sozinha") p[a.tipo] = !p[a.tipo];
    else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "escolha", id: "vence", colunas: 1, marcada: p.vence, opcoes: [
      { v: "linha", rotulo: "➖ Uma linha", nota: "Deitada, em pé ou cruzada. Uns 3 minutos." },
      { v: "cantos", rotulo: "🔲 Quatro cantos", nota: "Só os cantos valem. Uns 4 minutos." },
      { v: "cheia", rotulo: "🟩 Cartela cheia", nota: "Tudo marcado. Uns 6 minutos." }] },
    { t: "botao", id: "figuras", rotulo: p.figuras ? "🐶 Figuras" : "🔢 Números", nota: p.figuras ? "Bom para quem ainda não lê." : "De 1 a 75." },
    { t: "botao", id: "sozinha", rotulo: p.sozinha ? "✨ Marca sozinha" : "👆 Cada um marca", nota: p.sozinha ? "É só ficar de olho e gritar Bingo!" : "Se passou, ainda dá para marcar." },
    { t: "botao", id: "ritmo", rotulo: ["🐢 Bolas devagar", "🏃 Bolas no ritmo normal", "⚡ Bolas rápidas"][p.ritmo], nota: "Vale no jogo com tempo." },
  ] }),
  papeis: () => [],
};

// ---------- a cartela ----------
/** Números: 5 por 5, cada coluna com a sua dezena (B 1 a 15, I 16 a 30...), e o meio é de graça (0). Figuras: 4 por 4. */
export const lado = (c          ) => (c.figuras ? 4 : 5);
function cartela(c          , s         )           {
  if (c.figuras) return s.varios(FIGURAS.map((_, i) => i + 1), 16);
  const colunas = [0, 1, 2, 3, 4].map((k) => s.varios(Array.from({ length: 15 }, (_, i) => k * 15 + i + 1), 5));
  return Array.from({ length: 25 }, (_, i) => (i === 12 ? 0 : colunas[i % 5][Math.floor(i / 5)]));
}
export function caminhos(c          )             {
  const n = lado(c), fila = Array.from({ length: n }, (_, i) => i);
  if (c.vence === "cheia") return [Array.from({ length: n * n }, (_, i) => i)];
  if (c.vence === "cantos") return [[0, n - 1, n * (n - 1), n * n - 1]];
  return [...fila.map((l) => fila.map((k) => l * n + k)), ...fila.map((k) => fila.map((l) => l * n + k)), fila.map((k) => k * n + k), fila.map((k) => k * n + n - 1 - k)];
}
const sairam = (e        ) => e.ordem.slice(0, e.n);
/** As casas já marcadas: as da pessoa, ou tudo o que saiu, quando a cartela marca sozinha. */
function marcadas(e        , id        )           {
  if (!e.cfg.sozinha) return e.marcas[id];
  const s = new Set([0, ...sairam(e)]);
  return e.cartas[id].flatMap((v, i) => (s.has(v) ? [i] : []));
}
const fechou = (e        , casas          ) => { const s = new Set(casas); return caminhos(e.cfg).find((c) => c.every((i) => s.has(i))) ?? null; };
/** Quantas casas faltam sair para a pessoa bater. */
export function falta(e        , id        )         {
  const s = new Set([0, ...sairam(e)]);
  return Math.min(...caminhos(e.cfg).map((c) => c.filter((i) => !s.has(e.cartas[id][i])).length));
}
/** Em que bola a cartela ficou completa. */
function quando(e        , id        )         {
  const em = new Map(e.ordem.map((v, i) => [v, i + 1])); em.set(0, 0);
  return Math.min(...caminhos(e.cfg).map((c) => Math.max(...c.map((i) => em.get(e.cartas[id][i]) ))));
}
export const nomeDaBola = (c          , v        ) => (c.figuras ? FIGURAS[v - 1][1] : `${"BINGO"[Math.floor((v - 1) / 15)]} ${v}`);

function acabar(e        ) {
  e.fase = "fim";
  const nomes = e.bateram.map((i) => nomeDe(e.js, i));
  e.texto = `${lista(nomes)} ${nomes.length > 1 ? "bateram juntos" : "bateu"} com ${e.n} ${e.cfg.figuras ? "figuras" : "bolas"}. Bingo!`;
}

const base                 = {
  numero: 80, preparo,
  iniciar(js, op, s, agora) {
    const cfg           = { ...PADRAO, ...(op.preparo                        ) };
    return {
      js, cfg, cartas: Object.fromEntries(js.map((j) => [j.id, cartela(cfg, s)])), marcas: Object.fromEntries(js.map((j) => [j.id, cfg.figuras ? [] : [12]])),
      ordem: s.embaralhar(Array.from({ length: cfg.figuras ? FIGURAS.length : 75 }, (_, i) => i + 1)), n: 0,
      fase: "sorteio", prazo: agora + seg(5), bateram: [], texto: "", longe: op.modo === "a-distancia", semTempo: !!op.semTempo, chefe: js[0].id, temTela: op.modo === "festa",
    };
  },
  turma(e, t) { e.chefe = t.anfitriao; e.temTela = !!t.temTela; },
  agir(e, id, a, _s, agora) {
    if (!e.cartas[id]) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") throw new Recusa("O bingo já acabou.");
    if (a.tipo === "marca") {
      const c = e.cartas[id], i = a.v          ;
      if (!Number.isInteger(i) || i < 0 || i >= c.length) throw new Recusa("Escolha uma casa da cartela.");
      if (c[i] !== 0 && !sairam(e).includes(c[i])) throw new Recusa("Essa ainda não saiu.");
      if (!e.marcas[id].includes(i)) e.marcas[id].push(i);
    } else if (a.tipo === "bingo") {
      if (e.bateram.includes(id)) throw new Recusa("Você já bateu!");
      if (!fechou(e, marcadas(e, id))) throw new Recusa(`Ainda não! Falta marcar ${FALTA_O_QUE[e.cfg.vence]}.`);
      e.bateram.push(id);
      if (e.bateram.length === e.js.length) return acabar(e);
      if (e.fase === "sorteio") { e.fase = "bateu"; e.prazo = agora + JUNTO; }
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "bateu") return acabar(e);
    if (e.n < e.ordem.length) { e.n++; e.prazo = agora + seg(e.n === e.ordem.length ? 20 : RITMO[e.cfg.ritmo]); return; }
    // Saiu tudo e ninguém gritou: vale quem completou primeiro.
    const cedo = Math.min(...e.js.map((j) => quando(e, j.id)));
    e.bateram = e.js.filter((j) => quando(e, j.id) === cedo).map((j) => j.id); acabar(e);
    e.texto = `Ninguém gritou Bingo! ${lista(e.bateram.map((i) => nomeDe(e.js, i)))} completou primeiro.`;
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.bateram.includes(id) ? "BINGO!" : "Fim do bingo", blocos: [{ t: "texto", v: e.texto }] };
    const m = marcadas(e, id);
    return {
      semMesa: true, som: e.fase === "bateu" ? "aplauso:" + e.bateram.length : "tique:" + e.n,
      blocos: [{ t: "especial", nome: "bingo", dados: {
        fase: e.fase, lado: lado(e.cfg), carta: e.cartas[id], marcadas: m, saiu: sairam(e), sozinha: e.cfg.sozinha, figuras: e.cfg.figuras, vence: e.cfg.vence, linha: fechou(e, m),
        bati: e.bateram.includes(id), bateram: e.bateram.map((i) => nomeDe(e.js, i)), canta: e.longe || (!e.temTela && id === e.chefe),
      } }],
    };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "BINGO!", som: "aplauso", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }] };
    const perto = e.js.map((j) => ({ id: j.id, falta: falta(e, j.id) })).sort((a, b) => a.falta - b.falta);
    return { som: e.fase === "bateu" ? "aplauso:" + e.bateram.length : "tique:" + e.n, confete: e.fase === "bateu" ? "b" + e.bateram.length : undefined, fundo: e.fase === "bateu" ? "festa" : undefined, blocos: [
      { t: "especial", nome: "bingo", dados: { tv: true, fase: e.fase, saiu: sairam(e), figuras: e.cfg.figuras, vence: e.cfg.vence, bateram: e.bateram.map((i) => nomeDe(e.js, i)), canta: true } },
      { t: "jogadores", itens: perto.map((p) => ({ id: p.id, nota: e.bateram.includes(p.id) ? "BINGO!" : p.falta ? `falta ${p.falta}` : "completou!", destaque: p.falta <= 1 })) },
    ] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.bateram, texto: e.texto } : null),
  espera: (e) => (e.fase === "sorteio" && !e.semTempo ? null : e.prazo), // com tempo, ninguém pula uma bola sem querer
  relogioCorre: (e) => e.fase === "bateu", // sem tempo, os segundos para completar junto continuam contando
  faltam: () => [],
  segredos: () => [],
  bot(e, id, s) {
    if (!e.cartas[id] || e.fase === "fim" || e.bateram.includes(id)) return null;
    if (fechou(e, marcadas(e, id))) return { tipo: "bingo" };
    const saiu = new Set(sairam(e)), livres = e.cartas[id].flatMap((v, i) => (saiu.has(v) && !e.marcas[id].includes(i) ? [i] : []));
    return !e.cfg.sozinha && livres.length ? { tipo: "marca", v: s.um(livres) } : null;
  },
};
export const jogo = explicar(base, (e, id) => e.fase === "fim" ? undefined : e.fase === "bateu"
  ? { agora: id ? "Completou também? Grite Bingo agora!" : "Alguém bateu! Mais alguém completou?", porque: "Quem completar junto divide a vitória." }
  : { agora: id ? (e.cfg.sozinha ? "Olhe a cartela e grite Bingo!" : "Toque no que sair e estiver na sua cartela.") : "Confira a sua cartela no celular.", porque: `Vence quem fechar ${FALTA_O_QUE[e.cfg.vence]}.` });
