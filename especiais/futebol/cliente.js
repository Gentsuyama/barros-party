// O lado do aparelho, sem tela nem 3D (dá para testar no Node). `certo` é o jogo até onde a sala confirmou; `visto` é uma cópia adiantada até AGORA,
// com o meu dedo que ainda está no caminho e os outros seguindo como estavam. Só volta atrás quando chega uma novidade que mudaria o que já mostrei;
// aí refaz, e a diferença some aos poucos em vez de pular.
import { andar, codigo, copiar, clonar, daFoto, MAX, NADA, REPLAY, resumo } from "./motor.js?v=2917761bb5";

const ADIANTE = 48, GUARDA = 340; // até quantos passos à frente da sala; quantos passos o replay lembra
const SOME_BOLA = 130, SOME_CARRO = 100; // ms
export class Previsao {
  constructor(M, eu) {
    this.M = M; this.eu = eu; this.certo = this.visto = this.antes = null; this.fila = new Map(); this.pend = []; this.seq = null; this.agora = NADA; this.maxVisto = 0; this.refeitos = 0; this.passosFeitos = 0; this.pior = 0; this.diferente = 0; this.repetir = 0;
    this.db = [0, 0, 0]; this.dc = M.cfg.lados.map(() => [0, 0, 0]); this.larg = 6 + M.n * 9; this.fita = new Float32Array(this.larg * GUARDA); this.fitaP = new Int32Array(GUARDA).fill(-1);
  }
  /** Um recado da sala. Devolve o que aconteceu de verdade nele, ou null se é preciso pedir a foto inteira. */
  receber(m) {
    const evs = []; let novo = false;
    if (m.v) { this.certo = daFoto(this.M, m.v); this.fila = new Map(); novo = true; this.pend = this.pend.filter((q) => q.p > m.p); for (let i = 0; i < m.e.length; i += 3) this.guardar(m.e[i], m.e[i + 1], m.e[i + 2]); }
    else { if (!this.certo || m.s !== this.seq + 1) { this.seq = null; return null; } for (let i = 0; i < (m.e?.length ?? 0); i += 3) if (this.guardar(m.p + m.e[i], m.e[i + 1], m.e[i + 2])) novo = true; }
    this.seq = m.s; const c = this.certo;
    while (c.p < m.p) { const p = c.p + 1, antes = evs.length; andar(this.M, c, this.fila.get(p), evs); for (let i = antes; i < evs.length; i++) evs[i].passo = p; this.fila.delete(p); if (c.fase !== REPLAY) this.gravar(c); }
    if (m.h !== undefined && m.h !== resumo(c)) { this.diferente++; this.certo = null; this.seq = null; return null; }
    if (novo || !this.visto || this.visto.p < c.p) this.refazer();
    return evs;
  }
  /** Guarda a entrada. Devolve true se ela muda um passo que eu já mostrei. */
  guardar(p, i, k) {
    if (!this.fila.has(p)) this.fila.set(p, []); this.fila.get(p).push([i, k]);
    if (i === this.eu && k < MAX) { const q = this.pend.findIndex((x) => x.k === k); if (q >= 0) { const era = this.pend[q].p; this.pend.splice(0, q + 1); if (era === p && q === 0) return false; } }
    return !!this.visto && p <= this.visto.p;
  }
  /** O dedo mudou: vale do próximo passo em diante. Devolve [passo, código] para mandar à sala, ou null. */
  entrar(k, passo) { if (!this.visto || k === this.agora) return null; this.agora = k; const p = Math.max(this.visto.p + 1, Math.floor(passo) + 1, this.certo.p + 1); this.pend.push({ p, k }); return [p, k]; }
  /** O que a sala acha que estou apertando é outra coisa, e nada meu está no caminho? Então algo se perdeu: manda de novo. */
  conferir() { if (this.eu < 0 || !this.certo || this.pend.length || this.certo.c[this.eu].rb) { this.repetir = 0; return false; } this.repetir = this.certo.c[this.eu].ent === this.agora ? 0 : this.repetir + 1; if (this.repetir < 40) return false; this.repetir = 0; this.agora = -1; return true; }
  entradas(p) { const r = this.fila.get(p); let l = r; for (const q of this.pend) if (Math.max(q.p, this.certo.p + 1) === p) { if (l === r) l = r ? [...r] : []; l.push([this.eu, q.k]); } return l; }
  /** Adianta até o passo pedido. Devolve o que aconteceu pela primeira vez. */
  ate(passo) {
    const evs = []; if (!this.visto) return evs; passo = Math.min(Math.floor(passo), this.certo.p + ADIANTE);
    while (this.visto.p < passo) { copiar(this.antes, this.visto); const p = this.visto.p + 1, novo = p > this.maxVisto; const n = evs.length; andar(this.M, this.visto, this.entradas(p), novo ? evs : null); for (let i = n; i < evs.length; i++) evs[i].passo = p; this.passosFeitos++; if (novo) this.maxVisto = p; } return evs;
  }
  refazer() {
    const { certo: c } = this; if (!this.visto) { this.visto = clonar(this.M, c); this.antes = clonar(this.M, c); this.maxVisto = c.p; return; }
    const v = this.visto, alvo = Math.max(v.p, c.p), eb = [...v.b.p], ec = v.c.map((q) => [...q.p]), eraP = v.p, fase = v.fase, larg = v.larg; copiar(v, c); copiar(this.antes, c); this.ate(alvo); this.refeitos++;
    if (eraP !== v.p || fase !== v.fase || larg !== v.larg) return; // nova saída de bola: lugar novo mesmo
    this.pior = Math.max(this.pior, desviar(this.db, eb, v.b.p, 12)); for (let i = 0; i < ec.length; i++) desviar(this.dc[i], ec[i], v.c[i].p, 9);
  }
  /** Some com a diferença, um pouco por quadro. */
  suavizar(dt) { const a = Math.exp(-dt / SOME_BOLA), b = Math.exp(-dt / SOME_CARRO); for (let k = 0; k < 3; k++) this.db[k] *= a; for (const d of this.dc) for (let k = 0; k < 3; k++) d[k] *= b; }
  /** Onde a bola aparece neste instante (passo com fração). */
  bola(passo, o) { const f = Math.max(0, Math.min(1, passo - this.visto.p + 1)), a = this.antes.b.p, b = this.visto.b.p; for (let k = 0; k < 3; k++) o[k] = (Math.abs(a[k] - b[k]) > 3 ? b[k] : a[k] + (b[k] - a[k]) * f) + this.db[k]; return o; }
  carro(i, passo, o, f, u) { const t = Math.max(0, Math.min(1, passo - this.visto.p + 1)), a = this.antes.c[i], b = this.visto.c[i], salta = Math.abs(a.p[0] - b.p[0]) + Math.abs(a.p[2] - b.p[2]) > 3 ? 1 : t; for (let k = 0; k < 3; k++) { o[k] = a.p[k] + (b.p[k] - a.p[k]) * salta + this.dc[i][k]; f[k] = a.f[k] + (b.f[k] - a.f[k]) * salta; u[k] = a.u[k] + (b.u[k] - a.u[k]) * salta; } }
  // ---- a fita do replay ----
  gravar(v) { const q = v.p % GUARDA, l = this.fita; let o = q * this.larg; this.fitaP[q] = v.p; for (let k = 0; k < 3; k++) { l[o++] = v.b.p[k]; } for (let k = 0; k < 3; k++) l[o++] = v.b.w[k]; for (const c of v.c) for (const a of [c.p, c.f, c.u]) for (let k = 0; k < 3; k++) l[o++] = a[k]; }
  /** O pedaço da fita daquele passo, ou null se eu não estava aqui. */
  naFita(p) { const q = ((p % GUARDA) + GUARDA) % GUARDA; return this.fitaP[q] === p ? this.fita.subarray(q * this.larg, (q + 1) * this.larg) : null; }
}
function desviar(d, era, novo, max) { let s = 0; const x = [0, 1, 2].map((k) => { const q = d[k] + era[k] - novo[k]; s += q * q; return q; }); s = Math.sqrt(s); if (s > max) { d[0] = d[1] = d[2] = 0; } else { d[0] = x[0]; d[1] = x[1]; d[2] = x[2]; } return s; }
export { codigo };
