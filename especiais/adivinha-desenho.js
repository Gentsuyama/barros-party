// O desenho se fazendo sozinho. O servidor manda só os traços até agora, umas 4 vezes por segundo; aqui a mão anda macia de um pedaço ao outro.
import { h } from "../comum/h.js";
export const css = true;
const longe = (t, i) => Math.hypot(t[i + 2] - t[i], t[i + 3] - t[i + 1]);
const tamanho = (ts) => ts.reduce((n, t) => { for (let i = 0; i + 3 < t.length; i += 2) n += longe(t, i); return n; }, 0);
export function montar(el, dados, api) {
  const c = h("canvas", { width: 1000, height: 1000, role: "img", "aria-label": "Desenho aparecendo aos poucos" }), mao = h("span", { class: "adv-mao", "aria-hidden": "true" }, "✏️"), folha = h("div", { class: "adv-folha" }, c, mao), x = c.getContext("2d");
  el.classList.add("adv", "adv-desenho"); el.append(folha);
  let d = dados, tudo = 0, feito = 0, antes = 0, quadro = 0;
  const pintar = () => {
    x.fillStyle = "#fff"; x.fillRect(0, 0, 1000, 1000); x.strokeStyle = "#1d2b4f"; x.lineWidth = 12; x.lineCap = x.lineJoin = "round";
    let falta = feito, ponta = null;
    for (const t of d.tracos) {
      if (falta <= 0 && feito < tudo) break;
      x.beginPath(); x.moveTo(t[0], t[1]); ponta = [t[0], t[1]];
      if (t.length === 2) x.lineTo(t[0] + 0.1, t[1]);
      for (let i = 0; i + 3 < t.length && (falta > 0 || feito >= tudo); i += 2) { const n = longe(t, i), k = feito >= tudo || !n ? 1 : Math.min(1, falta / n); ponta = [t[i] + (t[i + 2] - t[i]) * k, t[i + 1] + (t[i + 3] - t[i + 1]) * k]; x.lineTo(...ponta); falta -= n; }
      x.stroke();
    }
    mao.hidden = !d.corre || !ponta;
    if (ponta) { mao.style.left = ponta[0] / 10 + "%"; mao.style.top = ponta[1] / 10 + "%"; }
  };
  const passo = (agora) => { const dt = Math.min(100, agora - antes); antes = agora; if (feito < tudo) { feito = Math.min(tudo, feito + Math.max(0.15, (tudo - feito) / 260) * dt); pintar(); } quadro = requestAnimationFrame(passo); };
  const atualizar = (n) => {
    if (n.vez !== d.vez) feito = 0;
    const primeira = d === n; d = n; tudo = tamanho(n.tracos);
    if (primeira || n.inteiro || feito > tudo) feito = tudo; // quem chega no meio vê o que já foi feito, sem esperar
    el.dataset.vazio = String(!n.vez); pintar();
  };
  atualizar(dados); quadro = requestAnimationFrame(passo);
  return { atualizar, desmontar: () => cancelAnimationFrame(quadro) };
}
