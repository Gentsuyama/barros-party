// Um dedo: arrastar para os lados vira, puxar para baixo mergulha no ar. Setas, WASD e controle de videogame dão os mesmos botões.
import { h } from "../../comum/h.js?v=4dcc2e86f7";
import { DESCE, RETO } from "./motor.js?v=4dcc2e86f7";

export class Controles {
  constructor(raiz, tela, mudou) {
    Object.assign(this, { raiz, mudou }); this.dedo = null; this.teclas = new Set(); this.solta = []; this.gp = RETO; this.era = RETO; this.mandou = 0; this.falta = 0;
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.pau = h("div", { class: "tob-pau", hidden: true, "aria-hidden": "true" }, h("i")); raiz.append(this.pau);
    ouvir(tela, "pointerdown", (ev) => { ev.preventDefault(); if (this.dedo) return; try { tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; this.mostrar(); });
    ouvir(tela, "pointermove", (ev) => {
      const d = this.dedo; if (!d || ev.pointerId !== d.id) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const X = 52, Y = 62; // o centro vem atrás do dedo: para voltar, basta voltar
      if (Math.abs(dx) > X) { const s = dx - X * Math.sign(dx); d.x += s; dx -= s; } if (dy > Y) { d.y += dy - Y; dy = Y; } else if (dy < 0) { d.y += dy; dy = 0; } d.dx = dx; d.dy = dy; this.mostrar(); this.manda();
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { if (this.dedo?.id === ev.pointerId) { this.dedo = null; this.mostrar(); this.manda(); } });
    const tecla = (ev) => { const k = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowDown: "d", KeyS: "d", Space: "d" }[ev.code]; if (!k || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea, button")) return; ev.preventDefault(); if (ev.repeat) return; if (ev.type === "keydown") this.teclas.add(k); else this.teclas.delete(k); this.manda(); };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".tob-rola, dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  largar() { this.dedo = null; this.teclas.clear(); this.mostrar(); this.manda(); }
  mostrar() { const d = this.dedo; this.pau.hidden = !d; if (!d) return; const r = this.raiz.getBoundingClientRect(); this.pau.style.left = d.x - r.left + "px"; this.pau.style.top = d.y - r.top + "px"; this.pau.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; }
  codigo(lado, baixo) { return RETO + Math.max(-4, Math.min(4, Math.round(lado * 4))) + (baixo ? DESCE : 0); }
  /** Chamado a cada quadro: o controle de videogame, e o último movimento que ficou esperando a vez. */
  olhar() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 3), b = (i) => !!p?.buttons[i]?.pressed, x = p ? (p.axes[0] ?? 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0) : 0, n = p ? this.codigo(Math.abs(x) < 0.15 ? 0 : x * 1.1, b(0) || b(13) || (p.axes[1] ?? 0) > 0.6) : RETO; if (n !== this.gp) { this.gp = n; this.manda(); } else if (this.falta) this.manda();
  }
  manda() {
    const t = this.teclas; let c = this.gp; if (this.dedo) c = this.codigo(this.dedo.dx / 46, this.dedo.dy > 42); else if (t.size) c = this.codigo(+t.has("r") - +t.has("l"), t.has("d")); if (c === this.era) { this.falta = 0; return; }
    const agora = performance.now(); if (agora - this.mandou < 62) { this.falta = 1; return; } this.falta = 0; this.mandou = agora; this.era = c; this.mudou(c); // até 16 mudanças por segundo: mais que isso só enche a rede
  }
  soltar() { for (const f of this.solta.splice(0)) f(); this.pau.remove(); }
}
