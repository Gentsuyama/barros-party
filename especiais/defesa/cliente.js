// O lado do aparelho, sem tela e sem 3D: guarda o que a sala manda, adianta o próprio boneco com a mesma conta dela e deixa os monstrinhos andando
// entre um recado e outro. A ideia de refazer os passos que a sala ainda não viu veio de esquadrao/cliente.js (ramo esquadrao, 20baeb1).
import { FOTO, MONSTROS, TIQUE } from "./dados.js?v=76cacd76d3";
import { lugar, mover } from "./mapas.js?v=76cacd76d3";
import { arredonda, empacota, leRecado } from "./rede.js?v=76cacd76d3";

const POR_PACOTE = 2, giro = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;
export class Cliente {
  constructor({ mapa, eu, enviar }) { this.L = lugar(mapa); this.eu = eu; this.enviar = enviar; this.estado = { r: null, p: [], c: [], q: [[], []] }; this.fotos = []; this.bichos = new Map(); this.pend = []; this.saida = []; this.seq = 0; this.j = null; this.antes = null; this.desvio = [0, 0]; this.sobra = 0; this.relogio = null; this.correcoes = 0; this.maior = 0; this.k = 0; }
  /** Um recado da sala. Devolve os avisos. */
  recebe(m, agora) {
    for (const k of ["r", "p", "c", "q"]) if (k in m) this.estado[k] = m[k]; if (!this.estado.r) return null; // chegou no meio: falta o recado inteiro
    const { gente, monstros } = leRecado(m); if (m.k < this.k - 20) { this.fotos = []; this.bichos.clear(); this.relogio = null; } this.k = m.k; if (m.tudo) this.bichos.clear();
    const zero = agora - m.k * TIQUE; this.relogio = this.relogio === null || zero < this.relogio ? zero : this.relogio + (zero - this.relogio) * 0.02; // a mais rápida diz a hora certa
    this.fotos.push({ k: m.k, em: agora, g: gente }); if (this.fotos.length > 8) this.fotos.shift();
    for (const q of monstros) { const b = this.bichos.get(q.n); if (!b || b.t !== q.t) { this.bichos.set(q.n, { ...q, X: q.x, Z: q.z, vx: 0, vz: 0, k: m.k, em: agora, yaw: Math.atan2(q.x - this.L.bx, q.z - this.L.bz), nasceu: m.tudo ? -9999 : agora }); continue; } const dt = Math.max(1, m.k - b.k), vx = (q.x - b.X) / dt, vz = (q.z - b.Z) / dt, salto = Math.hypot(q.x - b.X, q.z - b.Z) > dt * 0.35; if (q.h < b.h - 0.001) b.dor = agora; Object.assign(b, q, { x: b.x, z: b.z, X: q.x, Z: q.z, vx: salto ? 0 : b.vx * 0.35 + vx * 0.65, vz: salto ? 0 : b.vz * 0.35 + vz * 0.65, k: m.k, em: agora }); }
    const v = m.v ?? []; for (const a of v) if (a[0] === 1 || a[0] === 21) { const b = this.bichos.get(a[1]); if (b) { b.foi = 1; this.bichos.delete(a[1]); } } if (this.estado.r[0] !== 1) this.bichos.clear();
    if (this.eu >= 0 && gente[this.eu]) this.acertar(gente[this.eu]); return v;
  }
  tk(agora) { return this.relogio === null ? 0 : Math.min((agora - this.relogio) / TIQUE, this.k + 8); }
  meu() { const p = this.estado.p[this.eu]; return p ? { of: p[0], es: p[1], a: p[2], nv: p[3], pr: p[4], k: p[5], facil: p[8] } : null; }
  acertar(g) {
    const of = this.estado.p[this.eu]?.[0] ?? 0, era = this.j, j = { x: g.x, z: g.z, ro: g.ro, rc: g.rc, rd: g.rd, est: g.est, of, hp: g.hp, pe: g.pe, rec: g.rec, mao: g.mao, hb: g.hb, re: g.re, falta: g.falta, ol: g.ol };
    if (!era || g.seq > this.seq) this.seq = Math.max(this.seq, g.seq); this.pend = this.pend.filter((c) => c.seq > g.seq); for (const c of this.pend) mover(this.L, j, c, TIQUE / 1000); this.j = j; if (!era || era.est !== j.est) { this.antes = { x: j.x, z: j.z }; this.desvio = [0, 0]; return; }
    const dx = era.x - j.x, dz = era.z - j.z, d = Math.hypot(dx, dz); if (d > 0.004) { this.correcoes++; this.maior = Math.max(this.maior, d); if (d > 3) { this.antes = { x: j.x, z: j.z }; this.desvio = [0, 0]; } else { this.desvio[0] += dx; this.desvio[1] += dz; this.antes.x -= dx; this.antes.z -= dz; } }
  }
  /** Avança o tempo. `lido()` devolve { b, d, yaw, pit } para cada passo. */
  andar(dt, lido) {
    const f = Math.exp(-dt / 90); this.desvio = this.desvio.map((v) => v * f); if (!this.j) return; this.sobra += Math.min(dt, 250);
    while (this.sobra >= TIQUE) { this.sobra -= TIQUE; const c = lido(); [c.yaw, c.pit] = arredonda(c.yaw, c.pit); c.seq = ++this.seq; this.antes = { x: this.j.x, z: this.j.z }; this.pend.push(c); if (this.pend.length > 60) this.pend.shift(); mover(this.L, this.j, c, TIQUE / 1000); this.saida.push(c); if (this.saida.length >= POR_PACOTE) { this.enviar(empacota(this.saida[0].seq, this.saida)); this.saida = []; } }
  }
  onde() { const j = this.j; if (!j) return null; const f = this.sobra / TIQUE; return { x: this.antes.x + (j.x - this.antes.x) * f + this.desvio[0], z: this.antes.z + (j.z - this.antes.z) * f + this.desvio[1] }; }
  /** A turma, um pouquinho no passado para não soluçar. */
  turma(agora) {
    const l = this.fotos; if (!l.length) return []; const t = (agora - this.relogio) / TIQUE - 2.6 - FOTO / 2; let i = l.length - 1; while (i > 0 && l[i].k > t) i--; const a = l[i], b = l[Math.min(l.length - 1, i + 1)], f = b === a ? 0 : Math.max(0, Math.min(1, (t - a.k) / (b.k - a.k)));
    return a.g.map((p, k) => { const q = b.g[k]; return Math.hypot(q.x - p.x, q.z - p.z) > 4 ? q : { ...q, x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, ya: giro(p.ya, q.ya, f) }; });
  }
  /** Os monstrinhos seguem no rumo do último recado (até meio segundo) e escorregam até o lugar certo. */
  monstros(dt, agora) {
    const tk = this.tk(agora), f = 1 - Math.exp(-dt / 110), r = []; for (const [n, b] of this.bichos) { if (agora - b.em > 2500) { this.bichos.delete(n); continue; } const s = b.morde || b.tonto ? 0 : Math.min(9, Math.max(0, tk - b.k)), gx = b.X + b.vx * s, gz = b.Z + b.vz * s; if (Math.hypot(gx - b.x, gz - b.z) > 5) { b.x = gx; b.z = gz; } b.x += (gx - b.x) * f; b.z += (gz - b.z) * f; const v = Math.hypot(b.vx, b.vz); if (b.morde || v > 0.012) b.yaw = giro(b.yaw, b.morde && v < 0.02 ? Math.atan2(b.x - this.L.bx, b.z - this.L.bz) : Math.atan2(-b.vx, -b.vz), Math.min(1, dt / 160)); r.push(b); } return r;
  }
  chefe() { for (const b of this.bichos.values()) if (MONSTROS[b.t].chefe) return b; return null; }
}
