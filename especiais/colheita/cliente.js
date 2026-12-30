// O lado do aparelho, sem tela: `certo` é a roça até onde a sala confirmou; `visto` é uma cópia adiantada até AGORA, com as minhas viradas que ainda estão no caminho.
// Por isso o trator obedece na hora mesmo com a rede lenta. Pontos e perdas só valem quando vêm no `certo`. O jeito é o do Último de Pé (ultimo/cliente.js).
import { andar, clonar, criar, daFoto, PASSO, resumo, U } from "./motor.js?v=02de06fb7f";

const VOLTA = Math.PI * 2, giro = (d) => Math.PI - (d * VOLTA) / 64; // de direção do motor para o ângulo do desenho (0 olha para a câmera)
export class Cliente {
  constructor({ cfg, eu, t0, agora, enviar, aoCerto = () => {}, aoVisto = () => {}, clique = () => performance.now() }) {
    Object.assign(this, { cfg, eu, t0, agora, enviar, aoCerto, aoVisto, clique }); this.certo = null; this.visto = criar(cfg); this.entradas = new Map(); this.minhas = []; this.seq = null; this.pediu = -1e9; this.recebeu = 0; this.vistoAte = 0; this.antes = null; this.tempo = null; this.c = 0; this.ultimoMeu = 0; this.corrige = 0; this.diferentes = 0;
    this.pos = this.visto.p.map((p) => ({ x: p.x / U, z: p.z / U, a: giro(p.d), n: 0, cx: [], cz: [] })); this.desvio = this.pos.map(() => ({ x: 0, z: 0 })); this.ler();
  }
  passoAgora() { return (this.agora() - this.t0) / PASSO; }
  pedir() { const t = this.clique(); if (t - this.pediu < 700) return; this.pediu = t; this.enviar("vivo"); }
  guardar(p, i, c) { if (!this.entradas.has(p)) this.entradas.set(p, []); this.entradas.get(p).push([i, c]); if (i === this.eu) { const q = this.minhas.findIndex((m) => m.c === c); if (q >= 0) this.minhas.splice(0, q + 1); } }
  chegou(m) {
    if (!m || m.p === undefined) return; this.recebeu = this.clique(); if (m.t !== undefined) this.t0 = m.t;
    if (m.f) { this.certo = daFoto(this.cfg, m.f); this.entradas = new Map(); for (let i = 0; i < m.e.length; i += 3) this.guardar(m.e[i], m.e[i + 1], m.e[i + 2]); }
    else {
      if (!this.certo) return this.pedir(); if (m.s <= this.seq) return; if (m.s !== this.seq + 1) { this.certo = null; return this.pedir(); } // faltou um pedaço, ou a sala voltou de uma cópia
      for (let i = 0; i < (m.e?.length ?? 0); i += 3) this.guardar(m.p + m.e[i], m.e[i + 1], m.e[i + 2]);
    }
    this.seq = m.s; const w = this.certo; while (w.passo < m.p && !w.fim) { const p = w.passo + 1; andar(w, this.entradas.get(p)); this.entradas.delete(p); if (!m.f) for (const e of w.ev) this.aoCerto(e, w); }
    if (m.h !== undefined && m.h !== resumo(w)) { this.diferentes++; console.warn("colheita: a roça daqui ficou diferente da da sala; pedindo outra"); this.certo = null; this.pediu = -1e9; return this.pedir(); }
    this.refazer();
  }
  /** O dedo virou. Cada mudança ganha um passo só dela, como na sala. */
  virar(c) { if (c === this.c || this.eu < 0) return; this.c = c; const p = Math.max(1, Math.floor(this.tempo ?? this.passoAgora()) + 1, this.ultimoMeu + 1); this.ultimoMeu = p; this.minhas.push({ p, c }); this.enviar("v", [p, c]); if (this.certo) this.refazer(); }
  /** Refaz o adiantado a partir do confirmado. O que mudou de lugar escorrega em vez de pular. */
  refazer() {
    const era = this.pos.map((p) => [p.x, p.z]), w = this.certo; this.minhas = this.minhas.filter((m) => m.p > w.passo - 30); this.visto = clonar(w); this.antes = null; this.ate(Math.floor(this.tempo ?? this.passoAgora()) + 1);
    for (const d of this.desvio) d.x = d.z = 0; this.ler();
    for (const [i, p] of this.pos.entries()) { const dx = era[i][0] - p.x, dz = era[i][1] - p.z, q = Math.hypot(dx, dz); if (q < 3) Object.assign(this.desvio[i], { x: dx, z: dz }); if (i === this.eu && q < 3) this.corrige = Math.max(this.corrige, q); } this.ler();
  }
  ate(passo) {
    const { certo: c, visto: w } = this; passo = Math.min(passo, c.passo + 26); // sem notícia da sala há muito tempo: espera
    while (w.passo < passo && !w.fim) {
      const p = w.passo + 1; let vs = this.entradas.get(p); for (const m of this.minhas) if (Math.max(m.p, c.passo + 1) === p) vs = [...(vs ?? []), [this.eu, m.c]];
      if (p === passo) this.antes = w.p.map((q) => ({ x: q.x, z: q.z, d: q.d, cx: q.cx.slice(), cz: q.cz.slice() })); andar(w, vs); if (p > this.vistoAte) { this.vistoAte = p; for (const e of w.ev) this.aoVisto(e, w); }
    }
  }
  /** A cada quadro. dt em ms. */
  quadro(dt) {
    const alvo = this.passoAgora(); if (this.tempo === null || Math.abs(alvo - this.tempo) > 10) this.tempo = alvo; else { this.tempo += dt / PASSO; this.tempo += (alvo - this.tempo) * Math.min(1, dt / 400); } // o relógio da sala chega aos pouquinhos: corrige sem soluço
    if (!this.certo || this.clique() - this.recebeu > 1500) this.pedir(); if (this.certo && this.tempo > 0) this.ate(Math.floor(this.tempo) + 1);
    const f = Math.exp(-dt / 85); for (const d of this.desvio) { d.x *= f; d.z *= f; } this.ler();
  }
  ler() {
    const w = this.visto, f = (this.fracao = Math.max(0, Math.min(1, (this.tempo ?? this.passoAgora()) - w.passo + 1)));
    for (const [i, j] of w.p.entries()) {
      const a = this.antes?.[i] ?? j, d = this.desvio[i], p = this.pos[i], g = Math.abs(j.x - a.x) + Math.abs(j.z - a.z) > 1500 ? 1 : f, dx = d.x, dz = d.z; p.x = (a.x + (j.x - a.x) * g) / U + dx; p.z = (a.z + (j.z - a.z) * g) / U + dz;
      let v = j.d - a.d; v -= Math.round(v / 64) * 64; p.a = giro(a.d + v * g); p.n = j.n; p.cx.length = p.cz.length = j.n;
      for (let k = 0; k < j.n; k++) { const x = a.cx[k] ?? j.cx[k], z = a.cz[k] ?? j.cz[k], h = Math.abs(j.cx[k] - x) + Math.abs(j.cz[k] - z) > 1500 ? 1 : g; p.cx[k] = (x + (j.cx[k] - x) * h) / U + dx; p.cz[k] = (z + (j.cz[k] - z) * h) / U + dz; }
    }
  }
}
