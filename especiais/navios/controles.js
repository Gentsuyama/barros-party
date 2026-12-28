// Dedo, mouse, teclado e controle viram sempre a mesma coisa: um número com a direção (0 a 32) e o FOGO. O jeito do dedo é o do Último de Pé.
import { h } from "../../comum/h.js?v=76cacd76d3";
import { FOGO } from "./conta.js?v=76cacd76d3";
import { direcao } from "./motor.js?v=76cacd76d3";

export class Controles {
  /** meu(): onde o meu navio está na tela, em pixels. mudou(código). escolher(0 a 2): tecla de melhoria. */
  constructor(raiz, tela, { meu, mudou, escolher }) {
    Object.assign(this, { raiz, tela, meu, mudou }); this.dedo = null; this.mouse = null; this.teclas = new Set(); this.fogo = 0; this.toque = 0; this.gp = 0; this.foi = 0; this.em = 0; this.solta = [];
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.pau = h("div", { class: "nav-pau", hidden: true, "aria-hidden": "true" }, h("i")); this.bFogo = h("button", { type: "button", class: "nav-fogo", "aria-label": "Fogo dos dois lados" }, h("span", {}, "🫧"), h("small", {}, "Fogo!")); raiz.append(this.pau, this.bFogo);
    ouvir(this.bFogo, "pointerdown", (ev) => { ev.preventDefault(); try { this.bFogo.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.fogo = 1; this.bFogo.classList.add("baixo"); this.manda(); });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) ouvir(this.bFogo, t, () => { if (!this.fogo) return; this.fogo = 0; this.bFogo.classList.remove("baixo"); this.manda(); });
    ouvir(tela, "pointerdown", (ev) => {
      ev.preventDefault(); try { tela.setPointerCapture(ev.pointerId); } catch { /* */ } if (ev.pointerType === "mouse") { this.mouse = { x: ev.clientX, y: ev.clientY }; this.fogo = 1; return this.manda(); }
      if (this.dedo) return; this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0, em: performance.now(), andou: false }; this.mostrar();
    });
    ouvir(tela, "pointermove", (ev) => {
      if (ev.pointerType === "mouse") { this.mouse = { x: ev.clientX, y: ev.clientY }; raiz.classList.add("com-teclas"); return; }
      const d = this.dedo; if (!d || ev.pointerId !== d.id) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const l = Math.hypot(dx, dy), R = 50;
      if (l > R) { const s = 1 - R / l; d.x += dx * s; d.y += dy * s; dx -= dx * s; dy -= dy * s; } d.dx = dx; d.dy = dy; if (l > 9) d.andou = true; this.mostrar(); // o centro vem atrás do dedo: para voltar, basta voltar
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => {
      if (ev.pointerType === "mouse") { this.fogo = 0; return this.manda(); } const d = this.dedo; if (d?.id !== ev.pointerId) return;
      this.dedo = null; this.mostrar(); if (t === "pointerup" && !d.andou && performance.now() - d.em < 260) { this.toque = 1; this.manda(); this.toque = 0; } this.manda(); // toque rápido no mar também atira: dá para jogar com um dedo só
    });
    const tecla = (ev) => {
      if (document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea")) return; const n = /^(?:Digit|Numpad)([123])$/.exec(ev.code); if (n) { if (ev.type === "keydown" && !ev.repeat) escolher(Number(n[1]) - 1); return; }
      const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "f", KeyF: "f", Enter: "f" }[ev.code]; if (!k || (k === "f" && ev.target.closest?.("button:not(.nav-fogo)"))) return;
      ev.preventDefault(); if (ev.repeat) return; if (ev.type === "keydown") { this.teclas.add(k); if (k !== "f") this.mouse = null; raiz.classList.add("com-teclas"); } else this.teclas.delete(k); this.manda();
    };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.("dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  largar() { this.dedo = this.mouse = null; this.teclas.clear(); this.fogo = 0; this.bFogo.classList.remove("baixo"); this.mostrar(); this.manda(); }
  mostrar() { const d = this.dedo; this.pau.hidden = !d; if (!d) return; const r = this.raiz.getBoundingClientRect(); this.pau.style.left = d.x - r.left + "px"; this.pau.style.top = d.y - r.top + "px"; this.pau.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; }
  /** O que está apertado agora. */
  codigo() {
    const t = this.teclas, aponta = (x, y, morto) => (Math.hypot(x, y) < morto ? 0 : direcao(x, y)), x = +t.has("r") - +t.has("l"), y = +t.has("d") - +t.has("u"); let c = 0;
    if (this.dedo) c = aponta(this.dedo.dx, this.dedo.dy, 9); else if (x || y) c = aponta(x, y, 0.1); else if (this.gp & 63) c = this.gp & 63; else if (this.mouse) { const [a, b] = this.meu(); const r = this.tela.getBoundingClientRect(); c = aponta(this.mouse.x - r.left - a, this.mouse.y - r.top - b, 34); }
    return c | (this.fogo || this.toque || t.has("f") || this.gp & FOGO ? FOGO : 0);
  }
  /** O fogo vai na hora; a direção, no máximo umas 14 vezes por segundo (veja `quadro`). */
  manda() { const c = this.codigo(); if (c === this.foi) return; this.foi = c; this.em = performance.now(); this.mudou(c); }
  quadro() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 3), b = (i) => !!p?.buttons[i]?.pressed; this.gp = 0; if (p) { const x = (p.axes[0] ?? 0) + b(15) - b(14), y = (p.axes[1] ?? 0) + b(13) - b(12); this.gp = (Math.hypot(x, y) < 0.3 ? 0 : direcao(x, y)) | (b(0) || b(2) || b(7) || b(5) ? FOGO : 0); }
    if (performance.now() - this.em > 70 || (this.codigo() ^ this.foi) & FOGO) this.manda();
  }
  soltar() { for (const f of this.solta.splice(0)) f(); this.pau.remove(); this.bFogo.remove(); }
}
