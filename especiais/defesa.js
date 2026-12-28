// Defenda o Bolo na tela. Este arquivo é leve: o 3D só é buscado quando a partida abre. O jeito de abrir veio de esquadrao.js (ramo esquadrao, 20baeb1).
import { h } from "../comum/h.js?v=2917761bb5";
import { trazer } from "../comum/trazer.js?v=2917761bb5";

export const css = true;
export function montar(el, dados, api) {
  let parte = null, morto = false; const joga = dados.eu >= 0, caixa = h("div", { class: "def " + (joga ? "def-jogo" : "def-tv") }); el.append(caixa); if (joga) document.documentElement.classList.add("def-cheia");
  const abrir = async () => {
    caixa.replaceChildren(h("p", { class: "def-carrega" }, "Enfeitando o bolo..."));
    try { const m = await trazer(() => import("./defesa/jogo.js?v=2917761bb5")); await new Promise((r) => setTimeout(r, 30)); if (morto) return; parte = m.abrir(caixa, dados, api); }
    catch (e) { console.error(e); if (!morto) caixa.replaceChildren(h("div", { class: "def-erro", role: "alert" }, h("b", {}, "Este aparelho não conseguiu abrir o 3D."), h("p", {}, "Feche outras abas e tente de novo. Se não der, use outro aparelho: um robô segura o seu lugar."), h("button", { type: "button", class: "bt forte", onclick: abrir }, "Tentar de novo"))); }
  };
  abrir();
  return { atualizar(d) { dados = d; parte?.atualizar(d); }, desmontar() { morto = true; parte?.desmontar(); document.documentElement.classList.remove("def-cheia"); } };
}
