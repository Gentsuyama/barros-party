// Quem a câmera da tela principal segue. Vale para todo jogo em que a TV vai atrás das pessoas:
//  * no automático, a câmera só escolhe gente de verdade. Robô, só se não houver mais ninguém de verdade em jogo e o jogo não tiver como mostrar o mapa todo;
//  * um toque em alguém (na cena, no placar ou na fileira de rostos) prende a câmera nessa pessoa, até voltar ao automático.
import { boneco as carinha, corDe, h } from "../comum/h.js?v=4ee0696329";

/** Só as pessoas de verdade da lista. */
export const deVerdade = (l, gente) => l.filter((i) => gente[i]?.id);

/** Onde um ponto do mundo aparece na tela, em pixels dela; null se estiver atrás da câmera. `cam` é uma câmera do three. */
export function projetar(cam, tela, x, y, z) {
  const vezes = (m, [a, b, c, d]) => [0, 1, 2, 3].map((k) => m[k] * a + m[k + 4] * b + m[k + 8] * c + m[k + 12] * d);
  const p = vezes(cam.projectionMatrix.elements, vezes(cam.matrixWorldInverse.elements, [x, y, z, 1])); if (p[3] <= 0) return null;
  return [((p[0] / p[3] + 1) / 2) * tela.clientWidth, ((1 - p[1] / p[3]) / 2) * tela.clientHeight];
}

/**
 * `dentro`: onde os botões ficam. `podem()`: quem dá para seguir agora (vazio fora da partida). `ponto(i)`: onde ele aparece, em pixels da `tela`.
 * No placar, basta `data-seguir` com o número da pessoa na linha.
 */
export function seguidor({ tela, dentro, gente, cores, podem, ponto, aoMudar }) {
  let quem = -1, era = ""; const cor = (i) => cores?.[i] ?? corDe(gente[i].boneco), nome = (i) => gente[i].nome + (gente[i].id ? "" : " 🤖");
  const rotulo = h("span"), abre = h("button", { type: "button", class: "seg-bt", "aria-expanded": "false", onclick: () => abrir(fila.hidden) }, rotulo), solta = h("button", { type: "button", class: "seg-bt seg-auto", hidden: true, onclick: () => escolher(-1) }, "🎥 Automática"), fila = h("div", { class: "seg-fila", role: "group", "aria-label": "Quem a câmera segue", hidden: true }), caixa = h("div", { class: "seg", hidden: true }, fila, h("div", { class: "seg-pe" }, abre, solta));
  const abrir = (v) => { fila.hidden = !v; abre.setAttribute("aria-expanded", String(v)); };
  function escolher(i) { quem = i; abrir(false); era = ""; aoMudar?.(quem); }
  function toque(e) {
    if (e.target.closest(".seg")) return; const linha = e.target.closest("[data-seguir]"), l = podem();
    if (linha) { const i = +linha.dataset.seguir; if (l.length) escolher(i === quem ? -1 : i); return; } // quem caiu também vale: a câmera vai quando voltar
    const outro = e.target.closest("button, a, input, label, section"); if (outro && outro !== dentro && dentro.contains(outro)) return; // um botão ou folha do próprio jogo
    const r = tela.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let perto = Math.max(40, Math.min(r.width, r.height) * 0.09), i = -1;
    for (const k of l) { const p = ponto(k); if (!p) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < perto) { perto = d; i = k; } }
    if (i >= 0) escolher(i); else abrir(false);
  }
  dentro.append(caixa); dentro.addEventListener("click", toque); dentro.provaSeguir = { ponto, podem, quem: () => quem }; // para a prova achar onde tocar
  return {
    /** A pessoa escolhida, se dá para segui-la agora; -1 é o automático. Quem caiu e volta é seguido de novo sozinho. */
    alvo: () => (quem >= 0 && podem().includes(quem) ? quem : -1),
    escolher,
    /** `vendo`: quem está na tela agora (-1: o mapa todo). Pode chamar à vontade: só mexe na página quando algo muda. */
    pintar(vendo = -1) {
      const l = podem(), falta = quem >= 0 && !l.includes(quem), chave = [l.join(), quem, vendo].join("|");
      for (const e of dentro.querySelectorAll("[data-seguir]")) e.classList.toggle("seguida", +e.dataset.seguir === (quem >= 0 ? quem : vendo));
      if (chave === era) return; era = chave; caixa.hidden = !l.length; if (caixa.hidden) return abrir(false);
      rotulo.textContent = falta ? `👀 ${nome(quem)} está fora agora` : quem >= 0 ? `👀 Seguindo ${nome(quem)}` : "🎥 Automática" + (vendo >= 0 ? `: ${nome(vendo)}` : ""); solta.hidden = quem < 0;
      fila.replaceChildren(...[...l].sort((a, b) => !!gente[b].id - !!gente[a].id || a - b).map((i) => h("button", { type: "button", cor: cor(i), "aria-pressed": String(i === quem), onclick: () => escolher(i) }, carinha(gente[i].boneco), h("span", {}, nome(i)))));
    },
    fechar() { dentro.removeEventListener("click", toque); caixa.remove(); },
  };
}
