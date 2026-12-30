// Toboágua Maluco: a porta. O jogo (com o 3D) só é buscado quando abre, e de novo se a internet tropeçar.
import { h } from "../comum/h.js?v=f77ef1637f";
import { trazer } from "../comum/trazer.js?v=f77ef1637f";

export const css = true;
export function montar(el, dados, api) {
  let parte = null, vivo = true; const espera = h("p", { class: "tob-espera", role: "status" }, "Enchendo o toboágua..."); el.append(espera);
  trazer(() => import("./toboga/jogo.js?v=f77ef1637f")).then((m) => { if (!vivo) return; espera.remove(); parte = m.montar(el, dados, api); })
    .catch((e) => { console.error(e); if (vivo) espera.replaceChildren(h("b", {}, "Não consegui abrir o toboágua."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); });
  return { atualizar(d) { dados = d; parte?.atualizar(d); }, desmontar() { vivo = false; parte?.desmontar(); } };
}
