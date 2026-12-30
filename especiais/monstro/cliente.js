// O lado do aparelho, sem tela: `certo` é a cidade até onde a sala confirmou; `visto` é uma cópia adiantada até AGORA, com os meus botões que ainda estão no caminho.
// Por isso o monstrão obedece na hora mesmo com a rede lenta. Ponto, tombo e tamanho só valem quando vêm no `certo`. A ideia é a do Último de Pé (ultimo/cliente.js).
import { andar, clonar, criar, daFoto, JOGA, PASSO, resumo, SOPRO } from "./motor.js?v=33adc944dd";

export class Cliente {
  /** agora(): o relógio da sala. enviar(tipo, v). aoCerto(e, w) e aoVisto(e, w): o que aconteceu. */
  constructor({ cfg, r, eu, t0, agora, enviar, aoCerto = () => {}, aoVisto = () => {}, clique = () => performance.now() }) {
    Object.assign(this, { cfg, r, eu, t0, agora, enviar, aoCerto, aoVisto, clique, certo: null, visto: criar(cfg), entradas: new Map(), minhas: [], seq: null, pediu: -1e9, recebeu: 0, vistoAte: 0, antes: null, tempo: null, c: 0, dir: 0, sopro: false, ultimoMeu: 0, corrige: 0, diferentes: 0 });
    this.pos = this.visto.j.map((j) => ({ x: j.x, z: j.z })); this.desvio = this.pos.map(() => ({ x: 0, z: 0 }));
  }
  passoAgora() { return (this.agora() - this.t0) / PASSO; }
  pedir() { const t = this.clique(); if (t - this.pediu < 700) return; this.pediu = t; this.enviar("vivo"); }
  guardar(p, i, c) { if (!this.entradas.has(p)) this.entradas.set(p, []); this.entradas.get(p).push([i, c]); if (i === this.eu) { const q = this.minhas.findIndex((m) => m.c === c); if (q >= 0) this.minhas.splice(0, q + 1); } }
  chegou(m) {
    if (m.r !== this.r) return; this.recebeu = this.clique();
    if (m.f) { this.certo = daFoto(this.cfg, m.f); this.entradas = new Map(); for (let i = 0; i < m.e.length; i += 3) this.guardar(m.e[i], m.e[i + 1], m.e[i + 2]); }
    else {
      if (!this.certo) return this.pedir(); if (this.seq !== null && m.s !== this.seq + 1) { this.seq = null; this.certo = null; this.pediu = -1e9; return this.pedir(); } // faltou um pedaço, ou a sala voltou de uma cópia
      for (let i = 0; i < (m.e?.length ?? 0); i += 3) this.guardar(m.p + m.e[i], m.e[i + 1], m.e[i + 2]);
    }
    this.seq = m.s; const w = this.certo; while (w.passo < m.p) { const p = w.passo + 1; andar(w, this.entradas.get(p)); this.entradas.delete(p); if (!m.f) for (const e of w.ev) this.aoCerto(e, w); }
    if (m.h !== undefined && m.h !== resumo(w)) { this.diferentes++; console.warn("monstro: a cidade daqui ficou diferente da da sala; pedindo outra"); this.certo = null; this.pediu = -1e9; return this.pedir(); }
    this.refazer();
  }
  /** Para onde o dedo aponta agora. Vai para a sala no máximo uma vez por passo. */
  virar(dir) { this.dir = dir; this.escoa(); }
  soprar() { this.sopro = true; this.escoa(); }
  /** Quem saiu do mata-mata levanta o prédio caído `o`. */
  jogar(o) { const p = Math.max(1, this.ultimoMeu + 1, Math.floor(this.tempo ?? this.passoAgora()) + 1); this.ultimoMeu = p; this.enviar("b", [this.r, p, JOGA + o]); }
  escoa() {
    const c = this.dir | (this.sopro ? SOPRO : 0), p = Math.max(1, Math.floor(this.tempo ?? this.passoAgora()) + 1); if (c === this.c || this.eu < 0 || p <= this.ultimoMeu) return;
    this.c = c; this.sopro = false; this.ultimoMeu = p; this.minhas.push({ p, c }); this.enviar("b", [this.r, p, c]); if (this.certo) this.refazer();
  }
  /** Refaz o adiantado a partir do confirmado. O que mudou de lugar escorrega em vez de pular. */
  refazer() {
    const era = this.pos.map((p) => ({ ...p })), w = this.certo; this.minhas = this.minhas.filter((m) => m.p > w.passo - 20); this.visto = clonar(w); this.antes = null; this.ate(Math.floor(this.tempo ?? this.passoAgora()) + 1);
    for (const d of this.desvio) d.x = d.z = 0; this.ler();
    for (const [i, p] of this.pos.entries()) { const dx = era[i].x - p.x, dz = era[i].z - p.z, q = Math.sqrt(dx * dx + dz * dz); if (q < 5) Object.assign(this.desvio[i], { x: dx, z: dz }); if (i === this.eu && q < 5) this.corrige = Math.max(this.corrige, q); } this.ler();
  }
  ate(passo) {
    const { certo: c, visto: w } = this; passo = Math.min(passo, c.passo + 24); // sem notícia da sala há muito tempo: espera
    while (w.passo < passo && !w.fim) {
      const p = w.passo + 1; let vs = this.entradas.get(p); for (const m of this.minhas) if (Math.max(m.p, c.passo + 1) === p) vs = [...(vs ?? []), [this.eu, m.c]];
      if (p === passo) this.antes = w.j.map((j) => ({ x: j.x, z: j.z })); andar(w, vs); if (p > this.vistoAte) { this.vistoAte = p; for (const e of w.ev) this.aoVisto(e, w); }
    }
  }
  /** A cada quadro. dt em ms. */
  quadro(dt) {
    const alvo = this.passoAgora(); // o relógio da sala chega aos pouquinhos: corrige sem soluço
    if (this.tempo === null || Math.abs(alvo - this.tempo) > 10) this.tempo = alvo; else { this.tempo += dt / PASSO; this.tempo += (alvo - this.tempo) * Math.min(1, dt / 400); }
    if (!this.certo || this.clique() - this.recebeu > 1500) this.pedir(); if (this.certo && this.tempo > 0) this.ate(Math.floor(this.tempo) + 1); this.escoa();
    const f = Math.exp(-dt / 110); for (const d of this.desvio) { d.x *= f; d.z *= f; } this.ler();
  }
  ler() {
    const w = this.visto, f = (this.fracao = Math.max(0, Math.min(1, (this.tempo ?? this.passoAgora()) - w.passo + 1)));
    for (const [i, j] of w.j.entries()) { const a = this.antes?.[i] ?? j, d = this.desvio[i], p = this.pos[i], g = Math.abs(j.x - a.x) + Math.abs(j.z - a.z) > 4 ? 1 : f; p.x = a.x + (j.x - a.x) * g + d.x; p.z = a.z + (j.z - a.z) * g + d.z; }
  }
}
