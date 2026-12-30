// 80. Bingo: cada um com a sua cartela no celular; a TV canta a bola. Bateu, ainda dá tempo de quem completou junto dividir a vitória.
// A bola só sai quando alguém toca em "Sortear bola", na TV ou no celular de quem abriu a sala (ou no automático, se ligarem).
// Com cartelas de papel, o app é só o globo: quem comanda confere no quadro e diz se valeu.
import { PALCO, Recusa,                                                                             } from "./contrato.js?v=54c78d4f9d";
import { explicar, lista, nomeDe, seg } from "./util.js?v=54c78d4f9d";
// @ts-ignore: JS puro, o mesmo arquivo da página
import { colunaDe, erroNasFaixas, FIGURAS, letraDe, PRONTAS, quantas } from "../../especiais/bingo-figuras.js?v=54c78d4f9d";

/** papel: as cartelas são de papel. faixas: de quanto a quanto vai cada coluna. */
                                                                                                                                                                 
               
                                                                                                                               
                                                                                                                                                                                                                 
  
const PADRAO           = { papel: false, faixas: PRONTAS[75], figuras: false, vence: "linha", sozinha: false, ritmo: 1 };
const VENCE = ["linha", "cantos", "cheia"]         , JUNTO = seg(7), GIRO = seg(3), PAUSA = [7, 4, 1.5], ULTIMA = seg(20), ESQUECIDO = seg(300);
const FALTA_O_QUE = { linha: "uma linha inteira", cantos: "os quatro cantos", cheia: "a cartela inteira" };

const preparo                    = {
  novo: (_n, _s, antes) => { const p = { ...PADRAO, ...antes }; return erroNasFaixas(p.faixas, !p.papel) ? { ...p, faixas: PRONTAS[75] } : p; },
  agir(p, a) {
    if (a.tipo === "vence") { if (!VENCE.includes(a.v           )) throw new Recusa("Escolha uma das opções."); p.vence = a.v           ; }
    else if (a.tipo === "ritmo") p.ritmo = ((p.ritmo + 1) % 3)             ;
    else if (a.tipo === "cartelas") {
      if (a.v !== "celular" && a.v !== "papel") throw new Recusa("Escolha uma das opções.");
      p.papel = a.v === "papel"; if (p.papel) p.figuras = false; else if (erroNasFaixas(p.faixas, true)) p.faixas = PRONTAS[75];
    } else if (a.tipo === "faixas") {
      const erro = erroNasFaixas(a.v, !p.papel); if (erro) throw new Recusa(erro);
      p.faixas = (a.v                      ).map(([de, ate]) => [de, ate]);
    } else if (p.papel) throw new Recusa("Com cartelas de papel, isso não muda nada.");
    else if (a.tipo === "figuras" || a.tipo === "sozinha") p[a.tipo] = !p[a.tipo];
    else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "escolha", id: "cartelas", colunas: 1, marcada: p.papel ? "papel" : "celular", opcoes: [
      { v: "celular", rotulo: "📱 Cartelas no celular", nota: "O app dá uma cartela para cada um." },
      { v: "papel", rotulo: "📄 Cartelas de papel", nota: "O app só sorteia. Vocês usam as cartelas de casa." }] },
    ...(p.figuras ? [] : [{ t: "especial"         , nome: "bingo-faixas", dados: { faixas: p.faixas, papel: p.papel } }]),
    ...(p.papel ? [] : [{ t: "escolha"         , id: "vence", colunas: 1         , marcada: p.vence, opcoes: [
      { v: "linha", rotulo: "➖ Uma linha", nota: "Deitada, em pé ou cruzada. Uns 3 minutos." },
      { v: "cantos", rotulo: "🔲 Quatro cantos", nota: "Só os cantos valem. Uns 4 minutos." },
      { v: "cheia", rotulo: "🟩 Cartela cheia", nota: "Tudo marcado. Uns 6 minutos." }] },
    { t: "botao"         , id: "figuras", rotulo: p.figuras ? "🐶 Figuras" : "🔢 Números", nota: p.figuras ? "Bom para quem ainda não lê." : `São ${quantas(p.faixas)} bolas.` },
    { t: "botao"         , id: "sozinha", rotulo: p.sozinha ? "✨ Marca sozinha" : "👆 Cada um marca", nota: p.sozinha ? "É só ficar de olho e gritar Bingo!" : "Se passou, ainda dá para marcar." }]),
    { t: "botao", id: "ritmo", rotulo: ["🐢 Bolas devagar", "🏃 Bolas no ritmo normal", "⚡ Bolas rápidas"][p.ritmo], nota: "Vale quando o sorteio anda sozinho." },
  ] }),
  papeis: () => [],
};

// ---------- a cartela ----------
/** Números: 5 por 5, cada coluna com os números dela (B 1 a 15, I 16 a 30...), e o meio é de graça (0). Figuras: 4 por 4. */
export const lado = (c          ) => (c.figuras ? 4 : 5);
function cartela(c          , s         )           {
  if (c.figuras) return s.varios(FIGURAS.map((_, i) => i + 1), 16);
  const colunas = c.faixas.map(([de, ate]) => s.varios(Array.from({ length: ate - de + 1 }, (_, i) => de + i), 5));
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
export const nomeDaBola = (c          , v        ) => (c.figuras ? FIGURAS[v - 1][1] : `${letraDe(c.faixas, colunaDe(c.faixas, v))} ${v}`.trim());

const girar = (e        , agora        ) => { e.fase = "girando"; e.prazo = agora + GIRO; };
/** O sorteio e, com cartelas de papel, a conferência. */
function comandar(e        , a      , agora        ) {
  const acabou = e.n >= e.ordem.length;
  if (a.tipo === "sortear") {
    if (e.fase !== "sorteio") throw new Recusa(e.fase === "girando" ? "A bola já está saindo." : e.fase === "bateu" ? "Alguém já bateu!" : "Primeiro confira a cartela.");
    if (acabou) throw new Recusa("Já saíram todas as bolas."); girar(e, agora);
  } else if (a.tipo === "auto") {
    if (e.fase === "conferindo") throw new Recusa("Primeiro confira a cartela.");
    if (e.fase === "bateu") throw new Recusa("Alguém já bateu!");
    if (acabou) throw new Recusa("Já saíram todas as bolas.");
    e.auto = !e.auto; if (e.auto && e.fase === "sorteio") girar(e, agora);
  } else if (a.tipo === "conferir") {
    if (!e.n) throw new Recusa("Ainda não saiu nenhuma bola.");
    if (e.fase === "conferindo") throw new Recusa("Já está conferindo.");
    e.fase = "conferindo"; e.auto = false; e.som = "tambor:" + e.n;
  } else if (a.tipo === "naoValeu") { if (e.fase !== "conferindo") throw new Recusa("Agora não dá."); e.fase = "sorteio"; e.som = "errado:" + e.n; }
  else if (a.tipo === "valeu" || a.tipo === "valeuSegue") {
    if (e.fase !== "conferindo") throw new Recusa("Agora não dá.");
    const quem = Array.isArray(a.v) ? e.js.filter((j) => (a.v             ).includes(j.id)).map((j) => j.id) : [];
    e.bateram.push(...quem.filter((i) => !e.bateram.includes(i))); e.premios.push(quem.length ? lista(quem.map((i) => nomeDe(e.js, i))) : "");
    if (a.tipo === "valeuSegue" && !acabou) { e.fase = "sorteio"; e.som = "aplauso:" + e.premios.length; return; }
    e.fase = "fim"; const nomes = [...new Set(e.premios.filter(Boolean))];
    e.texto = `${nomes.length ? `${lista(nomes)}: Bingo!` : "Bingo!"} Saíram ${e.n} de ${e.ordem.length} bolas.`;
  } else if (a.tipo === "acabar") { if (!acabou) throw new Recusa("Ainda há bolas no globo."); e.fase = "fim"; e.texto = `Saíram todas as ${e.n} bolas.`; }
  else throw new Recusa("Agora não dá.");
}

function acabar(e        ) {
  e.fase = "fim";
  const nomes = e.bateram.map((i) => nomeDe(e.js, i));
  e.texto = `${lista(nomes)} ${nomes.length > 1 ? "bateram juntos" : "bateu"} com ${e.n} ${e.cfg.figuras ? "figuras" : "bolas"}. Bingo!`;
}

const papel = (e        ) => ({ papel: true, fase: e.fase, saiu: sairam(e), faixas: e.cfg.faixas, total: e.ordem.length, auto: e.auto, figuras: false });

const base                 = {
  numero: 80, preparo, telaLivre: true,
  iniciar(js, op, s, agora) {
    const cfg           = { ...PADRAO, ...(op.preparo                        ), ...(js.length ? {} : { papel: true, figuras: false }) }, bolas = cfg.figuras ? FIGURAS.map((_, i) => i + 1) : cfg.faixas.flatMap(([de, ate]) => Array.from({ length: ate - de + 1 }, (_, i) => de + i));
    return {
      js, cfg, cartas: Object.fromEntries(js.map((j) => [j.id, cfg.papel ? [] : cartela(cfg, s)])), marcas: Object.fromEntries(js.map((j) => [j.id, cfg.figuras ? [] : [12]])),
      ordem: s.embaralhar(bolas), n: 0, auto: false, premios: [],
      fase: "sorteio", prazo: agora + ESQUECIDO, bateram: [], texto: "", longe: op.modo === "a-distancia", chefe: js[0]?.id ?? "", temTela: op.modo === "festa",
    };
  },
  turma(e, t) {
    e.chefe = t.anfitriao; e.temTela = !!t.temTela; if (e.fase === "fim") return;
    // Quem virou a tela principal para de jogar, e quem chegou no meio não tem cartela: só acompanha. Quem já bateu fica.
    const agora = e.cfg.papel ? t.js : t.js.filter((j) => e.cartas[j.id]); e.js = [...agora, ...e.js.filter((j) => e.bateram.includes(j.id) && !agora.some((x) => x.id === j.id))];
  },
  agir(e, id, a, _s, agora) {
    if (!e.cartas[id] && id !== PALCO && id !== e.chefe) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") throw new Recusa("O bingo já acabou.");
    if (e.cfg.papel || a.tipo === "sortear" || a.tipo === "auto") { if (id !== e.chefe && id !== PALCO) throw new Recusa("Sorteia quem abriu a sala, ou a TV."); return comandar(e, a, agora); }
    if (!e.js.some((j) => j.id === id) || !e.cartas[id]) throw new Recusa("Você joga no próximo.");
    if (a.tipo === "marca") {
      const c = e.cartas[id], i = a.v          ;
      if (!Number.isInteger(i) || i < 0 || i >= c.length) throw new Recusa("Escolha uma casa da cartela.");
      if (c[i] !== 0 && !sairam(e).includes(c[i])) throw new Recusa("Essa ainda não saiu.");
      if (!e.marcas[id].includes(i)) e.marcas[id].push(i);
    } else if (a.tipo === "bingo") {
      if (e.bateram.includes(id)) throw new Recusa("Você já bateu!");
      if (!fechou(e, marcadas(e, id))) throw new Recusa(`Ainda não! Falta marcar ${FALTA_O_QUE[e.cfg.vence]}.`);
      e.bateram.push(id);
      if (e.js.every((j) => e.bateram.includes(j.id))) return acabar(e);
      if (e.fase !== "bateu") { e.fase = "bateu"; e.auto = false; e.prazo = agora + JUNTO; }
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "bateu") return acabar(e);
    if (e.fase === "girando") { const ultima = ++e.n >= e.ordem.length; e.fase = "sorteio"; e.prazo = agora + (ultima ? ULTIMA : e.auto ? seg(PAUSA[e.cfg.ritmo]) : ESQUECIDO); if (ultima) e.auto = false; return; }
    if (e.fase === "sorteio" && e.auto) return girar(e, agora);
    if (e.cfg.papel) return; // espera alguém tocar em Sortear
    if (e.n < e.ordem.length) { e.auto = true; return girar(e, agora); } // cinco minutos sem ninguém tocar: anda sozinho, para a sala não ficar presa
    if (!e.js.length) { e.fase = "fim"; e.texto = `Saíram todas as ${e.n} bolas.`; return; }
    // Saiu tudo e ninguém gritou: vale quem completou primeiro.
    const cedo = Math.min(...e.js.map((j) => quando(e, j.id)));
    e.bateram = e.js.filter((j) => quando(e, j.id) === cedo).map((j) => j.id); acabar(e);
    e.texto = `Ninguém gritou Bingo! ${lista(e.bateram.map((i) => nomeDe(e.js, i)))} completou primeiro.`;
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.bateram.includes(id) ? "BINGO!" : "Fim do bingo", blocos: [{ t: "texto", v: e.texto }] };
    if (e.cfg.papel || !e.cartas[id]) return { semMesa: true, som: e.som, blocos: [{ t: "especial", nome: "bingo", dados: {
      ...papel(e), semCartela: !e.cfg.papel, figuras: e.cfg.figuras, chefe: id === e.chefe, canta: e.longe || (!e.temTela && id === e.chefe), globo: e.longe || !e.temTela, gente: id === e.chefe ? e.js.map((j) => ({ id: j.id, nome: j.nome })) : [],
    } }] };
    const m = marcadas(e, id);
    return {
      semMesa: true, som: e.fase === "bateu" ? "aplauso:" + e.bateram.length : "tique:" + e.n,
      blocos: [{ t: "especial", nome: "bingo", dados: {
        fase: e.fase, lado: lado(e.cfg), carta: e.cartas[id], marcadas: m, saiu: sairam(e), sozinha: e.cfg.sozinha, figuras: e.cfg.figuras, faixas: e.cfg.faixas, vence: e.cfg.vence, linha: fechou(e, m), chefe: id === e.chefe, auto: e.auto, total: e.ordem.length,
        bati: e.bateram.includes(id), bateram: e.bateram.map((i) => nomeDe(e.js, i)), canta: e.longe || (!e.temTela && id === e.chefe),
      } }],
    };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "BINGO!", som: "aplauso", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }] };
    if (e.cfg.papel) return { som: e.som, confete: e.premios.length ? "p" + e.premios.length : undefined, blocos: [{ t: "especial", nome: "bingo", dados: { tv: true, cheia: true, canta: true, ...papel(e), chefe: true, gente: e.js.map((j) => ({ id: j.id, nome: j.nome })) } }] };
    return { som: e.fase === "bateu" ? "aplauso:" + e.bateram.length : "tique:" + e.n, confete: e.fase === "bateu" ? "b" + e.bateram.length : undefined, fundo: e.fase === "bateu" ? "festa" : undefined, blocos: [
      { t: "especial", nome: "bingo", dados: { tv: true, cheia: true, chefe: true, auto: e.auto, total: e.ordem.length, faixas: e.cfg.faixas, fase: e.fase, saiu: sairam(e), figuras: e.cfg.figuras, vence: e.cfg.vence, bateram: e.bateram.map((i) => nomeDe(e.js, i)), canta: true } },
    ] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.bateram, texto: e.texto } : null),
  espera: (e) => (e.fase === "bateu" ? e.prazo : null), // ninguém pula uma bola sem querer
  relogioCorre: () => true, // o giro e os segundos para completar junto
  semContagem: true,
  faltam: () => [],
  segredos: () => [],
  bot(e, id, s) {
    if (e.cfg.papel) return id !== e.chefe || e.fase === "fim" ? null : e.fase === "conferindo" ? { tipo: "valeu", v: [s.um(e.js).id] } : e.fase === "girando" ? null : { tipo: e.n >= e.ordem.length * 0.6 ? "conferir" : "sortear" };
    if (!e.cartas[id] || e.fase === "fim" || e.bateram.includes(id)) return null;
    if (fechou(e, marcadas(e, id))) return { tipo: "bingo" };
    const saiu = new Set(sairam(e)), livres = e.cartas[id].flatMap((v, i) => (saiu.has(v) && !e.marcas[id].includes(i) ? [i] : []));
    if (!e.cfg.sozinha && livres.length) return { tipo: "marca", v: s.um(livres) };
    return id === e.chefe && e.fase === "sorteio" && e.n < e.ordem.length ? { tipo: "sortear" } : null;
  },
};
export const jogo = explicar(base, (e, id) => e.fase === "fim" ? undefined : e.cfg.papel
  ? { agora: id === e.chefe ? "Toque em Sortear bola. Alguém gritou? Toque em Alguém bateu." : "Marque a sua cartela de papel e grite Bingo!", porque: "Dá para sortear pela TV ou pelo celular de quem abriu a sala." }
  : e.fase === "bateu"
  ? { agora: id ? "Completou também? Grite Bingo agora!" : "Alguém bateu! Mais alguém completou?", porque: "Quem completar junto divide a vitória." }
  : { agora: id ? (e.cfg.sozinha ? "Olhe a cartela e grite Bingo!" : "Toque no que sair e estiver na sua cartela.") : "Confira a sua cartela no celular.", porque: `Vence quem fechar ${FALTA_O_QUE[e.cfg.vence]}.` });
