// Dedos, mouse, teclado e controle viram sempre a mesma coisa: um número com andar, mira e tiro. No normal, a metade esquerda anda e a direita mira; no Fácil a tela toda anda.
import { h } from "../../comum/h.js?v=2917761bb5";
import { juntar } from "./conta.js?v=2917761bb5";

export class Controles {
  constructor(raiz, tela, meio) {
    Object.assign(this, { raiz, tela, meio }); this.facil = false; this.anda = null; this.alvo = null; this.mouse = null; this.teclas = new Set(); this.mira = 0; this.solta = []; this.gp = null; this.usou = false;
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); }, pau = (q) => h("div", { class: "tq-pau tq-pau-" + q, hidden: true, "aria-hidden": "true" }, h("i"));
    this.pauA = pau("anda"); this.pauM = pau("mira"); raiz.append(this.pauA, this.pauM);
    ouvir(tela, "pointerdown", (ev) => {
      ev.preventDefault(); this.usou = true; if (ev.pointerType === "mouse") { this.mouse = { x: ev.clientX, y: ev.clientY, baixo: true }; return; } try { tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ }
      const r = raiz.getBoundingClientRect(), esq = this.facil || ev.clientX - r.left < r.width / 2, d = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 };
      if (esq ? !this.anda : !this.facil && this.alvo) this.anda = this.anda ?? d; else if (!this.facil && !this.alvo) this.alvo = d; this.mostrar();
    });
    ouvir(tela, "pointermove", (ev) => {
      if (ev.pointerType === "mouse") { this.mouse = { x: ev.clientX, y: ev.clientY, baixo: !!(ev.buttons & 1) }; return; } const d = [this.anda, this.alvo].find((q) => q?.id === ev.pointerId); if (!d) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const l = Math.hypot(dx, dy), R = 48;
      if (l > R) { const s = 1 - R / l; d.x += dx * s; d.y += dy * s; dx -= dx * s; dy -= dy * s; } d.dx = dx; d.dy = dy; this.mostrar(); // o centro vem atrás do dedo: para voltar, basta voltar
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { if (ev.pointerType === "mouse") { if (this.mouse) this.mouse.baixo = false; return; } if (this.anda?.id === ev.pointerId) this.anda = null; if (this.alvo?.id === ev.pointerId) this.alvo = null; this.mostrar(); });
    const tecla = (ev) => { const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "t" }[ev.code]; if (!k || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea")) return; ev.preventDefault(); if (ev.type === "keydown") { this.teclas.add(k); this.usou = true; } else this.teclas.delete(k); };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".tq-rola, dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  largar() { this.anda = this.alvo = null; this.teclas.clear(); if (this.mouse) this.mouse.baixo = false; this.mostrar(); }
  mostrar() { const r = this.raiz.getBoundingClientRect(); for (const [d, p] of [[this.anda, this.pauA], [this.alvo, this.pauM]]) { p.hidden = !d; if (d) { p.style.left = d.x - r.left + "px"; p.style.top = d.y - r.top + "px"; p.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; } } }
  /** O número deste instante. */
  codigo() {
    const t = this.teclas, dir = (x, y, n) => ((Math.round((Math.atan2(y, x) * n) / (2 * Math.PI)) % n) + n) % n; let mx = 0, my = 0, at = 0;
    if (this.anda) { if (Math.hypot(this.anda.dx, this.anda.dy) > 8) { mx = this.anda.dx; my = this.anda.dy; } } else if (t.size) { mx = +t.has("r") - +t.has("l"); my = +t.has("d") - +t.has("u"); }
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.axes.length > 3); if (p) { if (!mx && !my && Math.hypot(p.axes[0], p.axes[1]) > 0.25) { mx = p.axes[0]; my = p.axes[1]; } if (Math.hypot(p.axes[2], p.axes[3]) > 0.35) { this.mira = dir(p.axes[2], p.axes[3], 256); at = 1; } if (p.buttons[7]?.pressed || p.buttons[0]?.pressed) at = 1; }
    if (this.alvo) { at = 1; if (Math.hypot(this.alvo.dx, this.alvo.dy) > 8) this.mira = dir(this.alvo.dx, this.alvo.dy, 256); } else if (this.mouse) { const [x, y] = this.meio(); this.mira = dir(this.mouse.x - x, this.mouse.y - y, 256); if (this.mouse.baixo) at = 1; } else if (!at && (mx || my)) this.mira = dir(mx, my, 256);
    if (t.has("t")) at = 1; const mov = mx || my ? dir(mx, my, 32) + 1 : 0; return this.facil ? juntar(mov, 0, 0) : juntar(mov, this.mira, at);
  }
  soltar() { for (const f of this.solta.splice(0)) f(); this.pauA.remove(); this.pauM.remove(); }
}
