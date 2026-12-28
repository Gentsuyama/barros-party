// O botão PARAR dos jogos 50 e 51. Vale no instante em que o dedo encosta; quem decide quem foi primeiro é o servidor.
import { h } from "../comum/h.js?v=2917761bb5";
export const css = true;
export function montar(el, dados, api) {
  el.className += " adv-parar";
  // A tela muda com o dedo ainda encostado: o resto do toque cairia no botão que nasce ali embaixo.
  const engolir = () => {
    const come = (ev) => { ev.preventDefault(); ev.stopImmediatePropagation(); }, fim = () => setTimeout(() => { for (const t of ["pointerup", "pointercancel"]) removeEventListener(t, fim, true); removeEventListener("click", come, true); }, 350);
    addEventListener("click", come, true); for (const t of ["pointerup", "pointercancel"]) addEventListener(t, fim, true);
  };
  let chave = "";
  const pintar = (d) => {
    if (JSON.stringify(d) === chave) return;
    chave = JSON.stringify(d);
    el.replaceChildren(...d.botoes.map((b) => {
      const vai = () => { if (e.classList.contains("foi")) return; e.classList.add("foi"); navigator.vibrate?.(40); api.enviar("parar", { ficha: d.ficha, time: b.time }); setTimeout(() => e.classList.remove("foi"), 1500); }; // se o toque se perdeu na rede, dá para tocar de novo
      const e = h("button", { type: "button", cor: b.cor, onpointerdown: () => { engolir(); vai(); }, onclick: vai }, h("strong", {}, "PARAR"), b.nome && h("span", {}, b.nome));
      return e;
    }));
  };
  pintar(dados);
  return { atualizar: pintar };
}
