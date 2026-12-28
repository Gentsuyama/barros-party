// Piratas da Banheira na tela. O jogo e o 3D só são buscados quando ele abre; se a internet tropeçar, tenta de novo.
import { h } from "../comum/h.js?v=2917761bb5";
import { trazer } from "../comum/trazer.js?v=2917761bb5";
export const css = true;
export function montar(el, dados, api) {
  let parte = null, morto = false; const jogo = dados.eu >= 0, caixa = h("div", { class: "nav " + (jogo ? "nav-jogo" : "nav-tv") }, h("p", { class: "nav-carrega" }, "Enchendo a banheira...")); el.append(caixa); if (jogo) document.documentElement.classList.add("nav-cheia");
  trazer(() => import("./navios/jogo.js?v=2917761bb5")).then((m) => { if (morto) return; caixa.replaceChildren(); parte = m.abrir(caixa, dados, api); }).catch((e) => { console.error(e); if (!morto) caixa.replaceChildren(h("div", { class: "nav-problema", role: "alert" }, h("b", {}, "Não consegui abrir o jogo."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo"))); });
  return { atualizar(d) { dados = d; parte?.atualizar(d); }, desmontar() { morto = true; parte?.desmontar(); document.documentElement.classList.remove("nav-cheia"); } };
}
