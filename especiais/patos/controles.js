// Um dedo só: arrastar nada, um toque curto faz Quá. No computador, setas ou WASD e espaço. O jeito do dedo veio do Último de Pé.
import { h } from "../../comum/h.js?v=76cacd76d3";
import { DIRS, QUA } from "./conta.js?v=76cacd76d3";

export class Controles {
  constructor(raiz, tela, mudou) {
    Object.assign(this, { raiz, tela, mudou }); this.dedo = null; this.teclas = new Set(); this.qua = 0; this.gp = 0; this.solta = []; this.guarda = null;
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.pau = h("div", { class: "pat-pau", hidden: true, "aria-hidden": "true" }, h("i"));
    this.bQua = h("button", { type: "button", class: "pat-qua", "aria-label": "Fazer Quá: chama os patinhos e espanta a gaivota" }, h("span", {}, "🦆"), h("b", {}, "Quá!")); raiz.append(this.pau, this.bQua);
    ouvir(this.bQua, "pointerdown", (ev) => { ev.preventDefault(); this.grita(); });
    ouvir(tela, "pointerdown", (ev) => { ev.preventDefault(); if (this.dedo) return void this.grita(); try { tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0, t: performance.now(), longe: 0 }; this.mostrar(); });
    ouvir(tela, "pointermove", (ev) => {
      const d = this.dedo; if (!d || ev.pointerId !== d.id) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const l = Math.hypot(dx, dy), R = 52; d.longe = Math.max(d.longe, l);
      if (l > R) { const s = 1 - R / l; d.x += dx * s; d.y += dy * s; dx -= dx * s; dy -= dy * s; } d.dx = dx; d.dy = dy; this.mostrar(); this.manda(); // o centro vem atrás do dedo: para voltar, basta voltar
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { const d = this.dedo; if (d?.id !== ev.pointerId) return; this.dedo = null; this.mostrar(); if (t === "pointerup" && d.longe < 9 && performance.now() - d.t < 280) this.grita(); else this.manda(); });
    const tecla = (ev) => {
      const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "q", Enter: "q" }[ev.code]; if (!k || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea, button:not(.pat-qua)")) return;
      ev.preventDefault(); if (ev.repeat) return; if (ev.type === "keydown") { if (k === "q") return void this.grita(); this.teclas.add(k); raiz.classList.add("com-teclas"); } else this.teclas.delete(k); this.manda();
    };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".pat-rola, dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  /** O Quá é um aperto curtinho: liga agora e desliga logo depois. */
  grita() { this.qua = QUA; this.manda(); clearTimeout(this.guarda); this.guarda = setTimeout(() => { this.qua = 0; this.manda(); }, 90); }
  largar() { this.dedo = null; this.teclas.clear(); this.mostrar(); this.manda(); }
  mostrar() { const d = this.dedo; this.pau.hidden = !d || d.longe < 9; if (!d) return; const r = this.raiz.getBoundingClientRect(); this.pau.style.left = d.x - r.left + "px"; this.pau.style.top = d.y - r.top + "px"; this.pau.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; }
  /** Controle de videogame: chamado a cada quadro. */
  olharControle() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 3), b = (i) => !!p?.buttons[i]?.pressed; if (!p) { if (this.gp) { this.gp = 0; this.manda(); } return; }
    const n = this.codigo((p.axes[0] ?? 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), (p.axes[1] ?? 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0), 0.25) | (b(0) || b(1) ? QUA : 0); if (n !== this.gp) { this.gp = n; this.manda(); }
  }
  codigo(x, y, morto) { return Math.hypot(x, y) < morto ? 0 : ((Math.round((Math.atan2(x, -y) * DIRS) / (2 * Math.PI)) + DIRS) % DIRS) + 1; }
  manda() { const t = this.teclas; let c = 0; if (this.dedo) c = this.codigo(this.dedo.dx, this.dedo.dy, 9); else if (t.size) c = this.codigo(+t.has("r") - +t.has("l"), +t.has("d") - +t.has("u"), 0.1); if (!c) c = this.gp & 31; this.mudou(c | this.qua | (this.gp & QUA)); }
  soltar() { clearTimeout(this.guarda); for (const f of this.solta.splice(0)) f(); this.pau.remove(); this.bQua.remove(); }
}
