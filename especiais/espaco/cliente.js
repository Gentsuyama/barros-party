// O lado do aparelho, sem tela: `certo` é o céu até onde a sala confirmou; `visto` é uma cópia adiantada até AGORA, com o que eu apertei e ainda está no caminho.
// Por isso a minha nave obedece na hora mesmo com a rede lenta. Tiro que acerta só vale quando vem no `certo`. A ideia é a do Bicho Cresce (evolui/cliente.js).
import { FACIL, MEIO, PASSO } from "./conta.js?v=4ee0696329";
import { andar, clonar, criar, daFoto, resumo } from "./motor.js?v=4ee0696329";

const V = Math.PI * 2, volta = (d) => d - V * Math.round(d / V), onde = (j) => ({ x: j.x, y: j.y, z: j.z, a: j.a, b: j.b, vivo: j.vivo }), LONGE = 6;
export class Cliente {
  /** agora(): o relógio da sala. enviar(tipo, v). aoCerto(e, w) e aoVisto(e, w): o que aconteceu. */
  constructor({ cfg, eu, t0, agora, enviar, aoCerto = () => {}, aoVisto = () => {}, clique = () => performance.now() }) {
    Object.assign(this, { cfg, eu, t0, agora, enviar, aoCerto, aoVisto, clique }); this.certo = null; this.visto = criar(cfg); this.entradas = new Map(); this.minhas = []; this.seq = null; this.pediu = -1e9; this.recebeu = 0; this.vistoAte = 0; this.antes = null; this.tempo = null; this.c = MEIO; this.ultimoMeu = 0; this.corrige = 0; this.diferentes = 0;
    this.pos = this.visto.j.map(onde); this.desvio = this.pos.map(() => ({ x: 0, y: 0, z: 0, a: 0, b: 0 }));
  }
  passoAgora() { return (this.agora() - this.t0) / PASSO; }
  pedir() { const t = this.clique(); if (t - this.pediu < 700) return; this.pediu = t; this.enviar("vivo"); }
  guardar(p, i, c) { if (!this.entradas.has(p)) this.entradas.set(p, []); this.entradas.get(p).push([i, c]); if (i === this.eu) { const q = this.minhas.findIndex((m) => m.c === c); if (q >= 0) this.minhas.splice(0, q + 1); } }
  chegou(m) {
    if (!m) return; this.recebeu = this.clique();
    if (m.f) { this.certo = daFoto(this.cfg, m.f); this.entradas = new Map(); for (let i = 0; i < m.e.length; i += 3) this.guardar(m.e[i], m.e[i + 1], m.e[i + 2]); }
    else {
      if (!this.certo) return this.pedir(); if (this.seq !== null && m.s !== this.seq + 1) { this.seq = null; this.certo = null; return this.pedir(); } // faltou um pedaço, ou a sala voltou de uma cópia
      for (let i = 0; i < (m.e?.length ?? 0); i += 3) this.guardar(m.p + m.e[i], m.e[i + 1], m.e[i + 2]);
    }
    this.seq = m.s; if (m.t) this.t0 = m.t; const w = this.certo; while (w.passo < m.p && !w.fim) { const p = w.passo + 1; andar(w, this.entradas.get(p)); this.entradas.delete(p); if (!m.f) for (const e of w.ev) this.aoCerto(e, w); }
    if (m.h !== undefined && m.h !== resumo(w)) { this.diferentes++; console.warn("naves de papel: o céu daqui ficou diferente do da sala; pedindo outro"); this.certo = null; this.pediu = -1e9; return this.pedir(); }
    // Voltei (recarreguei, ou um robô jogou por mim): o que ficou apertado na sala não é mais o que o dedo está fazendo.
    if (m.f && this.eu >= 0 && w.j[this.eu].c !== this.c && !this.minhas.length) { const c = this.c; this.c = -1; this.apertar(c); }
    this.refazer();
  }
  /** Já dá para mandar outra mudança? Uma a cada dois passos basta: o dedo mexe mais depressa que a rede. */
  livre() { return Math.floor(this.tempo ?? this.passoAgora()) + 1 >= this.ultimoMeu + 2; }
  /** O que eu apertei mudou. Cada mudança ganha um passo só dela, como na sala. */
  apertar(c) { if (this.eu < 0 || (c === this.c && c < FACIL)) return; if (c < FACIL) this.c = c; const p = Math.max(1, Math.floor(this.tempo ?? this.passoAgora()) + 1, this.ultimoMeu + 1); this.ultimoMeu = p; this.minhas.push({ p, c }); this.enviar("b", [p, c]); if (this.certo) this.refazer(); }
  /** Refaz o adiantado a partir do confirmado. O que mudou de lugar escorrega em vez de pular. */
  refazer() {
    const era = this.pos.map((p) => ({ ...p })), w = this.certo; this.minhas = this.minhas.filter((m) => m.p > w.passo - 30); this.visto = clonar(w); this.antes = null; this.ate(Math.floor(this.tempo ?? this.passoAgora()) + 1);
    for (const d of this.desvio) d.x = d.y = d.z = d.a = d.b = 0; this.ler();
    for (const [i, p] of this.pos.entries()) { const e = era[i], dx = e.x - p.x, dy = e.y - p.y, dz = e.z - p.z, q = Math.sqrt(dx * dx + dy * dy + dz * dz); if (q < LONGE && e.vivo === p.vivo) { Object.assign(this.desvio[i], { x: dx, y: dy, z: dz, a: volta(e.a - p.a), b: e.b - p.b }); if (i === this.eu) this.corrige = Math.max(this.corrige, q); } } this.ler();
  }
  ate(passo) {
    const { certo: c, visto: w } = this; if (!c) return; passo = Math.min(passo, c.passo + 36); // sem notícia da sala há muito tempo: espera
    while (w.passo < passo && !w.fim) {
      const p = w.passo + 1; let vs = this.entradas.get(p); for (const m of this.minhas) if (Math.max(m.p, c.passo + 1) === p) vs = [...(vs ?? []), [this.eu, m.c]];
      if (p === passo) this.antes = w.j.map(onde); andar(w, vs); if (p > this.vistoAte) { this.vistoAte = p; for (const e of w.ev) this.aoVisto(e, w); }
    }
  }
  /** A cada quadro. dt em ms. */
  quadro(dt) {
    const alvo = this.passoAgora(); // o relógio da sala chega aos pouquinhos: corrige sem soluço
    if (this.tempo === null || Math.abs(alvo - this.tempo) > 15) this.tempo = alvo; else { this.tempo += dt / PASSO; this.tempo += (alvo - this.tempo) * Math.min(1, dt / 400); }
    if (!this.certo || this.clique() - this.recebeu > 1500) this.pedir(); if (this.certo && this.tempo > 0) this.ate(Math.floor(this.tempo) + 1);
    const f = Math.exp(-dt / 110); for (const d of this.desvio) { d.x *= f; d.y *= f; d.z *= f; d.a *= f; d.b *= f; } this.ler();
  }
  ler() {
    const w = this.visto, f = (this.fracao = Math.max(0, Math.min(1, (this.tempo ?? this.passoAgora()) - w.passo + 1)));
    for (const [i, j] of w.j.entries()) { const a = this.antes?.[i] ?? j, d = this.desvio[i], p = this.pos[i], g = Math.abs(j.x - a.x) + Math.abs(j.z - a.z) > 5 ? 1 : f; p.x = a.x + (j.x - a.x) * g + d.x; p.y = a.y + (j.y - a.y) * g + d.y; p.z = a.z + (j.z - a.z) * g + d.z; p.a = a.a + volta(j.a - a.a) * g + d.a; p.b = a.b + (j.b - a.b) * g + d.b; p.vivo = j.vivo; }
  }
}
