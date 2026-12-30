// Dedo, teclado e controle de videogame viram sempre a mesma coisa: { d: direção, c: correndo, a: pedido, p: força }.
import { h } from "../../comum/h.js?v=33adc944dd";
import { PEDE } from "./motor.js?v=33adc944dd";
import { direcao } from "./rede.js?v=33adc944dd";

const GAVETA = "bp-craque", PADRAO = { facil: null, troca: 0, tam: 1, canhoto: false, vistos: 0 };
export const ajustes = (() => { try { return { ...PADRAO, ...JSON.parse(localStorage.getItem(GAVETA)) }; } catch { return { ...PADRAO }; } })();
export const guardar = () => { try { localStorage.setItem(GAVETA, JSON.stringify(ajustes)); } catch { /* navegação privada */ } };
export const temToque = () => matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
const LONGO = 210, CHUTE = 170, CHEIO = 720; // ms: a partir daí o toque vira "segurar"
/** O que cada botão diz em cada momento: [desenho, nome, dica de segurar]. */
const NOMES = {
  bola: { A: ["👟", "Passe", "segure: longo"], B: ["➡️", "Enfiada", ""], C: ["⚽", "Chute", "segure: força"], D: ["💨", "Correr", "toque: drible"] }, cobra: { A: ["👟", "Passe", "segure: longo"], B: ["➡️", "Enfiada", ""], C: ["⚽", "Chute", "segure: força"], D: null },
  apoio: { A: ["🙋", "Aqui!", ""], B: ["↗️", "No espaço", ""], C: ["⚽", "De primeira", ""], D: ["💨", "Correr", ""] }, defesa: { A: ["🔁", "Trocar", ""], B: ["🛝", "Carrinho", ""], C: ["🦶", "Bote", ""], D: ["💨", "Correr", ""] }, pen: { A: null, B: null, C: ["⚽", "Chutar", "lado e toque"], D: null }, goleiro: { A: null, B: null, C: ["🧤", "Pular", "escolha o lado"], D: null }, espera: { A: null, B: null, C: null, D: null }, nada: { A: null, B: null, C: null, D: null },
};
const TECLA = { KeyJ: "A", KeyZ: "A", KeyL: "B", KeyC: "B", KeyK: "C", KeyX: "C", ShiftLeft: "D", ShiftRight: "D", Space: "D" }, LETRA = { A: "J", B: "L", C: "K", D: "Espaço" }, GP = { 0: "A", 1: "C", 2: "B", 3: "B", 4: "A", 5: "D", 7: "D" };

export class Controles {
  /** acoes: { menu(), pular() } */
  constructor(raiz, tela, acoes) {
    this.raiz = raiz; this.acoes = acoes; this.fila = []; this.teclas = new Set(); this.preso = {}; this.solta = []; this.pau = null; this.facil = false; this.modo = "espera"; this.usou = temToque() ? "toque" : "teclado"; this.gpEra = {}; this.gp = null; this.parado = false; const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); }; this.ouvir = ouvir;
    this.base = h("div", { class: "gr-pau" }, h("i")); this.caixa = h("div", { class: "gr-botoes" }); this.bt = {}; for (const k of ["A", "B", "C", "D"]) { const b = (this.bt[k] = h("button", { type: "button", class: "gr-bt gr-bt-" + k }, h("i", { class: "gr-forca" }), h("span"), h("b"), h("small"))); this.caixa.append(b);
      ouvir(b, "pointerdown", (e) => { e.preventDefault(); this.usar("toque"); try { b.setPointerCapture(e.pointerId); } catch { /* dedo de mentira */ } this.desce(k); }); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) ouvir(b, t, () => this.sobe(k)); }
    this.zona = h("div", { class: "gr-zona" }); raiz.append(this.zona, this.base, this.caixa); this.vestir(); this.usar(this.usou);
    for (const z of [this.zona, tela]) { ouvir(z, "pointerdown", (e) => { e.preventDefault(); const r = raiz.getBoundingClientRect(); if (e.pointerType === "mouse" || this.pau || (z === tela && (ajustes.canhoto ? e.clientX < r.left + r.width / 2 : e.clientX > r.left + r.width / 2) && r.width > r.height)) return; this.usar("toque"); try { z.setPointerCapture(e.pointerId); } catch { /* */ } this.pau = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; this.base.classList.add("vivo"); this.base.style.left = e.clientX - r.left + "px"; this.base.style.top = e.clientY - r.top + "px"; this.base.firstChild.style.transform = ""; });
      ouvir(z, "pointermove", (e) => { const p = this.pau; if (!p || p.id !== e.pointerId) return; const R = 46; let dx = e.clientX - p.x, dy = e.clientY - p.y; const l = Math.hypot(dx, dy); if (l > R * 1.55) { p.x += dx * (1 - (R * 1.55) / l); p.y += dy * (1 - (R * 1.55) / l); const r = raiz.getBoundingClientRect(); this.base.style.left = p.x - r.left + "px"; this.base.style.top = p.y - r.top + "px"; dx = e.clientX - p.x; dy = e.clientY - p.y; } p.dx = dx / R; p.dy = dy / R; p.longe = Math.hypot(dx, dy) > R * 1.3; this.base.classList.toggle('corre', p.longe && !this.facil); const f = Math.min(1, R / (Math.hypot(dx, dy) || 1)); this.base.firstChild.style.transform = `translate(${dx * f}px,${dy * f}px)`; }); // a base vem atrás do dedo: para voltar, basta voltar
      for (const t of ["pointerup", "pointercancel"]) ouvir(z, t, (e) => { if (this.pau?.id === e.pointerId) { this.pau = null; this.base.classList.remove("vivo", "corre"); this.base.style.left = this.base.style.top = ""; this.base.firstChild.style.transform = ""; } }); }
    ouvir(window, "keydown", (e) => { if (e.target.closest?.("input, textarea") || document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey) return; const k = TECLA[e.code]; if (k || /^Arrow|^Key[WASD]$/.test(e.code)) { e.preventDefault(); this.usar("teclado"); if (!e.repeat) { this.teclas.add(e.code); if (k) this.desce(k); if (/^Arrow|^Key[WASD]$/.test(e.code)) acoes.mexeu?.(); } } else if (e.code === "Enter") acoes.pular(); else if (e.code === "Escape" || e.code === "KeyP") acoes.menu(); });
    ouvir(window, "keyup", (e) => { this.teclas.delete(e.code); const k = TECLA[e.code]; if (k) this.sobe(k); }); ouvir(window, "blur", () => { this.teclas.clear(); for (const k in this.preso) this.preso[k] = 0; this.pau = null; });
    ouvir(document, "touchmove", (e) => { if (!e.target.closest?.(".gr-rola, dialog, input")) e.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (e) => e.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (e) => e.preventDefault());
  }
  usar(q) { this.usou = q; this.raiz.classList.toggle("com-toque", q === "toque"); this.vestir(); }
  /** Os botões mudam de nome conforme o time está com a bola ou não. */
  mudar(modo, facil) { if (modo === this.modo && facil === this.facil) return; const antes = this.modo; this.modo = modo; this.facil = facil; if ((antes === "defesa") !== (modo === "defesa")) for (const k of ["A", "C"]) if (this.preso[k]) this.preso[k] = -1; this.vestir(); } // quem segurava "chute" e perdeu a bola não dá carrinho sem querer
  vestir() { for (const k of ["A", "B", "C", "D"]) { const n = NOMES[this.modo][k], b = this.bt[k], some = !n || (this.facil && (k === "B" || k === "D")); b.classList.toggle("some", some); if (some) continue; const [s, t, d] = n, dica = this.facil ? "" : d; b.children[1].textContent = s; b.children[2].textContent = this.usou === "teclado" ? `${t} (${LETRA[k]})` : t; b.children[3].textContent = dica; b.setAttribute("aria-label", t); } this.raiz.classList.toggle("gr-facil", !!this.facil); this.caixa.dataset.modo = this.modo; }
  pede(a, p = 0.5) { this.fila.push([a, p]); if (this.fila.length > 2) this.fila.shift(); }
  desce(k) {
    this.acoes.tocou?.(); this.preso[k] = performance.now(); this.bt[k].classList.add("baixo"); const m = this.modo; if (this.parado) return;
    if (this.facil) { if (k === "A") this.pede(m === "defesa" ? PEDE.TROCA : m === "apoio" ? PEDE.AQUI : PEDE.PASSE, 0.5); else if (k === "C") this.pede(m === "defesa" ? PEDE.BOTE : PEDE.FORTE, 0.42); this.preso[k] = -1; return; }
    if (m === "defesa") { if (k !== "D") { this.pede({ A: PEDE.TROCA, B: PEDE.CARRINHO, C: PEDE.BOTE }[k]); this.preso[k] = -1; } } else if (m === "apoio") { if (k === "A" || k === "B") { this.pede(k === "A" ? PEDE.AQUI : PEDE.ESPACO); this.preso[k] = -1; } } else if (m === "goleiro") { this.pede(PEDE.FORTE); this.preso[k] = -1; } else if (k === "B") { this.pede(PEDE.FUNDO); this.preso[k] = -1; }
  }
  sobe(k) {
    const t = this.preso[k]; this.bt[k].classList.remove("baixo"); this.preso[k] = 0; this.bt[k].style.setProperty("--f", 0); if (!t || t < 0 || this.parado) return; const d = performance.now() - t;
    if (k === "D") { if (d < 200 && this.modo === "bola") this.pede(PEDE.DRIBLE); } else if (k === "A") this.pede(d < LONGO ? PEDE.PASSE : PEDE.LONGO, Math.min(1, d / CHEIO)); else if (k === "C") { if (d < CHUTE) this.pede(PEDE.COLOCA, 0.5); else this.pede(PEDE.FORTE, Math.min(1, (d - CHUTE) / (CHEIO - CHUTE))); }
  }
  controle() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 9); this.gp = null; if (!p) return; const x = (p.buttons[15]?.pressed ? 1 : 0) - (p.buttons[14]?.pressed ? 1 : 0) || (Math.abs(p.axes[0]) > 0.25 || Math.abs(p.axes[1]) > 0.25 ? p.axes[0] : 0), y = (p.buttons[13]?.pressed ? 1 : 0) - (p.buttons[12]?.pressed ? 1 : 0) || (Math.abs(p.axes[0]) > 0.25 || Math.abs(p.axes[1]) > 0.25 ? p.axes[1] : 0);
    p.buttons.forEach((b, i) => { const era = !!this.gpEra[i]; if (b.pressed === era) return; this.gpEra[i] = b.pressed; if (b.pressed && this.usou !== "controle") this.usar("controle"); const k = GP[i]; if (i === 9 && b.pressed) this.acoes.menu(); if (i === 0 && b.pressed) this.acoes.pular(true); if (k) { if (b.pressed) this.desce(k); else this.sobe(k); } }); if (x || y) this.gp = { x, y };
  }
  direcao() { const t = this.teclas, q = (...c) => (c.some((k) => t.has(k)) ? 1 : 0); let x = q("ArrowRight", "KeyD") - q("ArrowLeft", "KeyA"), y = q("ArrowDown", "KeyS") - q("ArrowUp", "KeyW"); if (this.pau) { x = this.pau.dx; y = this.pau.dy; if (Math.hypot(x, y) < 0.24) x = y = 0; } else if (this.gp) { x = this.gp.x; y = this.gp.y; } return this.modo === "pen" || this.modo === "goleiro" ? direcao(-y, x) : direcao(x, y); } // no pênalti a câmera olha para o gol: o lado do dedo é o lado do gol
  /** O comando deste passo. */
  ler() { if (this.parado) { this.fila.length = 0; return { d: 0, c: 0, a: 0, p: 0 }; } const agora = performance.now(); for (const k of ["A", "C"]) { const t = this.preso[k]; if (t > 0) { const f = Math.min(1, (agora - t) / CHEIO); this.bt[k].style.setProperty("--f", f); if (f >= 1 && agora - t > CHEIO + 350) { this.sobe(k); } } } const [a, p] = this.fila.shift() ?? [0, 0]; return { d: this.direcao(), c: this.preso.D || this.pau?.longe ? 1 : 0, a, p }; }
  soltar() { for (const f of this.solta.splice(0)) f(); }
}
