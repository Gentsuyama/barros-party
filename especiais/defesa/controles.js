// Dedo, mouse, teclado e controle viram sempre a mesma coisa: { b botões, d direção, yaw, pit }. O jeito do dedo e do mouse veio de
// esquadrao/controles.js (ramo esquadrao, 20baeb1), mais enxuto: aqui não há pular, agachar nem luneta.
import { h } from "../../comum/h.js?v=02de06fb7f";
import { ATIRA, HABIL, RECARREGA, ROLA } from "./dados.js?v=02de06fb7f";

export const temToque = () => matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
const GAVETA = "bp-defesa-2", PADRAO = { sens: 1, auto: null, primeira: true, facil: false, tam: 1 };
export const ajustes = (() => { let a = { ...PADRAO }; try { a = { ...a, ...JSON.parse(localStorage.getItem(GAVETA)) }; } catch { /* navegação privada */ } a.auto ??= temToque(); return a; })();
export const guardar = () => { try { localStorage.setItem(GAVETA, JSON.stringify(ajustes)); } catch { /* navegação privada */ } };

/** Lugar em rem a partir da direita e de baixo: [deitado, em pé]; tamanho em rem. */
const BOTOES = [
  ["atira", "🎯", "Atirar", [[4.6, 3.6], [4.4, 7.6]], 5], ["monta", "🔨", "Montar", [[1, 9], [0.9, 13]], 3.7], ["habil", "✨", "Habilidade", [[10.2, 1.4], [10, 6.6]], 3.5],
  ["rola", "🤸", "Rolar", [[0.9, 1.2], [0.9, 5]], 3.3], ["recarrega", "🔄", "Recarregar", [[10.2, 5.4], [5.6, 13]], 3],
];
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

export class Controles {
  /** acoes: { loja, sinais, menu, slot(n), vizinho(d), montar(), bate(), pronto(), preso(v) } ; `montando()` diz se está no modo de montar. */
  constructor(raiz, tela, acoes) {
    Object.assign(this, { raiz, tela, acoes, yaw: 0, pit: -0.12, teclas: new Set(), rato: 0, dedo: false, pulsos: {}, solta: [], anda: null, olhos: new Map(), parado: false, slot: 0, moveu: 0 }); this.toque = temToque(); this.usou = this.toque ? "toque" : "rato";
    const ouvir = (this.ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); });
    this.pau = h("div", { class: "def-pau", hidden: true }, h("i")); this.caixa = h("div", { class: "def-botoes" }); this.bt = {};
    for (const [k, e, nome] of BOTOES) { const b = (this.bt[k] = h("button", { type: "button", class: "def-bt def-bt-" + k, "aria-label": nome }, h("span", {}, e))); this.caixa.append(b); this.botao(k, b); }
    raiz.append(this.pau, this.caixa); this.arrumar(); this.mostrar();
    ouvir(tela, "pointerdown", (ev) => this.desce(ev)); ouvir(tela, "pointermove", (ev) => this.mexe(ev)); for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => this.sobe(ev));
    const preso = () => document.pointerLockElement === tela;
    ouvir(document, "mousemove", (ev) => { if (preso() && !this.parado) { const lim = (v) => Math.max(-300, Math.min(300, v)), k = 0.0022 * ajustes.sens; this.girar(-lim(ev.movementX) * k, -lim(ev.movementY) * k); this.usou = "rato"; } });
    ouvir(document, "mousedown", (ev) => { if (!preso()) return; ev.preventDefault(); if (ev.button === 0 && acoes.montando()) return acoes.bate(); if (ev.button === 2) return acoes.montar(); this.rato |= 1 << ev.button; }); ouvir(document, "mouseup", (ev) => { this.rato &= ~(1 << ev.button); });
    ouvir(document, "pointerlockchange", () => { if (!preso()) this.rato = 0; acoes.preso(preso()); });
    ouvir(tela, "wheel", (ev) => { ev.preventDefault(); acoes.vizinho(ev.deltaY > 0 ? 1 : -1); }, { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
    ouvir(window, "keydown", (ev) => this.tecla(ev, true)); ouvir(window, "keyup", (ev) => this.tecla(ev, false)); ouvir(window, "blur", () => { this.teclas.clear(); this.rato = 0; this.dedo = false; });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".def-rola, dialog, input")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false });
  }
  girar(dy, dp) { this.yaw = (this.yaw + dy) % (2 * Math.PI); this.pit = Math.max(-1, Math.min(0.7, this.pit + dp)); this.moveu = performance.now(); }
  mostrar() { this.raiz.classList.toggle("com-toque", this.usou === "toque"); }
  prender() { const nao = () => { this.semTrava = true; }; try { this.tela.requestPointerLock()?.catch?.(nao); } catch { nao(); } }
  soltarRato() { if (document.pointerLockElement === this.tela) document.exitPointerLock(); }
  desce(ev) {
    ev.preventDefault(); if (ev.pointerType === "mouse") { this.usou = "rato"; this.mostrar(); if (document.pointerLockElement !== this.tela) { if (!this.semTrava) this.prender(); else if (this.acoes.montando()) this.acoes.bate(); else this.rato |= 1; /* navegador sem trava de mouse: segurar atira e arrastar vira */ this.olhos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, t: ev.timeStamp }); } return; }
    this.usou = "toque"; this.mostrar(); try { this.tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } const r = this.tela.getBoundingClientRect();
    if (!this.anda && ev.clientX - r.left < r.width * 0.42) { this.anda = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; this.pau.hidden = false; this.pau.style.left = ev.clientX - r.left + "px"; this.pau.style.top = ev.clientY - r.top + "px"; this.pau.firstChild.style.transform = ""; } else this.olhos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, t: ev.timeStamp });
  }
  mexe(ev) {
    const a = this.anda; if (!a || ev.pointerId !== a.id) return this.arrasta(ev);
    let dx = ev.clientX - a.x, dy = ev.clientY - a.y; const l = Math.hypot(dx, dy), R = 50; if (l > R) { dx *= R / l; dy *= R / l; } a.dx = dx / R; a.dy = dy / R; this.pau.firstChild.style.transform = `translate(${dx}px,${dy}px)`;
  }
  arrasta(ev) { const o = this.olhos.get(ev.pointerId); if (!o || document.pointerLockElement === this.tela) return; const dx = ev.clientX - o.x, dy = ev.clientY - o.y, v = Math.hypot(dx, dy) / Math.max(4, ev.timeStamp - o.t), k = 0.0052 * ajustes.sens * (1 + Math.min(1.1, Math.max(0, v - 0.35) * 0.6)); o.x = ev.clientX; o.y = ev.clientY; o.t = ev.timeStamp; if (Math.hypot(dx, dy) > 160) return; /* o aparelho trocou os dedos */ if (!this.parado) this.girar(-dx * k, -dy * k * 0.8); }
  sobe(ev) { if (this.anda?.id === ev.pointerId) { this.anda = null; this.pau.hidden = true; } this.olhos.delete(ev.pointerId); }
  botao(k, b) {
    this.ouvir(b, "pointerdown", (ev) => {
      ev.preventDefault(); b.classList.add("baixo"); if (ev.pointerType !== "mouse") { this.usou = "toque"; this.mostrar(); } try { b.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ }
      if (k === "atira") { this.olhos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, t: ev.timeStamp }); if (this.acoes.montando()) this.acoes.bate(); else this.dedo = true; } else if (k === "monta") this.acoes.montar(); else this.pulsos[k] = 4;
    });
    this.ouvir(b, "pointermove", (ev) => this.arrasta(ev)); // o dedo que atira também mira
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) this.ouvir(b, t, (ev) => { b.classList.remove("baixo"); this.olhos.delete(ev.pointerId); if (k === "atira") this.dedo = false; });
  }
  arrumar() { const pe = innerHeight > innerWidth ? 1 : 0, q = rem(); for (const [k, , , lugar, tam] of BOTOES) { const s = this.bt[k].style, t = tam * ajustes.tam, [x, y] = lugar[pe]; s.right = Math.max(0, Math.min(innerWidth / q - t, x)) + "rem"; s.bottom = Math.max(0, Math.min(innerHeight / q - t, y)) + "rem"; s.width = s.height = t + "rem"; } }
  tecla(ev, baixo) {
    if (ev.target.closest?.("input, textarea") || document.querySelector("dialog[open]")) return; const k = ev.code; if (["Tab", "Space", "ArrowUp", "ArrowDown", "Quote", "Slash"].includes(k)) ev.preventDefault();
    if (!baixo) return void this.teclas.delete(k); if (ev.repeat) return; this.teclas.add(k); if (/^Key[WASD]|Arrow/.test(k)) { this.usou = "rato"; this.mostrar(); } const A = this.acoes;
    if (/^Digit[1-9]$/.test(k)) A.slot(+k[5]); else if (k === "KeyB" || k === "KeyF") A.montar(); else if (k === "KeyC") A.loja(); else if (k === "KeyZ") A.sinais(); else if (k === "KeyM") A.menu(); else if (k === "KeyG") A.pronto(); else if (k === "KeyV") A.olho(); else if (k === "Enter" && A.montando()) A.bate();
  }
  controle(dt) {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 9); this.gp = null; if (!p) return;
    const b = (i) => !!p.buttons[i]?.pressed, eixo = (v = 0) => (Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86), x = eixo(p.axes[2]), y = eixo(p.axes[3]), mx = eixo(p.axes[0]), my = eixo(p.axes[1]), era = this.gpEra ?? {}, novo = (i) => b(i) && !era[i], A = this.acoes, m = A.montando();
    if ((x || y || mx || my || p.buttons.some((q) => q.pressed)) && this.usou !== "controle") { this.usou = "controle"; this.mostrar(); }
    if (!this.parado && (x || y)) { const k = (dt / 1000) * 3.2 * ajustes.sens; this.girar(-Math.sign(x) * Math.abs(x) ** 1.7 * k, -Math.sign(y) * Math.abs(y) ** 1.7 * k * 0.7); }
    this.gp = { mx, my, b: (b(7) && !m ? ATIRA : 0) | (b(0) ? ROLA : 0) | (b(2) ? RECARREGA : 0) | (b(6) ? HABIL : 0) };
    if (novo(7) && m) A.bate(); if (novo(3)) A.montar(); if (novo(4)) A.vizinho(-1); if (novo(5)) A.vizinho(1); if (novo(9)) A.menu(); if (novo(8)) A.pronto(); if (novo(12)) A.loja(); if (novo(13)) A.sinais(); this.gpEra = Object.fromEntries(p.buttons.map((q, i) => [i, q.pressed]));
  }
  /** O comando deste passo. */
  ler() {
    const t = this.teclas, c = { b: this.slot << 4, d: 0, yaw: this.yaw, pit: this.pit }; this.slot = 0; if (this.parado) return c;
    let x = (t.has("KeyD") || t.has("ArrowRight") ? 1 : 0) - (t.has("KeyA") || t.has("ArrowLeft") ? 1 : 0), y = (t.has("KeyS") || t.has("ArrowDown") ? 1 : 0) - (t.has("KeyW") || t.has("ArrowUp") ? 1 : 0);
    if (this.anda) { if (Math.hypot(this.anda.dx, this.anda.dy) > 0.18) { x = this.anda.dx; y = this.anda.dy; } } else if (this.gp && (this.gp.mx || this.gp.my)) { x = this.gp.mx; y = this.gp.my; }
    if (x || y) c.d = ((Math.round((Math.atan2(x, -y) / (2 * Math.PI)) * 32) + 32) % 32) + 1;
    if (this.rato & 1 || this.dedo) c.b |= ATIRA; if (t.has("Space") || this.pulsos.rola > 0) c.b |= ROLA; if (t.has("KeyQ") || t.has("KeyE") || this.pulsos.habil > 0) c.b |= HABIL; if (t.has("KeyR") || this.pulsos.recarrega > 0) c.b |= RECARREGA;
    if (this.gp) c.b |= this.gp.b; for (const k in this.pulsos) if (this.pulsos[k] > 0) this.pulsos[k]--; return c;
  }
  soltar() { for (const f of this.solta.splice(0)) f(); this.soltarRato(); }
}
