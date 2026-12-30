// Bicho Cresce: só a porta. O jogo e o fim moram em evolui/jogo.js, buscado na hora e pedido de novo se a internet tropeçar.
import { h } from "../comum/h.js?v=54c78d4f9d";
import { trazer } from "../comum/trazer.js?v=54c78d4f9d";
export const css = true;
const qual = (d) => (d.fase === "fim" ? "fim" : "jogo" + d.cfg.semente); // partida nova tem semente nova
export function montar(el, dados, api) {
  let m = null, parte = null, tipo = "", morto = false;
  const abrir = (d) => { dados = d; if (!m) return; const q = qual(d); if (q === tipo) return parte.atualizar(d); parte?.desmontar(); el.replaceChildren(); tipo = q; parte = (q === "fim" ? m.fim : m.jogar)(el, d, api); };
  const espera = h("div", { class: "evo evo-carrega " + (dados.fase === "fim" ? "" : dados.eu >= 0 ? "evo-jogo" : "evo-tv") }, h("p", {}, "Amassando os bichos...")); el.append(espera);
  trazer(() => import("./evolui/jogo.js?v=54c78d4f9d")).then((q) => { if (morto) return; m = q; abrir(dados); }).catch((e) => { console.error(e); if (!morto) espera.replaceChildren(h("p", {}, "Não consegui abrir o jogo."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); });
  return { atualizar: abrir, desmontar() { morto = true; parte?.desmontar(); parte = null; } };
}
