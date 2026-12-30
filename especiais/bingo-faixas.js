// Ajuste do Bingo: quantas bolas, quantas colunas e de quanto a quanto vai cada uma. Só manda para a sala quando está tudo certo.
import { h } from "../comum/h.js?v=f77ef1637f";
import { erroNasFaixas, letraDe, MAX_BOLAS, MAX_COLUNAS, PRONTAS, quantas, repartir } from "../especiais/bingo-figuras.js?v=f77ef1637f";
export const css = true;

export function montar(el, dados, api) {
  let d = dados, faixas = dados.faixas.map((f) => [...f]), mandado = JSON.stringify(faixas);
  const total = h("input", { type: "text", inputMode: "numeric", maxLength: 3, "aria-label": "Quantos números" }), cols = h("b"), linhas = h("div", { class: "bf-linhas" }), recado = h("p", { class: "bf-recado", role: "status" }), prontas = h("div", { class: "bf-prontas" });
  const passo = (k, t, nome) => h("button", { type: "button", "aria-label": nome, onclick: () => dividir(Number(total.value) || quantas(faixas), faixas.length + k) }, t);
  const menos = passo(-1, "−", "Menos uma coluna"), mais = passo(1, "+", "Mais uma coluna"), colunas = h("div", { class: "bf-colunas" }, h("span", {}, "em"), menos, cols, mais, h("span", {}, "colunas"));
  const caixa = h("section", { class: "bf" }, h("h3", {}, "🔢 Os números"), prontas, h("div", { class: "bf-total" }, h("label", {}, h("span", {}, "Do 1 ao"), total), colunas), linhas, recado); el.append(caixa);
  total.addEventListener("change", () => dividir(Number(total.value), faixas.length));

  function dividir(t, n) {
    n = d.papel ? Math.max(1, Math.min(MAX_COLUNAS, n)) : 5; const menor = d.papel ? 5 : 25;
    if (!Number.isInteger(t) || t < menor || t > MAX_BOLAS) { recado.textContent = `Escolha de ${menor} a ${MAX_BOLAS} números.`; recado.className = "bf-recado erro"; return; }
    usar(repartir(t, n));
  }
  function usar(f) { faixas = f.map((x) => [...x]); desenhar(); mandar(); }
  function mandar() {
    const erro = erroNasFaixas(faixas, !d.papel); recado.textContent = erro ?? `São ${quantas(faixas)} bolas.`; recado.className = "bf-recado" + (erro ? " erro" : "");
    if (erro) { recado.textContent += " Enquanto isso, vale o ajuste anterior."; return; }
    const j = JSON.stringify(faixas); if (j !== mandado) { mandado = j; api.enviar("faixas", faixas); }
  }
  function desenhar() {
    const j = JSON.stringify(faixas), botao = (t, f) => h("button", { type: "button", "aria-pressed": JSON.stringify(f) === j ? "true" : "false", onclick: () => usar(f) }, t);
    prontas.replaceChildren(botao("1 a 75", PRONTAS[75]), ...(d.papel ? [botao("1 a 90", PRONTAS[90])] : []), botao("1 a 50", repartir(50, 5)), botao("1 a 30", repartir(30, 5)));
    total.value = String(quantas(faixas)); cols.textContent = String(faixas.length); colunas.hidden = !d.papel; menos.disabled = faixas.length <= 1; mais.disabled = faixas.length >= MAX_COLUNAS;
    linhas.replaceChildren(...faixas.map((f, k) => {
      const nome = letraDe(faixas, k) || String(k + 1), campo = (i, rot) => h("input", { type: "text", inputMode: "numeric", maxLength: 3, value: String(f[i] || ""), "aria-label": `Coluna ${nome}, ${rot}`, onfocus: (e) => e.target.select(), oninput: (e) => { f[i] = Number(e.target.value.replace(/\D/g, "")) || 0; }, onchange: mandar });
      return h("div", {}, h("strong", { "data-c": k }, nome), campo(0, "do"), h("span", {}, "a"), campo(1, "até"));
    }));
    recado.textContent = `São ${quantas(faixas)} bolas.`; recado.className = "bf-recado";
  }
  desenhar();
  return {
    atualizar(n) { const papel = d.papel; d = n; const j = JSON.stringify(n.faixas); if (j !== mandado || papel !== n.papel) { mandado = j; faixas = n.faixas.map((f) => [...f]); desenhar(); } },
    desmontar() { caixa.remove(); },
  };
}
