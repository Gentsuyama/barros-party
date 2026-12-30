// O lado do aparelho: guarda as fotos que chegam, mostra os outros um pouco no passado (sem soluço) e adianta o próprio boneco com a mesma conta da sala.
// Sem tela e sem 3D: por isso dá para testar fora do navegador.
import { ARMAS, ATIRA, MIRA, PASSO_G, passoArma, U } from "./armas.js?v=33adc944dd";
import { acerta, mover, olhoDe, rumo } from "./fisica.js?v=33adc944dd";
import { montar } from "./mapas.js?v=33adc944dd";
import { ACABOU, FOTO, PREP, TIQUE } from "./mundo.js?v=33adc944dd";
import { arredonda, empacota, Le, leEu, leOutro } from "./rede.js?v=33adc944dd";

export const MS_FOTO = TIQUE * FOTO, MS_PASSO = (1000 * PASSO_G) / U;
const POR_PACOTE = 3;
const giro = (a, b, f) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * f; };
const copia = (j) => ({ ...j, gra: [...j.gra], pe: [...j.pe], re: [...j.re] });

export class Cliente {
  /** `sozinho`: na TV não há boneco próprio. enviar(texto) manda um pacote de comandos. aoTiro(r, j) avisa o tiro adiantado. */
  constructor({ mapa, times, enviar, aoTiro, sozinho = false }) {
    this.mapa = montar(mapa); this.T = this.mapa.T; this.times = times; this.enviar = enviar; this.aoTiro = aoTiro; this.sozinho = sozinho;
    this.fotos = []; this.pend = []; this.saida = []; this.seq = 0; this.j = null; this.antes = null; this.desvio = [0, 0, 0]; this.atraso = 100; this.tarde = []; this.relogio = null; this.olha = -1; this.sobra = 0; this.corrigiu = 0; this.correcoes = 0; this.estado = { r: null, p: [], g: [], f: [], c: [], b: null, m: [] };
  }
  /** Um recado da sala. `agora` em ms (relógio do aparelho). Devolve os avisos dele. */
  recebe(m, agora) {
    for (const k of ["r", "p", "g", "f", "c", "b", "m"]) if (k in m) this.estado[k] = m[k];
    this.k = m.k; this.tkVivo = m.t ?? m.k * FOTO; const leitor = new Le(m.e), outros = new Map(); let eu = null;
    this.tv = !!m.tv; if (this.tv && this.j?.vivo) this.j = { ...this.j, vivo: 0 }; // saiu de vez: passa a assistir
    if (!m.tv) eu = leEu(leitor); while (!leitor.fim) { const o = leOutro(leitor); outros.set(o.i, o); }
    if (this.fotos.length && m.k <= this.fotos.at(-1).k) { if (m.k < this.fotos.at(-1).k - 40) { this.fotos = []; this.relogio = null; } else if (m.k < this.fotos.at(-1).k) return []; else this.fotos.pop(); } // a sala voltou de uma cópia
    this.fotos.push({ k: m.k, o: outros }); if (this.fotos.length > 40) this.fotos.shift();
    // Relógio: a foto que chegou mais depressa diz a hora certa; o resto é atraso da rede.
    const zero = agora - m.k * MS_FOTO; this.relogio = this.relogio === null || zero < this.relogio ? zero : this.relogio + Math.min(0.5, (zero - this.relogio) * 0.01); this.tarde.push(zero - this.relogio); if (this.tarde.length > 50) this.tarde.shift();
    const pior = [...this.tarde].sort((a, b) => a - b)[Math.floor(this.tarde.length * 0.92)], quer = Math.max(100, Math.min(300, pior + 62)); this.atraso += (quer - this.atraso) * (quer > this.atraso ? 0.25 : 0.03);
    this.olha = m.o ?? (eu ? eu.b : -1); if (eu) this.acertar(eu); return m.v ?? [];
  }
  /** Em que foto os outros estão sendo mostrados agora. */
  vendo(agora) { return this.relogio === null ? 0 : (agora - this.relogio - this.atraso) / MS_FOTO; }
  /** O passo da sala agora, para as contagens. */
  tk(agora) { if (this.relogio === null) return 0; const t = ((agora - this.relogio) / MS_FOTO) * FOTO; return Math.min(t, (this.k ?? 0) * FOTO + 20) + (this.tkVivo - this.k * FOTO); }

  /** Chegou o meu boneco da sala: parte dele e refaz o que ela ainda não viu. */
  acertar(eu) {
    const era = this.j; if (!era || era.b !== eu.b || !eu.vivo || !era.vivo) { if (!era || eu.seq > this.seq) this.seq = eu.seq; this.pend = this.pend.filter((c) => c.seq > eu.seq); this.j = copia(eu); this.antes = copia(eu); this.desvio = [0, 0, 0]; if (eu.vivo) for (const c of this.pend) this.simular(this.j, c, true); return; }
    this.pend = this.pend.filter((c) => c.seq > eu.seq); const j = copia(eu); for (const c of this.pend) this.simular(j, c, true);
    const d = [era.x - j.x, era.y - j.y, era.z - j.z], t = Math.hypot(...d); this.j = j;
    if (t > 0.002) { if (t < 2) { this.correcoes++; this.corrigiu = Math.max(this.corrigiu, t); } if (t > 2) { this.desvio = [0, 0, 0]; this.antes = copia(j); } else { this.desvio = this.desvio.map((v, i) => v + d[i]); this.antes.x -= d[0]; this.antes.y -= d[1]; this.antes.z -= d[2]; } }
  }
  simular(j, c, calado) {
    const fase = this.estado.r?.[0] ?? PREP, v = mover(this.T, j, c, PASSO_G / U, fase === PREP || j.usa > 0); j.queda = 0;
    const trava = fase === PREP || fase === ACABOU || j.usa > 0, r = passoArma(j, trava ? { ...c, b: c.b & ~(ATIRA | MIRA) } : c, PASSO_G, c.seq, v, j.ch); if (this.semFim) for (const q of [0, 1]) if (q ? j.pist : j.prim) j.re[q] = ARMAS[q ? j.pist : j.prim].reserva;
    if (r && !calado) this.aoTiro?.(r, j); return r;
  }
  /** Avança o tempo no aparelho. `lido()` devolve { b, d, s, yaw, pit } para cada passo. */
  andar(dt, agora, lido) {
    const f = Math.exp(-dt / 80); this.desvio = this.desvio.map((v) => (Math.abs(v) < 0.001 ? 0 : v * f)); if (!this.j || this.sozinho || this.tv) return;
    this.sobra += Math.min(dt, 200); let n = 0;
    while (this.sobra >= MS_PASSO && n < 8) {
      this.sobra -= MS_PASSO; n++; const c = lido(); [c.yaw, c.pit] = arredonda(c.yaw, c.pit); c.seq = ++this.seq;
      if (this.j.vivo) { this.antes = copia(this.j); this.pend.push(c); if (this.pend.length > 90) this.pend.shift(); if (this.simular(this.j, c, false)?.tiros) this.doTiro = this.vendo(agora); } this.saida.push(c);
      if (this.saida.length >= POR_PACOTE) this.mandar(agora);
    }
    if (n === 8) this.sobra = 0;
  }
  mandar(agora) { if (!this.saida.length) return; this.enviar(empacota(this.saida[0].seq, Math.max(0, this.doTiro ?? this.vendo(agora)), this.saida)); this.saida = []; this.doTiro = null; /* vai a hora do tiro, não a do pacote */ }

  /** Onde o meu boneco aparece neste quadro. */
  eu() { const j = this.j, a = this.antes; if (!j) return null; const f = Math.min(1, this.sobra / MS_PASSO), d = this.desvio; return { x: a.x + (j.x - a.x) * f + d[0], y: a.y + (j.y - a.y) * f + d[1], z: a.z + (j.z - a.z) * f + d[2], olho: olhoDe(a) - a.y + (olhoDe(j) - j.y - olhoDe(a) + a.y) * f }; }
  /** Os outros, no instante mostrado: entre duas fotos; se faltou foto, segue reto por pouco tempo. */
  outros(agora) {
    const t = this.vendo(agora), l = this.fotos, r = []; if (!l.length) return r; let i = l.length - 1; while (i > 0 && l[i].k > t) i--; const a = l[i], b = l[i + 1];
    if (!b) { const p = l[i - 1], f = Math.min(1.5, Math.max(0, t - a.k)); for (const q of a.o.values()) { const w = p?.o.get(q.i); r.push(w && Math.hypot(q.x - w.x, q.z - w.z) < 1.2 ? { ...q, x: q.x + ((q.x - w.x) / (a.k - p.k)) * f, z: q.z + ((q.z - w.z) / (a.k - p.k)) * f } : q); } return r; }
    const f = Math.max(0, Math.min(1, (t - a.k) / (b.k - a.k))); for (const q of a.o.values()) { const w = b.o.get(q.i); if (!w) { r.push(q); continue; } r.push(Math.hypot(q.x - w.x, q.z - w.z) > 3 ? (f < 0.5 ? q : w) : { ...(f < 0.5 ? q : w), x: q.x + (w.x - q.x) * f, y: q.y + (w.y - q.y) * f, z: q.z + (w.z - q.z) * f, yaw: giro(q.yaw, w.yaw, f), pit: q.pit + (w.pit - q.pit) * f }); }
    return r;
  }
  rival(i) { const eu = this.j?.b ?? this.olha; return i !== eu && (!this.times || this.times[i] !== this.times[eu]); }
  /** O que está na ponta da mira: { d, quem, parte, eixo }. Só com o que este aparelho sabe. */
  mira(ox, oy, oz, yaw, pit, l, max = 90) { const [dx, dy, dz] = rumo(yaw, pit); let d = this.T.raio(ox, oy, oz, dx, dy, dz, max), quem = -1, parte = 0; const eixo = this.T.caixa < 0 ? 4 : this.T.eixo; for (const p of l) { const h = acerta(ox, oy, oz, dx, dy, dz, p, d); if (h) { d = h[0]; parte = h[1]; quem = p.i; } } return { d, quem, parte, eixo: quem >= 0 ? 3 : eixo, x: ox + dx * d, y: oy + dy * d, z: oz + dz * d, dx, dy, dz }; }
}
