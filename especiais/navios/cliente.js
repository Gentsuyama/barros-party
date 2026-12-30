// O lado do aparelho, sem tela: `certo` é o mar até onde a sala confirmou; `visto` é uma cópia adiantada até AGORA, com o que eu apertei e ainda está no caminho.
// Por isso o navio obedece na hora mesmo com a rede lenta. Naufrágio e tesouro só valem quando vêm no `certo`. (O jeito é o do Último de Pé.)
import { MELHORA, PASSO } from "./conta.js?v=33adc944dd";
import { andar, clonar, criar, daFoto, resumo } from "./motor.js?v=33adc944dd";

const lugar = (j) => ({ x: j.x, z: j.z, hx: j.hx, hz: j.hz });
export class Cliente {
  /** agora(): o relógio da sala. enviar(tipo, v). aoCerto(e, w) e aoVisto(e, w): o que aconteceu. */
  constructor({ cfg, eu, t0, agora, enviar, aoCerto = () => {}, aoVisto = () => {}, clique = () => performance.now() }) {
    Object.assign(this, { cfg, eu, t0, agora, enviar, aoCerto, aoVisto, clique }); this.certo = null; this.visto = criar(cfg); this.entradas = new Map(); this.minhas = []; this.seq = null; this.pediu = -1e9; this.recebeu = 0; this.vistoAte = 0; this.antes = null; this.tempo = null; this.c = 0; this.ultimoMeu = 0; this.corrige = 0; this.diferentes = 0; this.fracao = 1;
    this.pos = this.visto.j.map(lugar); this.desvio = this.pos.map(() => ({ x: 0, z: 0 }));
  }
  passoAgora() { return (this.agora() - this.t0) / PASSO; }
  pedir() { const t = this.clique(); if (t - this.pediu < 700) return; this.pediu = t; this.enviar("vivo"); }
  guardar(p, i, c) { if (!this.entradas.has(p)) this.entradas.set(p, []); this.entradas.get(p).push([i, c]); if (i === this.eu) { const q = this.minhas.findIndex((m) => m.c === c); if (q >= 0) this.minhas.splice(0, q + 1); } }
  chegou(m) {
    if (m.k !== this.cfg.semente) return; this.recebeu = this.clique(); if (m.t && m.t !== this.t0) { this.t0 = m.t; this.tempo = null; }
    if (m.f) { this.certo = daFoto(this.cfg, m.f); this.entradas = new Map(); this.vistoAte = 0; for (let i = 0; i < m.e.length; i += 3) this.guardar(m.e[i], m.e[i + 1], m.e[i + 2]); }
    else {
      if (!this.certo) return this.pedir(); if (this.seq !== null && m.s !== this.seq + 1) { this.seq = null; this.certo = null; return this.pedir(); } // faltou um pedaço, ou a sala voltou de uma cópia
      for (let i = 0; i < (m.e?.length ?? 0); i += 3) this.guardar(m.p + m.e[i], m.e[i + 1], m.e[i + 2]);
    }
    this.seq = m.s; const w = this.certo; while (w.passo < m.p && !w.fim) { const p = w.passo + 1; andar(w, this.entradas.get(p)); this.entradas.delete(p); if (!m.f) for (const e of w.ev) this.aoCerto(e, w); }
    if (m.h !== undefined && m.h !== resumo(w)) { this.diferentes++; console.warn("navios: o mar daqui ficou diferente do da sala; pedindo outro"); this.certo = null; this.pediu = -1e9; return this.pedir(); }
    this.refazer();
  }
  /** O que está apertado mudou aqui. Cada mudança ganha um passo só dela, como na sala. Escolha de melhoria e Fácil vão uma vez só. */
  apertar(c) { if (this.eu < 0 || (c < MELHORA && c === this.c)) return; if (c < MELHORA) this.c = c; const p = Math.max(1, Math.floor(this.tempo ?? this.passoAgora()) + 1, this.ultimoMeu + 1); this.ultimoMeu = p; this.minhas.push({ p, c }); this.enviar("b", [this.cfg.semente, p, c]); if (this.certo) this.refazer(); }
  /** Refaz o adiantado a partir do confirmado. O que mudou de lugar escorrega em vez de pular. */
  refazer() {
    const era = this.pos.map((p) => ({ x: p.x, z: p.z })), w = this.certo; this.minhas = this.minhas.filter((m) => m.p > w.passo - 30); this.visto = clonar(w); this.antes = null; this.ate(Math.floor(this.tempo ?? this.passoAgora()) + 1);
    for (const d of this.desvio) d.x = d.z = 0; this.ler();
    for (const [i, p] of this.pos.entries()) { const dx = era[i].x - p.x, dz = era[i].z - p.z, q = Math.sqrt(dx * dx + dz * dz); if (q < 4) { this.desvio[i].x = dx; this.desvio[i].z = dz; if (i === this.eu) this.corrige = Math.max(this.corrige, q); } } this.ler();
  }
  ate(passo) {
    const { certo: c, visto: w } = this; passo = Math.min(passo, c.passo + 36); // sem notícia da sala há muito tempo: espera
    while (w.passo < passo && !w.fim) {
      const p = w.passo + 1; let vs = this.entradas.get(p); for (const m of this.minhas) if (Math.max(m.p, c.passo + 1) === p) vs = [...(vs ?? []), [this.eu, m.c]];
      if (p === passo) this.antes = w.j.map(lugar); andar(w, vs); if (p > this.vistoAte) { this.vistoAte = p; for (const e of w.ev) this.aoVisto(e, w); }
    }
  }
  /** A cada quadro. dt em ms. */
  quadro(dt) {
    const alvo = this.passoAgora(); // o relógio da sala chega aos pouquinhos: corrige sem soluço
    if (this.tempo === null || Math.abs(alvo - this.tempo) > 15) this.tempo = alvo; else { this.tempo += dt / PASSO; this.tempo += (alvo - this.tempo) * Math.min(1, dt / 400); }
    if (!this.certo || this.clique() - this.recebeu > 1500) this.pedir(); if (this.certo && this.tempo > 0) this.ate(Math.floor(this.tempo) + 1);
    const f = Math.exp(-dt / 110); for (const d of this.desvio) { d.x *= f; d.z *= f; } this.ler();
  }
  ler() {
    const w = this.visto, f = (this.fracao = Math.max(0, Math.min(1, (this.tempo ?? this.passoAgora()) - w.passo + 1)));
    for (const [i, j] of w.j.entries()) { const a = this.antes?.[i] ?? j, d = this.desvio[i], p = this.pos[i], g = Math.abs(j.x - a.x) + Math.abs(j.z - a.z) > 3 ? 1 : f; p.x = a.x + (j.x - a.x) * g + d.x; p.z = a.z + (j.z - a.z) * g + d.z; const hx = a.hx + (j.hx - a.hx) * g, hz = a.hz + (j.hz - a.hz) * g, l = Math.hypot(hx, hz) || 1; p.hx = hx / l; p.hz = hz / l; }
  }
}
