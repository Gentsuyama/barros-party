// Como a pessoa dirige: dedo que arrasta, botões de virar, aparelho inclinado, teclado ou controle de videogame. Sai sempre um número só, o comando do motor.
import { gaveta } from "../../comum/gaveta.js?v=02de06fb7f";
import { h } from "../../comum/h.js?v=02de06fb7f";
import { B } from "./motor.js?v=02de06fb7f";
const lim = (v, a, b) => (v < a ? a : v > b ? b : v), GIRA = 27, CURSO = 74;
export const JEITOS = [["dedo", "👆 Arrastar o dedo"], ["botoes", "◀ ▶ Botões de virar"], ["giro", "📱 Inclinar o aparelho"]];

export class Controles {
  /** o: { mudou(código), usar(paraTras ou null) } */
  constructor(raiz, o) {
    this.o = o; this.raiz = raiz; this.vira = 0; this.pula = this.freia = false; this.teclas = new Set(); this.fora = []; this.presos = new Map(); this.pad = {}; this.jeito = "dedo"; try { this.jeito = localStorage.getItem(gaveta("kart-jeito")) || "dedo"; } catch { /* sem gaveta */ }
    const ouvir = (alvo, t, f, op) => { alvo.addEventListener(t, f, op); this.fora.push(() => alvo.removeEventListener(t, f, op)); }; this.ouvir = ouvir;
    this.pista = h("div", { class: "kart-dedo", "aria-hidden": "true" }); this.bola = h("div", { class: "kart-bola", hidden: true }, h("i")); this.derrapa = h("button", { type: "button", class: "kart-derrapa", "aria-label": "Derrapar: segure na curva" }, h("b", {}, "Derrapar"), h("i")); this.breca = h("button", { type: "button", class: "kart-freio", "aria-label": "Freio e ré" }, "Freio");
    this.poder = h("button", { type: "button", class: "kart-poder", "aria-label": "Usar o poder" }, h("span"), h("small")); this.esq = h("button", { type: "button", class: "kart-vira esq", "aria-label": "Virar para a esquerda" }, "◀"); this.dir = h("button", { type: "button", class: "kart-vira dir", "aria-label": "Virar para a direita" }, "▶");
    this.nos = [this.pista, this.bola, this.esq, this.dir, this.breca, this.derrapa, this.poder];
    ouvir(this.pista, "pointerdown", (e) => { e.preventDefault(); if (this.dedo || this.jeito !== "dedo") return; this.prende(this.pista, e); this.dedo = { id: e.pointerId, x: e.clientX }; this.bola.hidden = false; this.bola.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; this.mexe(e.clientX); });
    ouvir(this.pista, "pointermove", (e) => { if (this.dedo?.id === e.pointerId) this.mexe(e.clientX); });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) ouvir(this.pista, t, (e) => { if (this.dedo?.id !== e.pointerId) return; this.dedo = null; this.bola.hidden = true; this.vira = 0; this.muda(); });
    const segura = (b, f) => { let id = null; ouvir(b, "pointerdown", (e) => { e.preventDefault(); if (id !== null) return; id = e.pointerId; this.prende(b, e); b.classList.add("aperta"); f(true); }); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) ouvir(b, t, (e) => { if (e.pointerId !== id) return; id = null; b.classList.remove("aperta"); f(false); }); };
    segura(this.derrapa, (v) => { this.pula = v; this.muda(); }); segura(this.breca, (v) => { this.freia = v; this.muda(); }); segura(this.esq, (v) => { this.be = v; this.muda(); }); segura(this.dir, (v) => { this.bd = v; this.muda(); });
    let py = 0; ouvir(this.poder, "pointerdown", (e) => { e.preventDefault(); py = e.clientY; this.prende(this.poder, e); this.poder.classList.add("aperta"); }); ouvir(this.poder, "pointerup", (e) => { this.poder.classList.remove("aperta"); const d = e.clientY - py; this.o.usar(d > 34 ? true : d < -34 ? false : null); }); ouvir(this.poder, "pointercancel", () => this.poder.classList.remove("aperta"));
    ouvir(this.poder, "click", (e) => { if (e.detail === 0) this.o.usar(null); });
    const tecla = (e) => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, select, textarea")) return; const k = { ArrowLeft: "e", KeyA: "e", ArrowRight: "d", KeyD: "d", ArrowDown: "f", KeyS: "f", Space: "p", ShiftLeft: "p", ShiftRight: "p", KeyX: "u", KeyE: "u", Enter: "u", ArrowUp: "c", KeyW: "c", KeyZ: "t", KeyQ: "t" }[e.code]; if (!k || (e.code === "Enter" && e.target.closest?.("button"))) return; e.preventDefault(); if (e.repeat) return; const desce = e.type === "keydown"; if (desce && k === "u") return this.o.usar(null); if (desce && k === "t") return this.o.usar(true); this.teclas[desce ? "add" : "delete"](k); this.muda(); };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => { this.teclas.clear(); this.pula = this.freia = this.be = this.bd = false; this.muda(); });
    ouvir(document, "touchmove", (e) => { if (!e.target.closest?.(".kart-rola, dialog")) e.preventDefault(); }, { passive: false }); ouvir(raiz, "contextmenu", (e) => e.preventDefault()); ouvir(document, "gesturestart", (e) => e.preventDefault(), { passive: false });
    if (this.jeito === "giro") this.ligarGiro().then((ok) => ok || this.trocar("dedo")); this.vestir();
  }
  prende(el, e) { try { el.setPointerCapture(e.pointerId); this.presos.set(e.pointerId, el); } catch { /* dedo de mentira */ } }
  mexe(x) { const d = this.dedo; if (x - d.x > CURSO) d.x = x - CURSO; else if (d.x - x > CURSO) d.x = x + CURSO; const v = (x - d.x) / CURSO, s = Math.sign(v), a = Math.abs(v); this.vira = a < 0.07 ? 0 : s * ((a - 0.07) / 0.93) ** 1.15; this.bola.firstChild.style.transform = `translate(${v * 38}px, 0)`; this.muda(); }
  async ligarGiro() {
    if (typeof DeviceOrientationEvent === "undefined") return false; try { if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== "granted") return false; } catch { return false; }
    if (this.giro) return true; let veio = false; this.giro = (e) => { if (e.gamma === null) return; veio = true; if (this.jeito !== "giro") return; const a = screen.orientation?.angle ?? window.orientation ?? 0, g = a === 90 ? e.beta : a === 270 || a === -90 ? -e.beta : a === 180 ? -e.gamma : e.gamma, s = Math.sign(g), m = Math.max(0, Math.abs(g) - 2.5); this.vira = lim((s * m) / GIRA, -1, 1); this.muda(); };
    this.ouvir(window, "deviceorientation", this.giro); await new Promise((r) => setTimeout(r, 700)); return veio;
  }
  async trocar(j) { if (j === "giro" && !(await this.ligarGiro())) return false; this.jeito = j; this.vira = 0; this.dedo = null; this.bola.hidden = true; try { localStorage.setItem(gaveta("kart-jeito"), j); } catch { /* sem gaveta */ } this.vestir(); this.muda(); return true; }
  vestir() { this.raiz.dataset.jeito = this.jeito; }
  /** Controle de videogame: lido a cada quadro. */
  ler() {
    const g = navigator.getGamepads?.().find?.((x) => x?.connected && x.buttons.length > 7); if (!g) { if (this.temPad) { this.temPad = false; this.pad = {}; this.muda(); } return; } this.temPad = true; const b = (i) => g.buttons[i]?.pressed, x = Math.abs(g.axes[0]) > 0.14 ? g.axes[0] : b(14) ? -1 : b(15) ? 1 : 0, n = { v: x, p: b(5) || b(7) || b(0), f: b(1) || b(6), u: b(2) || b(4), t: b(3) };
    if (n.u && !this.pad.u) this.o.usar(null); if (n.t && !this.pad.t) this.o.usar(true); const mudou = n.v !== this.pad.v || n.p !== this.pad.p || n.f !== this.pad.f; this.pad = n; if (mudou) this.muda();
  }
  get codigo() { const t = this.teclas, v = t.has("e") || t.has("d") ? (t.has("d") ? 1 : 0) - (t.has("e") ? 1 : 0) : this.be || this.bd ? (this.bd ? 1 : 0) - (this.be ? 1 : 0) : this.pad.v || this.vira; return (Math.round(lim(v, -1, 1) * 7) + 7) | (this.pula || t.has("p") || this.pad.p ? B.PULA : 0) | (this.freia || t.has("f") || this.pad.f ? B.FREIA : 0); }
  muda() { this.o.mudou(this.codigo); }
  /** A corrida acabou com o dedo na tela: solta o dedo antes de tirar os botões. */
  soltar() { for (const f of this.fora.splice(0)) f(); for (const [id, el] of this.presos) try { el.releasePointerCapture(id); } catch { /* já tinha saído */ } this.presos.clear(); }
}
