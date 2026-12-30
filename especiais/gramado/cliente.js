// O lado do aparelho: guarda as fotos do campo, mostra os outros um pouco no passado (sem soluço) e adianta o próprio jogador e a bola dele.
// Sem tela e sem 3D: por isso dá para testar fora do navegador.
import { AC, agir, bolaAnda, chao, corpo, criar, DIRS, DT, noPe, ocupado, PEDE, saiBola, velocidade } from "./motor.js?v=33adc944dd";
import { empacota, leFoto, SEQ } from "./rede.js?v=33adc944dd";

const hip = Math.hypot, PASSO = 1000 * DT, giro = (a, b, f) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * f; }, mist = (a, b, f) => a + (b - a) * f;
const lado = (d) => ((d - 1) / DIRS) * 2 * Math.PI;

export class Cliente {
  /** cfg: { tam, times, esq, campo, gente: [{ t, facil }], eu }. enviar(texto) manda um pacote de comandos. */
  constructor(cfg, enviar) {
    this.cfg = cfg; this.eu = cfg.eu; this.enviar = enviar; this.base = criar({ tam: cfg.tam, times: cfg.times, esquemas: cfg.esq, niveis: [1, 1], dura: 60, campo: cfg.campo, semente: 1, pessoas: cfg.gente.map((g) => ({ t: g.t, facil: g.facil })) });
    this.fotos = []; this.pend = []; this.saida = []; this.seq = 1 + Math.floor(Math.random() * 1000); this.j = null; this.quem = -1; this.antes = null; this.desvio = [0, 0]; this.dBola = [0, 0, 0]; this.fonte = ""; this.vista = null; this.chutei = null; this.zero = null; this.atraso = 3; this.tarde = []; this.volta = 60; this.sobra = 0; this.enviou = new Map(); this.corrigiu = 0; this.pulos = []; this.mistura = 0; this.atos = new Map(); this.guia = false;
  }
  get ultima() { return this.fotos.at(-1); }
  /** Um recado da sala. `agora` em ms do aparelho. */
  recebe(texto, agora) {
    const w = leFoto(texto, this.cfg.tam, this.cfg.gente.length), u = this.ultima; if (u && w.tk <= u.tk) { if (w.tk === u.tk) return w; this.fotos = []; this.zero = null; } w.chegou = agora; this.fotos.push(w); if (this.fotos.length > 150) this.fotos.shift(); // 10 segundos: servem ao replay
    const z = agora - w.tk * PASSO; this.zero = this.zero === null || z < this.zero ? z : this.zero + Math.min(0.6, (z - this.zero) * 0.012); this.tarde.push(z - this.zero); if (this.tarde.length > 45) this.tarde.shift(); const pior = [...this.tarde].sort((a, b) => a - b)[Math.floor(this.tarde.length * 0.92)], quer = Math.max(2.6, Math.min(9, (pior + 78) / PASSO)); this.atraso += (quer - this.atraso) * (quer > this.atraso ? 0.25 : 0.03);
    for (const [i, j] of w.j.entries()) { const a = this.atos.get(i); if (j.ac && (!a || a.ac !== j.ac || a.at > j.at + 1)) this.atos.set(i, { ac: j.ac, at: j.at, tk: w.tk - j.at, ad: j.ad }); else if (j.ac && a) { a.at = j.at; a.ad = j.ad; } else if (!j.ac && a && !a.fim) a.fim = w.tk; }
    this.vestir(w); if (this.eu >= 0) this.acertar(w); return w;
  }
  /** Põe a foto na cópia completa do jogo, para as contas do motor (alvo do passe, chute) valerem aqui também. */
  vestir(w) { const b = this.base; for (const [i, j] of w.j.entries()) { const a = this.fotos.at(-2)?.j[i], q = b.j[i], dt = a ? (w.tk - this.fotos.at(-2).tk) * DT : 1; Object.assign(q, { x: j.x, z: j.z, r: j.r, ac: j.ac, at: j.at, ex: j.ex, vx: a ? (j.x - a.x) / dt : 0, vz: a ? (j.z - a.z) / dt : 0 }); } for (const [k, p] of w.p.entries()) Object.assign(b.p[k], { j: p.j, fora: p.fora, facil: p.facil, modo: p.modo }); b.b = { ...w.b }; b.fs = w.fs; b.tk = w.tk; b.par = w.par ? { ...w.par, x: w.b.x, z: w.b.z } : null; }
  /** Em que passo da sala os outros estão sendo mostrados, e em que passo o meu comando de agora vai valer. */
  tVe(agora) { return this.zero === null ? 0 : (agora - this.zero) / PASSO - this.atraso; }
  tMeu(agora) { return this.zero === null ? 0 : (agora - this.zero) / PASSO + this.volta / 2 / PASSO; }
  /** Posso adiantar o meu jogador agora? */
  adianta(w = this.ultima) { const p = w?.p[this.eu]; if (!p || p.j < 0 || p.fora || w.fs === "pen" || w.fs === "gol" || w.fs === "intervalo" || w.fs === "fim" || w.fs === "saida") return false; if (w.fs === "parada" && (w.par.quem === p.j || w.ft < 27)) return false; return !p.gui && !(p.facil && !this.d); }

  acertar(w) {
    const p = w.p[this.eu]; const t = this.enviou.get(p.ack); if (t !== undefined) { this.volta += (Math.min(900, w.chegou - t) - this.volta) * 0.12; for (const k of this.enviou.keys()) { this.enviou.delete(k); if (k === p.ack) break; } }
    const i = this.pend.findIndex((c) => c.s === p.ack); if (i >= 0) this.pend.splice(0, i + 1); else if (this.pend.length > 60) this.pend.length = 0;
    if (p.j < 0) { this.j = null; this.quem = -1; return; } const d = w.j[p.j], fixo = this.base.j[p.j], j = { x: d.x, z: d.z, vx: p.vx, vz: p.vz, r: p.r, f: p.f, can: p.can, ac: d.ac, at: d.at, ad: d.ad, esp: 0, pa: fixo.pa, me: fixo.me, t: d.t }, era = this.j && this.mostrado(), seco = this.j && this.mostrado(true), mesmo = this.quem === p.j; this.guia = !this.adianta(w);
    if (!mesmo) { this.quem = p.j; this.desvio = [0, 0]; this.chutei = null; }
    const mul = velocidade(this.base, p.j), com = w.b.q === p.j; if (!this.guia) for (const c of this.pend) { this.antes = { ...j }; this.simular(j, c, mul, com, true); } this.j = j; if (this.guia || !this.pend.length) this.antes = { ...j };
    if (mesmo && era && !this.guia) { const n = this.mostrado(true), ex = era.x - n.x, ez = era.z - n.z, l = hip(ex, ez); if (l < 3.5) this.desvio = [ex, ez]; else this.desvio = [0, 0]; this.pulos.push(hip(seco.x - n.x, seco.z - n.z)); if (this.pulos.length > 600) this.pulos.shift(); this.corrigiu = Math.max(this.corrigiu * 0.98, hip(ex - 0, ez - 0)); }
    if (this.chutei && (w.b.q !== p.j && w.tk > this.chutei.tk0 || agoraPassou(this.chutei, w))) { this.chutei = null; }
  }
  /** Um passo do meu corpo, igual ao da sala. */
  simular(j, c, mul, com, calado) {
    const a = c.d ? lado(c.d) : 0, ux = c.d ? Math.cos(a) : 0, uz = c.d ? Math.sin(a) : 0, f = this.base.p[this.eu].facil;
    if (c.a && !ocupado(j)) { if (com && c.a <= 5) { agir(j, AC.CHUTA); if (!calado) this.chutei = { c, n: 0, b: null, tk0: this.ultima.tk, ate: 45 }; } else if (com && c.a === PEDE.DRIBLE && j.f > 0.12) { if (c.d) j.r = a; agir(j, AC.FINTA); j.f -= 0.08; } else if (!com && (c.a === PEDE.BOTE || c.a === PEDE.CARRINHO)) { const b = this.base.b, max = c.a === PEDE.CARRINHO ? 0.7 : f ? 3 : 1.2, dr = giro(j.r, Math.atan2(b.z - j.z, b.x - j.x), 1) - j.r; j.r += Math.max(-max, Math.min(max, dr)); agir(j, c.a === PEDE.BOTE ? AC.BOTE : AC.CARRINHO); } }
    corpo(j, ux, uz, f ? 1 : c.c, mul, com, this.cfg.tam);
  }
  /** Avança o tempo. lido() devolve { d, c, a, p } de cada passo. */
  andar(dt, agora, lido) {
    const f = Math.exp(-dt / 85); this.desvio[0] *= f; this.desvio[1] *= f; const g = Math.exp(-dt / 70); for (let i = 0; i < 3; i++) this.dBola[i] *= g; if (this.eu < 0 || !this.ultima) return; this.sobra += Math.min(dt, 250); let n = 0;
    while (this.sobra >= PASSO && n < 8) {
      this.sobra -= PASSO; n++; const c = lido(); this.d = c.d; c.s = this.seq = (this.seq % (SEQ - 1)) + 1; this.pend.push(c); this.saida.push(c); const ad = this.adianta(); if (ad && this.guia) { this.guia = false; }
      if (this.j && ad) { this.antes = { ...this.j }; this.simular(this.j, c, velocidade(this.base, this.quem), this.tenho(), false); } if (this.chutei) this.passoDoChute();
      if (this.ultima.fs === "fim") this.saida = []; // depois do apito não há o que mandar
      if (this.saida.length >= 2) { this.enviou.set(c.s, agora); this.enviar(empacota(this.saida[0].s, this.saida)); this.saida = []; }
    } if (n === 8) this.sobra = 0;
  }
  tenho() { const w = this.ultima; return w.b.q === this.quem && !this.chutei?.b; }
  /** Depois do toque a bola sai daqui na hora, com a conta da sala sem o sorteio; quando a sala confirma, ela escorrega para o lugar certo. */
  passoDoChute() { const k = this.chutei; k.n++; if (k.n > k.ate) { this.chutei = null; return; } if (k.n === 4) { if (this.ultima.b.q !== this.quem) { this.chutei = null; return; } const w = this.base, a = k.c.d ? lado(k.c.d) : 0, j = w.j[this.quem], guarda = { ...j }, b0 = w.b; Object.assign(j, { x: this.j.x, z: this.j.z, r: this.j.r, vx: this.j.vx, vz: this.j.vz }); w.b = { ...b0 }; noPe(this.j, w.b); try { saiBola(w, this.quem, { a: k.c.a, p: k.c.p, ux: k.c.d ? Math.cos(a) : 0, uz: k.c.d ? Math.sin(a) : 0, al: -1 }, 0); k.b = w.b; } catch { this.chutei = null; } w.b = b0; Object.assign(j, guarda); } else if (k.b) bolaAnda(k.b, chao(this.base), tamDe(this)); }

  /** Onde o meu jogador aparece neste quadro. */
  mostrado(cru = false) { const j = this.j, a = this.antes ?? j; if (!j) return null; const f = Math.min(1, this.sobra / PASSO), d = cru ? [0, 0] : this.desvio; return { x: mist(a.x, j.x, f) + d[0], z: mist(a.z, j.z, f) + d[1], r: giro(a.r, j.r, f), v: hip(j.vx, j.vz), ac: j.ac, at: j.at + f, ad: j.ad }; }
  /** Todo mundo no instante t (em passos da sala). */
  campo(t) {
    const l = this.fotos; let i = l.length - 1; while (i > 0 && l[i].tk > t) i--; const a = l[i], b = l[i + 1], r = []; if (!a) return null; const f = b ? Math.max(0, Math.min(1, (t - a.tk) / (b.tk - a.tk))) : 0, ant = l[i - 1];
    for (const [k, q] of a.j.entries()) { let x = q.x, z = q.z, g = q.r, v = 0; if (b) { const w = b.j[k]; if (hip(w.x - x, w.z - z) < 4) { v = hip(w.x - x, w.z - z) / ((b.tk - a.tk) * DT); x = mist(x, w.x, f); z = mist(z, w.z, f); } g = giro(g, w.r, f); } else if (ant) { const w = ant.j[k], n = Math.min(4, t - a.tk) / (a.tk - ant.tk); if (hip(x - w.x, z - w.z) < 4) { v = hip(x - w.x, z - w.z) / ((a.tk - ant.tk) * DT); x += (x - w.x) * n; z += (z - w.z) * n; } } const s = b && f > 0.5 ? b.j[k] : q; r.push({ x, z, r: g, v, ac: s.ac, at: s.ac ? s.at + (t - (s === q ? a.tk : b.tk)) : 0, ad: s.ad, ex: s.ex, am: s.am }); }
    const p = a.b, q = b?.b, bola = q && hip(q.x - p.x, q.z - p.z) < 6 ? { x: mist(p.x, q.x, f), y: mist(p.y, q.y, f), z: mist(p.z, q.z, f) } : { x: p.x, y: p.y, z: p.z }; bola.q = p.q; return { j: r, b: bola, w: a };
  }
  /** O quadro inteiro: os outros no passado, eu no presente, e a bola no tempo de quem está com ela. */
  quadro(agora, dt) {
    const w = this.ultima; if (!w) return null; const t = Math.min(this.tVe(agora), w.tk + 6), q = this.campo(t), eu = !this.guia && this.adianta() ? this.mostrado() : null; if (eu && q.j[this.quem]) Object.assign(q.j[this.quem], eu);
    let alvo = q.b, fonte = "ar"; const perto = w.b.q < 0 && this.quem >= 0 && eu && w.fs === "jogo" ? (w.b.al === this.quem || hip(w.b.x - eu.x, w.b.z - eu.z) < 7 ? 1 : 0) : 0; this.mistura += (perto - this.mistura) * (1 - Math.exp(-dt / 260));
    if (this.chutei?.b) { alvo = { ...this.chutei.b, q: -1 }; fonte = "chute"; } else if (eu && this.tenho()) { const b = {}; noPe({ ...eu, vx: this.j.vx, vz: this.j.vz }, b); alvo = { ...b, q: this.quem }; fonte = "eu"; }
    else if (this.mistura > 0.02 && w.b.q < 0) { const n = Math.max(0, Math.min(16, this.tMeu(agora) - w.tk)), b = { ...w.b }, c = chao(this.base), T = tamDe(this); let a = b; for (let i = 0; i < Math.ceil(n); i++) { a = { ...b }; bolaAnda(b, c, T); } const f = n ? n - Math.floor(n) || 1 : 1, m = this.mistura; alvo = { x: mist(alvo.x, mist(a.x, b.x, f), m), y: mist(alvo.y, mist(a.y, b.y, f), m), z: mist(alvo.z, mist(a.z, b.z, f), m), q: -1 }; fonte = "ar"; }
    if (this.vista && fonte !== this.fonte) { const d = [this.vista.x - alvo.x, this.vista.y - alvo.y, this.vista.z - alvo.z]; this.dBola = Math.hypot(...d) < 9 ? d : [0, 0, 0]; } this.fonte = fonte; const d = this.dBola; q.b = this.vista = { x: alvo.x + d[0], y: Math.max(0.11, alvo.y + d[1]), z: alvo.z + d[2], q: alvo.q }; q.agora = w; q.t = t; return q;
  }
  /** O que os botões querem dizer agora. */
  modo() { const w = this.ultima, p = w?.p[this.eu]; if (!p || p.j < 0) return w?.fs === "pen" ? "espera" : "nada"; if (w.fs === "pen") return "pen"; const meu = this.cfg.gente[this.eu].t; if (w.fs === "parada") return w.par.quem === p.j ? "cobra" : w.par.t === meu ? "apoio" : "defesa"; if (w.fs === "saida") return w.par?.quem === p.j ? "cobra" : "espera"; if (w.b.q === p.j) return "bola"; return (w.b.q >= 0 ? w.j[w.b.q].t : w.b.ut) === meu ? "apoio" : "defesa"; }
}
const agoraPassou = (k, w) => w.tk > k.tk0 + 60; import { TAM } from "./motor.js?v=33adc944dd"; const tamDe = (c) => TAM[c.cfg.tam];
