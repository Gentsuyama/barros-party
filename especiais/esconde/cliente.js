// O lado do aparelho, sem tela: guarda o que chegou, adianta o próprio boneco com a mesma conta da sala e mostra os outros um pouquinho no passado.
import { Terreno, cabe, camera, corpo, mover, PASSO, raio, rumo } from "./fisica.js?v=2917761bb5";
import { TAM } from "./coisas.js?v=2917761bb5";
import { erguer, LUGARES } from "./lugares.js?v=2917761bb5";
import { ALCANCE, COISA, corpoDe, empacota, ESCONDER, FANTASMA, OLHO, PROCURAR, Sorteia, VEL } from "./mundo.js?v=2917761bb5";
import { abrirEu, Recebe } from "./rede.js?v=2917761bb5";

const ATRASO = 130, volta = (a) => Math.atan2(Math.sin(a), Math.cos(a)), MIL = 4096, giro = (2 * Math.PI) / MIL;
export { LUGARES, Terreno, cabe, FANTASMA };
export class Cliente {
  constructor({ eu, enviar, aoTiro }) { this.R = new Recebe(); this.R.eu = eu; this.eu = eu; this.enviar = enviar; this.aoTiro = aoTiro; this.P = null; this.j = null; this.pend = []; this.saida = []; this.seq = 0; this.sobra = 0; this.antes = null; this.desvio = [0, 0, 0]; this.outros = new Map(); this.quieto = 0; this.em = 0; this.correcoes = 0; this.tiro = 0; }
  /** Devolve os avisos do recado, ou null se é preciso pedir tudo de novo. */
  chega(m, agora) {
    const era = this.R.w, nova = m.f; if (!this.R.chega(m)) return null; const { w } = this.R; this.em = agora; if (!w) return [];
    if (!this.P || this.P.n !== w.l || this.P.sm !== w.sm || era?.r !== w.r) { this.P = erguer(w.l, w.sm, Sorteia); this.P.sm = w.sm; this.outros.clear(); this.pend = []; this.j = null; this.trocou = true; }
    if (nova || m.g) { const l = m.g ?? this.R.g, ha = new Set(); for (const [i, x, z, y, yaw, pit, sem] of l) { ha.add(i); const q = this.outros.get(i) ?? []; const f = { t: agora, x: x / 100, z: z / 100, y: y / 100, yaw: (yaw * Math.PI) / 128, pit: pit / 40, sem }; const u = q.at(-1); if (u && Math.hypot(u.x - f.x, u.z - f.z) > 2.5) q.length = 0; else if (u && agora - u.t > 300) q.push({ ...u, t: agora - 100 }); q.push(f); if (q.length > 8) q.shift(); this.outros.set(i, q); } for (const i of this.outros.keys()) if (!ha.has(i)) this.outros.delete(i); }
    if (m.e) this.acertar(abrirEu(m.e)); return m.v ?? [];
  }
  /** O passo da sala agora, para as contagens. */
  tk(agora) { return this.R.t + Math.min(30, (agora - this.em) / PASSO); }
  resta(agora) { const w = this.R.w; return w?.ate ? Math.max(0, (w.ate - this.tk(agora)) / 20) : 0; }
  acertar(e) {
    const era = this.j; if (e.seq > this.seq) this.seq = e.seq; this.pend = this.pend.filter((c) => c.seq > e.seq); const j = { ...e }; for (const c of this.pend) this.simular(j, c, true);
    if (!era || era.p !== j.p || Math.hypot(era.x - j.x, era.z - j.z) > 2) { this.antes = { ...j }; this.desvio = [0, 0, 0]; } else { const d = [era.x - j.x, era.y - j.y, era.z - j.z]; if (Math.hypot(...d) > .002) { this.correcoes++; this.desvio = this.desvio.map((v, i) => v + d[i]); this.antes.x -= d[0]; this.antes.y -= d[1]; this.antes.z -= d[2]; } }
    j.semAte = this.R.t + j.sem; this.j = j;
  }
  soltas() { const r = []; for (const o of this.R.o.values()) r.push(corpo(o, ...TAM[o.t])); return r; }
  simular(j, c, calado) {
    const f = this.R.w.f; if (f > PROCURAR || (f === ESCONDER && j.p !== COISA) || j.p === FANTASMA) return; const preso = j.p === COISA ? j.tr : j.sem > 0;
    if (j.p === COISA && c.d && !preso) j.rot = Math.round(((c.yaw + Math.PI) * 32) / (2 * Math.PI)) % 32; const [r, h] = corpoDe(j); mover(this.P.T, this.soltas(), j, preso ? { d: 0, pula: false, yaw: c.yaw } : c, r, h, VEL[j.p]);
    if (!calado && c.atira && f === PROCURAR && j.p !== COISA && !preso && this.tiro <= 0) { this.tiro = 9; this.aoTiro?.(j, c); }
  }
  /** Avança. `ler()` devolve { d, pula, atira, yaw, pit } a cada 50 ms. */
  andar(dt, agora, ler) {
    const f = Math.exp(-dt / 90); this.desvio = this.desvio.map((v) => (Math.abs(v) < .001 ? 0 : v * f)); if (!this.j || !this.R.w) return; this.sobra += Math.min(dt, 250); let n = 0;
    while (this.sobra >= PASSO && n++ < 6) {
      this.sobra -= PASSO; this.tiro--; const c = ler(), j = this.j; c.yaw = (((Math.round(c.yaw / giro) % MIL) + MIL) % MIL) * giro; c.pit = Math.max(-700, Math.min(700, Math.round(c.pit / .002))) * .002; this.antes = { ...j };
      const mexe = c.d || c.pula || c.atira || !j.ch || Math.abs(j.vx) + Math.abs(j.vz) > 0 || Math.abs(volta(c.yaw - (this.uy ?? 9))) > .004 || Math.abs(c.pit - (this.up ?? 9)) > .004; this.quieto = mexe ? 0 : this.quieto + 1; if (this.quieto > 4 || this.R.w.f > PROCURAR || j.p === FANTASMA || (this.R.w.f === ESCONDER && j.p !== COISA)) { this.mandar(); continue; }
      this.uy = c.yaw; this.up = c.pit; c.seq = ++this.seq; this.simular(j, c, false); this.pend.push(c); if (this.pend.length > 60) this.pend.shift(); this.saida.push(c); if (this.saida.length > 1 || c.atira) this.mandar();
    }
  }
  mandar() { if (!this.saida.length) return; this.enviar(empacota(this.saida[0].seq, this.saida)); this.saida = []; }
  /** Onde o meu boneco aparece neste quadro. */
  meu() { const j = this.j, a = this.antes; if (!j) return null; const f = Math.min(1, this.sobra / PASSO), d = this.desvio; return { ...j, x: a.x + (j.x - a.x) * f + d[0], y: a.y + (j.y - a.y) * f + d[1], z: a.z + (j.z - a.z) * f + d[2] }; }
  gente(agora) {
    const t = agora - ATRASO, r = []; for (const [i, l] of this.outros) { let k = l.length - 1; while (k > 0 && l[k].t > t) k--; const a = l[k], b = l[k + 1]; if (!b) { r.push({ i, ...a, v: 0 }); continue; } const f = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1))); r.push({ i, sem: b.sem, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, yaw: a.yaw + volta(b.yaw - a.yaw) * f, pit: a.pit + (b.pit - a.pit) * f, v: Math.hypot(b.x - a.x, b.z - a.z) / ((b.t - a.t || 1) / 1000) }); }
    return r;
  }
  /** Onde a massinha vai parar, só com o que este aparelho sabe. */
  mira(x, y, z, yaw, pit, max = ALCANCE) { const [dx, dy, dz] = rumo(yaw, pit); let d = max, o = null, e = 1; for (const b of this.P.raios) { const t = raio(b, x, y, z, dx, dy, dz, d); if (t >= 0 && t < d) { d = t; e = raio.e; } } if (dy < 0 && -y / dy < d) { d = -y / dy; e = 1; } for (const q of this.R.o.values()) { const [r, h] = TAM[q.t], t = raio([q.x - r, q.y, q.z - r, q.x + r, q.y + h, q.z + r], x, y, z, dx, dy, dz, d); if (t >= 0 && t < d) { d = t; o = q; e = 3; } } return { d, o, e, x: x + dx * d, y: Math.max(.01, y + dy * d), z: z + dz * d }; }
  /** A coisa em que dá para virar: perto e, de preferência, na frente. */
  perto(yaw) { const j = this.j; if (!j || j.p !== COISA) return null; let m = null, nota = 99; for (const o of this.R.o.values()) { const dx = o.x - j.x, dz = o.z - j.z, d = Math.hypot(dx, dz); if (d > 3.5 || (o.t === j.t && o.tom === j.tom)) continue; const q = d + 2.2 * (1 + (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / (d || 1)); if (q < nota) { nota = q; m = o; } } return m; }
  olhar(yaw, pit, m = this.meu()) { return camera(this.P.raios, m.x, m.y, m.z, TAM[m.t][1], yaw, pit); }
}
export { OLHO };
