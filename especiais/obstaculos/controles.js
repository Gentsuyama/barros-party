// Dedo, teclado, mouse e controle viram a mesma coisa: uma direção (vista pela câmera) e três botões.
import { h } from "../../comum/h.js?v=4dcc2e86f7";
import { AGARRA, comando, DEVAGAR, MERGULHA, PULA, rumoDe } from "./motor.js?v=4dcc2e86f7";

export const temToque = () => matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
const TECLAS = { KeyW: "c", ArrowUp: "c", KeyS: "b", ArrowDown: "b", KeyA: "e", ArrowLeft: "e", KeyD: "d", ArrowRight: "d" }, BOT = { Space: PULA, KeyE: MERGULHA, KeyJ: MERGULHA, ShiftLeft: AGARRA, ShiftRight: AGARRA, KeyQ: AGARRA, KeyK: AGARRA };
export class Controles {
  constructor(raiz, tela) {
    this.raiz = raiz; this.tela = tela; this.teclas = new Set(); this.b = 0; this.pulso = 0; this.dir = null; this.olha = 0; this.giro = 0; this.solta = []; this.dedo = null; this.rato = 0; this.ligado = true; this.andou = false;
    this.pau = h("i", { class: "obs-pau" }); this.base = h("div", { class: "obs-base", "aria-hidden": "true" }, this.pau); this.zona = h("div", { class: "obs-zona" }, this.base);
    const bot = (n, bit, emoji, rotulo) => { const e = h("button", { type: "button", class: "obs-bt " + n, "aria-label": rotulo }, h("span", {}, emoji), h("small", {}, rotulo)); const on = (ev) => { ev.preventDefault(); try { e.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.b |= bit; this.pulso |= bit; e.classList.add("on"); }, off = () => { this.b &= ~bit; e.classList.remove("on"); }; e.addEventListener("pointerdown", on); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) e.addEventListener(t, off); return e; };
    this.botoes = h("div", { class: "obs-botoes" }, bot("agarra", AGARRA, "✊", "Agarrar"), bot("mergulha", MERGULHA, "🤿", "Mergulhar"), bot("pula", PULA, "⬆️", "Pular")); raiz.append(this.zona, this.botoes);
    this.ouvir(this.zona, "pointerdown", (ev) => { if (this.dedo || ev.pointerType === "mouse") return this.mouse(ev, 1); ev.preventDefault(); try { this.zona.setPointerCapture(ev.pointerId); } catch { /* idem */ } const r = this.zona.getBoundingClientRect(); this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY }; this.base.style.transform = `translate(${ev.clientX - r.left}px, ${ev.clientY - r.top}px)`; this.base.classList.add("on"); this.move(ev); });
    this.ouvir(this.zona, "pointermove", (ev) => this.move(ev)); for (const t of ["pointerup", "pointercancel"]) this.ouvir(this.zona, t, (ev) => { if (this.dedo?.id !== ev.pointerId) return; this.dedo = null; this.dir = null; this.base.classList.remove("on"); this.base.style.transform = ""; this.pau.style.transform = ""; });
    // A outra metade da tela gira a câmera um pouco; com o mouse, o botão esquerdo mergulha e o direito agarra.
    let olho = null; this.ouvir(tela, "pointerdown", (ev) => { if (ev.pointerType === "mouse") return this.mouse(ev, 1); olho = { id: ev.pointerId, x: ev.clientX }; }); this.ouvir(tela, "pointermove", (ev) => { if (olho?.id === ev.pointerId) { this.giro += (ev.clientX - olho.x) * 0.006; olho.x = ev.clientX; this.mexeu = performance.now(); } }); for (const t of ["pointerup", "pointercancel"]) this.ouvir(window, t, (ev) => { if (olho?.id === ev.pointerId) olho = null; if (ev.pointerType === "mouse") this.mouse(ev, 0); });
    this.ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
    const tecla = (ev) => { if (!this.ligado || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea")) return; const t = TECLAS[ev.code], b = BOT[ev.code]; if (!t && !b) return; if (b === PULA && ev.target.closest?.("button")) ev.target.blur(); ev.preventDefault(); this.raiz.classList.add("com-teclado"); if (ev.type === "keydown") { if (t) this.teclas.add(t); else { if (!ev.repeat) this.pulso |= b; this.b |= b; } } else if (t) this.teclas.delete(t); else this.b &= ~b; };
    this.ouvir(window, "keydown", tecla); this.ouvir(window, "keyup", tecla); this.ouvir(window, "blur", () => { this.teclas.clear(); this.b = 0; });
  }
  mouse(ev, on) { const b = ev.button === 2 ? AGARRA : ev.button === 0 ? MERGULHA : 0; if (!b || !this.ligado) return; if (on) { this.b |= b; this.pulso |= b; } else this.b &= ~b; }
  ouvir(e, t, f) { e.addEventListener(t, f); this.solta.push(() => e.removeEventListener(t, f)); }
  move(ev) { const d = this.dedo; if (!d || d.id !== ev.pointerId) return; let x = ev.clientX - d.x, y = ev.clientY - d.y; const R = 52, l = Math.hypot(x, y); if (l > R) { d.x += x * (1 - R / l); d.y += y * (1 - R / l); const r = this.zona.getBoundingClientRect(); this.base.style.transform = `translate(${d.x - r.left}px, ${d.y - r.top}px)`; x *= R / l; y *= R / l; } this.pau.style.transform = `translate(${x}px, ${y}px)`; this.dir = l < 9 ? null : [x / R, y / R]; }
  /** O comando deste passo. yaw: para onde a câmera olha. */
  ler(yaw) {
    let x = 0, y = 0, b = this.b | this.pulso; this.pulso = 0; if (this.dir) [x, y] = this.dir; x += this.teclas.has("d") - this.teclas.has("e"); y += this.teclas.has("b") - this.teclas.has("c");
    const g = navigator.getGamepads?.().find?.((q) => q?.connected); if (g) { if (Math.hypot(g.axes[0], g.axes[1]) > 0.25) { x += g.axes[0]; y += g.axes[1]; } if (g.buttons[12]?.pressed) y = -1; if (g.buttons[13]?.pressed) y = 1; if (g.buttons[14]?.pressed) x = -1; if (g.buttons[15]?.pressed) x = 1; if (g.buttons[0]?.pressed) b |= PULA; if (g.buttons[1]?.pressed || g.buttons[2]?.pressed) b |= MERGULHA; if (g.buttons[5]?.pressed || g.buttons[7]?.pressed || g.buttons[3]?.pressed) b |= AGARRA; if (Math.abs(g.axes[2] ?? 0) > 0.25) { this.giro += g.axes[2] * 0.05; this.mexeu = performance.now(); } }
    const l = Math.hypot(x, y); if (l < 0.18) return comando(0, b); this.andou = true; const a = Math.atan2(x, -y) + yaw; if (l < 0.5) b |= DEVAGAR; return comando(rumoDe(Math.sin(a), -Math.cos(a)), b);
  }
  mostrar(v) { this.ligado = v; this.zona.hidden = this.botoes.hidden = !v; if (!v) { this.b = this.pulso = 0; this.dir = null; this.dedo = null; this.teclas.clear(); } }
  desmontar() { for (const f of this.solta) f(); }
}
