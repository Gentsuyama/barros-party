// 34. Memória do Caos: olhe a cena, ela some e volta diferente. Marque o que mudou.
import { Recusa,                                                    } from "./contrato.js?v=4dcc2e86f7";
import { melhores, nomeDe, placar, quemFalta, seg, pontosDe } from "./util.js?v=4dcc2e86f7";

               
                                                                                                                      
                                                  
                                                                                                              
  

const RODADAS = 6;
const COLUNAS = 3;
const CASAS = [9, 9, 12, 12, 12, 12];
const MUDAM = [2, 2, 3, 3, 4, 4];
// Figuras bem diferentes entre si, para a resposta não depender de olho de lince.
const FIGURAS = ["🐱", "🐶", "🐸", "🐘", "🦆", "🐟", "🐝", "🐢", "🍎", "🍌", "🍇", "🥕", "🍕", "🍩", "🍦", "⚽", "🎈", "🎁", "🎸", "🥁", "🚗", "🚲", "⛵", "🚀", "🏠", "🌵", "🌻", "🌙", "☀️", "⭐", "☂️", "👟", "🎩", "👓", "🔑", "⏰", "📚", "✏️", "🧸", "🪁", "🧦", "🥄", "🍄", "❄️", "🌈", "🐙"];
const VAZIO = "";

export function cena(s         , casas        , quantas        ) {
  const figs = s.varios(FIGURAS, casas + quantas);
  const antes = figs.slice(0, casas), depois = [...antes], novas = figs.slice(casas);
  const alvos = s.varios(Array.from({ length: casas }, (_, i) => i), quantas);
  let i = 0;
  while (i < alvos.length) {
    const tipo = s.um(alvos.length - i >= 2 ? ["troca", "some", "lugar"] : ["troca", "some"]);
    if (tipo === "lugar") { const a = alvos[i], b = alvos[i + 1]; depois[a] = antes[b]; depois[b] = antes[a]; i += 2; }
    else { depois[alvos[i]] = tipo === "some" ? VAZIO : novas[i]; i++; }
  }
  return { antes, depois, mudou: [...alvos].sort((a, b) => a - b) };
}

const acertos = (e        , id        ) => (e.marcas[id] ?? []).filter((i) => e.mudou.includes(i)).length;
const quadro = (itens          , extra                          = {}) =>
  ({ t: "especial"         , nome: "cena", dados: { itens, colunas: COLUNAS, ...extra } });

function abrir(e        , s         , agora        ) {
  Object.assign(e, cena(s, CASAS[e.rodada], MUDAM[e.rodada]));
  e.marcas = {}; e.fase = "olhar"; e.prazo = agora + seg(10);
}
function revelar(e        , agora        ) {
  for (const j of e.js) e.pontos[j.id] = (e.pontos[j.id] ?? 0) + acertos(e, j.id);
  e.fase = "revelar"; e.prazo = agora + seg(10);
}
function acabar(e        ) {
  e.fase = "fim";
  e.vencedores = melhores(e.js, e.pontos);
  e.texto = e.vencedores.length
    ? `${e.vencedores.map((i) => nomeDe(e.js, i)).join(" e ")} ${e.vencedores.length > 1 ? "acharam" : "achou"} mais mudanças: ${e.pontos[e.vencedores[0]]}!`
    : "O caos venceu: ninguém achou nenhuma mudança.";
}

export const jogo                 = {
  numero: 34,
  iniciar(js, op, s, agora) {
    const e         = {
      js, rodada: 0, antes: [], depois: [], mudou: [], marcas: {}, pontos: {}, grande: op.modo === "festa",
      fase: "olhar", prazo: 0, vencedores: [], texto: "",
    };
    abrir(e, s, agora);
    return e;
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase !== "marcar" || a.tipo !== "marcar") throw new Recusa("Agora não dá.");
    if (id in e.marcas) throw new Recusa("Sua resposta já foi.");
    const v = a.v, k = e.mudou.length;
    if (!Array.isArray(v) || v.length < 1 || v.length > k || new Set(v).size !== v.length
      || !v.every((x) => Number.isInteger(x) && x >= 0 && x < e.depois.length)) throw new Recusa(`Marque até ${k}.`);
    e.marcas[id] = [...(v            )];
    if (e.js.every((j) => j.id in e.marcas)) revelar(e, agora);
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "olhar") { e.fase = "apagou"; e.prazo = agora + seg(3); }
    else if (e.fase === "apagou") { e.fase = "marcar"; e.prazo = agora + seg(30); }
    else if (e.fase === "marcar") revelar(e, agora);
    else if (e.rodada + 1 >= RODADAS) acabar(e);
    else { e.rodada++; abrir(e, s, agora); }
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Fim do caos", blocos: [{ t: "texto", v: e.texto }] };
    if (e.fase === "olhar") return { titulo: "Olhe a cena!", prazo: e.prazo, blocos: [{ t: "emoji", v: "👀" }, { t: "texto", v: "Guarde bem o lugar de cada coisa." }] };
    if (e.fase === "apagou") return { titulo: "Sumiu!", prazo: e.prazo, blocos: [{ t: "emoji", v: "🙈" }] };
    const k = e.mudou.length;
    if (e.fase === "marcar") {
      if (id in e.marcas) return { titulo: "Resposta enviada", prazo: e.prazo, blocos: [quadro(e.depois, { marcadas: e.marcas[id] })] };
      return { titulo: `O que mudou? (${k})`, prazo: e.prazo, blocos: [quadro(e.depois, { marcar: k, rodada: e.rodada, fim: e.prazo })] };
    }
    const n = acertos(e, id);
    return { titulo: `Você achou ${n} de ${k}`, prazo: e.prazo, som: (n ? "certo:" : "errado:") + e.rodada, blocos: [quadro(e.depois, { certas: e.mudou, marcadas: e.marcas[id] ?? [] })] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "Fim do caos", som: "aplauso", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placar(e.js, e.pontos)] };
    const rodada = `Cena ${e.rodada + 1} de ${RODADAS}`;
    if (e.fase === "olhar") return { titulo: rodada, prazo: e.prazo, som: "tique:" + e.rodada, blocos: [quadro(e.antes)] };
    if (e.fase === "apagou") return { titulo: "Cadê?", prazo: e.prazo, fundo: "noite", som: "susto:" + e.rodada, blocos: [{ t: "emoji", v: "🙈" }] };
    if (e.fase === "marcar") return { titulo: `Mudaram ${e.mudou.length}!`, prazo: e.prazo, blocos: [
      // Sem tela grande, a grade de marcar já está no celular.
      e.grande ? quadro(e.depois) : { t: "texto"         , v: "Marque no celular o que mudou.", tom: "grande"          },
      quemFalta(e.js, (i) => i in e.marcas)] };
    return { titulo: "Antes e depois", prazo: e.prazo, som: "tambor:" + e.rodada, blocos: [
      quadro(e.depois, { certas: e.mudou, antes: e.antes }), placar(e.js, e.pontos)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  relogioCorre: (e) => e.fase === "apagou", // o susto de 3 segundos faz parte
  placar: (e) => pontosDe(e.js, e.pontos),
  segredos: () => [],
  bot(e, id, s) {
    if (e.fase !== "marcar" || !e.js.some((j) => j.id === id) || id in e.marcas) return null;
    return { tipo: "marcar", v: s.varios(Array.from({ length: e.depois.length }, (_, i) => i), e.mudou.length) };
  },
};
