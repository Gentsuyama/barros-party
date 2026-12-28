// Pega Bumerangue na tela. Este arquivo é leve: o 3D (empurra/jogo.js) só é buscado quando a partida abre, e de novo se a internet tropeçar.
import { h } from "../comum/h.js?v=2917761bb5";
import { trazer } from "../comum/trazer.js?v=2917761bb5";

export const css = true;
export function montar(el, dados, api) {
  let jogo = null, morto = false; const joga = dados.eu >= 0, espera = h("div", { class: "psh psh-abre " + (joga ? "psh-jogo" : "psh-tv") }, h("p", {}, "Enchendo as boias...")); el.append(espera);
  const falhou = (e) => { console.error(e); if (!morto) espera.replaceChildren(h("div", { class: "psh-sem3d", role: "alert" }, h("b", {}, "O jogo não abriu"), h("span", {}, "A internet pode ter falhado. O seu lugar está guardado."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo"))); };
  trazer(() => import("./empurra/jogo.js?v=2917761bb5")).then((m) => { if (morto) return; jogo = m.montar(el, dados, api); espera.remove(); }).catch(falhou);
  return { atualizar(d) { dados = d; jogo?.atualizar(d); }, desmontar() { morto = true; jogo?.desmontar(); } };
}
