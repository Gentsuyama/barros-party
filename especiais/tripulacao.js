// Quem Sabotou? na tela: o mapa enquanto se joga, os cartões durante a reunião. Cada parte é buscada quando faz falta.
import { h } from "../comum/h.js?v=e68027fb61";
import { trazer } from "../comum/trazer.js?v=e68027fb61";
export const css = true;
export function montar(el, dados, api) {
  let parte = null, qual = null, morto = false;
  const trocar = async (d) => {
    const novo = d.fase === "jogo" ? "jogo" : "reuniao"; dados = d; if (novo === qual) return parte?.atualizar(d); qual = novo; parte?.desmontar(); parte = null;
    const caixa = h("div", { class: "trip " + (d.eu >= 0 ? "trip-eu" : "trip-tv") + " trip-" + novo }, h("p", { class: "trip-carrega" }, "Amassando a massinha...")); el.replaceChildren(caixa);
    let m; try { m = await trazer(() => (novo === "jogo" ? import("./tripulacao/jogo.js?v=e68027fb61") : import("./tripulacao/reuniao.js?v=e68027fb61"))); } catch (e) { console.error(e); return caixa.replaceChildren(h("p", {}, "Não consegui abrir o jogo."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); } if (morto || qual !== novo) return; parte = novo === "reuniao" ? m.abrirReuniao(caixa, dados, api) : (dados.eu >= 0 ? m.abrir : m.abrirTv)(caixa, dados, api);
  };
  trocar(dados); return { atualizar: trocar, desmontar() { morto = true; parte?.desmontar(); document.documentElement.classList.remove("trip-cheia"); } };
}
