// Dedo, mouse, teclado e controle viram sempre a mesma coisa: um número com a direção (0 a 24) e o botão da habilidade.
// Com um dedo só: arraste para andar, toque rápido em qualquer lugar para usar a habilidade. O botão grande faz o mesmo com o outro polegar.
import { h } from "../../comum/h.js?v=2917761bb5";
import { direcao, HAB } from "./conta.js?v=2917761bb5";

export class Controles {
  /** mudou(c): o que mandar. ondeEstou(): o meio do meu bicho na página, para o mouse. */
  constructor(raiz, tela, mudou, ondeEstou) {
    Object.assign(this, { raiz, tela, mudou, ondeEstou }); this.dedo = null; this.teclas = new Set(); this.hab = 0; this.solta = []; this.gp = 0; this.rato = null; this.era = -1; this.relogio = 0;
    const ouvir = (o, t, f, op) => { o.addEventListener(t, f, op); this.solta.push(() => o.removeEventListener(t, f, op)); };
    this.pau = h("div", { class: "evo-pau", hidden: true, "aria-hidden": "true" }, h("i"));
    this.icone = h("span"); this.nome = h("small"); this.bt = h("button", { type: "button", class: "evo-hab" }, h("i", { "aria-hidden": "true" }), this.icone, this.nome); raiz.append(this.pau, this.bt);
    ouvir(this.bt, "pointerdown", (ev) => { ev.preventDefault(); ev.stopPropagation(); try { this.bt.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } this.bt.classList.add("baixo"); this.hab = 1; this.manda(); });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) ouvir(this.bt, t, () => { this.bt.classList.remove("baixo"); if (!this.hab) return; this.hab = 0; this.manda(); });
    ouvir(tela, "pointerdown", (ev) => {
      ev.preventDefault(); if (ev.pointerType === "mouse") { this.rato = { x: ev.clientX, y: ev.clientY }; this.hab = 1; return this.manda(); }
      if (this.dedo) return this.aperto(); // segundo dedo em qualquer lugar: habilidade
      try { tela.setPointerCapture(ev.pointerId); } catch { /* */ } this.dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0, em: performance.now(), andou: false }; this.mostrar();
    });
    ouvir(tela, "pointermove", (ev) => {
      if (ev.pointerType === "mouse") { this.rato = { x: ev.clientX, y: ev.clientY }; return this.manda(); }
      const d = this.dedo; if (!d || ev.pointerId !== d.id) return; let dx = ev.clientX - d.x, dy = ev.clientY - d.y; const l = Math.hypot(dx, dy), R = 46;
      if (l > R) { const s = 1 - R / l; d.x += dx * s; d.y += dy * s; dx -= dx * s; dy -= dy * s; } if (l > 9) d.andou = true; d.dx = dx; d.dy = dy; this.mostrar(); this.manda(); // o centro vem atrás do dedo: para voltar, basta voltar
    });
    for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, (ev) => { if (ev.pointerType === "mouse") { this.hab = 0; return this.manda(); } const d = this.dedo; if (d?.id !== ev.pointerId) return; this.dedo = null; this.mostrar(); if (!d.andou && t === "pointerup" && performance.now() - d.em < 260) this.aperto(); else this.manda(); });
    ouvir(tela, "pointerleave", (ev) => { if (ev.pointerType === "mouse") { this.rato = null; this.hab = 0; this.manda(); } });
    const tecla = (ev) => {
      const k = { ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d", ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", Space: "p", KeyE: "p", ShiftLeft: "p", ShiftRight: "p", Enter: "p" }[ev.code]; if (!k || document.querySelector("dialog[open]") || ev.target.closest?.("input, textarea, button:not(.evo-hab)")) return;
      ev.preventDefault(); if (ev.repeat) return; if (ev.type === "keydown") { this.teclas.add(k); if (k !== "p") this.rato = null; } else this.teclas.delete(k); this.manda();
    };
    ouvir(window, "keydown", tecla); ouvir(window, "keyup", tecla); ouvir(window, "blur", () => this.largar()); ouvir(document, "visibilitychange", () => { if (document.hidden) this.largar(); });
    ouvir(document, "touchmove", (ev) => { if (!ev.target.closest?.(".evo-rola, dialog")) ev.preventDefault(); }, { passive: false }); ouvir(document, "gesturestart", (ev) => ev.preventDefault(), { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
  }
  aperto() { this.hab = 1; this.manda(); clearTimeout(this.relogio); this.relogio = setTimeout(() => { this.hab = 0; this.manda(); }, 90); }
  largar() { this.dedo = null; this.rato = null; this.teclas.clear(); this.hab = 0; this.mostrar(); this.manda(); }
  mostrar() { const d = this.dedo; this.pau.hidden = !d; if (!d) return; const r = this.raiz.getBoundingClientRect(); this.pau.style.left = d.x - r.left + "px"; this.pau.style.top = d.y - r.top + "px"; this.pau.firstChild.style.transform = `translate(${d.dx}px, ${d.dy}px)`; }
  /** A cada quadro: o controle de videogame, e o mouse, que muda de direção mesmo parado. */
  olhar() {
    const p = [...(navigator.getGamepads?.() ?? [])].find((q) => q?.connected && q.buttons.length > 3), b = (i) => !!p?.buttons[i]?.pressed; let n = 0;
    if (p) { const x = (p.axes[0] ?? 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0), y = (p.axes[1] ?? 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0); n = (Math.hypot(x, y) > 0.25 ? direcao(x, y) : 0) | (b(0) || b(1) || b(2) ? HAB : 0); } if (n !== this.gp) { this.gp = n; this.manda(); } else if (this.rato && !this.dedo && !this.teclas.size) this.manda();
  }
  manda() {
    const t = this.teclas, d = this.dedo; let c = 0; if (d) c = Math.hypot(d.dx, d.dy) > 8 ? direcao(d.dx, d.dy) : 0; else if (["l", "r", "u", "d"].some((k) => t.has(k))) c = direcao(+t.has("r") - +t.has("l"), +t.has("d") - +t.has("u")); else if (this.gp & 31) c = this.gp & 31;
    else if (this.rato) { const o = this.ondeEstou(); if (o) { const x = this.rato.x - o.x, y = this.rato.y - o.y; c = Math.hypot(x, y) > 26 ? direcao(x, y) : 0; } }
    c |= this.hab || t.has("p") || this.gp & HAB ? HAB : 0; if (c !== this.era) { this.era = c; this.mudou(c); }
  }
  soltar() { clearTimeout(this.relogio); for (const f of this.solta.splice(0)) f(); this.pau.remove(); this.bt.remove(); }
}
