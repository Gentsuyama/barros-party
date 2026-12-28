// Dedo, mouse, teclado e controle viram sempre a mesma coisa: um número com a direção (0 a 24) e a âncora. O jeito do dedo veio do Último de Pé.
import { h } from "../../comum/h.js?v=e68027fb61";
import { ANCORA, DIRS } from "./conta.js?v=e68027fb61";

export class Controles {
  /** mudou(c): o botão novo. escolher(k): a peça k (0 a 2) pelo teclado. */
  constructor(raiz, tela, mudou, escolher) {
    Object.assign(this, { raiz, tela, mudou }); this.dedo = null; this.teclas = new Set(); this.ancora = 0; this.solta = []; this.gp = 0; this.mira = 0; this.clicou = 0;
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.pau = h("div", { class: "suc-pau", hidden: true, "aria-hidden": "true" }, h("i")); this.bAnc = h("button", { type: "button", class: "suc-anc", "aria-label": "Âncora: segure para virar de repente" }, h("span", {}, "⚓"), h("small", {}, "Virar")); raiz.append(this.pau, this.bAnc);
    ouvir(this.bAnc, "pointerdown", (ev) => { ev.preventDefault(); try { this.bAnc.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.bAnc.classList.add("baixo"); this.ancora = 1; this.manda(); });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) ouvir(this.bAnc, t, () => { if (!this.ancora) return; this.bAnc.classList.remove("baixo"); this.ancora = 0; this.manda(); });
    // Mouse: o navio vai para onde o ponteiro está; apertar o botão joga a âncora. Dedo: arrastar vira, e soltar deixa o navio seguir no rumo.
    const mouse = (ev) => { const r = tela.getBoundingClientRect(); this.mira = this.codigo(ev.clientX - r.left - r.width / 2, ev.clientY - r.top - r.height / 2, 14); this.manda(); };
    ouvir(tela, "pointerdown", (ev) => { ev.preventDefault(); if (ev.pointerType === "mouse") { this.clicou = 1; try { tela.setPointerCapture(ev.pointerId); } catch { /* */ } return mouse(ev); } if (this.dedo) return; try { tela.setPointerCapture(ev.pointerId); } catch { /* */ } this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; this.mostrar(); });
    ouvir(tela, "pointermove", (ev) => {
      if (ev.pointerType === "mouse") return mouse(ev); const d = this.dedo; if (!d || ev.pointerId !== d.id) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const l = Math.hypot(dx, dy), R = 48;
      if (l > R) { const s = 1 - R / l; d.x += dx * s; d.y += dy * s; dx -= dx * s; dy -= dy * s; } d.dx = dx; d.dy = dy; this.mostrar(); this.manda(); // o centro vem atrás do dedo: para voltar, basta voltar
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { if (ev.pointerType === "mouse") { this.clicou = 0; return this.manda(); } if (this.dedo?.id === ev.pointerId) { this.dedo = null; this.mostrar(); this.manda(); } });
    const tecla = (ev) => {
      const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "a", ShiftLeft: "a", ShiftRight: "a", Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[ev.code]; if (k === undefined || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea")) return;
      ev.preventDefault(); if (ev.repeat) return; if (typeof k === "number") { if (ev.type === "keydown") escolher(k); return; } if (ev.type === "keydown") { this.teclas.add(k); this.mira = 0; raiz.classList.add("com-teclas"); } else this.teclas.delete(k); this.manda();
    };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (ev.cancelable && !ev.target.closest?.("dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  largar() { this.dedo = null; this.teclas.clear(); this.ancora = this.clicou = this.mira = 0; this.bAnc.classList.remove("baixo"); this.mostrar(); this.manda(); }
  mostrar() { const d = this.dedo; this.pau.hidden = !d; if (!d) return; const r = this.raiz.getBoundingClientRect(); this.pau.style.left = d.x - r.left + "px"; this.pau.style.top = d.y - r.top + "px"; this.pau.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; }
  /** Controle de videogame: chamado a cada quadro. */
  olharControle() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 3), b = (i) => !!p?.buttons[i]?.pressed; if (!p) { if (this.gp) { this.gp = 0; this.manda(); } return; }
    const n = this.codigo((p.axes[0] ?? 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), (p.axes[1] ?? 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0), 0.25) | (b(0) || b(1) ? ANCORA : 0); if (n !== this.gp) { this.gp = n; this.manda(); }
  }
  codigo(x, y, morto) { return Math.hypot(x, y) < morto ? 0 : ((Math.round((Math.atan2(x, -y) * DIRS) / (2 * Math.PI)) + DIRS) % DIRS) + 1; }
  manda() {
    const t = this.teclas; let c = 0; if (this.dedo) c = this.codigo(this.dedo.dx, this.dedo.dy, 9); else if (["u", "d", "l", "r"].some((k) => t.has(k))) c = this.codigo(+t.has("r") - +t.has("l"), +t.has("d") - +t.has("u"), 0.1); if (!c) c = this.gp & 31 || this.mira;
    this.mudou(c | (this.ancora || this.clicou || t.has("a") || this.gp & ANCORA ? ANCORA : 0));
  }
  soltar() { for (const f of this.solta.splice(0)) f(); this.pau.remove(); this.bAnc.remove(); }
}
