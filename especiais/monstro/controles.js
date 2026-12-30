// Dedo, teclado e controle viram a mesma coisa: uma direção (0 a 32) e o toque de soprar. O jeito do dedo veio do Último de Pé.
import { h } from "../../comum/h.js?v=33adc944dd";
import { DIRS } from "./motor.js?v=33adc944dd";

export class Controles {
  constructor(raiz, tela, virar, soprar) {
    Object.assign(this, { raiz, virar, soprar, dedo: null, teclas: new Set(), solta: [], gp: 0, gpS: false });
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.pau = h("div", { class: "mon-pau", hidden: true, "aria-hidden": "true" }, h("i"));
    this.bt = h("button", { type: "button", class: "mon-sopro", "aria-label": "Sopro" }, h("span", {}, "💨"), h("small", {}, "Sopro")); raiz.append(this.pau, this.bt);
    ouvir(this.bt, "pointerdown", (ev) => { ev.preventDefault(); soprar(); }); ouvir(this.bt, "click", (ev) => { if (!ev.detail) soprar(); }); // click sem ponteiro: Enter no botão, leitor de tela
    ouvir(tela, "pointerdown", (ev) => { ev.preventDefault(); if (this.dedo) return; try { tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; this.mostrar(); });
    ouvir(tela, "pointermove", (ev) => {
      const d = this.dedo; if (!d || ev.pointerId !== d.id) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const l = Math.hypot(dx, dy), R = 50;
      if (l > R) { const s = 1 - R / l; d.x += dx * s; d.y += dy * s; dx -= dx * s; dy -= dy * s; } d.dx = dx; d.dy = dy; this.mostrar(); this.manda(); // o centro vem atrás do dedo: para voltar, basta voltar
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { if (this.dedo?.id === ev.pointerId) { this.dedo = null; this.mostrar(); this.manda(); } });
    const tecla = (ev) => {
      const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "p", Enter: "p" }[ev.code]; if (!k || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea, button:not(.mon-sopro)")) return;
      ev.preventDefault(); if (ev.repeat) return; if (k === "p") { if (ev.type === "keydown") soprar(); return; } if (ev.type === "keydown") this.teclas.add(k); else this.teclas.delete(k); this.manda();
    };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".mon-rola, dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  largar() { this.dedo = null; this.teclas.clear(); this.mostrar(); this.manda(); }
  mostrar() { const d = this.dedo; this.pau.hidden = !d; if (!d) return; const r = this.raiz.getBoundingClientRect(); this.pau.style.left = d.x - r.left + "px"; this.pau.style.top = d.y - r.top + "px"; this.pau.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; }
  /** Controle de videogame: chamado a cada quadro. */
  olharControle() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 3), b = (i) => !!p?.buttons[i]?.pressed; if (!p) { if (this.gp) { this.gp = 0; this.manda(); } return; }
    const n = this.codigo((p.axes[0] ?? 0) + +b(15) - +b(14), (p.axes[1] ?? 0) + +b(13) - +b(12), 0.25), s = b(0) || b(1) || b(2) || b(3); if (n !== this.gp) { this.gp = n; this.manda(); } if (s && !this.gpS) this.soprar(); this.gpS = s;
  }
  codigo(x, y, morto) { return Math.hypot(x, y) < morto ? 0 : ((Math.round((Math.atan2(x, -y) * DIRS) / (2 * Math.PI)) + DIRS) % DIRS) + 1; }
  manda() { const t = this.teclas, d = this.dedo; this.virar(d ? this.codigo(d.dx, d.dy, 9) : t.size ? this.codigo(+t.has("r") - +t.has("l"), +t.has("d") - +t.has("u"), 0.1) : this.gp); }
  soltar() { for (const f of this.solta.splice(0)) f(); this.pau.remove(); this.bt.remove(); }
}
