// Frota de Sucata na tela. O jogo (3D e tudo) só é buscado quando abre; se a internet tropeçar, tenta de novo.
import { h } from "../comum/h.js?v=76cacd76d3";
import { trazer } from "../comum/trazer.js?v=76cacd76d3";
export const css = true;
export function montar(el, dados, api) {
  let jogo = null, morto = false; const caixa = h("div", { class: "suc " + (dados.eu >= 0 ? "suc-jogo" : "suc-tv") }, h("p", { class: "suc-carrega" }, "Montando as jangadas...")); el.append(caixa); if (dados.eu >= 0) document.documentElement.classList.add("suc-cheia");
  (async () => { try { const m = await trazer(() => import("./sucata/jogo.js?v=76cacd76d3")); if (!morto) { caixa.replaceChildren(); jogo = m.abrir(caixa, dados, api); } } catch (e) { console.error(e); if (!morto) caixa.replaceChildren(h("div", { class: "suc-sem3d", role: "alert" }, h("b", {}, "Não consegui abrir o jogo."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo"))); } })();
  return { atualizar(d) { dados = d; jogo?.atualizar(d); }, desmontar() { morto = true; jogo?.desmontar(); document.documentElement.classList.remove("suc-cheia"); } };
}
