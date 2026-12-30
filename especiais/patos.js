// Mamãe Pata na tela. O jogo (e o 3D) só é buscado quando abre; se a internet tropeçar, tenta de novo.
import { h } from "../comum/h.js?v=33adc944dd";
import { trazer } from "../comum/trazer.js?v=33adc944dd";
export const css = true;
export function montar(el, dados, api) {
  let jogo = null, morto = false; const caixa = h("div", { class: "pat " + (dados.eu >= 0 ? "pat-jogo" : "pat-tv") }, h("p", { class: "pat-carrega" }, "🐣 Enchendo o lago...")); el.append(caixa); if (dados.eu >= 0) document.documentElement.classList.add("pat-cheia");
  trazer(() => import("./patos/jogo.js?v=33adc944dd")).then((m) => { if (!morto) { caixa.replaceChildren(); jogo = m.abrir(caixa, dados, api); } }).catch((e) => { console.error(e); if (!morto) caixa.replaceChildren(h("div", { class: "pat-aviso-grande", role: "alert" }, h("b", {}, "Não consegui abrir o lago."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo"))); });
  return { atualizar(d) { dados = d; jogo?.atualizar(d); }, desmontar() { morto = true; jogo?.desmontar(); document.documentElement.classList.remove("pat-cheia"); } };
}
