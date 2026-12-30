// Lambança na tela. Este arquivo é leve: o 3D só é buscado quando a partida abre. No fim, sobra um desenho simples do mapa.
import { h } from "../comum/h.js?v=54c78d4f9d";
import { trazer } from "../comum/trazer.js?v=54c78d4f9d";

export const css = true;
export function montar(el, dados, api) {
  let parte = null, morto = false, qual = null; const cheia = (v) => document.documentElement.classList.toggle("tnt-cheia", v);
  const trocar = async (d) => {
    const novo = d.fase === "fim" ? "fim" : "jogo"; dados = d; if (qual === novo) return parte?.atualizar(d); qual = novo; parte?.desmontar(); parte = null; el.replaceChildren(); cheia(novo === "jogo" && d.eu >= 0);
    const caixa = h("div", { class: "tnt " + (novo === "fim" ? "tnt-fim" : d.eu >= 0 ? "tnt-jogo" : "tnt-tv") }, novo === "jogo" && h("p", { class: "tnt-carrega" }, "Misturando as tintas...")); el.append(caixa);
    try {
      if (novo === "fim") { const m = await trazer(() => import("./tinta/planta.js?v=54c78d4f9d")); if (!morto && qual === "fim") caixa.append(m.fotoDoFim(d)); return; }
      const m = await trazer(() => import("./tinta/jogo.js?v=54c78d4f9d")); await new Promise((r) => setTimeout(r, 30)); if (morto || qual !== "jogo") return; parte = m.abrir(caixa, dados, api);
    } catch (e) { console.error(e); if (!morto) caixa.replaceChildren(h("div", { class: "tnt-erro", role: "alert" }, h("b", {}, "Este aparelho não conseguiu abrir o 3D."), h("p", {}, "Feche outras abas e tente de novo. Se não der, use outro aparelho: um robô segura o seu lugar."), h("button", { type: "button", class: "bt forte", onclick: () => { qual = null; trocar(dados); } }, "Tentar de novo"))); }
  };
  trocar(dados);
  return { atualizar: trocar, desmontar() { morto = true; parte?.desmontar(); cheia(false); } };
}
