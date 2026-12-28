// Dedo, mouse, teclado e controle viram a mesma coisa: puxar numa direção, com uma força, e soltar.
import { h } from "../../comum/h.js?v=76cacd76d3";
const MORTO = 14, CHEIO = 110; // em pontos da tela

export class Controles {
  /** soltou(a, f): ângulo no chão e força de 0 a 1. */
  constructor(raiz, tela, soltou) {
    Object.assign(this, { raiz, tela, soltou, dedo: null, teclas: new Set(), desde: 0, tecla: null, gp: null, solta: [] });
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.pau = h("div", { class: "pia-pau", hidden: true, "aria-hidden": "true" }, h("i")); raiz.append(this.pau);
    ouvir(tela, "pointerdown", (ev) => { ev.preventDefault(); if (this.dedo) return; try { tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; this.mostrar(); });
    ouvir(tela, "pointermove", (ev) => { const d = this.dedo; if (!d || ev.pointerId !== d.id) return; d.dx = ev.clientX - d.x; d.dy = ev.clientY - d.y; this.mostrar(); });
    ouvir(tela, "pointerup", (ev) => { if (this.dedo?.id !== ev.pointerId) return; const m = this.mira(); this.dedo = null; this.mostrar(); if (m) this.soltou(m.a, m.f); });
    ouvir(tela, "pointercancel", (ev) => { if (this.dedo?.id === ev.pointerId) { this.dedo = null; this.mostrar(); } });
    // Teclado: segurar as setas carrega a força; soltar joga.
    const tecla = (ev) => {
      const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" }[ev.code]; if (!k || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea")) return; ev.preventDefault(); if (ev.repeat) return;
      if (ev.type === "keydown") { if (!this.teclas.size) this.desde = performance.now(); this.teclas.add(k); this.lerTeclas(); } else if (this.teclas.has(k)) { const m = this.tecla && { a: this.tecla.a, f: this.forca() }; this.teclas.delete(k); if (m) { this.soltou(m.a, m.f); this.teclas.clear(); this.tecla = null; } }
    };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (ev.cancelable && !ev.target.closest?.(".pia-rola, dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  lerTeclas() { const t = this.teclas, x = +t.has("r") - +t.has("l"), y = +t.has("d") - +t.has("u"); this.tecla = x || y ? { a: Math.atan2(y, x) } : null; }
  forca() { return Math.min(1, 0.15 + (performance.now() - this.desde) / 550); }
  /** Para onde e com que força está puxando agora, ou null. */
  mira() {
    const d = this.dedo; if (d) { const l = Math.hypot(d.dx, d.dy); return l < MORTO ? null : { a: Math.atan2(d.dy, d.dx), f: Math.min(1, (l - MORTO) / (CHEIO - MORTO)) }; }
    if (this.tecla) return { a: this.tecla.a, f: this.forca() }; return this.gp;
  }
  largar() { this.dedo = null; this.teclas.clear(); this.tecla = null; this.gp = null; this.mostrar(); }
  mostrar() { const d = this.dedo; this.pau.hidden = !d; if (!d) return; const r = this.raiz.getBoundingClientRect(), l = Math.hypot(d.dx, d.dy), k = l > CHEIO ? CHEIO / l : 1; this.pau.style.left = d.x - r.left + "px"; this.pau.style.top = d.y - r.top + "px"; this.pau.classList.toggle("vale", l >= MORTO); this.pau.firstChild.style.transform = `translate(${d.dx * k}px, ${d.dy * k}px)`; }
  /** Controle de videogame: puxa a alavanca e aperta um botão. Chamado a cada quadro. */
  olharControle() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.axes.length > 1); if (!p) { this.gp = null; return; }
    const x = p.axes[0], y = p.axes[1], l = Math.hypot(x, y), b = p.buttons.slice(0, 4).some((q) => q.pressed); this.gp = l < 0.25 ? null : { a: Math.atan2(y, x), f: Math.min(1, (l - 0.2) / 0.75) }; if (b && !this.apertou && this.gp) this.soltou(this.gp.a, this.gp.f); this.apertou = b;
  }
  soltar() { for (const f of this.solta.splice(0)) f(); this.pau.remove(); }
}
