// O botão PARAR dos jogos 50 e 51. Vale no instante em que o dedo encosta; quem decide quem foi primeiro é o servidor.
import { h } from "../comum/h.js";
export const css = true;
export function montar(el, dados, api) {
  el.className += " adv-parar";
  let chave = "";
  const pintar = (d) => {
    if (JSON.stringify(d) === chave) return;
    chave = JSON.stringify(d);
    el.replaceChildren(...d.botoes.map((b) => {
      const vai = () => { if (e.classList.contains("foi")) return; e.classList.add("foi"); navigator.vibrate?.(40); api.enviar("parar", { ficha: d.ficha, time: b.time }); setTimeout(() => e.classList.remove("foi"), 1500); }; // se o toque se perdeu na rede, dá para tocar de novo
      const e = h("button", { type: "button", cor: b.cor, onpointerdown: vai, onclick: vai }, h("strong", {}, "PARAR"), b.nome && h("span", {}, b.nome));
      return e;
    }));
  };
  pintar(dados);
  return { atualizar: pintar };
}
