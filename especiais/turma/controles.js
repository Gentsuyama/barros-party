// Um dedo só, em qualquer lugar da tela: arrastou, a turma vai; soltou, a turma para (e joga mais depressa). Mouse, teclado e controle viram a mesma coisa.
import { h } from "../../comum/h.js?v=f77ef1637f";

export class Controles {
  constructor(raiz, tela, meio) {
    Object.assign(this, { raiz, tela, meio, dedo: null, mouse: null, teclas: new Set(), solta: [], usou: false }); this.pau = h("div", { class: "tm-pau", hidden: true, "aria-hidden": "true" }, h("i")); raiz.append(this.pau);
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    ouvir(tela, "pointerdown", (ev) => { ev.preventDefault(); this.usou = true; if (ev.pointerType === "mouse") { this.mouse = { x: ev.clientX, y: ev.clientY }; return; } if (this.dedo) return; try { tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; this.mostrar(); });
    ouvir(tela, "pointermove", (ev) => {
      if (ev.pointerType === "mouse") { if (this.mouse) this.mouse = ev.buttons & 1 ? { x: ev.clientX, y: ev.clientY } : null; return; } const d = this.dedo; if (d?.id !== ev.pointerId) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const l = Math.hypot(dx, dy), R = 48;
      if (l > R) { const s = 1 - R / l; d.x += dx * s; d.y += dy * s; dx -= dx * s; dy -= dy * s; } d.dx = dx; d.dy = dy; this.mostrar(); // o centro vem atrás do dedo: para voltar, basta voltar
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { if (ev.pointerType === "mouse") this.mouse = null; else if (this.dedo?.id === ev.pointerId) { this.dedo = null; this.mostrar(); } });
    const tecla = (ev) => { const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" }[ev.code]; if (!k || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea")) return; ev.preventDefault(); if (ev.type === "keydown") { this.teclas.add(k); this.usou = true; } else this.teclas.delete(k); };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".tm-rola, dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  largar() { this.dedo = this.mouse = null; this.teclas.clear(); this.mostrar(); }
  mostrar() { const d = this.dedo, p = this.pau; p.hidden = !d; if (!d) return; const r = this.raiz.getBoundingClientRect(); p.style.left = d.x - r.left + "px"; p.style.top = d.y - r.top + "px"; p.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; }
  /** 0 parado; 1 a 32, a direção. */
  codigo() {
    const t = this.teclas; let x = 0, y = 0;
    if (this.dedo) { if (Math.hypot(this.dedo.dx, this.dedo.dy) > 8) { x = this.dedo.dx; y = this.dedo.dy; } } else if (t.size) { x = +t.has("r") - +t.has("l"); y = +t.has("d") - +t.has("u"); }
    else if (this.mouse) { const [a, b] = this.meio(); x = this.mouse.x - a; y = this.mouse.y - b; if (Math.hypot(x, y) < 26) x = y = 0; }
    else { const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.axes.length > 1); if (p && Math.hypot(p.axes[0], p.axes[1]) > 0.25) { x = p.axes[0]; y = p.axes[1]; } }
    return x || y ? (((Math.round((Math.atan2(y, x) * 16) / Math.PI) % 32) + 32) % 32) + 1 : 0;
  }
  soltar() { for (const f of this.solta.splice(0)) f(); this.pau.remove(); }
}
