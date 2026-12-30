// Um dedo só já joga: arrastar anda, um toque rápido lança. Com dois dedos, o outro toca em qualquer lugar ou no botão. Teclado: setas ou WASD andam, Espaço lança, 1, 2 e 3 escolhem a carta. Controle de videogame também serve.
// Veio do Bola de Neve (neve/controles.js).
import { h } from "../../comum/h.js?v=4ee0696329";
import { DIRS } from "../ultimo/conta.js?v=4ee0696329";
import { CARTA, DEVAGAR, FACIL, LANCA } from "./motor.js?v=4ee0696329";

const TECLA = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "p", Enter: "p" };
export class Controles {
  constructor(raiz, tela, botao, mudou) {
    Object.assign(this, { raiz, tela, mudou }); this.dedo = null; this.teclas = new Set(); this.solta = []; this.gp = 0; this.carta = 0; this.facil = false; this.toque = 0; this.segura = null;
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.pau = h("div", { class: "psh-pau", hidden: true, "aria-hidden": "true" }, h("i")); raiz.append(this.pau);
    ouvir(tela, "pointerdown", (ev) => { ev.preventDefault(); if (this.dedo) return this.lancar(); try { tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0, c: 0, em: performance.now(), andou: false }; });
    ouvir(tela, "pointermove", (ev) => {
      const d = this.dedo; if (!d || ev.pointerId !== d.id) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const l = Math.hypot(dx, dy), R = 46;
      if (l > R) { const s = 1 - R / l; d.x += dx * s; d.y += dy * s; dx -= dx * s; dy -= dy * s; } d.dx = dx; d.dy = dy; if (l > 10) d.andou = true; d.c = this.codigo(dx, dy, 10, 24); this.mostrar(); this.manda();
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { const d = this.dedo; if (d?.id !== ev.pointerId) return; this.dedo = null; this.mostrar(); if (t === "pointerup" && !d.andou && performance.now() - d.em < 350) this.lancar(); else this.manda(); });
    ouvir(botao, "pointerdown", (ev) => { ev.preventDefault(); this.segura = ev.pointerId; this.lancar(); });
    for (const t of ["pointerup", "pointercancel"]) ouvir(window, t, (ev) => { if (this.segura === ev.pointerId) { this.segura = null; this.manda(); } });
    const tecla = (ev) => {
      const n = /^(?:Digit|Numpad)([123])$/.exec(ev.code)?.[1], k = TECLA[ev.code]; if (!k && !n || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea") || k === "p" && ev.target.closest?.("button")) return; ev.preventDefault(); if (ev.repeat) return;
      if (n) { if (ev.type === "keydown") this.raiz.dispatchEvent(new CustomEvent("psh-carta", { detail: Number(n) })); return; } if (ev.type === "keydown") { this.teclas.add(k); if (k === "p") this.toque = performance.now(); } else this.teclas.delete(k); this.manda();
    };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.("dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  /** Um toque vale por um instantinho: se o bumerangue está quase na mão, sai assim que chegar. */
  lancar() { this.toque = performance.now(); this.manda(); }
  largar() { this.dedo = null; this.segura = null; this.teclas.clear(); this.mostrar(); this.manda(); }
  mostrar() { const d = this.dedo; this.pau.hidden = !d?.andou; if (!d) return; const r = this.raiz.getBoundingClientRect(); this.pau.style.left = d.x - r.left + "px"; this.pau.style.top = d.y - r.top + "px"; this.pau.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; }
  /** Controle de videogame: chamado a cada quadro. */
  olharControle() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 3), b = (i) => !!p?.buttons[i]?.pressed; if (!p) { this.gp = 0; return; }
    const x = (p.axes[0] ?? 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), y = (p.axes[1] ?? 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0); this.gp = this.codigo(x, y, 0.22, 0.6) | (b(0) || b(1) || b(2) || b(3) ? LANCA : 0);
  }
  codigo(x, y, morto, cheio) { const l = Math.hypot(x, y); if (l < morto) return 0; return (((Math.round((Math.atan2(x, -y) * DIRS) / (2 * Math.PI)) + DIRS) % DIRS) + 1) | (l < cheio ? DEVAGAR : 0); }
  manda() {
    const t = this.teclas; let c = this.dedo ? this.dedo.c : 0; if (!c) c = this.codigo(+t.has("r") - +t.has("l"), +t.has("d") - +t.has("u"), 0.1, 0) || this.gp & ~LANCA;
    this.mudou(c | (t.has("p") || this.segura !== null || this.gp & LANCA || performance.now() - this.toque < 170 ? LANCA : 0) | this.carta * CARTA | (this.facil ? FACIL : 0));
  }
  soltar() { for (const f of this.solta.splice(0)) f(); this.pau.remove(); }
}
