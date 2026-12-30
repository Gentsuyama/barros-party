// Dedo, mouse, teclado e controle viram a mesma coisa: 0 (parado) ou uma de 32 direções. O jeito do dedo é o do Último de Pé.
import { h } from "../../comum/h.js?v=33adc944dd";
import { DIRS } from "./motor.js?v=33adc944dd";

export class Controles {
  constructor(raiz, tela, mudou) {
    Object.assign(this, { raiz, tela, mudou }); this.dedo = null; this.teclas = new Set(); this.solta = []; this.gp = 0;
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.pau = h("div", { class: "col-pau", hidden: true, "aria-hidden": "true" }, h("i")); raiz.append(this.pau);
    ouvir(tela, "pointerdown", (ev) => { ev.preventDefault(); if (this.dedo) return; try { tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; this.mostrar(); });
    ouvir(tela, "pointermove", (ev) => {
      const d = this.dedo; if (!d || ev.pointerId !== d.id) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const l = Math.hypot(dx, dy), R = 46;
      if (l > R) { const s = 1 - R / l; d.x += dx * s; d.y += dy * s; dx -= dx * s; dy -= dy * s; } d.dx = dx; d.dy = dy; this.mostrar(); this.manda(); // o centro vem atrás do dedo: para voltar, basta voltar
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { if (this.dedo?.id === ev.pointerId) { this.dedo = null; this.mostrar(); this.manda(); } });
    const tecla = (ev) => {
      const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r" }[ev.code]; if (!k || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea")) return;
      ev.preventDefault(); if (ev.repeat) return; if (ev.type === "keydown") this.teclas.add(k); else this.teclas.delete(k); this.manda();
    };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".col-rola, dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  largar() { this.dedo = null; this.teclas.clear(); this.mostrar(); this.manda(); }
  mostrar() { const d = this.dedo; this.pau.hidden = !d; if (!d) return; const r = this.raiz.getBoundingClientRect(); this.pau.style.left = d.x - r.left + "px"; this.pau.style.top = d.y - r.top + "px"; this.pau.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; }
  /** Controle de videogame: chamado a cada quadro. */
  olharControle() { const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 3), b = (i) => +!!p?.buttons[i]?.pressed, n = p ? this.codigo((p.axes[0] ?? 0) + b(15) - b(14), (p.axes[1] ?? 0) + b(13) - b(12), 0.3) : 0; if (n !== this.gp) { this.gp = n; this.manda(); } }
  codigo(x, y, morto) { if (Math.hypot(x, y) < morto) return 0; return ((Math.round((Math.atan2(x, -y) * DIRS) / (2 * Math.PI)) + DIRS) % DIRS) + 1; }
  manda() { const t = this.teclas; let c = 0; if (this.dedo) c = this.codigo(this.dedo.dx, this.dedo.dy, 9); else if (t.size) c = this.codigo(+t.has("r") - +t.has("l"), +t.has("d") - +t.has("u"), 0.1); this.mudou(c || this.gp); }
  soltar() { for (const f of this.solta.splice(0)) f(); this.pau.remove(); }
}
