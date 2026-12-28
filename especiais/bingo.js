// Bingo. No celular: a bola da vez, a cartela e o botão. Na TV: a bola gigante e o quadro com tudo o que já saiu.
import { h } from "../comum/h.js?v=2917761bb5";
import { estaMudo } from "../comum/som.js?v=2917761bb5";
import { FIGURAS } from "../especiais/bingo-figuras.js?v=2917761bb5";
export const css = true;

const LETRAS = "BINGO", letra = (v) => Math.floor((v - 1) / 15);
const nome = (d, v) => (d.figuras ? FIGURAS[v - 1][1] : `${LETRAS[letra(v)]}, ${v}`);
function cantar(texto) {
  if (estaMudo() || !("speechSynthesis" in window)) return;
  const f = new SpeechSynthesisUtterance(texto); f.lang = "pt-BR"; f.rate = 0.95;
  f.voice = speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-") === "pt-BR") ?? null;
  speechSynthesis.cancel(); speechSynthesis.speak(f);
}
const bola = (d, v, classe = "") => v === undefined ? h("div", { class: "bg-bola vazia " + classe }, h("b", {}, "?"))
  : d.figuras ? h("div", { class: "bg-bola fig " + classe, "data-c": v % 5 }, h("b", {}, FIGURAS[v - 1][0])) : h("div", { class: "bg-bola " + classe, "data-c": letra(v) }, h("small", {}, LETRAS[letra(v)]), h("b", {}, String(v)));

export function montar(el, dados, api) {
  let d = dados, cantada = dados.saiu.length, celebrou = dados.fase === "bateu", todas = false;
  const caixa = h("div", { class: "bg" + (d.tv ? " bg-tv" : "") }), alto = h("div", { class: "bg-alto" }), corpo = h("div", { class: "bg-corpo" }), pe = h("div", { class: "bg-pe" });
  caixa.append(alto, corpo, pe); el.append(caixa);

  const quadro = () => {
    const saiu = new Set(d.saiu), ultima = d.saiu.at(-1);
    if (d.figuras) return h("div", { class: "bg-quadro figs" }, FIGURAS.map(([f], i) => h("span", { class: (saiu.has(i + 1) ? "foi" : "") + (ultima === i + 1 ? " ja" : "") }, f)));
    return h("div", { class: "bg-quadro" }, [...LETRAS].map((l, c) => h("div", { "data-c": c }, h("strong", {}, l), Array.from({ length: 15 }, (_, i) => c * 15 + i + 1).map((v) => h("span", { class: (saiu.has(v) ? "foi" : "") + (ultima === v ? " ja" : "") }, String(v))))));
  };
  const cartela = () => {
    const m = new Set(d.marcadas), linha = new Set(d.linha ?? []);
    return h("div", { class: "bg-cartela" + (d.figuras ? " figs" : "") }, !d.figuras && [...LETRAS].map((l, c) => h("strong", { "data-c": c }, l)),
      d.carta.map((v, i) => h("button", { type: "button", class: "bg-casa" + (m.has(i) ? " sim" : "") + (linha.has(i) ? " fecha" : ""), "data-i": i, "aria-pressed": m.has(i) ? "true" : "false", "aria-label": v ? nome(d, v) + (m.has(i) ? ", marcado" : "") : "grátis",
        onclick: () => { if (!m.has(i) && !d.sozinha) { if (d.saiu.includes(v)) api.som("certo", 0.5); api.enviar("marca", i); } } }, v ? (d.figuras ? FIGURAS[v - 1][0] : String(v)) : "⭐")));
  };
  function desenhar() {
    const ult = d.saiu.at(-1), antes = d.saiu.slice(0, -1).reverse().slice(0, d.tv ? 5 : 4), bateu = d.fase === "bateu";
    const aviso = bateu ? `BINGO! ${d.bateram.join(", ")}` : ult === undefined ? "Preparem as cartelas!" : d.figuras ? nome(d, ult) : "";
    alto.replaceChildren(bola(d, ult, "grande"), h("div", { class: "bg-lado" }, aviso && h("p", { class: "bg-aviso" + (bateu ? " festa" : "") }, aviso), h("div", { class: "bg-antes" }, antes.map((v) => bola(d, v)))));
    caixa.dataset.fase = d.fase;
    if (d.tv) return corpo.replaceChildren(quadro());
    corpo.replaceChildren(todas ? quadro() : cartela());
    const m = new Set(d.marcadas), esquecidas = d.sozinha ? 0 : d.carta.filter((v, i) => d.saiu.includes(v) && !m.has(i)).length;
    pe.replaceChildren(
      h("button", { type: "button", class: "bg-bingo" + (d.linha && !d.bati ? " pode" : ""), disabled: d.bati, onclick: () => api.enviar("bingo") }, d.bati ? "Você bateu! 🎉" : "BINGO!"),
      h("div", { class: "bg-fim-linha" }, h("p", { class: "bg-dica" }, d.bati ? "Esperando os outros." : esquecidas ? `👀 ${esquecidas} para marcar` : d.linha ? "Completou! Grite!" : d.saiu.length ? "Tudo marcado" : "Toque no que sair"),
        h("button", { type: "button", class: "bg-todas", onclick: () => { todas = !todas; desenhar(); } }, todas ? "Voltar à cartela" : "Ver o que saiu")));
  }
  desenhar();
  return {
    atualizar(n) {
      d = n; desenhar();
      if (d.canta && d.saiu.length > cantada) cantar(nome(d, d.saiu.at(-1)));
      if (d.canta && d.fase === "bateu" && !celebrou) cantar("Bingo!");
      cantada = d.saiu.length; celebrou = d.fase === "bateu";
    },
    desmontar() { window.speechSynthesis?.cancel(); caixa.remove(); },
  };
}
