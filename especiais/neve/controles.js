// Um dedo só, em qualquer lugar: arrastar anda, soltar atira. Teclado: setas ou WASD andam e largar tudo atira (Espaço atira sem parar de andar). Controle de videogame também serve.
// Veio do Último de Pé (ultimo/controles.js), sem os botões.
import { h } from "../../comum/h.js?v=76cacd76d3";
import { DIRS } from "../ultimo/conta.js?v=76cacd76d3";
import { ATIRA, DEVAGAR } from "./motor.js?v=76cacd76d3";

const TECLA = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "p", Enter: "p" };
export class Controles {
  constructor(raiz, tela, mudou) {
    Object.assign(this, { raiz, tela, mudou }); this.dedo = null; this.teclas = new Set(); this.solta = []; this.gp = 0; this.pausaTecla = 0;
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.pau = h("div", { class: "nev-pau", hidden: true, "aria-hidden": "true" }, h("i")); raiz.append(this.pau);
    ouvir(tela, "pointerdown", (ev) => { ev.preventDefault(); if (this.dedo) return; try { tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0, c: 0 }; this.mostrar(); });
    ouvir(tela, "pointermove", (ev) => {
      const d = this.dedo; if (!d || ev.pointerId !== d.id) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const l = Math.hypot(dx, dy), R = 46;
      if (l > R) { const s = 1 - R / l; d.x += dx * s; d.y += dy * s; dx -= dx * s; dy -= dy * s; } d.dx = dx; d.dy = dy; d.c = this.codigo(dx, dy, 9, 24) || d.c; this.mostrar(); this.manda(); // passar pelo meio não para nem atira: só soltar o dedo atira
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { if (this.dedo?.id === ev.pointerId) { this.dedo = null; this.mostrar(); this.manda(); } });
    const tecla = (ev) => {
      const k = TECLA[ev.code]; if (!k || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea, button")) return; ev.preventDefault(); if (ev.repeat) return;
      if (ev.type === "keydown") this.teclas.add(k); else this.teclas.delete(k); this.manda();
    };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".nev-rola, dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  largar() { this.dedo = null; this.teclas.clear(); this.mostrar(); this.manda(); }
  mostrar() { const d = this.dedo; this.pau.hidden = !d; if (!d) return; const r = this.raiz.getBoundingClientRect(); this.pau.style.left = d.x - r.left + "px"; this.pau.style.top = d.y - r.top + "px"; this.pau.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; }
  /** Controle de videogame: chamado a cada quadro. */
  olharControle() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 3), b = (i) => !!p?.buttons[i]?.pressed; if (!p) { if (this.gp) { this.gp = 0; this.manda(); } return; }
    const x = (p.axes[0] ?? 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), y = (p.axes[1] ?? 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0), n = this.codigo(x, y, 0.22, 0.6) | (b(0) || b(1) || b(2) || b(3) ? ATIRA : 0); if (n !== this.gp) { this.gp = n; this.manda(); }
  }
  codigo(x, y, morto, cheio) { const l = Math.hypot(x, y); if (l < morto) return 0; return (((Math.round((Math.atan2(x, -y) * DIRS) / (2 * Math.PI)) + DIRS) % DIRS) + 1) | (l < cheio ? DEVAGAR : 0); }
  manda() {
    const t = this.teclas; let c = this.dedo ? this.dedo.c : 0; if (!c) c = this.codigo(+t.has("r") - +t.has("l"), +t.has("d") - +t.has("u"), 0.1, 0) || this.gp & ~ATIRA; this.mudou(c | (t.has("p") || this.gp & ATIRA ? ATIRA : 0));
  }
  soltar() { for (const f of this.solta.splice(0)) f(); this.pau.remove(); }
}
