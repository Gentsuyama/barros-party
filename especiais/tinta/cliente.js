// O lado do aparelho, sem tela e sem 3D (dá para testar fora do navegador). `certo` é a partida até onde a sala confirmou. `visto` é uma cópia adiantada
// até AGORA, com os meus comandos que ainda estão no caminho: por isso o boneco e a tinta obedecem na hora. Quem vira poça só vira no `certo`.
import { adiantar, andar, daFoto, escreve, le, resumo, TQ } from "./motor.js?v=76cacd76d3";

export class Cliente {
  /** ler(j, passo): o comando deste aparelho para o passo (número empacotado). aoEvento(ev, meu): o que aconteceu; `meu` = adiantado, só o que é meu. */
  constructor({ cfg, eu, enviar, pedir, ler, aoEvento }) {
    Object.assign(this, { cfg, eu, enviar, pedir, ler, aoEvento }); this.certo = null; this.visto = null; this.cmds = new Map(); this.minhas = []; this.seq = null; this.ultimo = 0; this.tempo = null; this.lidoAte = 0; this.meuUlt = -1; this.feitoAte = 0; this.corrige = 0; this.diferente = 0; this.conferidos = 0; this.vis = null; this.sujas = []; this.pintou = 0; this.dj = []; this.dm = new Map(); this.novo = false; this.pi = [];
  }
  guardar(p, i, que, n) { if (!this.cmds.has(p)) this.cmds.set(p, []); this.cmds.get(p).push(i, que, n); if (i === this.eu && que === 0) { const k = this.minhas.findIndex((m) => m.n === n); if (k >= 0) this.minhas.splice(0, k + 1); } }
  recebe(m) {
    if (m.f) {
      const v = daFoto(this.cfg, m.f), t = m.e; this.cmds = new Map(); for (let k = 0; k < t.length; k += 7) { const p = v.passo + ((((le(t, k, 2) - v.passo) % 8100) + 8100) % 8100), q = le(t, k + 2, 1); this.guardar(p, q >> 2, q & 3, le(t, k + 3, 4)); }
      this.certo = v; v.mud = []; this.novo = true; this.visto = null; this.lidoAte = Math.max(this.lidoAte, m.p);
    } else {
      if (!this.certo) return this.pedir(); if (this.seq !== null && m.s !== this.seq + 1) { if (m.s <= this.seq && m.p <= this.ultimo && m.p > this.ultimo - 40) return; this.seq = null; this.certo = null; return this.pedir(); } // faltou um pedaço, ou a sala voltou de uma cópia
      const t = m.e ?? ""; for (let k = 0; k < t.length;) { const p = this.base + le(t, k, 1), q = le(t, k + 1, 1), que = q & 3; this.guardar(p, q >> 2, que, que ? le(t, k + 2, 1) : le(t, k + 2, 4)); k += que ? 3 : 6; }
    }
    this.seq = m.s; this.ultimo = m.p; this.base = m.u ?? m.p; const v = this.certo;
    while (v.passo < m.p) { const p = v.passo + 1; andar(v, this.cmds.get(p)); this.cmds.delete(p); if (!m.f) for (const e of v.ev) this.aoEvento(e, false); }
    if (m.h !== undefined && m.h !== resumo(v)) { this.diferente++; console.warn("tinta: o mapa daqui ficou diferente do da sala; pedindo outro"); this.certo = null; this.seq = null; return this.pedir(true); }
    if (m.h !== undefined) this.conferidos++; this.refazer();
  }
  /** O relógio da sala chega aos pouquinhos: corrige sem soluço. `alvo` em passos, com fração. */
  relogio(alvo, dt) { if (this.tempo === null || Math.abs(alvo - this.tempo) > 12) this.tempo = alvo; else { this.tempo += dt / TQ; this.tempo += (alvo - this.tempo) * Math.min(1, dt / 500); } }
  refazer() {
    const v = this.certo; if (!v) return; const era = this.visto, onde = era ? { j: era.j.map((_, i) => this.lugar(i)), m: new Map(era.m.map((m) => [m.n, this.meio(m)])) } : null;
    if (this.novo || !this.vis) { this.vis = v.g.slice(); this.sujas = null; this.novo = false; v.mud = []; if (era) for (const c of era.ol) era.ov[c] = 0; } // null = tudo
    else { if (era) for (const c of era.ol) this.tinge(c, v.g[c]); for (const c of v.mud) this.tinge(c, v.g[c]); v.mud.length = 0; }
    this.minhas = this.minhas.filter((m) => m.p > v.passo - 24); this.visto = adiantar(v, era ?? undefined); if (era && this.visto.ov.length !== v.g.length) this.visto.ov = new Uint8Array(v.g.length); this.pintou = 0;
    this.ate(Math.floor(this.tempo ?? v.passo) + 1); if (!onde) { this.dj = v.j.map(() => [0, 0, 0]); this.dm.clear(); return; }
    this.dj = this.visto.j.map((j, i) => { const a = onde.j[i], b = this.meio(j), d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], l = Math.abs(d[0]) + Math.abs(d[2]) + Math.abs(d[1]); if (i === this.eu) this.corrige = Math.max(this.corrige * 0.98, l); return l > 4 || !j.vi ? [0, 0, 0] : d; });
    for (const m of this.visto.m) { const a = onde.m.get(m.n); if (!a) continue; const b = this.meio(m); this.dm.set(m.n, [a[0] - b[0], a[1] - b[1], a[2] - b[2]]); }
  }
  tinge(c, cor) { if (this.vis[c] === cor) return; this.vis[c] = cor; if (this.sujas) this.sujas.push(c); }
  /** Adianta a cópia até este passo, lendo os dedos nos passos novos. */
  ate(passo) {
    const v = this.visto, c = this.certo; if (!v) return; passo = Math.min(passo, c.passo + 34); // sem notícia da sala há muito tempo: espera
    while (v.passo < passo) {
      const p = v.passo + 1, cs = [...(this.cmds.get(p) ?? [])];
      if (this.eu >= 0) { if (p > this.lidoAte && this.ler) { this.lidoAte = p; const n = this.ler(v.j[this.eu], p); if (n !== null && n !== this.meuUlt) { this.meuUlt = n; this.minhas.push({ p, n }); this.enviar(escreve(p, 3) + escreve(n, 4)); } } for (const m of this.minhas) if (Math.max(m.p, c.passo + 1) === p) cs.push(this.eu, 0, m.n); }
      v.pi = p > this.feitoAte ? this.pi : null; andar(v, cs); if (p > this.feitoAte) { this.feitoAte = p; for (const e of v.ev) this.aoEvento(e, true); }
    }
    for (let k = this.pintou; k < v.ol.length; k++) this.tinge(v.ol[k], v.ov[v.ol[k]]); this.pintou = v.ol.length;
  }
  passar(dt) { if (!this.visto) return; if (this.tempo > 0) this.ate(Math.floor(this.tempo) + 1); const f = Math.exp(-dt / 85), g = Math.exp(-dt / 130); this.dj.forEach((d, i) => { const k = i === this.eu ? f : g; d[0] *= k; d[1] *= k; d[2] *= k; }); for (const d of this.dm.values()) { d[0] *= g; d[1] *= g; d[2] *= g; } }
  fracao() { return this.visto ? Math.max(0, Math.min(1, (this.tempo ?? 0) - this.visto.passo + 1)) : 0; }
  meio(o) { const f = this.fracao(); return o.ox === undefined ? [o.x, o.y, o.z] : [o.ox + (o.x - o.ox) * f, o.oy + (o.y - o.oy) * f, o.oz + (o.z - o.oz) * f]; }
  /** Onde o boneco i aparece agora. */
  lugar(i) { const p = this.meio(this.visto.j[i]), d = this.dj[i]; return d ? [p[0] + d[0], p[1] + d[1], p[2] + d[2]] : p; }
  lugarDe(m) { const p = this.meio(m), d = this.dm.get(m.n); return d ? [p[0] + d[0], p[1] + d[1], p[2] + d[2]] : p; }
}
