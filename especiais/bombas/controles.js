// Dedo, teclado e controle viram sempre a mesma coisa: um código de direção (principal + 5 x reserva), a bomba e o especial.
// O direcional nasce onde o dedo encosta e vem atrás dele: para virar, basta um empurrãozinho. A diagonal manda as duas direções, e o motor usa a que der.
import { BOMBA, ESPECIAL } from "./motor.js?v=76cacd76d3";
const PARADO = 9, CORDA = 30, GAVETA = "bp-bombas";
export const ajustes = (() => { try { return { canhoto: false, ...JSON.parse(localStorage.getItem(GAVETA)) }; } catch { return { canhoto: false }; } })();
export const guardar = () => { try { localStorage.setItem(GAVETA, JSON.stringify(ajustes)); } catch { /* navegação privada */ } };

/** Do arrasto (dx, dy) e da direção de agora para o código. A troca de eixo pede um pouco mais de força, para o dedo torto não virar sem querer. */
export function codigo(dx, dy, era) {
  const a = Math.abs(dx), b = Math.abs(dy); if (Math.hypot(dx, dy) < PARADO) return 0;
  const eraH = era % 5 === 2 || era % 5 === 4, eraV = era % 5 === 1 || era % 5 === 3, h = eraH ? a * 1.25 >= b : eraV ? a > b * 1.25 : a >= b, H = dx > 0 ? 2 : 4, V = dy > 0 ? 3 : 1;
  const p = h ? H : V, reserva = (h ? b / (a || 1) : a / (b || 1)) > 0.42 ? (h ? V : H) : 0; return p + 5 * reserva;
}
export function controles(raiz, tela, manda, botoes) {
  const solta = [], ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); solta.push(() => o.removeEventListener(t, f, op)); }, teclas = []; let dedo = null, atual = 0, pad = 0, padB = [false, false], daTecla = 0;
  const dir = (c) => { if (c !== atual) manda(atual = c); };
  ouvir(tela, "pointerdown", (ev) => { ev.preventDefault(); if (dedo) return; try { tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, px: ev.clientX, py: ev.clientY }; });
  ouvir(tela, "pointermove", (ev) => {
    if (dedo?.id !== ev.pointerId) return; dedo.px = ev.clientX; dedo.py = ev.clientY; const dx = dedo.px - dedo.x, dy = dedo.py - dedo.y, r = Math.hypot(dx, dy);
    if (r > CORDA) { dedo.x += dx * (1 - CORDA / r); dedo.y += dy * (1 - CORDA / r); } dir(codigo(dedo.px - dedo.x, dedo.py - dedo.y, atual));
  });
  for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { if (dedo?.id === ev.pointerId) { dedo = null; dir(0); } });
  for (const [b, c] of [[botoes.bomba, BOMBA], [botoes.especial, ESPECIAL]]) { ouvir(b, "pointerdown", (ev) => { ev.preventDefault(); b.classList.add("baixo"); manda(c); }); for (const t of ["pointerup", "pointercancel", "pointerleave"]) ouvir(b, t, () => b.classList.remove("baixo")); }
  const T = { arrowup: 1, w: 1, arrowright: 2, d: 2, arrowdown: 3, s: 3, arrowleft: 4, a: 4 };
  const tecla = (ev) => {
    if (document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea")) return; const k = ev.key.toLowerCase(), t = T[k], cai = ev.type === "keydown";
    if (t) { ev.preventDefault(); const i = teclas.indexOf(t); if (cai && i < 0) teclas.push(t); if (!cai && i >= 0) teclas.splice(i, 1); const p = teclas.at(-1) ?? 0, q = teclas.at(-2) ?? 0; daTecla = p; dir(p && q && p % 2 !== q % 2 ? p + 5 * q : p); } // a última tecla manda; a anterior fica de reserva
    else if (cai && !ev.repeat && (k === " " || k === "enter")) { if (ev.target.closest?.("button")) ev.target.blur(); ev.preventDefault(); manda(BOMBA); } else if (cai && !ev.repeat && (k === "e" || k === "shift" || k === "x")) { ev.preventDefault(); manda(ESPECIAL); }
  };
  ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => { teclas.length = 0; dedo = null; dir(0); });
  ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.("dialog, .bum-rola")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  return {
    get dedo() { return dedo; }, get atual() { return atual; },
    repetir() { if (atual) manda(atual); },
    /** Controle de videogame, lido a cada quadro. */
    ler() {
      const g = navigator.getGamepads?.().find?.((x) => x?.connected); if (!g) return; const b = (k) => !!g.buttons[k]?.pressed, x = (b(15) - b(14)) || (Math.abs(g.axes[0]) > 0.35 ? g.axes[0] : 0), y = (b(13) - b(12)) || (Math.abs(g.axes[1]) > 0.35 ? g.axes[1] : 0), c = x || y ? codigo(x * 30, y * 30, atual) : 0;
      if (c !== pad) { pad = c; if (!dedo && !daTecla) dir(c); } for (const [k, q, cod] of [[0, 0, BOMBA], [1, 1, ESPECIAL], [2, 1, ESPECIAL]]) if (k < 2 || !b(1)) { const v = k === 1 ? b(1) || b(2) : b(k); if (v && !padB[q]) manda(cod); padB[q] = v; }
    },
    soltar() { for (const f of solta.splice(0)) f(); },
  };
}
