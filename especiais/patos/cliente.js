// O lado do aparelho, sem tela: `certo` é o lago até onde a sala confirmou; `visto` é uma cópia adiantada até AGORA, com o meu dedo que ainda está no caminho.
// Por isso a pata obedece na hora mesmo com a rede lenta. A ideia é a do Último de Pé (ultimo/cliente.js), refeita para os patinhos.
import { PASSO } from "./conta.js?v=54c78d4f9d";
import { andar, clonar, criar, daFoto, resumo, VAGO } from "./motor.js?v=54c78d4f9d";

const todos = (w) => [...w.m, ...w.p, ...w.h];
export class Cliente {
  /** agora(): o relógio da sala. enviar(tipo, v). aoCerto(e, w) e aoVisto(e, w): o que aconteceu. */
  constructor({ cfg, eu, t0, agora, enviar, aoCerto = () => {}, aoVisto = () => {}, clique = () => performance.now() }) {
    Object.assign(this, { cfg, eu, t0, agora, enviar, aoCerto, aoVisto, clique }); this.certo = null; this.visto = criar(cfg); this.entradas = new Map(); this.minhas = []; this.seq = null; this.pediu = -1e9; this.recebeu = 0; this.vistoAte = 0; this.antes = null; this.tempo = null; this.c = 0; this.ultimoMeu = 0; this.corrige = 0; this.diferentes = 0; this.parado = false;
    this.pos = todos(this.visto).map((o) => ({ x: o.x, z: o.z })); this.desvio = this.pos.map(() => ({ x: 0, z: 0 }));
  }
  passoAgora() { return (this.agora() - this.t0) / PASSO; }
  pedir() { const t = this.clique(); if (t - this.pediu < 700) return; this.pediu = t; this.enviar("vivo"); }
  /** A partida acabou: mostra o lago como a sala deixou. */
  parar() { if (this.parado) return; this.parado = true; this.pediu = -1e9; this.pedir(); }
  guardar(p, i, c) { if (!this.entradas.has(p)) this.entradas.set(p, []); this.entradas.get(p).push([i, c]); if (i === this.eu) { const q = this.minhas.findIndex((m) => m.c === c); if (q >= 0) this.minhas.splice(0, q + 1); } }
  chegou(m) {
    this.recebeu = this.clique(); if (m.t) this.t0 = m.t;
    if (m.f) { this.certo = daFoto(this.cfg, m.f); this.entradas = new Map(); for (let i = 0; i < m.e.length; i += 3) this.guardar(m.e[i], m.e[i + 1], m.e[i + 2]); }
    else {
      if (!this.certo) return this.pedir(); if (this.seq !== null && m.s !== this.seq + 1) { this.seq = null; this.certo = null; return this.pedir(); } // faltou um pedaço, ou a sala voltou de uma cópia
      for (let i = 0; i < (m.e?.length ?? 0); i += 3) this.guardar(m.p + m.e[i], m.e[i + 1], m.e[i + 2]);
    }
    this.seq = m.s; const w = this.certo; while (w.passo < m.p && !w.fim) { const p = w.passo + 1; andar(w, this.entradas.get(p)); this.entradas.delete(p); if (!m.f) for (const e of w.ev) this.aoCerto(e, w); }
    if (m.h !== undefined && m.h !== resumo(w)) { this.diferentes++; console.warn("patos: o lago daqui ficou diferente do da sala; pedindo outro"); this.certo = null; this.pediu = -1e9; return this.pedir(); }
    this.refazer();
  }
  /** O dedo mudou aqui. Cada mudança ganha um passo só dela, como na sala. */
  apertar(c) { if (c === this.c || this.eu < 0 || this.parado) return; this.c = c; const p = Math.max(1, Math.floor(this.tempo ?? this.passoAgora()) + 1, this.ultimoMeu + 1); this.ultimoMeu = p; this.minhas.push({ p, c }); this.enviar("n", [p, c]); if (this.certo) this.refazer(); }
  /** Refaz o adiantado a partir do confirmado. O que mudou de lugar escorrega em vez de pular. */
  refazer() {
    const era = this.pos.map((p) => ({ ...p })), w = this.certo; this.minhas = this.minhas.filter((m) => m.p > w.passo - 30); this.visto = clonar(w); this.antes = null; if (!this.parado) this.ate(Math.floor(this.tempo ?? this.passoAgora()) + 1);
    for (const d of this.desvio) d.x = d.z = 0; this.ler();
    for (const [i, p] of this.pos.entries()) { const dx = era[i].x - p.x, dz = era[i].z - p.z, q = Math.sqrt(dx * dx + dz * dz); if (q < 2.5) { this.desvio[i].x = dx; this.desvio[i].z = dz; } if (i === this.eu && q < 2.5) this.corrige = Math.max(this.corrige, q); } this.ler();
  }
  ate(passo) {
    const { certo: c, visto: w } = this; passo = Math.min(passo, c.passo + 36); // sem notícia da sala há muito tempo: espera
    while (w.passo < passo && !w.fim) {
      const p = w.passo + 1; let vs = this.entradas.get(p); for (const m of this.minhas) if (Math.max(m.p, c.passo + 1) === p) vs = [...(vs ?? []), [this.eu, m.c]];
      if (p === passo) this.antes = todos(w).map((o) => ({ x: o.x, z: o.z, e: o.e })); andar(w, vs); if (p > this.vistoAte) { this.vistoAte = p; for (const e of w.ev) this.aoVisto(e, w); }
    }
  }
  /** A cada quadro. dt em ms. */
  quadro(dt) {
    const alvo = this.passoAgora(); // o relógio da sala chega aos pouquinhos: corrige sem soluço
    if (this.tempo === null || Math.abs(alvo - this.tempo) > 15) this.tempo = alvo; else { this.tempo += dt / PASSO; this.tempo += (alvo - this.tempo) * Math.min(1, dt / 400); }
    if (!this.certo || (!this.parado && this.clique() - this.recebeu > 1500)) this.pedir(); if (this.certo && this.tempo > 0 && !this.parado) this.ate(Math.floor(this.tempo) + 1);
    const f = Math.exp(-dt / 90); for (const d of this.desvio) { d.x *= f; d.z *= f; } this.ler();
  }
  ler() {
    const w = this.visto, f = this.parado ? 1 : Math.max(0, Math.min(1, (this.tempo ?? this.passoAgora()) - w.passo + 1)), l = todos(w);
    for (let i = 0; i < l.length; i++) { const o = l[i], a = this.antes?.[i] ?? o, d = this.desvio[i], p = this.pos[i], g = Math.abs(o.x - a.x) + Math.abs(o.z - a.z) > 2.5 || a.e === VAGO && i >= w.m.length ? 1 : f; p.x = a.x + (o.x - a.x) * g + d.x; p.z = a.z + (o.z - a.z) * g + d.z; }
  }
}
