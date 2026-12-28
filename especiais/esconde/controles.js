// Dedo, mouse, teclado e controle viram a mesma coisa: { d direção, pula, atira, yaw, pit }. O jeito vem de esquadrao/controles.js, bem mais curto.
import { h } from "../../comum/h.js?v=2917761bb5";

const GAVETA = "bp-vira-coisa", PADRAO = { sens: 1, rato: 1, tam: 1, facil: false };
export const ajustes = (() => { try { return { ...PADRAO, ...JSON.parse(localStorage.getItem(GAVETA)) }; } catch { return { ...PADRAO }; } })();
export const guardar = () => { try { localStorage.setItem(GAVETA, JSON.stringify(ajustes)); } catch { /* navegação privada */ } };
export const temToque = () => matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;

export class Controles {
  /** usar(nome): os botões do teclado e do controle. preso(v): o mouse foi preso ou solto. */
  constructor(raiz, tela, { usar, preso }) {
    this.raiz = raiz; this.tela = tela; this.usar = usar; this.yaw = 0; this.pit = -.15; this.teclas = new Set(); this.rato = false; this.dedo = false; this.pulou = 0; this.toque = temToque(); this.solta = []; this.anda = null; this.olhos = new Map(); this.parado = false; this.cima = 1.3; this.modo(this.toque ? "toque" : "rato");
    const ouvir = (this.ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); });
    this.pau = h("div", { class: "vc-pau", hidden: true }, h("i")); raiz.append(this.pau);
    ouvir(tela, "pointerdown", (ev) => this.desce(ev)); ouvir(tela, "pointermove", (ev) => this.mexe(ev)); for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => this.sobe(ev));
    ouvir(document, "mousemove", (ev) => { if (document.pointerLockElement === tela && !this.parado) { const k = .0022 * ajustes.rato, l = (v) => Math.max(-250, Math.min(250, v)); this.girar(-l(ev.movementX) * k, -l(ev.movementY) * k); } });
    ouvir(document, "mousedown", (ev) => { if (document.pointerLockElement === tela) { ev.preventDefault(); if (ev.button === 0) { this.rato = true; usar("clique"); } else usar("clique2"); } }); ouvir(document, "mouseup", () => { this.rato = false; });
    ouvir(document, "pointerlockchange", () => { const v = document.pointerLockElement === tela; if (!v) this.rato = false; preso(v); }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
    ouvir(window, "keydown", (ev) => this.tecla(ev, true)); ouvir(window, "keyup", (ev) => this.tecla(ev, false)); ouvir(window, "blur", () => { this.teclas.clear(); this.rato = false; });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".vc-rola, dialog, input")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false });
  }
  modo(m) { if (this.usou !== m) { this.usou = m; this.raiz.classList.toggle("com-toque", m === "toque"); } }
  girar(dy, dp) { this.yaw = (this.yaw + dy) % (2 * Math.PI); this.pit = Math.max(-1.3, Math.min(this.cima, this.pit + dp)); }
  prender() { if (this.usou !== "toque") try { this.tela.requestPointerLock()?.catch?.(() => {}); } catch { /* sem trava: arrasta */ } }
  desce(ev) {
    ev.preventDefault(); if (ev.pointerType === "mouse") { this.modo("rato"); if (document.pointerLockElement !== this.tela) this.prender(); return; }
    this.modo("toque"); try { this.tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } const r = this.tela.getBoundingClientRect();
    if (!this.anda && ev.clientX - r.left < r.width * .45) { this.anda = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; this.pau.hidden = false; this.pau.style.left = ev.clientX - r.left + "px"; this.pau.style.top = ev.clientY - r.top + "px"; this.pau.firstChild.style.transform = ""; } else this.olhos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  }
  mexe(ev) { const a = this.anda; if (a?.id !== ev.pointerId) return this.arrasta(ev); let dx = ev.clientX - a.x, dy = ev.clientY - a.y; const l = Math.hypot(dx, dy), R = 50; if (l > R) { dx *= R / l; dy *= R / l; } a.dx = dx / R; a.dy = dy / R; this.pau.firstChild.style.transform = `translate(${dx}px,${dy}px)`; }
  arrasta(ev) { const o = this.olhos.get(ev.pointerId); if (!o) return; const k = .0052 * ajustes.sens; if (!this.parado) this.girar(-(ev.clientX - o.x) * k, -(ev.clientY - o.y) * k * .85); o.x = ev.clientX; o.y = ev.clientY; }
  sobe(ev) { if (this.anda?.id === ev.pointerId) { this.anda = null; this.pau.hidden = true; } this.olhos.delete(ev.pointerId); }
  /** Um botão do dedo. O que atira também mira: o dedo pode arrastar sem soltar. */
  botao(b, nome) {
    this.ouvir(b, "pointerdown", (ev) => { ev.preventDefault(); b.classList.add("baixo"); if (ev.pointerType !== "mouse") this.modo("toque"); try { b.setPointerCapture(ev.pointerId); } catch { /* */ } if (nome === "atira") { this.dedo = true; this.olhos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); } else if (nome === "pula") this.pulou = 3; else this.usar(nome); });
    this.ouvir(b, "pointermove", (ev) => this.arrasta(ev)); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) this.ouvir(b, t, (ev) => { b.classList.remove("baixo"); this.olhos.delete(ev.pointerId); if (nome === "atira") this.dedo = false; });
    this.ouvir(b, "click", (ev) => { if (ev.detail === 0) { if (nome === "pula") this.pulou = 3; else if (nome !== "atira") this.usar(nome); } }); // teclado e leitor de tela
  }
  tecla(ev, baixo) {
    if (ev.target.closest?.("input, textarea") || document.querySelector("dialog[open]")) return; const k = ev.code; if (["Tab", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(k)) ev.preventDefault();
    if (!baixo) return void this.teclas.delete(k); if (ev.repeat || ev.ctrlKey || ev.metaKey) return; this.teclas.add(k); if (/^Key[WASD]$|^Arrow/.test(k)) this.modo("rato");
    const q = { KeyE: "vira", KeyR: "gira", KeyF: "f", KeyQ: "isca", KeyC: "provoca", Enter: "pronto", KeyM: "menu", Tab: "placar", Escape: "fecha", KeyZ: "volta", KeyX: "passa" }[k]; if (q) this.usar(q);
  }
  controle(dt) {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 9); this.gp = null; if (!p) return; const b = (i) => !!p.buttons[i]?.pressed, eixo = (v) => (Math.abs(v ?? 0) < .15 ? 0 : (v - Math.sign(v) * .15) / .85), era = this.era ?? [], novo = (i) => b(i) && !era[i], x = eixo(p.axes[2]), y = eixo(p.axes[3]);
    if (x || y || p.buttons.some((q) => q.pressed) || eixo(p.axes[0]) || eixo(p.axes[1])) this.modo("controle"); if (!this.parado) { const k = (dt / 1000) * 3 * ajustes.sens; this.girar(-Math.sign(x) * Math.abs(x) ** 1.6 * k, -Math.sign(y) * Math.abs(y) ** 1.6 * k * .7); }
    this.gp = { x: eixo(p.axes[0]), y: eixo(p.axes[1]), atira: b(7), pula: b(0) }; for (const [i, q] of [[2, "vira"], [3, "f"], [1, "gira"], [4, "isca"], [5, "provoca"], [9, "menu"], [8, "placar"], [12, "pronto"], [14, "volta"], [15, "passa"]]) if (novo(i)) this.usar(q); this.era = p.buttons.map((q) => q.pressed);
  }
  /** O comando deste passo de 50 ms. */
  ler() {
    const t = this.teclas, c = { d: 0, pula: false, atira: false, yaw: this.yaw, pit: this.pit }; if (this.parado) return c; const tem = (...k) => (k.some((q) => t.has(q)) ? 1 : 0);
    let x = tem("KeyD", "ArrowRight") - tem("KeyA", "ArrowLeft"), y = tem("KeyS", "ArrowDown") - tem("KeyW", "ArrowUp"); if (this.anda && Math.hypot(this.anda.dx, this.anda.dy) > .2) { x = this.anda.dx; y = this.anda.dy; } else if (this.gp && (this.gp.x || this.gp.y)) { x = this.gp.x; y = this.gp.y; }
    if (x || y) c.d = ((Math.round((Math.atan2(x, -y) / (2 * Math.PI)) * 32) + 32) % 32) + 1; c.pula = !!tem("Space") || this.pulou-- > 0 || !!this.gp?.pula; c.atira = this.dedo || this.rato || !!this.gp?.atira; return c;
  }
  soltar() { for (const f of this.solta) f(); if (document.pointerLockElement === this.tela) document.exitPointerLock(); }
}
