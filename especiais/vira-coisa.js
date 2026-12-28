// Vira-Coisa na tela. Este arquivo é leve: o 3D só é buscado quando a partida abre.
import { h } from "../comum/h.js?v=2917761bb5";
import { trazer } from "../comum/trazer.js?v=2917761bb5";

export const css = true;
export function montar(el, dados, api) {
  let parte = null, morto = false, vez = 0; const caixa = h("div", { class: "vc " + (dados.eu >= 0 ? "vc-jogo" : "vc-tv") }); el.append(caixa); if (dados.eu >= 0) document.documentElement.classList.add("vc-cheia");
  const abrir = async () => {
    const minha = ++vez; caixa.replaceChildren(h("p", { class: "vc-carrega" }, "Arrumando os móveis..."));
    try { const m = await trazer(() => import("./esconde/jogo.js?v=2917761bb5")); await new Promise((r) => setTimeout(r, 30)); if (morto || minha !== vez) return; parte = m.abrir(caixa, dados, api); }
    catch (e) { console.error(e); if (!morto) caixa.replaceChildren(h("div", { class: "vc-erro", role: "alert" }, h("b", {}, "Este aparelho não conseguiu abrir o 3D."), h("p", {}, "Feche outras abas e tente de novo. Se não der, use outro aparelho: um robô segura o seu lugar."), h("button", { type: "button", class: "bt forte", onclick: abrir }, "Tentar de novo"))); }
  };
  abrir();
  return { atualizar(d) { dados = d; parte?.atualizar(d); }, desmontar() { morto = true; parte?.desmontar(); document.documentElement.classList.remove("vc-cheia"); } };
}
