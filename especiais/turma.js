// Turma da Geleca na tela: o aparelho é o jogo inteiro, seguindo a própria turma; a TV, se houver, só assiste. O 3D só é buscado quando o jogo abre.
import { h } from "../comum/h.js?v=76cacd76d3";
import { trazer } from "../comum/trazer.js?v=76cacd76d3";
export const css = true;
export function montar(el, dados, api) {
  let peca = null, morto = false; const caixa = h("div", { class: "tm " + (dados.eu >= 0 ? "tm-jogo" : "tm-tv") }, h("p", { class: "tm-carrega" }, "Enchendo os baldes...")); el.append(caixa); if (dados.eu >= 0) document.documentElement.classList.add("tm-cheia");
  const falhou = (t, e) => { console.error(e); caixa.replaceChildren(h("div", { class: "tm-caixa" }, h("b", {}, t), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo"))); };
  (async () => { let m; try { m = await trazer(() => import("./turma/jogo.js?v=76cacd76d3")); } catch (e) { return falhou("Não consegui abrir o jogo.", e); } if (morto) return; caixa.replaceChildren(); try { peca = m.jogar(caixa, dados, api); } catch (e) { falhou("Este aparelho não conseguiu abrir o 3D.", e); } })();
  return { atualizar(d) { dados = d; peca?.atualizar(d); }, desmontar() { morto = true; peca?.desmontar(); document.documentElement.classList.remove("tm-cheia"); } };
}
