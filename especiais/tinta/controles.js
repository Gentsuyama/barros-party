// Dedo, mouse, teclado e controle viram sempre a mesma coisa: botões, para onde anda e para onde olha.
// O jeito do dedo (direcional que nasce onde encosta, olhar arrastando, botão que também mira) veio de web/especiais/esquadrao/controles.js (ramo esquadrao).
import { h } from "../../comum/h.js?v=f77ef1637f";
import { ATIRA, ESPECIAL, FERRAMENTAS, MERGULHA, PULA } from "./ferramentas.js?v=f77ef1637f";
import { altura, dono, juntar, PITS, YAW } from "./motor.js?v=f77ef1637f";

const GAVETA = "bp-tinta", PADRAO = { sens: 1, ajuda: 1, facil: false, tam: 1, canhoto: false };
export const ajustes = (() => { try { return { ...PADRAO, ...JSON.parse(localStorage.getItem(GAVETA)) }; } catch { return { ...PADRAO }; } })();
export const guardar = () => { try { localStorage.setItem(GAVETA, JSON.stringify(ajustes)); } catch { /* navegação privada */ } };
const temToque = () => matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0, volta = (a) => Math.atan2(Math.sin(a), Math.cos(a)), DUAS = 2 * Math.PI;
const BOTOES = [["pinta", "🎨", "Pintar", "clique"], ["mergulha", "🌊", "Mergulhar", "Shift"], ["pula", "⤴️", "Pular", "espaço"], ["especial", "⭐", "Especial", "E"]];

export class Controles {
  /** acoes: { menu, sinais, ferramentas, tecla(k) } */
  constructor(raiz, tela, acoes) {
    Object.assign(this, { raiz, tela, acoes, yaw: 0, pit: -0.05, teclas: new Set(), rato: 0, toque: temToque(), anda: null, olhos: new Map(), parado: false, pinta: false, fundo: false, preso: false, pulsos: {}, solta: [], moveu: -9999, mundo: null, alvo: null, facil: false, descansa: false });
    this.usou = this.toque ? "toque" : "rato"; const ouvir = (this.ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); });
    this.pau = h("div", { class: "tnt-pau", hidden: true }, h("i")); this.caixa = h("div", { class: "tnt-botoes" }); this.bt = {};
    for (const [k, e, nome, tecla] of BOTOES) { const b = (this.bt[k] = h("button", { type: "button", class: "tnt-bt tnt-bt-" + k, "aria-label": nome }, h("span", {}, e), h("small", {}, tecla))); this.caixa.append(b); this.botao(k, b); }
    raiz.append(this.pau, this.caixa); this.mostrar();
    ouvir(tela, "pointerdown", (ev) => this.desce(ev)); ouvir(tela, "pointermove", (ev) => this.mexe(ev)); for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => this.sobe(ev));
    ouvir(document, "mousemove", (ev) => { if (document.pointerLockElement !== tela || this.parado) return; const k = 0.0023 * ajustes.sens, lim = (v) => Math.max(-300, Math.min(300, v)); this.girar(-lim(ev.movementX) * k, -lim(ev.movementY) * k); this.usar("rato"); });
    ouvir(document, "mousedown", (ev) => { if (document.pointerLockElement === tela) { this.rato |= 1 << ev.button; ev.preventDefault(); } }); ouvir(document, "mouseup", (ev) => { this.rato &= ~(1 << ev.button); }); ouvir(document, "pointerlockchange", () => { if (document.pointerLockElement !== tela) this.rato = 0; acoes.preso?.(document.pointerLockElement === tela); });
    ouvir(raiz, "contextmenu", (ev) => ev.preventDefault()); ouvir(window, "keydown", (ev) => this.tecla(ev, true)); ouvir(window, "keyup", (ev) => this.tecla(ev, false)); ouvir(window, "blur", () => { this.teclas.clear(); this.rato = 0; this.pinta = false; });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".tnt-rola, dialog, input")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false });
  }
  usar(q) { if (this.usou !== q) { this.usou = q; this.mostrar(); } }
  mostrar() { this.raiz.classList.toggle("com-toque", this.usou === "toque"); this.raiz.classList.toggle("canhoto", !!ajustes.canhoto); this.raiz.style.setProperty("--bt", ajustes.tam); }
  girar(dy, dp) { this.yaw = volta(this.yaw + dy); this.pit = Math.max(-0.58, Math.min(0.68, this.pit + dp)); this.moveu = performance.now(); }
  prender() { if (this.usou !== "toque") try { this.tela.requestPointerLock()?.catch?.(() => {}); } catch { /* sem trava: joga sem prender */ } }
  desce(ev) {
    ev.preventDefault(); if (ev.pointerType === "mouse") { this.usar("rato"); if (document.pointerLockElement !== this.tela) this.prender(); return; }
    this.usar("toque"); try { this.tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } const r = this.tela.getBoundingClientRect(), f = (ev.clientX - r.left) / r.width, ladoDeAndar = ajustes.canhoto ? f > 0.55 : f < 0.45;
    if (!this.anda && ladoDeAndar) { this.anda = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 }; this.pau.hidden = false; this.pau.style.left = ev.clientX - r.left + "px"; this.pau.style.top = ev.clientY - r.top + "px"; this.pau.firstChild.style.transform = ""; } else this.olhos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, t: ev.timeStamp });
  }
  mexe(ev) {
    const a = this.anda; if (!a || ev.pointerId !== a.id) return this.arrasta(ev); let dx = ev.clientX - a.x, dy = ev.clientY - a.y; const l = Math.hypot(dx, dy), R = 50; if (l > R * 1.5) { a.x += dx * (1 - (R * 1.5) / l); a.y += dy * (1 - (R * 1.5) / l); const r = this.tela.getBoundingClientRect(); this.pau.style.left = a.x - r.left + "px"; this.pau.style.top = a.y - r.top + "px"; dx = ev.clientX - a.x; dy = ev.clientY - a.y; }
    const m = Math.hypot(dx, dy), q = m > R ? R / m : 1; a.dx = (dx * q) / R; a.dy = (dy * q) / R; this.pau.firstChild.style.transform = `translate(${dx * q}px,${dy * q}px)`;
  }
  arrasta(ev) { const o = this.olhos.get(ev.pointerId); if (!o) return; const dx = ev.clientX - o.x, dy = ev.clientY - o.y, v = Math.hypot(dx, dy) / Math.max(4, ev.timeStamp - o.t), k = 0.0058 * ajustes.sens * (1 + Math.min(1, Math.max(0, v - 0.35) * 0.6)); o.x = ev.clientX; o.y = ev.clientY; o.t = ev.timeStamp; if (!this.parado) this.girar(-dx * k, -dy * k * 0.7); }
  sobe(ev) { if (this.anda?.id === ev.pointerId) { this.anda = null; this.pau.hidden = true; } this.olhos.delete(ev.pointerId); }
  botao(k, b) {
    this.ouvir(b, "pointerdown", (ev) => { ev.preventDefault(); b.classList.add("baixo"); if (ev.pointerType !== "mouse") this.usar("toque"); try { b.setPointerCapture(ev.pointerId); } catch { /* */ } this.olhos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, t: ev.timeStamp });
      if (k === "pinta") { this.pinta = true; this.preso = false; } else if (k === "mergulha") { this.fundoEm = performance.now(); this.fundo = true; if (this.preso) { this.preso = false; this.fundo = false; this.fundoEm = -9999; } } else this.pulsos[k] = 4; });
    this.ouvir(b, "pointermove", (ev) => this.arrasta(ev));
    for (const t of ["pointerup", "pointercancel"]) this.ouvir(b, t, (ev) => { b.classList.remove("baixo"); this.olhos.delete(ev.pointerId); if (k === "pinta") this.pinta = false; if (k === "mergulha") { this.fundo = false; if (t === "pointerup" && performance.now() - this.fundoEm < 260) this.preso = true; } }); // toque rápido: fica mergulhado até tocar de novo ou pintar
  }
  tecla(ev, baixo) {
    if (ev.target.closest?.("input, textarea") || document.querySelector("dialog[open]")) return; const k = ev.code; if (["Space", "ArrowUp", "ArrowDown", "Tab"].includes(k)) ev.preventDefault(); if (!baixo) return void this.teclas.delete(k); if (ev.repeat) return; if (this.acoes.tecla?.(k)) return;
    this.teclas.add(k); if (/^Key[WASD]|Arrow/.test(k)) this.usar("rato"); if (k === "KeyM") this.acoes.menu(); else if (k === "KeyZ") this.acoes.sinais(); else if (k === "KeyF" || k === "Tab") this.acoes.ferramentas(); else if (k === "KeyE" || k === "KeyQ") this.pulsos.especial = 4;
  }
  controle(dt) {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 9); this.gp = null; if (!p) return; const b = (i) => !!p.buttons[i]?.pressed, eixo = (v) => (Math.abs(v ?? 0) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85), x = eixo(p.axes[2]), y = eixo(p.axes[3]), mx = eixo(p.axes[0]), my = eixo(p.axes[1]), era = this.gpEra ?? {}, novo = (i) => b(i) && !era[i];
    if (x || y || mx || my || p.buttons.some((q) => q.pressed)) this.usar("controle"); if ((x || y) && !this.parado) { const k = (dt / 1000) * 3.1 * ajustes.sens; this.girar(-Math.sign(x) * Math.abs(x) ** 1.6 * k, -Math.sign(y) * Math.abs(y) ** 1.6 * k * 0.55); }
    this.gp = { mx, my, b: (b(7) ? ATIRA : 0) | (b(6) ? MERGULHA : 0) | (b(0) ? PULA : 0) | (b(3) || b(5) ? ESPECIAL : 0) }; if (this.acoes.controle?.(novo)) this.gp = { mx: 0, my: 0, b: 0 }; else if (novo(9)) this.acoes.menu(); else if (novo(12)) this.acoes.sinais(); else if (novo(8) || novo(13)) this.acoes.ferramentas(); this.gpEra = Object.fromEntries(p.buttons.map((q, i) => [i, q.pressed]));
  }
  vetor() { const t = this.teclas; if (this.parado) return [0, 0]; if (this.anda) return Math.hypot(this.anda.dx, this.anda.dy) > 0.18 ? [this.anda.dx, this.anda.dy] : [0, 0]; if (this.gp && (this.gp.mx || this.gp.my)) return [this.gp.mx, this.gp.my]; return [(t.has("KeyD") || t.has("ArrowRight") ? 1 : 0) - (t.has("KeyA") || t.has("ArrowLeft") ? 1 : 0), (t.has("KeyS") || t.has("ArrowDown") ? 1 : 0) - (t.has("KeyW") || t.has("ArrowUp") ? 1 : 0)]; }
  /** No Fácil a câmera vira sozinha para onde se anda: dá para jogar com um dedo só. */
  quadro(dt) { const [x, y] = this.vetor(); if (this.facil && (x || y) && performance.now() - this.moveu > 900) { const a = Math.atan2(x, -y); this.yaw = volta(this.yaw - Math.sin(a) * (Math.abs(a) > 2.4 ? 0.5 : 1) * dt * 0.0021); this.pit += (-0.05 - this.pit) * Math.min(1, dt / 600); } }
  /** O comando deste passo, já com a ajuda da mira. v: a partida adiantada; i: eu. */
  ler(v, i) {
    const j = v.j[i], t = this.teclas; if (!j.vi || this.parado) { this.pulsos = {}; return j.vi ? juntar(0, 0, 20, j.yaw) : null; }
    const [x, y] = this.vetor(), F = FERRAMENTAS[j.f], anda = x || y, rumo = anda ? this.yaw - Math.atan2(x, -y) : this.yaw; let b = 0, yaw = this.yaw, pit = this.pit;
    if (this.pinta || this.rato & 1 || t.has("KeyJ")) b |= ATIRA; if (this.fundo || this.preso || this.rato & 4 || t.has("ShiftLeft") || t.has("ShiftRight") || t.has("KeyK")) b |= MERGULHA; if (t.has("Space") || this.pulsos.pula > 0) b |= PULA; if (this.pulsos.especial > 0) b |= ESPECIAL; if (this.gp) b |= this.gp.b; for (const k in this.pulsos) if (this.pulsos[k] > 0) this.pulsos[k]--;
    const rival = this.rival(v, j, F, this.facil && anda ? rumo : this.yaw), chao = dono(v, v.M, j.x, j.z) === j.tm + 1;
    if (this.facil) { // pinta sozinho; com o tanque vazio, descansa (e mergulha, se der)
      if (j.tq < 130) this.descansa = true; else if (j.tq > 620) this.descansa = false; if (!(b & (ATIRA | MERGULHA))) { if (this.descansa) { if (chao && anda) b |= MERGULHA; } else if (anda || rival) b |= ATIRA; }
      if (b & ATIRA && !rival && anda) { yaw = rumo + this.vazio(v, j, rumo); pit = F.tipo === "canudo" ? -0.08 : -0.16; }
    }
    if (F.tipo === "canudo" && b & ATIRA && this.facil && j.cg >= 18) b &= ~ATIRA; // cheio: solta sozinho
    if (rival && b & ATIRA) { const forca = this.facil ? 1 : [0, 0.5, 0.85][ajustes.ajuda]; yaw += volta(rival[0] - yaw) * forca; pit += (rival[1] - pit) * forca; }
    const Y = ((Math.round((yaw / DUAS) * YAW) % YAW) + YAW) % YAW, P = Math.max(0, Math.min(PITS - 1, Math.round(((pit + 0.6) / 1.3) * (PITS - 1)))), d = anda ? (((Math.round(((Y / YAW) * DUAS - rumo) / (DUAS / 36)) % 36) + 36) % 36) + 1 : 0; return juntar(b, d, P, Y);
  }
  /** O rival mais perto do meio da mira que a tinta alcança: [para onde virar, inclinação], ou null. */
  rival(v, j, F, olhar) {
    const abre = this.facil ? 0.75 : [0, 0.1, 0.2][ajustes.ajuda]; if (!abre) return null; const longe = { canudo: 19, balao: 10, rolo: 2.6, pincel: 4, disco: 7.5 }[F.tipo] ?? (F.vel > 18 ? 10 : 7.5); let melhor = null, nota = 9;
    const ve = (x, y, z) => { const dx = x - j.x, dz = z - j.z, d = Math.hypot(dx, dz); if (d > longe || d < 0.3) return; const a = volta(Math.atan2(-dx, -dz) - olhar); if (Math.abs(a) > abre + 0.4 / d) return; const n = Math.abs(a) + d * 0.03; if (n > nota) return; for (let t = 0.6; t < d; t += 0.5) if (altura(v.M, j.x + (dx * t) / d, j.z + (dz * t) / d) > Math.max(j.y, y) + 1.2) return; nota = n; const arco = F.tipo === "balao" ? Math.asin(Math.min(1, (d * 17) / (F.vel * F.vel))) / 2 - F.sobe : d * d * 0.0025; melhor = [olhar + a, Math.max(-0.55, Math.min(0.65, Math.atan2(y - j.y - 0.35, d) + arco))]; };
    for (const q of v.j) if (q.vi && q.tm !== j.tm && !(q.mg && !this.facil) && v.passo > q.pr) ve(q.x, q.y + (q.mg ? 0.2 : 0.7), q.z); for (const m of v.m) ve(m.x, m.y + 0.5, m.z); return melhor;
  }
  /** Fácil: para que lado há mais chão por pintar, perto do rumo. */
  vazio(v, j, rumo) { if (v.passo - (this.olhou ?? -9) < 5 && this.olhou <= v.passo) return this.desvio; this.olhou = v.passo; let melhor = 0, nota = -1; for (const a of [0, 0.35, -0.35, 0.7, -0.7]) { let n = 0.7 - Math.abs(a) * 0.9; for (const d of [2.2, 3.6, 5]) { const x = j.x - Math.sin(rumo + a) * d, z = j.z - Math.cos(rumo + a) * d, h2 = altura(v.M, x, z); if (h2 < 5 && Math.abs(h2 - j.y) < 1.6 && dono(v, v.M, x, z) !== j.tm + 1) n++; } if (n > nota) { nota = n; melhor = a; } } return (this.desvio = melhor); }
  soltar() { for (const f of this.solta.splice(0)) f(); if (document.pointerLockElement === this.tela) document.exitPointerLock(); }
}
