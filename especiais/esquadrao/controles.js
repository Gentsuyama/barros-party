// Dedo, mouse, teclado, controle e giroscópio viram sempre a mesma coisa: { b botões, d direção, s troca, yaw, pit }.
import { h } from "../../comum/h.js?v=4dcc2e86f7";
import { AGACHA, ATIRA, LARGA, MIRA, PULA, QUIETO, RECARREGA, USA } from "./armas.js?v=4dcc2e86f7";

const GAVETA = "bp-esquadrao", PADRAO = { sens: 1, rato: 1, ajuda: 2, auto: false, giro: false, mira: 0, corMira: 0, tamMira: 1, facil: false, tam: 1, botoes: {} };
export const ajustes = (() => { try { return { ...PADRAO, ...JSON.parse(localStorage.getItem(GAVETA)) }; } catch { return { ...PADRAO }; } })();
export const guardar = () => { try { localStorage.setItem(GAVETA, JSON.stringify(ajustes)); } catch { /* navegação privada */ } };
export const temToque = () => matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;

/** Os botões do dedo: lugar em rem a partir da beirada direita e de baixo, [deitado, em pé]; tamanho em rem. */
const BOTOES = [
  ["atira", "🎯", "Atirar", [[7.4, 5.2], [5.2, 9.2]], 4.9], ["mira", "🔭", "Luneta", [[12.6, 7.4], [10.6, 10.4]], 3.3], ["pula", "⤴️", "Pular", [[1.6, 6.6], [0.9, 12.6]], 3.5], ["agacha", "⤵️", "Agachar", [[1.6, 1.8], [0.9, 5]], 3.3],
  ["recarrega", "🔄", "Recarregar", [[6.6, 1.3], [5.4, 4.9]], 3], ["troca", "🔁", "Trocar de arma", [[10.4, 1.3], [9.2, 4.9]], 3], ["granada", "💣", "Granada", [[12.4, 3.8], [9.8, 7.6]], 2.9], ["usa", "✋", "Usar", [[16.6, 4.6], [6.2, 15]], 3.9],
];

export class Controles {
  /** acoes: { loja, placar(bool), sinais, menu, slot(n), vizinho() } */
  constructor(raiz, tela, acoes, teste) {
    this.raiz = raiz; this.tela = tela; this.acoes = acoes; this.yaw = 0; this.pit = 0; this.teclas = new Set(); this.troca = 0; this.rato = 0; this.dedoAtira = false; this.toque = temToque(); this.usou = this.toque ? "toque" : "rato"; this.agachado = false; this.pulsos = {}; this.solta = []; this.anda = null; this.olhos = new Map(); this.gira = [0, 0]; this.zoom = 1; this.freio = 1; this.parado = false; this.editando = false; void teste;
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); }; this.ouvir = ouvir;
    this.pau = h("div", { class: "esq-pau", hidden: true }, h("i")); this.caixa = h("div", { class: "esq-botoes" }); this.bt = {};
    for (const [k, e, nome] of BOTOES) { const b = (this.bt[k] = h("button", { type: "button", class: "esq-bt esq-bt-" + k, "aria-label": nome }, h("span", {}, e))); this.caixa.append(b); this.botao(k, b); }
    raiz.append(this.pau, this.caixa); this.arrumar(); this.mostrar();
    ouvir(tela, "pointerdown", (ev) => this.desce(ev)); ouvir(tela, "pointermove", (ev) => this.mexe(ev)); for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => this.sobe(ev));
    ouvir(document, "mousemove", (ev) => { if (document.pointerLockElement === tela && !this.parado) { const k = 0.0021 * ajustes.rato * this.zoom, m = Math.max(-300, Math.min(300, ev.movementX)), n = Math.max(-300, Math.min(300, ev.movementY)); this.girar(-m * k, -n * k); this.usou = "rato"; } });
    ouvir(document, "mousedown", (ev) => { if (document.pointerLockElement === tela) { this.rato |= 1 << ev.button; ev.preventDefault(); } }); ouvir(document, "mouseup", (ev) => { this.rato &= ~(1 << ev.button); });
    ouvir(document, "pointerlockchange", () => { if (document.pointerLockElement !== tela) this.rato = 0; acoes.preso?.(document.pointerLockElement === tela); });
    ouvir(tela, "wheel", (ev) => { ev.preventDefault(); acoes.vizinho(ev.deltaY > 0 ? 1 : -1); }, { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
    ouvir(window, "keydown", (ev) => this.tecla(ev, true)); ouvir(window, "keyup", (ev) => this.tecla(ev, false)); ouvir(window, "blur", () => { this.teclas.clear(); this.rato = 0; });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".esq-rola, dialog, input")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false });
    ouvir(window, "deviceorientation", (ev) => this.giroscopio(ev)); if (ajustes.giro) this.ligarGiro(true);
  }
  girar(dy, dp) { this.yaw = (this.yaw + dy) % (2 * Math.PI); this.pit = Math.max(-1.5, Math.min(1.5, this.pit + dp)); }
  mostrar() { this.raiz.classList.toggle("com-toque", this.usou === "toque"); }
  prender() { if (!this.toque || this.usou === "rato") try { this.tela.requestPointerLock()?.catch?.(() => {}); } catch { /* sem trava: arrasta */ } }
  // ---- dedos ----
  desce(ev) {
    ev.preventDefault(); if (ev.pointerType === "mouse") { this.usou = "rato"; this.mostrar(); if (document.pointerLockElement !== this.tela) this.prender(); return; }
    this.usou = "toque"; this.mostrar(); try { this.tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } const r = this.tela.getBoundingClientRect();
    if (!this.anda && ev.clientX - r.left < r.width * 0.42) { this.anda = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; this.pau.hidden = false; this.pau.style.left = ev.clientX - r.left + "px"; this.pau.style.top = ev.clientY - r.top + "px"; this.pau.firstChild.style.transform = ""; } else this.olhos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, t: ev.timeStamp });
  }
  mexe(ev) {
    const a = this.anda; if (a && ev.pointerId === a.id) { let dx = ev.clientX - a.x, dy = ev.clientY - a.y; const l = Math.hypot(dx, dy), R = 52; if (l > R) { dx *= R / l; dy *= R / l; } a.dx = dx / R; a.dy = dy / R; this.pau.firstChild.style.transform = `translate(${dx}px,${dy}px)`; return; }
    this.arrasta(ev);
  }
  arrasta(ev) { const o = this.olhos.get(ev.pointerId); if (!o) return; for (const e of ev.getCoalescedEvents?.().length ? ev.getCoalescedEvents() : [ev]) { const dx = e.clientX - o.x, dy = e.clientY - o.y, dt = Math.max(4, e.timeStamp - o.t), v = Math.hypot(dx, dy) / dt, k = 0.0046 * ajustes.sens * this.zoom * this.freio * (1 + Math.min(1.1, Math.max(0, v - 0.35) * 0.6)); o.x = e.clientX; o.y = e.clientY; o.t = e.timeStamp; if (!this.parado) this.girar(-dx * k, -dy * k * 0.85); } this.moveu = performance.now(); }
  sobe(ev) { if (this.anda?.id === ev.pointerId) { this.anda = null; this.pau.hidden = true; } this.olhos.delete(ev.pointerId); }
  botao(k, b) {
    this.ouvir(b, "pointerdown", (ev) => { if (this.editando) return this.pega(ev, k, b); ev.preventDefault(); b.classList.add("baixo"); if (ev.pointerType !== "mouse") { this.usou = "toque"; this.mostrar(); } try { b.setPointerCapture(ev.pointerId); } catch { /* */ }
      if (k === "atira") { this.dedoAtira = true; this.olhos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, t: ev.timeStamp }); } else if (k === "agacha") { this.agachado = !this.agachado; b.classList.toggle("ligado", this.agachado); } else if (k === "troca") this.acoes.vizinho(1); else if (k === "granada") this.acoes.granada(); else if (k === "usa") this.usando = true; else { this.pulsos[k] = 5; if (k === "pula") { this.agachado = false; this.bt.agacha.classList.remove("ligado"); } } });
    this.ouvir(b, "pointermove", (ev) => { if (this.editando) return this.leva(ev, k, b); this.arrasta(ev); }); // o dedo que atira também mira
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) this.ouvir(b, t, (ev) => { b.classList.remove("baixo"); this.olhos.delete(ev.pointerId); if (k === "atira") this.dedoAtira = false; if (k === "usa") this.usando = false; this.pegou = null; });
  }
  // ---- mudar botões de lugar ----
  arrumar() { const pe = innerHeight > innerWidth ? 1 : 0, rem = parseFloat(getComputedStyle(document.documentElement).fontSize); for (const [k, , , lugar, tam] of BOTOES) { const b = this.bt[k], m = ajustes.botoes[k + pe]; let [x, y] = m ?? lugar[pe]; const t = tam * ajustes.tam * (m?.[2] ?? 1); x = Math.max(0, Math.min(innerWidth / rem - t, x)); y = Math.max(0, Math.min(innerHeight / rem - t, y)); b.style.right = x + "rem"; b.style.bottom = y + "rem"; b.style.width = b.style.height = t + "rem"; } }
  editar(v) { this.editando = v; this.raiz.classList.toggle("editando", v); for (const b of Object.values(this.bt)) b.classList.remove("some"); if (!v) guardar(); }
  pega(ev, k, b) { ev.preventDefault(); try { b.setPointerCapture(ev.pointerId); } catch { /* */ } this.escolhido = k; for (const o of Object.values(this.bt)) o.classList.toggle("escolhido", o === b); this.pegou = { x: ev.clientX, y: ev.clientY, r: parseFloat(b.style.right), b: parseFloat(b.style.bottom) }; }
  leva(ev, k) { const p = this.pegou; if (!p) return; const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), pe = innerHeight > innerWidth ? 1 : 0; ajustes.botoes[k + pe] = [p.r - (ev.clientX - p.x) / rem, p.b - (ev.clientY - p.y) / rem, ajustes.botoes[k + pe]?.[2] ?? 1]; this.arrumar(); }
  aumentar(f) { const k = this.escolhido ?? "atira", pe = innerHeight > innerWidth ? 1 : 0, l = BOTOES.find((b) => b[0] === k)[3][pe], m = ajustes.botoes[k + pe] ?? [...l, 1]; ajustes.botoes[k + pe] = [m[0], m[1], Math.max(0.6, Math.min(1.8, m[2] * f))]; this.arrumar(); }
  // ---- teclado ----
  tecla(ev, baixo) {
    if (ev.target.closest?.("input, textarea") || document.querySelector("dialog[open]")) return; const k = ev.code; if (["Tab", "Space", "ArrowUp", "ArrowDown", "Quote", "Slash"].includes(k)) ev.preventDefault();
    if (baixo && !ev.repeat && this.acoes.painel?.(k, ev)) return; if (k === "Tab") return this.acoes.placar(baixo); if (!baixo) return void this.teclas.delete(k); if (ev.repeat) return; this.teclas.add(k); if (/^Key[WASD]|Arrow/.test(k)) { this.usou = "rato"; this.mostrar(); }
    if (/^Digit[1-5]$/.test(k)) this.acoes.slot(+k[5]); else if (k === "KeyQ") this.acoes.ultima(); else if (k === "KeyB") this.acoes.loja(); else if (k === "KeyZ") this.acoes.sinais(); else if (k === "KeyX") this.acoes.marcar(); else if (k === "KeyM") this.acoes.menu();
  }
  // ---- giroscópio ----
  async ligarGiro(calado) { try { if (globalThis.DeviceOrientationEvent?.requestPermission) { if (calado) return (this.giroQuer = true); if ((await DeviceOrientationEvent.requestPermission()) !== "granted") return false; } } catch { return false; } this.giroOk = true; return true; }
  giroscopio(ev) { if (!ajustes.giro || ev.alpha === null || this.usou !== "toque") return; const a = [ev.alpha, ev.beta, ev.gamma].map((v) => (v * Math.PI) / 180), era = this.gAntes; this.gAntes = a; if (!era || this.parado) return; const d = a.map((v, i) => { let q = v - era[i]; if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; return Math.abs(q) > 0.35 ? 0 : q; }), g = screen.orientation?.angle ?? 0; const [sobe, lado] = g === 90 ? [-d[2], d[0]] : g === 270 || g === -90 ? [d[2], d[0]] : [d[1], d[0]]; this.girar(lado * this.zoom, sobe * this.zoom); }
  // ---- controle (Gamepad) ----
  controle(dt) {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 9); this.gp = null; if (!p) return; const b = (i) => !!p.buttons[i]?.pressed, eixo = (v) => (Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86), x = eixo(p.axes[2] ?? 0), y = eixo(p.axes[3] ?? 0), mx = eixo(p.axes[0]), my = eixo(p.axes[1]), era = this.gpEra ?? {}, novo = (i) => b(i) && !era[i];
    if (x || y || mx || my || p.buttons.some((q) => q.pressed)) { if (this.usou !== "controle") { this.usou = "controle"; this.mostrar(); } }
    if (!this.parado) { const k = (dt / 1000) * 3.4 * ajustes.sens * this.zoom * this.freio; this.girar(-Math.sign(x) * Math.abs(x) ** 1.7 * k, -Math.sign(y) * Math.abs(y) ** 1.7 * k * 0.7); if (x || y) this.moveu = performance.now(); }
    this.gp = { mx, my, b: (b(7) ? ATIRA : 0) | (b(6) ? MIRA : 0) | (b(0) ? PULA : 0) | (b(2) ? RECARREGA | USA : 0) | (b(5) ? USA : 0) }; if (this.acoes.controle?.(novo)) { this.gp = { mx: 0, my: 0, b: 0 }; } else { if (novo(1)) this.agachado = !this.agachado; if (novo(3)) this.acoes.vizinho(1); if (novo(4)) this.acoes.granada(); if (novo(9)) this.acoes.menu(); if (novo(12)) this.acoes.loja(); if (novo(13)) this.acoes.sinais(); if (novo(15)) this.acoes.marcar(); if (b(8) !== !!era[8]) this.acoes.placar(b(8)); }
    this.gpEra = Object.fromEntries(p.buttons.map((q, i) => [i, q.pressed]));
  }
  /** O comando deste passo. */
  ler(forca = 0) {
    const t = this.teclas, c = { b: forca, d: 0, s: this.troca, yaw: this.yaw, pit: this.pit }; this.troca = 0; if (this.parado) return { ...c, b: 0 };
    let x = (t.has("KeyD") || t.has("ArrowRight") ? 1 : 0) - (t.has("KeyA") || t.has("ArrowLeft") ? 1 : 0), y = (t.has("KeyS") || t.has("ArrowDown") ? 1 : 0) - (t.has("KeyW") || t.has("ArrowUp") ? 1 : 0), leve = t.has("ShiftLeft") || t.has("ShiftRight");
    if (this.anda) { const l = Math.hypot(this.anda.dx, this.anda.dy); if (l > 0.16) { x = this.anda.dx; y = this.anda.dy; leve = l < 0.6; } } else if (this.gp && (this.gp.mx || this.gp.my)) { x = this.gp.mx; y = this.gp.my; leve = Math.hypot(x, y) < 0.55; }
    if (x || y) { c.d = ((Math.round((Math.atan2(x, -y) / (2 * Math.PI)) * 32) + 32) % 32) + 1; if (leve) c.b |= QUIETO; }
    if (this.rato & 1 || this.dedoAtira) c.b |= ATIRA; if (this.rato & 4 || this.pulsos.mira > 0) c.b |= MIRA; if (t.has("Space") || this.pulsos.pula > 0) c.b |= PULA; if (t.has("KeyC") || this.agachado) c.b |= AGACHA; if (t.has("KeyR") || this.pulsos.recarrega > 0) c.b |= RECARREGA; if (t.has("KeyE") || this.usando) c.b |= USA; if (t.has("KeyG") || this.pulsos.larga > 0) c.b |= LARGA;
    if (this.gp) c.b |= this.gp.b; for (const k in this.pulsos) if (this.pulsos[k] > 0) this.pulsos[k]--; return c;
  }
  soltar() { for (const f of this.solta.splice(0)) f(); if (document.pointerLockElement === this.tela) document.exitPointerLock(); }
}
