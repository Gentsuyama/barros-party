// Naves de Papel: só a porta. O jogo mora em espaco/jogo.js, buscado na hora e pedido de novo se a internet tropeçar.
import { h } from "../comum/h.js?v=4dcc2e86f7";
import { trazer } from "../comum/trazer.js?v=4dcc2e86f7";
export const css = true;
export function montar(el, dados, api) {
  let m = null, parte = null, tipo = "", morto = false;
  const abrir = (d) => { dados = d; if (!m) return; const q = "" + d.cfg.semente; if (q === tipo) return parte.atualizar(d); parte?.desmontar(); el.replaceChildren(); tipo = q; parte = m.jogar(el, d, api); }; // partida nova tem semente nova
  const espera = h("div", { class: "nvp nvp-carrega " + (dados.eu >= 0 ? "nvp-jogo" : "nvp-tv") }, h("p", {}, "Dobrando as naves...")); el.append(espera);
  trazer(() => import("./espaco/jogo.js?v=4dcc2e86f7")).then((q) => { if (morto) return; m = q; abrir(dados); }).catch((e) => { console.error(e); if (!morto) espera.replaceChildren(h("p", {}, "Não consegui abrir o jogo. O seu lugar está guardado."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); });
  return { atualizar: abrir, desmontar() { morto = true; parte?.desmontar(); parte = null; } };
}
