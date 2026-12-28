// Dedo, teclado e controle viram a mesma coisa: x e y de -7 a 7 e os botões. (O pau que nasce embaixo do dedo veio do Esquadrão, ramo esquadrao.)
import { h } from "../../comum/h.js?v=4dcc2e86f7";
import { codigo, FREIO, PODER, PULA, RUMO, TURBO } from "./motor.js?v=4dcc2e86f7";

const GAVETA = "bp-futebol", PADRAO = { aponta: null, camBola: true, canhoto: false, facil: false };
export const ajustes = (() => { try { return { ...PADRAO, ...JSON.parse(localStorage.getItem(GAVETA)) }; } catch { return { ...PADRAO }; } })();
export const guardar = () => { try { localStorage.setItem(GAVETA, JSON.stringify(ajustes)); } catch { /* navegação privada */ } };
export const temToque = () => matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
const eixo = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);

export class Controles {
  /** acoes: { camera(), sinais(), menu(), pular() -> true se pulou o replay } */
  constructor(raiz, tela, acoes) {
    this.raiz = raiz; this.acoes = acoes; this.teclas = new Set(); this.pau = null; this.dedos = { turbo: 0, pula: 0, freio: 0, poder: 0 }; this.pulo = 0; this.usou = temToque() ? "toque" : "teclas"; this.solta = []; this.gp = null;
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.bola = h("div", { class: "fut-pau", hidden: true }, h("i")); this.bt = {}; const caixa = h("div", { class: "fut-botoes" });
    for (const [k, e, nome] of [["turbo", "🔥", "Turbo"], ["pula", "⬆️", "Pular"], ["freio", "↪️", "Derrapar"], ["poder", "🎁", "Usar o poder"]]) {
      const b = this.bt[k] = h("button", { type: "button", class: "fut-bt fut-" + k, "aria-label": nome }, h("span", {}, e), h("small", {}, k === "freio" ? "derrapa" : k === "pula" ? "pula" : k === "turbo" ? "turbo" : "poder")); caixa.append(b);
      ouvir(b, "pointerdown", (ev) => { ev.preventDefault(); try { b.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } if (ev.pointerType !== "mouse") this.modo("toque"); b.classList.add("baixo"); this.dedos[k] = 1; if (k === "pula") { if (acoes.pular()) return; this.pulo = Math.max(this.pulo, 4); } if (k === "turbo") this.arrasta = { id: ev.pointerId }; }); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) ouvir(b, t, () => { b.classList.remove("baixo"); this.dedos[k] = 0; });
    }
    raiz.append(this.bola, caixa); this.modo(this.usou);
    ouvir(tela, "pointerdown", (ev) => { ev.preventDefault(); if (acoes.pular()) return; if (ev.pointerType !== "mouse") this.modo("toque"); if (this.pau) return; try { tela.setPointerCapture(ev.pointerId); } catch { /* */ } this.pau = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; const r = raiz.getBoundingClientRect(); this.bola.hidden = false; this.bola.style.left = ev.clientX - r.left + "px"; this.bola.style.top = ev.clientY - r.top + "px"; this.bola.firstChild.style.transform = ""; raiz.classList.add("dirigiu"); });
    ouvir(tela, "pointermove", (ev) => { const p = this.pau; if (!p || ev.pointerId !== p.id) return; let dx = ev.clientX - p.x, dy = ev.clientY - p.y; const l = Math.hypot(dx, dy), R = 50; if (l > R) { p.x += dx * (1 - R / l); p.y += dy * (1 - R / l); dx *= R / l; dy *= R / l; const r = raiz.getBoundingClientRect(); this.bola.style.left = p.x - r.left + "px"; this.bola.style.top = p.y - r.top + "px"; } p.dx = dx / R; p.dy = dy / R; this.bola.firstChild.style.transform = `translate(${dx}px,${dy}px)`; });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { if (this.pau?.id === ev.pointerId) { this.pau = null; this.bola.hidden = true; } });
    const tecla = (ev, baixo) => {
      if (ev.target.closest?.("input, textarea") || document.querySelector("dialog[open]")) return; const k = ev.code; if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(k)) ev.preventDefault(); if (!baixo) return void this.teclas.delete(k); if (ev.repeat) return;
      if (/^(Key[WASDEXCQ]|Arrow|Space|Shift)/.test(k)) this.modo("teclas"); if (k === "Space") { if (acoes.pular()) return; this.pulo = Math.max(this.pulo, 4); } this.teclas.add(k); if (k === "KeyC") acoes.camera(); if (k === "KeyT") acoes.sinais(); if (/^Digit[1-6]$/.test(k)) acoes.sinal(+k[5] - 1);
    };
    ouvir(window, "keydown", (ev) => tecla(ev, true)); ouvir(window, "keyup", (ev) => tecla(ev, false)); ouvir(window, "blur", () => { this.teclas.clear(); this.pau = null; this.bola.hidden = true; });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".fut-rola, dialog, input")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  modo(m) { this.usou = m; this.raiz.classList.toggle("com-toque", m === "toque"); this.raiz.classList.toggle("canhoto", ajustes.canhoto); }
  /** No toque, o carro vai para onde o dedo aponta; no teclado e no controle, é volante. Cada um pode trocar. */
  get aponta() { return ajustes.aponta ?? this.usou === "toque"; }
  controle() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 9); if (!p) return (this.gp = null); const b = (i) => !!p.buttons[i]?.pressed, era = this.era ?? [], novo = (i) => b(i) && !era[i], x = eixo(p.axes[0] ?? 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), y = -eixo(p.axes[1] ?? 0) + (b(12) ? 1 : 0) - (b(13) ? 1 : 0);
    if (x || y || p.buttons.some((q) => q.pressed)) this.modo("controle"); if (novo(0) && !this.acoes.pular()) this.pulo = Math.max(this.pulo, 4); if (novo(3)) this.acoes.camera(); if (novo(8)) this.acoes.sinais(); this.era = p.buttons.map((q) => q.pressed);
    const gas = (p.buttons[7]?.value ?? 0) - (p.buttons[6]?.value ?? 0); this.gp = { x, y, gas: Math.abs(gas) > 0.1 ? gas : null, b: (b(0) ? PULA : 0) | (b(1) ? TURBO : 0) | (b(2) || b(4) ? FREIO : 0) | (b(5) ? PODER : 0) };
  }
  /** O código deste instante. (fx, fz): para onde a câmera olha, no chão. ar: o carro está no ar. */
  ler(fx, fz, ar) {
    this.controle(); const t = this.teclas; let x = 0, y = 0, b = 0, aponta = this.aponta; if (this.usou === "toque") { if (this.pau) { x = this.pau.dx; y = -this.pau.dy; } } else if (this.usou === "controle" && this.gp) { ({ x, y } = this.gp); if (!aponta && this.gp.gas !== null && !ar) y = this.gp.gas; b |= this.gp.b; } else { x = (t.has("KeyD") || t.has("ArrowRight") ? 1 : 0) - (t.has("KeyA") || t.has("ArrowLeft") ? 1 : 0); y = (t.has("KeyW") || t.has("ArrowUp") ? 1 : 0) - (t.has("KeyS") || t.has("ArrowDown") ? 1 : 0); }
    if (t.has("Space") || this.dedos.pula || this.pulo > 0) b |= PULA; if (this.pulo > 0) this.pulo--; if (t.has("ShiftLeft") || t.has("ShiftRight") || this.dedos.turbo) b |= TURBO; if (t.has("KeyX") || t.has("ControlLeft") || this.dedos.freio) b |= FREIO; if (t.has("KeyE") || t.has("KeyQ") || this.dedos.poder) b |= PODER;
    const l = Math.hypot(x, y); if (l < 0.18) x = y = 0; else if (l > 1) { x /= l; y /= l; }
    if (aponta) { if (!x && !y) return codigo(0, 0, b | RUMO); const wx = fx * y - fz * x, wz = fz * y + fx * x, k = 7 / Math.max(0.55, Math.hypot(wx, wz)); return codigo(Math.round(Math.max(-1, Math.min(1, (wx * k) / 7)) * 7), Math.round(Math.max(-1, Math.min(1, (wz * k) / 7)) * 7), b | RUMO); }
    if (this.usou === "toque" && this.pau && !ar) y = y < -0.55 ? -1 : 1; return codigo(Math.round(x * 7), Math.round(y * 7), b);
  }
  soltar() { for (const f of this.solta.splice(0)) f(); }
}
