// Cartas ilustradas na mesa ou na mão. Celular: toque para ver grande e confirmar. TV: as cartas enchem a tela.
// dados: { cartas: [{ v, n, src, alt, cor, virada, nova, minha, dono, certa, votos }], acao, marcada, botao, chave, grande, colunas }. colunas: a mesma grade em todos os aparelhos
import { boneco, h } from "../comum/h.js?v=4ee0696329";

export const css = true;
const SINAL = { a: "★", b: "♥", n: "○", x: "✖" };
const NOME = { a: "Time Amarelo", b: "Time Vermelho", n: "ninguém", x: "armadilha" };

export function montar(raiz, dados, api) {
  let d = dados, janela = null, aberta = null, chave = false;
  const grade = h("div", { class: "cartas" + (api.palco ? " no-palco" : "") });
  const olho = h("button", { type: "button", class: "bt olho" }, "👁 Segure para ver as cores");
  const segura = (v) => () => { chave = v; pintar(); };
  olho.addEventListener("pointerdown", segura(true));
  for (const x of ["pointerup", "pointerleave", "pointercancel", "blur", "keyup"]) olho.addEventListener(x, segura(false));
  olho.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") segura(true)(); });
  olho.addEventListener("contextmenu", (e) => e.preventDefault());
  raiz.append(grade, olho);
  const pessoa = (id) => api.jogadores.find((j) => j.id === id);
  const podeEscolher = (c) => !!d.acao && !c.minha && !c.virada;

  function fechar() { const j = janela; janela = aberta = null; if (j) { j.close(); j.remove(); } }
  function abrir(c) {
    fechar(); aberta = c.v;
    janela = h("dialog", { class: "carta-grande", onclick: (e) => { if (e.target === janela) fechar(); }, oncancel: (e) => { e.preventDefault(); fechar(); } },
      h("img", { src: c.src, alt: c.alt ?? "" }),
      h("div", { class: "linha" }, h("button", { type: "button", class: "bt", onclick: fechar }, "Voltar"),
        podeEscolher(c) && h("button", { type: "button", class: "bt forte", onclick: () => { api.enviar(d.acao, c.v); fechar(); } }, d.botao ?? "Escolher")));
    document.body.append(janela); janela.showModal();
  }

  const pecas = [];
  function pintar() {
    while (pecas.length > d.cartas.length) pecas.pop().el.remove();
    d.cartas.forEach((c, i) => {
      const cor = c.cor ?? (chave && d.chave ? d.chave[i] : undefined), texto = JSON.stringify([c, cor, d.marcada === c.v, !!d.acao]);
      if (pecas[i]?.texto === texto) return;
      const gente = (c.votos ?? []).map(pessoa).filter(Boolean), dono = c.dono && pessoa(c.dono);
      const el = h(api.palco ? "div" : "button", { type: api.palco ? null : "button", onclick: api.palco ? null : () => abrir(d.cartas[i]),
        class: ["figura", cor && "cor-" + cor, c.virada && "virada", c.nova && "nova", c.certa && "certa", c.minha && "minha", d.marcada === c.v && "marcada"].filter(Boolean).join(" ") },
        h("img", { src: c.src, alt: (c.alt ?? "") + (cor ? `, de ${NOME[cor]}` : ""), draggable: false }),
        c.n && h("b", { class: "num" }, c.n), cor && h("i", { class: "sinal", "aria-hidden": "true" }, SINAL[cor]), c.minha && h("small", {}, "sua"),
        dono && h("small", {}, dono.nome), gente.length > 0 && h("span", { class: "votos" }, gente.map((p) => boneco(p.boneco, "", p.equipe))));
      pecas[i] ? pecas[i].el.replaceWith(el) : grade.append(el);
      pecas[i] = { el, texto };
    });
    olho.hidden = !d.chave;
    medir();
  }
  /** No celular. Na tela principal quem escolhe as colunas e o tamanho é telao.js, que sabe o lugar que sobrou. */
  function medir() { if (!api.palco) grade.style.setProperty("--colunas", d.colunas ?? (d.grande ? (d.cartas.length > 6 ? 3 : 2) : 4)); }
  addEventListener("resize", medir);
  pintar();
  return {
    atualizar(novos) { d = novos; const c = aberta && d.cartas.find((x) => x.v === aberta); if (aberta && (!c || c.virada || !d.acao)) fechar(); pintar(); },
    desmontar() { removeEventListener("resize", medir); fechar(); grade.remove(); olho.remove(); },
  };
}
