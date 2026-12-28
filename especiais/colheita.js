// Trator Comilão na tela. Este arquivo é leve: o 3D só é buscado quando o jogo abre.
import { h } from "../comum/h.js?v=e68027fb61";
import { trazer } from "../comum/trazer.js?v=e68027fb61";

export const css = true;
export function montar(el, dados, api) {
  let parte = null, morto = false; const jogo = dados.eu >= 0;
  const espera = (...c) => el.replaceChildren(h("div", { class: "col col-carrega " + (jogo ? "col-jogo" : "col-tv") }, ...c));
  espera(h("p", {}, "Ligando os tratores..."));
  (async () => {
    try { const m = await trazer(() => import("./colheita/jogo.js?v=e68027fb61")); await new Promise((r) => setTimeout(r, 30)); if (morto) return; el.replaceChildren(); parte = m.abrir(el, dados, api); }
    catch (e) { console.info("colheita: não abriu", e?.message); if (!morto) espera(h("p", {}, "Não consegui abrir o jogo."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); }
  })();
  return { atualizar(d) { dados = d; parte?.atualizar(d); }, desmontar() { morto = true; parte?.desmontar(); parte = null; } };
}
