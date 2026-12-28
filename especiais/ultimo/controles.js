// Dedo, teclado e controle viram sempre a mesma coisa: um número com a direção (0 a 24) e os botões. O jeito do dedo veio do Esquadrão Massinha (ramo esquadrao).
import { h } from "../../comum/h.js?v=2917761bb5";
import { DEVAGAR, DIRS, EMPURRA, PULA } from "./conta.js?v=2917761bb5";

export class Controles {
  constructor(raiz, tela, mudou) {
    Object.assign(this, { raiz, tela, mudou }); this.dedo = null; this.teclas = new Set(); this.pula = 0; this.empurra = 0; this.solta = []; this.gp = 0; this.usouTeclas = false;
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.pau = h("div", { class: "ult-pau", hidden: true, "aria-hidden": "true" }, h("i"));
    this.bPula = h("button", { type: "button", class: "ult-bt ult-pula", "aria-label": "Pular" }, h("span", {}, "⬆️"), h("small", {}, "Pular")); this.bEmp = h("button", { type: "button", class: "ult-bt ult-emp", "aria-label": "Empurrar" }, h("span", {}, "✋"), h("small", {}, "Empurrar"));
    raiz.append(this.pau, this.bEmp, this.bPula);
    for (const [b, k] of [[this.bPula, "pula"], [this.bEmp, "empurra"]]) {
      ouvir(b, "pointerdown", (ev) => { ev.preventDefault(); try { b.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } b.classList.add("baixo"); this[k] = 1; this.manda(); });
      for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) ouvir(b, t, () => { if (!this[k]) return; b.classList.remove("baixo"); this[k] = 0; this.manda(); });
    }
    ouvir(tela, "pointerdown", (ev) => { ev.preventDefault(); if (this.dedo) return; try { tela.setPointerCapture(ev.pointerId); } catch { /* */ } this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; this.mostrar(); });
    ouvir(tela, "pointermove", (ev) => {
      const d = this.dedo; if (!d || ev.pointerId !== d.id) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const l = Math.hypot(dx, dy), R = 50;
      if (l > R) { const s = 1 - R / l; d.x += dx * s; d.y += dy * s; dx -= dx * s; dy -= dy * s; } d.dx = dx; d.dy = dy; this.mostrar(); this.manda(); // o centro vem atrás do dedo: para voltar, basta voltar
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { if (this.dedo?.id === ev.pointerId) { this.dedo = null; this.mostrar(); this.manda(); } });
    const tecla = (ev) => {
      const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "p", KeyE: "e", KeyF: "e", ShiftLeft: "e", ShiftRight: "e", Enter: "e" }[ev.code]; if (!k || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea, button:not(.ult-bt)")) return;
      ev.preventDefault(); if (ev.repeat) return; if (ev.type === "keydown") { this.teclas.add(k); this.usouTeclas = true; raiz.classList.add("com-teclas"); } else this.teclas.delete(k); this.manda();
    };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".ult-rola, dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  largar() { this.dedo = null; this.teclas.clear(); this.pula = this.empurra = 0; this.mostrar(); this.manda(); }
  mostrar() { const d = this.dedo; this.pau.hidden = !d; if (!d) return; const r = this.raiz.getBoundingClientRect(); this.pau.style.left = d.x - r.left + "px"; this.pau.style.top = d.y - r.top + "px"; this.pau.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; }
  /** Controle de videogame: chamado a cada quadro. */
  olharControle() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 3), b = (i) => !!p?.buttons[i]?.pressed; if (!p) { if (this.gp) { this.gp = 0; this.manda(); } return; }
    const x = (p.axes[0] ?? 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), y = (p.axes[1] ?? 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0), n = this.codigo(x, y, 0.22, 0.6) | (b(0) || b(3) ? PULA : 0) | (b(2) || b(1) ? EMPURRA : 0); if (n !== this.gp) { this.gp = n; this.manda(); }
  }
  codigo(x, y, morto, cheio) { const l = Math.hypot(x, y); if (l < morto) return 0; return (((Math.round((Math.atan2(x, -y) * DIRS) / (2 * Math.PI)) + DIRS) % DIRS) + 1) | (l < cheio ? DEVAGAR : 0); }
  manda() {
    const t = this.teclas; let c = 0; if (this.dedo) c = this.codigo(this.dedo.dx, this.dedo.dy, 9, 26); else if (t.size) c = this.codigo(+t.has("r") - +t.has("l"), +t.has("d") - +t.has("u"), 0.1, 0); if (!c) c = this.gp & ~(PULA | EMPURRA);
    this.mudou(c | (this.pula || t.has("p") || this.gp & PULA ? PULA : 0) | (this.empurra || t.has("e") || this.gp & EMPURRA ? EMPURRA : 0));
  }
  soltar() { for (const f of this.solta.splice(0)) f(); this.pau.remove(); this.bPula.remove(); this.bEmp.remove(); }
}
