// A capa do disco, só depois do Revelar. Sem internet, o lugar dela some.
import { h } from "../comum/h.js?v=33adc944dd";
import { capaDaMusica } from "../comum/musica.js?v=33adc944dd";
export const css = true;
export function montar(el, dados) {
  let id = 0;
  el.classList.add("adv-capa");
  const pintar = async (d) => { if (d.id === id) return; id = d.id; el.replaceChildren(); try { const src = await capaDaMusica(d.id); if (id === d.id) el.replaceChildren(h("img", { src, alt: "Capa do disco", onerror: () => el.replaceChildren() })); } catch { /* fica sem capa */ } };
  pintar(dados);
  return { atualizar: pintar };
}
