// Monstrão na Cidade na tela: o jogo em si (3D) é buscado quando faz falta, e tenta de novo se a internet tropeçar.
import { h } from "../comum/h.js?v=2917761bb5";
import { trazer } from "../comum/trazer.js?v=2917761bb5";
export const css = true;
export function montar(el, dados, api) {
  let jogo = null, morto = false; const caixa = h("div", { class: "mon " + (dados.eu >= 0 ? "mon-jogo" : "mon-tv") }, h("p", { class: "mon-carrega" }, "Amassando a cidade...")); el.replaceChildren(caixa); if (dados.eu >= 0) document.documentElement.classList.add("mon-cheia");
  trazer(() => import("./monstro/jogo.js?v=2917761bb5")).then((m) => { if (!morto) { caixa.replaceChildren(); jogo = m.abrir(caixa, dados, api); } }).catch((e) => { console.error(e); if (!morto) caixa.replaceChildren(h("div", { class: "mon-sem3d", role: "alert" }, h("b", {}, "Não consegui abrir o jogo"), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo"))); });
  return { atualizar(d) { dados = d; jogo?.atualizar(d); }, desmontar() { morto = true; jogo?.desmontar(); document.documentElement.classList.remove("mon-cheia"); } };
}
