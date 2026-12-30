// O lado do aparelho, sem tela: `certo` é a arena até onde a sala confirmou; `visto` é uma cópia adiantada até AGORA, com os meus dedos que ainda estão no caminho.
// Por isso o tanque obedece na hora mesmo com a rede lenta. Queda, nível e canhão só valem quando vêm no `certo`. A ideia é a do Último de Pé (ultimo/cliente.js).
import { ESCOLHE, JOGA, PASSO } from "./conta.js?v=f77ef1637f";
import { andar, clonar, criar, daFoto, resumo } from "./motor.js?v=f77ef1637f";

export class Cliente {
  constructor({ cfg, serie, eu, t0, agora, enviar, aoCerto = () => {}, aoVisto = () => {}, clique = () => performance.now(), semTempo = false }) {
    Object.assign(this, { cfg, serie, eu, t0, agora, enviar, aoCerto, aoVisto, clique }); this.certo = null; this.visto = criar(cfg); this.entradas = new Map(); this.minhas = []; this.seq = null; this.pediu = -1e9; this.recebeu = 0; this.vistoAte = 0; this.antes = null; this.tempo = null; this.c = 0; this.ultimoMeu = 0; this.corrige = 0; this.diferentes = 0; this.fracao = 1; this.paraEm = semTempo ? Infinity : cfg.dura - 6;
    this.pos = this.visto.j.map((j) => ({ x: j.x, y: j.y })); this.desvio = this.pos.map(() => ({ x: 0, y: 0 }));
  }
  passoAgora() { return (this.agora() - this.t0) / PASSO; }
  pedir() { const t = this.clique(); if (t - this.pediu < 700) return; this.pediu = t; this.enviar("vivo"); }
  guardar(p, i, c) { if (!this.entradas.has(p)) this.entradas.set(p, []); this.entradas.get(p).push([i, c]); if (i === this.eu) { const q = this.minhas.findIndex((m) => m.c === c); if (q >= 0) this.minhas.splice(0, q + 1); } }
  chegou(m) {
    if (m.r !== this.serie) return; this.recebeu = this.clique(); if (m.t !== undefined) this.t0 = m.t;
    if (m.f) { this.certo = daFoto(this.cfg, m.f); this.entradas = new Map(); for (let i = 0; i < m.e.length; i += 3) this.guardar(m.e[i], m.e[i + 1], m.e[i + 2]); }
    else {
      if (!this.certo) return this.pedir(); if (this.seq !== null && m.s !== this.seq + 1) { this.seq = null; this.certo = null; return this.pedir(); } // faltou um pedaço, ou a sala voltou de uma cópia
      for (let i = 0; i < (m.e?.length ?? 0); i += 3) this.guardar(m.p + m.e[i], m.e[i + 1], m.e[i + 2]);
    }
    this.seq = m.s; const w = this.certo; while (w.passo < m.p && !w.fim) { const p = w.passo + 1; andar(w, this.entradas.get(p)); this.entradas.delete(p); if (!m.f) for (const e of w.ev) this.aoCerto(e, w); }
    if (m.h !== undefined && m.h !== resumo(w)) { this.diferentes++; console.warn("tanque: a arena daqui ficou diferente da da sala; pedindo outra"); this.certo = null; this.pediu = -1e9; return this.pedir(); }
    if (m.f || m.e || this.visto.passo < w.passo) this.refazer();
  }
  /** Chamado a cada quadro com o que os dedos fazem agora. Cada passo leva uma mudança só. */
  apertar(c) { if (c === this.c || this.eu < 0) return; const p = Math.max(1, Math.floor(this.tempo ?? this.passoAgora()) + 1); if (p <= this.ultimoMeu) return; this.c = c; this.mandar(p, c); }
  escolher(k) { const p = Math.max(1, Math.floor(this.tempo ?? this.passoAgora()) + 1); this.mandar(p, ESCOLHE + k); }
  /** Já saí do mata-mata: jogo um bloco na casa `c` da grade. */
  jogar(c) { this.mandar(Math.max(1, Math.floor(this.tempo ?? this.passoAgora()) + 1), JOGA + c); }
  /** Perto do fim nada mais é mandado: chegaria com o jogo acabado, e a sala responderia com um aviso em cima dos botões. */
  mandar(p, c) { if (p > this.paraEm || this.visto.fim) return; this.ultimoMeu = p; this.minhas.push({ p, c }); this.enviar("d", [p, c]); if (this.certo) this.refazer(); }
  /** Refaz o adiantado a partir do confirmado. O que mudou de lugar escorrega em vez de pular. */
  refazer() {
    const era = this.pos.map((p) => ({ ...p })), w = this.certo; this.minhas = this.minhas.filter((m) => m.p > w.passo - 24); this.visto = clonar(w); this.antes = null; this.ate(Math.floor(this.tempo ?? this.passoAgora()) + 1);
    for (const d of this.desvio) d.x = d.y = 0; this.ler();
    for (const [i, p] of this.pos.entries()) { const dx = era[i].x - p.x, dy = era[i].y - p.y, q = Math.sqrt(dx * dx + dy * dy); if (q < 160) { this.desvio[i].x = dx; this.desvio[i].y = dy; if (i === this.eu) this.corrige = Math.max(this.corrige, q); } } this.ler();
  }
  ate(passo) {
    const { certo: c, visto: w } = this; passo = Math.min(passo, c.passo + 26); // sem notícia da sala há muito tempo: espera
    while (w.passo < passo && !w.fim) {
      const p = w.passo + 1; let vs = this.entradas.get(p); for (const m of this.minhas) if (Math.max(m.p, c.passo + 1) === p) vs = [...(vs ?? []), [this.eu, m.c]];
      if (p === passo) { this.antes = w.j.map((j) => ({ x: j.x, y: j.y })); for (const b of w.b) { b.ax = b.x; b.ay = b.y; } } andar(w, vs); if (p > this.vistoAte) { this.vistoAte = p; for (const e of w.ev) this.aoVisto(e, w); }
    }
  }
  quadro(dt) {
    const alvo = this.passoAgora(); // o relógio da sala chega aos pouquinhos: corrige sem soluço
    if (this.tempo === null || Math.abs(alvo - this.tempo) > 10) this.tempo = alvo; else { this.tempo += dt / PASSO; this.tempo += (alvo - this.tempo) * Math.min(1, dt / 400); }
    if (!this.certo || this.clique() - this.recebeu > 1500) this.pedir(); if (this.certo && this.tempo > 0) this.ate(Math.floor(this.tempo) + 1);
    const f = Math.exp(-dt / 90); for (const d of this.desvio) { d.x *= f; d.y *= f; } this.ler();
  }
  ler() {
    const w = this.visto, f = (this.fracao = Math.max(0, Math.min(1, (this.tempo ?? this.passoAgora()) - w.passo + 1)));
    for (const [i, j] of w.j.entries()) { const a = this.antes?.[i] ?? j, d = this.desvio[i], p = this.pos[i], g = Math.abs(j.x - a.x) + Math.abs(j.y - a.y) > 200 ? 1 : f; p.x = a.x + (j.x - a.x) * g + d.x; p.y = a.y + (j.y - a.y) * g + d.y; }
  }
}
