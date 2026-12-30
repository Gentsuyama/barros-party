// Dedo, mouse, teclado e controle viram sempre a mesma coisa: para onde a nave vira (lados) e se sobe ou desce, mais o botão de correr.
// Com um dedo só: encoste em qualquer lugar e arraste para onde quer ir. Soltou, a nave nivela e segue reto. Um segundo dedo, em qualquer lugar, corre.
import { h } from "../../comum/h.js?v=f77ef1637f";
import { CORRE, manche, MEIO } from "./conta.js?v=f77ef1637f";

const R = 56;
export class Controles {
  constructor(raiz, tela) {
    Object.assign(this, { raiz, tela }); this.dedo = null; this.teclas = new Set(); this.corre = new Set(); this.solta = []; this.rato = null; this.usou = false;
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.pau = h("div", { class: "nvp-pau", hidden: true, "aria-hidden": "true" }, h("i")); this.bt = h("button", { type: "button", class: "nvp-corre", "aria-label": "Correr. Segure para ir mais rápido." }, h("i", { "aria-hidden": "true" }), h("span", {}, "💨"), h("small", {}, "Correr")); raiz.append(this.pau, this.bt);
    ouvir(this.bt, "pointerdown", (ev) => { ev.preventDefault(); ev.stopPropagation(); try { this.bt.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.bt.classList.add("baixo"); this.corre.add(ev.pointerId); });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) ouvir(this.bt, t, (ev) => { this.bt.classList.remove("baixo"); this.corre.delete(ev.pointerId); });
    ouvir(tela, "pointerdown", (ev) => {
      ev.preventDefault(); if (ev.pointerType === "mouse") { this.rato = { x: ev.clientX, y: ev.clientY }; this.corre.add("rato"); return; }
      try { tela.setPointerCapture(ev.pointerId); } catch { /* */ } if (this.dedo) return void this.corre.add(ev.pointerId); this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; this.mostrar();
    });
    ouvir(tela, "pointermove", (ev) => {
      if (ev.pointerType === "mouse") { this.rato = { x: ev.clientX, y: ev.clientY }; this.usou = true; return; }
      const d = this.dedo; if (!d || ev.pointerId !== d.id) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const l = Math.hypot(dx, dy); if (l > R) { const s = 1 - R / l; d.x += dx * s; d.y += dy * s; dx -= dx * s; dy -= dy * s; } d.dx = dx; d.dy = dy; if (l > 14) this.usou = true; this.mostrar(); // o centro vem atrás do dedo: para voltar, basta voltar
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { if (ev.pointerType === "mouse") return void this.corre.delete("rato"); this.corre.delete(ev.pointerId); if (this.dedo?.id === ev.pointerId) { this.dedo = null; this.mostrar(); } });
    ouvir(tela, "pointerleave", (ev) => { if (ev.pointerType === "mouse") { this.rato = null; this.corre.delete("rato"); } });
    const tecla = (ev) => {
      const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "p", ShiftLeft: "p", ShiftRight: "p" }[ev.code]; if (!k || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea, button:not(.nvp-corre)")) return;
      ev.preventDefault(); if (ev.repeat) return; if (ev.type === "keydown") { this.teclas.add(k); this.usou = true; if (k !== "p") this.rato = null; } else this.teclas.delete(k);
    };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.("dialog") && ev.cancelable) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  largar() { this.dedo = null; this.rato = null; this.teclas.clear(); this.corre.clear(); this.bt.classList.remove("baixo"); this.mostrar(); }
  mostrar() { const d = this.dedo; this.pau.hidden = !d; if (!d) return; const r = this.raiz.getBoundingClientRect(); this.pau.style.left = d.x - r.left + "px"; this.pau.style.top = d.y - r.top + "px"; this.pau.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; }
  /** O código de agora. Perguntado a cada quadro. */
  ler() {
    const t = this.teclas, d = this.dedo, p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 3), b = (i) => !!p?.buttons[i]?.pressed; let x = 0, y = 0;
    const folga = (v) => (Math.abs(v) < 0.12 ? 0 : v);
    if (d) { x = folga(d.dx / R) * 1.08; y = folga(-d.dy / R) * 1.08; } else if (["l", "r", "u", "d"].some((k) => t.has(k))) { x = +t.has("r") - +t.has("l"); y = (+t.has("u") - +t.has("d")) * 0.8; }
    else if (p && Math.hypot(p.axes[0] ?? 0, p.axes[1] ?? 0) > 0.2) { x = p.axes[0]; y = -p.axes[1]; } else if (p && [12, 13, 14, 15].some(b)) { x = +b(15) - +b(14); y = +b(12) - +b(13); }
    else if (this.rato) { const r = this.tela.getBoundingClientRect(), m = Math.min(r.width, r.height) * 0.36; x = folga((this.rato.x - r.left - r.width / 2) / m); y = folga(-(this.rato.y - r.top - r.height / 2) / m); }
    const c = x || y ? manche(x, y) : MEIO; return c | (this.corre.size || t.has("p") || b(0) || b(7) ? CORRE : 0);
  }
  soltar() { for (const f of this.solta.splice(0)) f(); this.pau.remove(); this.bt.remove(); }
}
