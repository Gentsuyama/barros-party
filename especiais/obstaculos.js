// Corrida do Tombo na tela. Este arquivo é leve: o 3D só é buscado quando a partida abre.
import { h } from "../comum/h.js?v=4ee0696329";
import { trazer } from "../comum/trazer.js?v=4ee0696329";

export const css = true;
export function montar(el, dados, api) {
  let jogo = null, morto = false; const joga = dados.eu >= 0, raiz = h("div", { class: "obs " + (joga ? "obs-jogo" : "obs-tv") + (dados.fase === "fim" ? " acabou" : "") }, h("p", { class: "obs-carrega" }, "Amassando a massinha...")); el.append(raiz);
  const cheia = (v) => document.documentElement.classList.toggle("obs-cheia", v && joga), quieto = (ev) => { if (!ev.target.closest?.(".obs-painel, dialog")) ev.preventDefault(); };
  if (joga) { cheia(dados.fase !== "fim"); document.addEventListener("touchmove", quieto, { passive: false }); document.addEventListener("gesturestart", quieto, { passive: false }); }
  const falhou = (e) => { console.error(e); if (morto) return; jogo = null; raiz.replaceChildren(h("div", { class: "obs-erro", role: "alert" }, h("b", {}, "Este aparelho não conseguiu abrir o 3D."), h("p", {}, "Feche outras abas e tente de novo. Enquanto isso, um robô segura o seu lugar."), h("button", { type: "button", class: "bt forte", onclick: abrir }, "Tentar de novo"))); };
  async function abrir() { try { const m = await trazer(() => import("./obstaculos/jogo.js?v=4ee0696329")); await new Promise((r) => setTimeout(r, 20)); if (!morto) jogo = m.abrir(raiz, dados, api); } catch (e) { falhou(e); } }
  abrir();
  return { atualizar(d) { dados = d; cheia(d.fase !== "fim"); if (d.fase === "fim") { document.removeEventListener("touchmove", quieto); document.removeEventListener("gesturestart", quieto); } try { jogo?.atualizar(d); } catch (e) { falhou(e); } }, desmontar() { morto = true; cheia(false); document.removeEventListener("touchmove", quieto); document.removeEventListener("gesturestart", quieto); jogo?.desmontar(); } };
}
