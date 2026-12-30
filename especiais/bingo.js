// Bingo. No celular: a bola da vez, a cartela e o botão (ou, com cartelas de papel, o comando do sorteio). Na TV: o globo girando e o quadro com tudo o que já saiu.
import { h } from "../comum/h.js?v=54c78d4f9d";
import { estaMudo } from "../comum/som.js?v=54c78d4f9d";
import { colunaDe, FIGURAS, letraDe } from "../especiais/bingo-figuras.js?v=54c78d4f9d";
import { corDaColuna, globo } from "../especiais/bingo/globo.js?v=54c78d4f9d";
export const css = true;

const letra = (d, v) => letraDe(d.faixas, colunaDe(d.faixas, v));
const nome = (d, v) => (d.figuras ? FIGURAS[v - 1][1] : [letra(d, v), v].filter(Boolean).join(", "));
function cantar(texto) {
  if (estaMudo() || !("speechSynthesis" in window)) return;
  const f = new SpeechSynthesisUtterance(texto); f.lang = "pt-BR"; f.rate = 0.95;
  f.voice = speechSynthesis.getVoices().find((v) => v.lang.replace("_", "-") === "pt-BR") ?? null;
  speechSynthesis.cancel(); speechSynthesis.speak(f);
}
const tinta = (e, k) => { e.style.setProperty("--c", corDaColuna(k)); return e; };
const bola = (d, v, classe = "") => v === undefined ? h("div", { class: "bg-bola vazia " + classe }, h("b", {}, "?"))
  : d.figuras ? tinta(h("div", { class: "bg-bola fig " + classe }, h("b", {}, FIGURAS[v - 1][0])), v % 5) : tinta(h("div", { class: "bg-bola " + classe }, letra(d, v) && h("small", {}, letra(d, v)), h("b", {}, String(v))), colunaDe(d.faixas, v));
/** Do jeito que o globo desenha. */
const doGlobo = (d, v) => (d.figuras ? { v, txt: FIGURAS[v - 1][0], figura: true, letra: "", cor: corDaColuna(v % 5) } : { v, txt: String(v), letra: letra(d, v), cor: corDaColuna(colunaDe(d.faixas, v)) });
const todasAsBolas = (d) => (d.figuras ? FIGURAS.map((_, i) => i + 1) : d.faixas.flatMap(([de, ate]) => Array.from({ length: ate - de + 1 }, (_, i) => de + i)));

export function montar(el, dados, api) {
  let d = dados, cantada = dados.saiu.length, celebrou = dados.fase === "bateu" || dados.fase === "conferindo", todas = false, voz = 0, espera = 0, barulho = 0, quem = new Set();
  const caixa = h("div", { class: "bg" + (d.tv ? " bg-tv" : "") + (d.papel ? " bg-papel" : "") }), alto = h("div", { class: "bg-alto" }), corpo = h("div", { class: "bg-corpo" }), pe = h("div", { class: "bg-pe" });
  caixa.append(alto, corpo, pe); el.append(caixa);
  let g = null; const temGlobo = d.tv || d.globo;
  if (temGlobo) {
    const tela = h("div", { class: "bg-globo", role: "img", "aria-label": "Globo do bingo" }); caixa.prepend(tela); caixa.classList.add("com-globo");
    const saiu = new Set(d.saiu); g = globo(tela, todasAsBolas(d).filter((v) => !saiu.has(v)).map((v) => doGlobo(d, v))); if (d.saiu.length) g.tirar(d.saiu.at(-1), bola(d, d.saiu.at(-1)), true); girar();
  }
  /** O que já pode aparecer: com o globo na tela, o número só acende quando a bola chega à frente. */
  const vistas = () => (espera ? d.saiu.slice(0, -1) : d.saiu);
  function girar() {
    if (!g) return;
    if (d.fase === "girando") { g.girar(5000); if (!barulho && d.canta) barulho = setInterval(() => api.som("bolinhas", 0.7), 260); } else { g.parar(); clearInterval(barulho); barulho = 0; }
  }

  // ---------- o quadro: uma coluna para cada coluna da cartela ----------
  const quadro = () => {
    const saiu = new Set(vistas()), ultima = vistas().at(-1), casa = (v, t) => h("span", { class: (saiu.has(v) ? "foi" : "") + (ultima === v ? " ja" : "") }, t);
    if (d.figuras) return h("div", { class: "bg-quadro figs" }, FIGURAS.map(([f], i) => casa(i + 1, f)));
    const maior = Math.max(...d.faixas.map(([de, ate]) => ate - de + 1)), n = d.faixas.length, sub = d.tv ? Math.ceil(maior / 15) : Math.max(1, Math.min(Math.ceil(maior / 5), Math.floor(10 / n)));
    const q = h("div", { class: "bg-quadro" }, d.faixas.map(([de, ate], k) => { const c = tinta(h("div", {}, h("strong", {}, letraDe(d.faixas, k) || (d.tv || n < 6 ? `${de} a ${ate}` : "\u00a0")), Array.from({ length: ate - de + 1 }, (_, i) => casa(de + i, String(de + i)))), k); c.style.gridTemplateColumns = `repeat(${sub}, minmax(0, 1fr))`; return c; }));
    q.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`; q.dataset.linhas = Math.ceil(maior / sub) + 1; q.dataset.colunas = n * sub; q.dataset.digitos = String(Math.max(...d.faixas.map((f) => f[1]))).length; return q;
  };
  /** Na TV, a letra do quadro cresce até encher o lugar. */
  function encher() {
    const q = corpo.firstElementChild; if (!d.tv || !q) return; const { clientWidth: w, clientHeight: a } = corpo;
    if (d.figuras) { const c = w > a ? 8 : 5, l = Math.ceil(FIGURAS.length / c); q.style.gridTemplateColumns = `repeat(${c}, 1fr)`; q.style.fontSize = Math.floor(Math.min(w / c / 2.45, a / l / 2.3)) + "px"; return; }
    const { linhas, colunas, digitos } = q.dataset; q.style.fontSize = Math.floor(Math.min((a / linhas) * 0.67, (w / colunas) / (digitos * 0.62 + 0.35))) + "px";
    const curto = d.faixas.length === 5; for (const s of q.querySelectorAll("strong")) s.style.fontSize = curto ? "" : Math.floor(Math.min((a / linhas) * 0.6, w / d.faixas.length / 4.4)) + "px";
  }
  const olho = new ResizeObserver(encher); olho.observe(corpo);

  const cartela = () => {
    const m = new Set(d.marcadas), linha = new Set(d.linha ?? []);
    return h("div", { class: "bg-cartela" + (d.figuras ? " figs" : "") }, !d.figuras && [..."BINGO"].map((l, c) => tinta(h("strong", {}, l), c)),
      d.carta.map((v, i) => h("button", { type: "button", class: "bg-casa" + (m.has(i) ? " sim" : "") + (linha.has(i) ? " fecha" : ""), "data-i": i, "aria-pressed": m.has(i) ? "true" : "false", "aria-label": v ? nome(d, v) + (m.has(i) ? ", marcado" : "") : "grátis",
        onclick: () => { if (!m.has(i) && !d.sozinha) { if (d.saiu.includes(v)) api.som("certo", 0.5); api.enviar("marca", i); } } }, v ? (d.figuras ? FIGURAS[v - 1][0] : String(v)) : "⭐")));
  };

  // ---------- cartelas de papel: o comando de quem abriu a sala ----------
  const bt = (t, tipo, classe = "bg-todas", off = false, v) => h("button", { type: "button", class: classe, disabled: off, onclick: () => api.enviar(tipo, v?.()) }, t);
  const sortear = (classe) => bt(d.fase === "girando" ? "Girando..." : "Sortear bola", "sortear", classe + (d.fase === "sorteio" ? " firme" : d.fase === "bateu" ? " apagado" : ""), d.fase !== "sorteio" || d.saiu.length >= d.total), sozinho = () => bt(d.auto ? "⏸ Parar" : "▶ Sortear sozinho", "auto", "bg-todas", d.fase === "bateu" || d.saiu.length >= d.total);
  function comando() {
    const acabou = d.saiu.length >= d.total;
    if (!d.chefe) return [h("p", { class: "bg-dica" }, d.fase === "conferindo" ? "Conferindo a cartela..." : d.semCartela ? "Este bingo já começou. Você ganha uma cartela no próximo." : "Marque a sua cartela de papel. Completou? Grite Bingo!")];
    if (d.fase === "conferindo") {
      const lista = () => [...quem].filter((i) => d.gente.some((p) => p.id === i));
      return [h("p", { class: "bg-aviso" }, "Quem bateu?"), h("div", { class: "bg-gente" }, d.gente.map((p) => h("button", { type: "button", class: "bg-todas", "aria-pressed": quem.has(p.id) ? "true" : "false", onclick: () => { if (!quem.delete(p.id)) quem.add(p.id); desenhar(); } }, p.nome))),
        h("p", { class: "bg-dica leve" }, "Não está na lista? É só não marcar ninguém."),
        bt("✅ Valeu! Fim do bingo", "valeu", "bg-bingo firme longo", false, lista), h("div", { class: "bg-dois" }, !acabou && bt("Valeu, e continua", "valeuSegue", "bg-todas", false, lista), bt("Não valeu", "naoValeu"))];
    }
    return [acabou && !d.semCartela ? bt("Encerrar", "acabar", "bg-bingo") : sortear("bg-bingo"),
      h("div", { class: "bg-dois" }, !acabou && sozinho(), !d.semCartela && bt("🎉 Alguém bateu", "conferir", "bg-todas", !d.saiu.length))];
  }

  /** Os botões são refeitos a cada bola: quem usa o controle remoto da TV ou o teclado não perde o lugar. */
  function desenhar() {
    const foco = pe.contains(document.activeElement) ? [...pe.querySelectorAll("button")].indexOf(document.activeElement) : -1; refazer();
    const b = foco < 0 ? null : pe.querySelectorAll("button")[foco]; if (b && !b.disabled) b.focus({ preventScroll: true }); else if (foco >= 0) { pe.tabIndex = -1; pe.focus({ preventScroll: true }); }
  }
  function refazer() {
    const ja = vistas(), ult = ja.at(-1), antes = ja.slice(0, -1).reverse().slice(0, d.tv ? 5 : 4), bateu = d.fase === "bateu", confere = d.fase === "conferindo", total = d.total ?? todasAsBolas(d).length;
    const aviso = bateu ? `BINGO! ${d.bateram.join(", ")}` : confere ? "BINGO! Conferindo a cartela" : ult === undefined ? "Preparem as cartelas!" : d.figuras ? nome(d, ult) : "";
    alto.replaceChildren(...[!temGlobo && bola(d, ult, "grande"), h("div", { class: "bg-lado" }, aviso && h("p", { class: "bg-aviso" + (bateu || confere ? " festa" : "") }, aviso),
      (d.tv || d.papel) && ult !== undefined && h("p", { class: "bg-conta" }, `Saíram ${ja.length} de ${total}`), h("div", { class: "bg-antes" }, antes.map((v) => bola(d, v))))].filter(Boolean));
    caixa.dataset.fase = d.fase;
    corpo.replaceChildren(d.tv || d.papel || todas ? quadro() : cartela()); encher();
    if (d.tv && !d.papel) return pe.replaceChildren(h("div", { class: "bg-dois" }, sortear("bg-bingo"), sozinho()));
    if (d.papel) return pe.replaceChildren(...comando());
    const m = new Set(d.marcadas), esquecidas = d.sozinha ? 0 : d.carta.filter((v, i) => d.saiu.includes(v) && !m.has(i)).length;
    pe.replaceChildren(
      h("button", { type: "button", class: "bg-bingo" + (d.linha && !d.bati ? " pode" : ""), disabled: d.bati, onclick: () => api.enviar("bingo") }, d.bati ? "Você bateu! 🎉" : "BINGO!"),
      d.chefe ? h("div", { class: "bg-fim-linha chefe" }, sortear("bg-todas"), h("button", { type: "button", class: "bg-todas", disabled: d.fase === "bateu" || d.saiu.length >= d.total, onclick: () => api.enviar("auto") }, d.auto ? "⏸ Parar" : "▶ Sozinho"), h("button", { type: "button", class: "bg-todas", onclick: () => { todas = !todas; desenhar(); } }, todas ? "Cartela" : esquecidas ? `Saiu (👀 ${esquecidas})` : "O que saiu"))
      : h("div", { class: "bg-fim-linha" }, h("p", { class: "bg-dica" }, d.bati ? "Esperando os outros." : esquecidas ? `👀 ${esquecidas} para marcar` : d.linha ? "Completou! Grite!" : d.saiu.length ? "Tudo marcado" : "Toque no que sair"),
        h("button", { type: "button", class: "bg-todas", onclick: () => { todas = !todas; desenhar(); } }, todas ? "Voltar à cartela" : "Ver o que saiu")));
  }
  desenhar();
  return {
    atualizar(n) {
      if (n.fase === "conferindo" && d.fase !== "conferindo") quem = new Set();
      d = n; const nova = d.saiu.length > cantada, festa = d.fase === "bateu" || d.fase === "conferindo";
      if (nova && g) { clearTimeout(espera); g.tirar(d.saiu.at(-1), bola(d, d.saiu.at(-1))); espera = setTimeout(() => { espera = 0; desenhar(); }, 1050); }
      girar(); desenhar();
      if (d.canta && nova) { clearTimeout(voz); voz = setTimeout(() => cantar(nome(d, d.saiu.at(-1))), g ? 900 : 0); } // a voz espera a bola chegar à frente
      if (d.canta && festa && !celebrou) { clearTimeout(voz); cantar("Bingo!"); }
      cantada = d.saiu.length; celebrou = festa;
    },
    desmontar() { clearTimeout(voz); clearTimeout(espera); clearInterval(barulho); olho.disconnect(); g?.fim(); window.speechSynthesis?.cancel(); caixa.remove(); },
  };
}
