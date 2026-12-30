// Kart de Massinha na tela. Este arquivo é leve: o 3D só é buscado quando o jogo abre.
import { h } from "../comum/h.js?v=54c78d4f9d";
import { trazer } from "../comum/trazer.js?v=54c78d4f9d";

export const css = true;
export function montar(el, dados, api) {
  let parte = null, morto = false, vez = 0; const jogo = dados.eu >= 0, caixa = h("div", { class: "kart " + (jogo ? "kart-jogo" : "kart-tv") }); el.append(caixa);
  const cheia = () => document.documentElement.classList.toggle("kart-cheia", jogo && dados.fase !== "fim" && !morto); cheia();
  async function abrir(fraco = 0) {
    const minha = ++vez; parte?.desmontar(); parte = null; caixa.replaceChildren(h("p", { class: "kart-carrega" }, "Amassando a massinha...")); caixa.dataset.fase = dados.fase;
    try {
      const m = await trazer(() => import("./kart/jogo.js?v=54c78d4f9d")); await new Promise((r) => setTimeout(r, 30)); if (morto || minha !== vez) return;
      caixa.replaceChildren(); parte = m.abrir(caixa, dados, api, fraco, () => { if (!morto) setTimeout(() => !morto && (fraco < 3 ? abrir(fraco + 1) : erro()), 500); });
    } catch (e) { console.info("kart: sem 3D", e?.message); if (!morto) erro(); }
  }
  function erro() { parte?.desmontar(); parte = null; caixa.replaceChildren(h("div", { class: "kart-erro", role: "alert" }, h("b", {}, "Este aparelho não conseguiu abrir o 3D."), h("p", {}, "Feche outras abas e tente de novo. Se não der, use outro aparelho. Um robô dirige o seu kart até você voltar."), h("button", { type: "button", class: "bt forte", onclick: () => abrir(1) }, "Tentar de novo"), dados.fase !== "corrida" && dados.fase !== "fim" ? h("button", { type: "button", class: "bt", onclick: () => api.enviar("pronto") }, "Pronto") : null)); }
  abrir();
  return { atualizar(d) { dados = d; caixa.dataset.fase = d.fase; cheia(); parte?.atualizar(d); }, desmontar() { morto = true; cheia(); parte?.desmontar(); parte = null; } };
}
