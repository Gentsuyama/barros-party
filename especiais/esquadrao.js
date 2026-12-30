// Esquadrão Massinha na tela. Este arquivo é leve: o 3D só é buscado quando a partida abre.
import { h } from "../comum/h.js?v=4ee0696329";
import { trazer } from "../comum/trazer.js?v=4ee0696329";
import { COM_BOMBA, MAPAS } from "./esquadrao/mapas.js?v=4ee0696329";

export const css = true;
/** O mapa visto de cima, desenhado das letras: serve ao voto e ao minimapa. */
export function planta(k, px = 4) {
  const g = MAPAS[k].chao, c = h("canvas", { width: g[0].length * px, height: g.length * px }), x = c.getContext("2d");
  g.forEach((l, r) => [...l].forEach((ch, q) => { if (ch === "#") return; x.fillStyle = ch === "A" ? "#ff5a4f" : ch === "B" ? "#4aa8ff" : /[123]/.test(ch) ? "#8fa0cf" : /[<>^v]/.test(ch) ? "#7587bd" : /[cdbm|=]/.test(ch) ? "#a9824f" : ch === "p" ? "#4f8f5a" : "#5d6fa8"; x.fillRect(q * px, r * px, px, px); }));
  return c;
}
export function montar(el, dados, api) {
  let parte = null, morto = false, qual = null;
  const trocar = async (d) => {
    const novo = d.fase === "voto" ? "voto" : "jogo"; dados = d; if (qual === novo) return parte?.atualizar(d); qual = novo; parte?.desmontar(); parte = null; el.replaceChildren();
    if (novo === "voto") return void (parte = voto(el, d, api));
    const caixa = h("div", { class: "esq " + (d.eu >= 0 ? "esq-jogo" : "esq-tv") }, h("p", { class: "esq-carrega" }, "Amassando a massinha...")); el.append(caixa); if (d.eu >= 0) document.documentElement.classList.add("esq-cheia");
    try { const m = await trazer(() => import("./esquadrao/jogo.js?v=4ee0696329")); await new Promise((r) => setTimeout(r, 30)); if (morto || qual !== "jogo") return; parte = m.abrir(caixa, dados, api); } catch (e) { console.error(e); if (!morto) caixa.replaceChildren(h("div", { class: "esq-erro", role: "alert" }, h("b", {}, "Este aparelho não conseguiu abrir o 3D."), h("p", {}, "Feche outras abas e tente de novo. Se não der, use outro aparelho: os robôs seguram o seu lugar."), h("button", { type: "button", class: "bt forte", onclick: () => { qual = null; trocar(dados); } }, "Tentar de novo"))); }
  };
  trocar(dados);
  return { atualizar: trocar, desmontar() { morto = true; parte?.desmontar(); document.documentElement.classList.remove("esq-cheia"); } };
}
function voto(el, dados, api) {
  const cartoes = MAPAS.slice(0, COM_BOMBA).map((m, k) => { const n = h("b", { class: "esq-votos" }), b = h("button", { type: "button", disabled: dados.eu < 0, onclick: () => api.enviar("voto", k) }, planta(k), h("span", {}, h("strong", {}, `${m.emoji} ${m.nome}`), h("small", {}, m.diz)), n); return { b, n }; });
  el.append(h("div", { class: "esq-voto" }, cartoes.map((c) => c.b)));
  const pinta = (d) => cartoes.forEach((c, k) => { const v = d.votos?.[k] ?? []; c.n.textContent = v.length ? "🗳️ " + v.length : ""; c.b.classList.toggle("meu", v.includes(api.eu)); }); pinta(dados);
  return { atualizar: pinta, desmontar() {} };
}
