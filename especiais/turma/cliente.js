// O lado do aparelho, sem tela: `certo` é a cidade até onde a sala confirmou; `visto` é uma cópia adiantada até AGORA, com o meu dedo que ainda está no caminho.
// Por isso a turma obedece na hora mesmo com a rede lenta. Quem grudou, quem entrou e os pontos só valem quando vêm no `certo`. A ideia é a do Último de Pé (ultimo/cliente.js).
import { PASSO } from "./conta.js?v=54c78d4f9d";
import { andar, clonar, criar, daFoto, resumo } from "./motor.js?v=54c78d4f9d";

export class Cliente {
  constructor({ cfg, serie, eu, t0, agora, enviar, aoCerto = () => {}, aoVisto = () => {}, clique = () => performance.now() }) {
    Object.assign(this, { cfg, serie, eu, t0, agora, enviar, aoCerto, aoVisto, clique, certo: null, visto: criar(cfg), entradas: new Map(), minhas: [], seq: null, pediu: -1e9, recebeu: 0, vistoAte: 0, antes: null, tempo: null, c: 0, ultimoMeu: 0, corrige: 0, diferentes: 0, fracao: 1, paraEm: cfg.semFim ? Infinity : cfg.dura - 6 });
    this.pos = new Map(); this.guia = this.visto.j.map((j) => ({ x: j.x, y: j.y })); this.desvio = new Map(); this.desvioG = this.guia.map(() => [0, 0]); this.ler();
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
    if (m.h !== undefined && m.h !== resumo(w)) { this.diferentes++; console.warn("turma: a cidade daqui ficou diferente da da sala; pedindo outra"); this.certo = null; this.pediu = -1e9; return this.pedir(); }
    if (m.f || m.e || this.visto.passo < w.passo) this.refazer();
  }
  /** Chamado a cada quadro com o que o dedo faz agora. Cada passo leva uma mudança só. Perto do fim nada mais é mandado: chegaria com o jogo acabado. */
  apertar(c) { if (c === this.c || this.eu < 0) return; const p = Math.max(1, Math.floor(this.tempo ?? this.passoAgora()) + 1); if (p <= this.ultimoMeu || p > this.paraEm || this.visto.fim) return; this.c = c; this.ultimoMeu = p; this.minhas.push({ p, c }); this.enviar("d", [p, c]); if (this.certo) this.refazer(); }
  /** Uma coisa que acontece uma vez: quem saiu do mata-mata joga um bônus. */
  evento(c) { const p = Math.max(1, Math.floor(this.tempo ?? this.passoAgora()) + 1, this.ultimoMeu + 1); if (p > this.paraEm || this.visto.fim) return; this.ultimoMeu = p; this.minhas.push({ p, c }); this.enviar("d", [p, c]); if (this.certo) this.refazer(); }
  /** Refaz o adiantado a partir do confirmado. O que mudou de lugar escorrega em vez de pular. */
  refazer() {
    const era = this.pos, guia = this.guia.map((g) => [g.x, g.y]), w = this.certo; this.minhas = this.minhas.filter((m) => m.p > w.passo - 24); this.visto = clonar(w); this.antes = null; this.ate(Math.floor(this.tempo ?? this.passoAgora()) + 1);
    this.desvio.clear(); for (const d of this.desvioG) d[0] = d[1] = 0; this.ler();
    for (const [id, p] of this.pos) { const a = era.get(id); if (!a) continue; const dx = a.x - p.x, dy = a.y - p.y, q = Math.sqrt(dx * dx + dy * dy); if (q > 0.5 && q < 160) this.desvio.set(id, [dx, dy]); }
    for (const [i, g] of this.guia.entries()) { const dx = guia[i][0] - g.x, dy = guia[i][1] - g.y, q = Math.sqrt(dx * dx + dy * dy); if (q < 160) { this.desvioG[i][0] = dx; this.desvioG[i][1] = dy; if (i === this.eu) this.corrige = Math.max(this.corrige, q); } } this.ler();
  }
  ate(passo) {
    const { certo: c, visto: w } = this; passo = Math.min(passo, c.passo + 26); // sem notícia da sala há muito tempo: espera
    while (w.passo < passo && !w.fim) {
      const p = w.passo + 1; let vs = this.entradas.get(p); for (const m of this.minhas) if (Math.max(m.p, c.passo + 1) === p) vs = [...(vs ?? []), [this.eu, m.c]];
      if (p === passo) { this.antes = { u: new Map(w.u.map((u) => [u.id, [u.x, u.y]])), j: w.j.map((j) => [j.x, j.y]) }; for (const b of w.b) { b.ax = b.x; b.ay = b.y; } } andar(w, vs); if (p > this.vistoAte) { this.vistoAte = p; for (const e of w.ev) this.aoVisto(e, w); }
    }
  }
  quadro(dt) {
    const alvo = this.passoAgora(); // o relógio da sala chega aos pouquinhos: corrige sem soluço
    if (this.tempo === null || Math.abs(alvo - this.tempo) > 10) this.tempo = alvo; else { this.tempo += dt / PASSO; this.tempo += (alvo - this.tempo) * Math.min(1, dt / 400); }
    if (!this.certo || this.clique() - this.recebeu > 1500) this.pedir(); if (this.certo && this.tempo > 0) this.ate(Math.floor(this.tempo) + 1);
    const f = Math.exp(-dt / 90); for (const d of this.desvioG) { d[0] *= f; d[1] *= f; } for (const [id, d] of this.desvio) { d[0] *= f; d[1] *= f; if (d[0] * d[0] + d[1] * d[1] < 0.2) this.desvio.delete(id); } this.ler();
  }
  /** Onde cada um aparece neste quadro: entre o passo de antes e o de agora. */
  ler() {
    const w = this.visto, f = (this.fracao = Math.max(0, Math.min(1, (this.tempo ?? this.passoAgora()) - w.passo + 1))), novo = new Map();
    for (const u of w.u) { const a = this.antes?.u.get(u.id), d = this.desvio.get(u.id); let x = u.x, y = u.y; if (a && Math.abs(x - a[0]) + Math.abs(y - a[1]) < 200) { x = a[0] + (x - a[0]) * f; y = a[1] + (y - a[1]) * f; } novo.set(u.id, { x: x + (d ? d[0] : 0), y: y + (d ? d[1] : 0) }); }
    this.pos = novo; for (const [i, j] of w.j.entries()) { const a = this.antes?.j[i], d = this.desvioG[i], g = this.guia[i], perto = a && Math.abs(j.x - a[0]) + Math.abs(j.y - a[1]) < 200; g.x = (perto ? a[0] + (j.x - a[0]) * f : j.x) + d[0]; g.y = (perto ? a[1] + (j.y - a[1]) * f : j.y) + d[1]; }
  }
}
