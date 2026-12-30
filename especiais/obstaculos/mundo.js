// O mundo visto deste aparelho. `certo` é a última foto da sala; `visto` é a mesma conta adiantada até agora, com os meus comandos que ainda estão no
// caminho: por isso o boneco obedece na hora. Os outros seguem com o que estavam apertando. Quando a sala discorda, o boneco escorrega para o lugar certo.
import { andar, copiarCorpo, desempacotar, TIQUE } from "./motor.js?v=02de06fb7f";
import { ligar, pistaDe } from "./regras.js?v=02de06fb7f";

const MAX = 24, ANEL = 256;
export class Mundo {
  constructor(api, eu, n) { this.api = api; this.eu = eu; this.n = n; this.certo = null; this.visto = null; this.hist = new Int32Array(ANEL); this.seq = null; this.pediu = 0; this.recebeu = 0; this.desvio = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0 })); this.pos = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0 })); this.antes = null; this.relogio = null; this.escorrega = 0; this.atraso = 3; this.feito = 0; this.eventos = []; this.ult = 0; this.quando = 0; this.pior = 0; this.t0 = 0; }
  pedir() { const t = performance.now(); if (t - this.pediu < 700) return; this.pediu = t; this.api.enviar("vivo"); }
  /** A foto inteira, ou só o que mudou. */
  chegou(v, id, rodada) {
    this.recebeu = performance.now(); if (v.m && v.id === undefined && !this.certo) return this.pedir();
    if (v.id !== undefined) { if (v.id !== id || v.n !== rodada) return; const M = (this.certo = { p: v.p, id: v.id, c: [], est: {}, din: v.g ?? {}, bolas: v.q ?? [], cham: [], tr: [], ev: [], falsas: null, times: this.times ?? null, dono: v.i ? {} : null, x: {} }); ligar(M); this.seq = v.s; }
    else { if (!this.certo) return this.pedir(); if (v.n !== undefined && v.n !== rodada) return; if (v.s !== this.seq + 1) { this.seq = null; this.certo = null; return this.pedir(); } this.seq = v.s; this.certo.p = v.p; if (v.g) this.certo.din = v.g; if (v.q) this.certo.bolas = v.q; }
    const M = this.certo; if (v.a) this.atraso = v.a; desempacotar(v.b, M.c); for (let i = 0; i < (v.m?.length ?? 0); i += 2) M.est[v.m[i]] = v.m[i + 1]; for (let i = 0; i < (v.i?.length ?? 0); i += 2) (M.dono ??= {})[v.i[i]] = v.i[i + 1]; if (v.x) { Object.assign(M.x, v.x); for (const k of ["cham", "tr", "rabos", "leva"]) if (v.x[k]) M[k] = v.x[k]; }
    if (v.e) for (const e of v.e) this.eventos.push(e); this.refazer();
  }
  agora() { return this.relogio ?? (this.api.agora() - this.t0) / TIQUE - this.escorrega; }
  copia(M) { const V = { id: M.id, p: M.p, c: M.c.map(copiarCorpo), est: { ...M.est }, din: Object.fromEntries(Object.entries(M.din).map(([k, v]) => [k, [...v]])), bolas: M.bolas.map((q) => [...q]), cham: M.cham, tr: M.tr.map((q) => q), ev: [], falsas: null, times: M.times, dono: M.dono ? { ...M.dono } : null, rabos: M.rabos, leva: M.leva }; Object.defineProperty(V, "pista", { value: pistaDe(M.id), enumerable: false }); return V; }
  refazer() {
    const era = this.visto && this.pos.map((p) => ({ ...p })), velho = this.visto; const f = Math.max(0, Math.min(1, this.agora() - Math.floor(this.agora()))); this.visto = this.copia(this.certo); this.antes = this.visto.c.map((c) => ({ x: c.x, y: c.y, z: c.z }));
    this.ate(Math.floor(this.agora()) + 1); if (!era) return; this.ler(f); // o que mudou de lugar escorrega em vez de pular
    for (const [i, p] of this.pos.entries()) { const d = this.desvio[i], x = era[i].x - p.x, y = era[i].y - p.y, z = era[i].z - p.z, l = Math.hypot(x, y, z), nasceu = velho.c[i] && (velho.c[i].st >= 4) !== (this.visto.c[i].st >= 4); if (l > 3.5 || nasceu) d.x = d.y = d.z = 0; else { d.x += x; d.y += y; d.z += z; } if (i === this.eu && !nasceu) this.pior = Math.max(this.pior, l); } this.ler(f);
  }
  ate(passo) {
    if (!this.certo) return; passo = Math.min(passo, this.certo.p + MAX); const V = this.visto; while (V.p < passo) { const p = V.p + 1, cmds = V.c.map((c, i) => (i === this.eu ? this.hist[p & (ANEL - 1)] : c.cmd)); if (p > this.feito && this.eu >= 0 && this.mandar) { this.hist[p & (ANEL - 1)] = cmds[this.eu] = this.mandar(p); } if (p === passo) this.antes = V.c.map((c) => ({ x: c.x, y: c.y, z: c.z, st: c.st })); andar(V, cmds); if (p > this.feito) { this.feito = p; for (const e of V.ev) if ("tpdmlbcngsaei".includes(e[0])) this.eventos.push(e); } }
  }
  ler(f) { const V = this.visto; if (!V) return; for (const [i, c] of V.c.entries()) { const a = this.antes[i] ?? c, k = a.st !== undefined && (a.st >= 4) !== (c.st >= 4) ? 1 : f, d = this.desvio[i], p = this.pos[i]; p.x = a.x + (c.x - a.x) * k + d.x; p.y = a.y + (c.y - a.y) * k + d.y; p.z = a.z + (c.z - a.z) * k + d.z; } }
  /** Um quadro: dt em ms. correndo: já deu a largada. */
  quadro(dt, correndo) {
    const alvo = (this.api.agora() - this.t0) / TIQUE - this.escorrega; if (this.relogio === null || Math.abs(alvo - this.relogio) > 10) this.relogio = alvo; else { this.relogio += dt / TIQUE; this.relogio += (alvo - this.relogio) * Math.min(1, dt / 400); }
    if (!this.certo) { this.pedir(); return; } if (correndo) { const falta = this.relogio - this.certo.p; if (falta > MAX && performance.now() - this.recebeu < 300) this.escorrega += falta - this.atraso - 3; if (falta < 0) this.escorrega += falta - 1; if (performance.now() - this.recebeu > 1600) this.pedir(); this.ate(Math.floor(this.relogio) + 1); }
    const k = Math.exp(-dt / 95); for (const d of this.desvio) { d.x *= k; d.y *= k; d.z *= k; } this.ler(Math.max(0, Math.min(1, this.relogio - (this.visto?.p ?? 0) + 1)));
  }
}
