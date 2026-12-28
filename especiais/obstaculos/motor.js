// O motor da Corrida do Tombo: a mesma conta serve à sala (que decide), ao aparelho (que adianta) e ao robô (que ensaia antes de ir).
// Lugar em metros, 30 passos por segundo. Rumo 0 aponta para -z e cresce para a direita. Nada aqui usa sorteio, relógio ou tela.
export const TIQUE = 1000 / 30, DT = 1 / 30, RAIO = 0.42, ALTO = 1.25, VEL = 6.8, PULO = 8.6, G = 24, DEGRAU = 0.32;
export const PULA = 1, MERGULHA = 2, AGARRA = 4, DEVAGAR = 8;
export const NORMAL = 0, MERGULHO = 1, TOMBO = 2, CIPO = 3, FORA = 4, CHEGOU = 5, SAIU = 6; // o que o boneco está fazendo; de FORA em diante ele não está na pista
export const CHAO = 0, DISCO = 1, BATE = 2, ZONA = 3, NADA = 4; // o que a peça é para a física
const TAU = Math.PI * 2, SEN = [0], COS = [0]; for (let i = 0; i < 32; i++) { SEN.push(Math.sin((i * TAU) / 32)); COS.push(Math.cos((i * TAU) / 32)); }
/** Direção (1 a 32) de um vetor no chão; 0 = parado. */
export const rumoDe = (x, z) => (x || z ? ((Math.round((Math.atan2(x, -z) * 32) / TAU) + 32) % 32) + 1 : 0);
export const comando = (d, b = 0) => d | (b << 6);
const fr = (v) => v - Math.floor(v);

// ---------- como as peças andam ----------
/** Ondas de 0 a 1 (ou -1 a 1 no seno). pausa: vai, espera, volta, espera. bate: ameaça, dispara, segura e volta devagar. */
export function onda(o, f) {
  f = fr(f);
  if (o === "sen") return Math.sin(f * TAU);
  if (o === "pausa") return f < 0.3 ? suave(f / 0.3) : f < 0.5 ? 1 : f < 0.8 ? 1 - suave((f - 0.5) / 0.3) : 0;
  if (o === "bate") return f < 0.55 ? 0 : f < 0.62 ? (f - 0.55) / 0.07 : f < 0.72 ? 1 : 1 - suave((f - 0.72) / 0.28);
  return f < 0.5 ? f * 2 : 2 - f * 2; // vaivém reto
}
const suave = (k) => k * k * (3 - 2 * k);

/** Onde a peça está no passo t (pode ser quebrado, para o desenho). Piso: [vale, x, y, z, cos, sen, tomba u, tomba v]. Batedor: [vale, ponta A xyz, ponta B xyz]. */
export function pose(p, t, o) {
  const m = p.m; let on = 1, x = p.x, y = p.y, z = p.z, a = p.a, su = p.su, sv = p.sv;
  if (p.k === BATE) {
    let ax = x + p.ax, ay = y + p.ay, az = z + p.az, bx = x + p.bx, by = y + p.by, bz = z + p.bz;
    if (m) switch (m.t) {
      case "vai": { const k = onda(m.o, t / m.T + m.f), dx = m.dx * k, dy = m.dy * k, dz = m.dz * k; ax += dx; bx += dx; ay += dy; by += dy; az += dz; bz += dz; break; }
      case "gira": { const g = m.w * t + (m.ac ?? 0) * t * t + m.f, c = Math.cos(g), s = Math.sin(g), px = x + (m.px ?? 0), pz = z + (m.pz ?? 0), r = (X, Z) => [px + (X - px) * c - (Z - pz) * s, pz + (X - px) * s + (Z - pz) * c]; [ax, az] = r(ax, az); [bx, bz] = r(bx, bz); break; }
      case "pend": { const g = m.A * Math.sin((t / m.T + m.f) * TAU), s = Math.sin(g) * m.L, c = m.L - Math.cos(g) * m.L; ax += m.dx * s; bx += m.dx * s; az += m.dz * s; bz += m.dz * s; ay += c; by += c; break; }
      case "helice": { const g = m.w * t + m.f, c = Math.cos(g), s = Math.sin(g), r = (h, v) => [h * c - v * s, h * s + v * c], pa = r(p.ax * m.dx + p.az * m.dz, p.ay), pb = r(p.bx * m.dx + p.bz * m.dz, p.by); ax = x + pa[0] * m.dx; az = z + pa[0] * m.dz; ay = y + pa[1]; bx = x + pb[0] * m.dx; bz = z + pb[0] * m.dz; by = y + pb[1]; break; }
      case "lanca": { const q = fr(t / m.P + m.f) * m.P; if (q >= m.T || t < (m.de ?? 0)) on = 0; const k = Math.min(1, q / m.T), h = 4 * m.H * k * (1 - k), dx = m.dx * k, dy = m.dy * k + h, dz = m.dz * k; ax += dx; bx += dx; ay += dy; by += dy; az += dz; bz += dz; break; }
      case "passeia": { const dx = m.A * Math.sin(t * m.w1 + m.f), dz = m.B * Math.sin(t * m.w2 + m.f * 1.7); ax += dx; bx += dx; az += dz; bz += dz; if (t < (m.de ?? 0)) on = 0; break; }
    }
    o[0] = on; o[1] = ax; o[2] = ay; o[3] = az; o[4] = bx; o[5] = by; o[6] = bz; return o;
  }
  if (m) switch (m.t) {
    case "vai": { const k = onda(m.o, t / m.T + m.f); x += m.dx * k; y += m.dy * k; z += m.dz * k; break; }
    case "gira": { const g = m.w * t + (m.ac ?? 0) * t * t + m.f; a += g; if (m.px || m.pz) { const c = Math.cos(g), s = Math.sin(g), px = x + m.px, pz = z + m.pz; x = px - m.px * c + m.pz * s; z = pz - m.px * s - m.pz * c; } break; }
    case "roda": { const g = (t / m.T + m.f) * TAU, h = Math.sin(g) * m.r; x += m.dx * h; z += m.dz * h; y -= Math.cos(g) * m.r; break; }
    case "pisca": on = fr(t / m.T + m.f) < m.d ? 1 : 0; break;
    case "acaba": on = t < m.em ? 1 : 0; break;
    case "inclina": { const g = m.A * Math.sin((t / m.T + m.f) * TAU) * Math.min(1, t / 60 + (m.ja ?? 0)); if (m.lado) su = g; else sv = g; if (m.B) su = m.B * Math.sin((t / m.T2 + m.f) * TAU) * Math.min(1, t / 60); break; }
    case "lanca": { const q = fr(t / m.P + m.f) * m.P; if (q >= m.T || t < (m.de ?? 0)) on = 0; const k = Math.min(1, q / m.T); x += m.dx * k; y += m.dy * k; z += m.dz * k; break; }
  }
  o[0] = on; o[1] = x; o[2] = y; o[3] = z; o[4] = Math.cos(a); o[5] = Math.sin(a); o[6] = su; o[7] = sv; return o;
}
const VOLTA = 64;
/** Nas arenas de sobreviver os perigos andam cada vez mais depressa: o relógio deles adianta. */
export const pressa = (p, t) => (p.acel && t > p.acel ? t + (t - p.acel) ** 2 / 2400 : t);
/** A pose de um passo inteiro, guardada: todo mundo que passa por perto usa a mesma conta. Devolve onde ela começa em p.q. */
export function noPasso(p, t) {
  if (!p.m) return 0;
  const k = t & (VOLTA - 1); if (p.qt[k] !== t) { pose(p, p.acel ? pressa(p, t) : t, TMP); p.q.set(TMP, k * 8); p.qt[k] = t; } return k * 8;
}
const TMP = new Float64Array(8);
export function aprontar(p) { if (p.m) { p.q = new Float64Array(8 * VOLTA); p.qt = new Int32Array(VOLTA).fill(-99999); } else p.q = Float64Array.from(pose(p, 0, TMP)); }

// ---------- a memória das cores e figuras ----------
/** Em que volta estamos e o que ela pede: 0 olhar, 1 correr para o certo, 2 sumiu o errado. As voltas vão ficando mais curtas. */
export function memoriaEm(mem, t) {
  let k = 0, x = t - mem.de; if (x < 0) return { k: 0, fase: 0, x: x, dura: mem.olha };
  for (; k < mem.voltas; k++) { const f = Math.max(0.62, 1 - k * 0.07), a = Math.round(mem.olha * f), b = Math.round(mem.corre * f), c = mem.some; if (x < a) return { k, fase: 0, x, dura: a }; x -= a; if (x < b) return { k, fase: 1, x, dura: b }; x -= b; if (x < c) return { k, fase: 2, x, dura: c }; x -= c; }
  return { k: mem.voltas, fase: 3, x, dura: 1e9 };
}

/** A peça está de pé para este mundo? Aqui entra o que mudou no jogo: piso pisado, porta aberta, cor chamada. */
export function solida(p, M, t) {
  if (!p.muda) return true;
  const e = M.est[p.i];
  if (p.cai) return !(e !== undefined && t - e >= p.cai && !(p.volta && t - e >= p.volta));
  if (p.sec) return !(e > 0 && t - e >= 3);
  if (p.porta) return e === undefined ? !M.otim : e < 0;
  if (p.espuma) return e === undefined || t <= e;
  if (p.trava) { for (const b of p.trava) if (M.est[b] === undefined) return true; return false; }
  if (p.mem !== undefined) { const s = memoriaEm(M.pista.mem, t); if (s.fase !== 2) return true; const q = M.cham[s.k]; return q === undefined || (M.pista.mem.rot[s.k][p.mem] === q) !== !!M.pista.mem.nao; }
  return true;
}
/** A altura do piso no ponto (u, v) da peça. */
const topo = (p, y, su, sv, u, v) => { let h = y + su * u + sv * v; if (p.cu) h += Math.sqrt(Math.max(0.01, p.cu * p.cu - u * u)) - p.cu; if (p.cv) h += Math.sqrt(Math.max(0.01, p.cv * p.cv - v * v)) - p.cv; return h; };

// ---------- o boneco ----------
export const corpoNovo = (x, y, z, a, facil = 0) => ({ x, y, z, vx: 0, vy: 0, vz: 0, a, st: NORMAL, tm: 0, ch: 0, gr: -1, bt: 0, im: 0, seg: -1, sg: 0, rec: 0, cp: 0, ri: 0, f: facil, cmd: 0, qd: 0, vo: 0 });

function tombar(M, i, c, passos, forca = 1) {
  if (c.im > 0 || c.st >= FORA) return false;
  if (c.f) passos = Math.round(passos * 0.5); c.st = TOMBO; c.tm = passos; c.im = passos + 24; c.seg = -1; if (!M.ens) M.ev.push(["t", i, Math.round(forca * 10)]); return true;
}
/** Velocidade do piso p no ponto (x, z), entre o passo anterior e este. */
const VP = [0, 0, 0];
function velPiso(p, t, x, z) {
  VP[0] = VP[1] = VP[2] = 0; const m = p.m;
  if (m && m.t !== "pisca" && m.t !== "acaba") { const o = noPasso(p, t), q = p.q, x1 = q[o + 1], y1 = q[o + 2], z1 = q[o + 3], c1 = q[o + 4], s1 = q[o + 5], a = noPasso(p, t - 1); if (q[a]) { const dx = x - x1, dz = z - z1, c = c1 * q[a + 4] + s1 * q[a + 5], s = s1 * q[a + 4] - c1 * q[a + 5]; VP[0] = (x - (q[a + 1] + dx * c + dz * s)) * 30; VP[1] = (y1 - q[a + 2]) * 30; VP[2] = (z - (q[a + 3] - dx * s + dz * c)) * 30; } }
  if (p.bu || p.bv) { const o = noPasso(p, t), c = p.q[o + 4], s = p.q[o + 5]; const bv = p.bac ? p.bv * (1 + p.bac * t) : p.bv ?? 0, bu = p.bu ?? 0; VP[0] += bu * c + bv * s; VP[2] += bu * s - bv * c; }
  return VP;
}

/** Um passo de um boneco. `M.ens`: é ensaio de robô, não muda o mundo. */
export function passoCorpo(M, i, c, cmd) {
  const P = M.pista, t = M.p, d = cmd & 63, b = cmd >> 6, bt = b & ~c.bt; c.bt = b & 7; c.cmd = cmd;
  if (c.im > 0) c.im--; if (c.rec > 0) c.rec--;
  if (c.st >= FORA) { if (c.st === FORA && c.tm > 0) c.tm--; return; }
  const L = P.perto(c.x, c.z); let ux = d ? SEN[d] : 0, uz = d ? -COS[d] : 0, vel = VEL * (b & DEVAGAR ? 0.5 : 1), gelo = 0, ax = 0, ay = 0, az = 0, sopro = 0;

  if (c.st === CIPO) { // pendurado: vai com a corda até soltar
    const p = P.pecas[c.gr], o = noPasso(p, t), q = p.q, x1 = q[o + 4], y1 = q[o + 5], z1 = q[o + 6], a = noPasso(p, t - 1); c.vx = (x1 - q[a + 4]) * 30; c.vy = (y1 - q[a + 5]) * 30; c.vz = (z1 - q[a + 6]) * 30; c.x = x1; c.y = y1 - 1; c.z = z1; c.tm++; if (d) c.a = Math.atan2(ux, -uz);
    if (bt & PULA || c.tm > 260) { c.st = NORMAL; c.gr = -1; c.ch = 9; c.rec = 14; c.vx = c.vx * 0.9 + ux * 3.6; c.vz = c.vz * 0.9 + uz * 3.6; c.vy = Math.max(0, c.vy) * 0.5 + 6.4; if (!M.ens) M.ev.push(["p", i]); }
    return;
  }

  // zonas: vento, lama, sopro
  for (let n = 0; n < L.length; n++) {
    const p = L[n]; if (p.k !== ZONA) continue; const o = noPasso(p, t), q = p.q; if (!q[o]) continue;
    const dx = c.x - q[o + 1], dz = c.z - q[o + 3], u = dx * q[o + 4] + dz * q[o + 5], v = dx * q[o + 5] - dz * q[o + 4]; if (Math.abs(u) > p.hw || Math.abs(v) > p.hl || c.y < q[o + 2] - 0.1 || c.y > q[o + 2] + p.h) continue;
    if (p.lama) vel *= p.lama; if (p.gelo) gelo = 1;
    if (p.vx || p.vy || p.vz) { const k = c.f ? 0.6 : 1; ax += p.vx * k; az += p.vz * k; if (p.vy) sopro = Math.max(sopro, p.vy); }
    if (p.puxa) { const l = Math.hypot(dx, dz) || 1, k = p.puxa * (c.f ? 0.55 : 1) * (1 - l / (p.hw * 1.45)); if (k * p.puxa > 0) { ax -= (dx / l) * k; az -= (dz / l) * k; } }
    if (p.pulsa && c.ch < 3 && c.st < CIPO) { c.vy = p.pulsa; c.ch = 9; c.y += 0.05; if (!M.ens) M.ev.push(["m", i, p.i]); }
  }
  for (const q of M.tr) { const e = t - q[3], l = Math.hypot(c.x - q[1], c.z - q[2]); if (e < 0) continue; if (q[0] === 0) { if (l < 1.5 && e < 150) gelo = 1; } else if (q[0] === 1) { if (l < 2.6 && e < 26) { ax += q[4] * 17; az += q[5] * 17; } } else if (l < 1.8 && e === 24) { const k = 4 / (l || 1); c.vx += (c.x - q[1]) * k; c.vz += (c.z - q[2]) * k; if (!c.f) tombar(M, i, c, 14); } }

  // em cima de quê?
  const noChao = c.ch === 0 && c.gr >= 0, g = noChao ? P.pecas[c.gr] : null; let gx = 0, gz = 0;
  if (g) { const w = velPiso(g, t, c.x, c.z); gx = w[0]; gz = w[2]; if (g.gelo) gelo = 1; if (g.lama) vel *= g.lama; }
  if (c.seg >= 0) vel *= 0.62; if (c.sg > 0) { vel *= 0.5; c.sg--; }

  if (noChao) { gx += ax * 0.24; gz += az * 0.24; ax = az = 0; } if (c.vo > 0) c.vo--; // no chão o vento arrasta; no ar ele acelera

  // o que a pessoa quer
  if (c.st === TOMBO) { c.tm--; const k = noChao ? 5 : 0.3; c.vx += (gx - c.vx) * Math.min(1, k * DT); c.vz += (gz - c.vz) * Math.min(1, k * DT); if (c.tm <= 0 && (c.ch < 4 || c.tm < -45)) { c.st = NORMAL; c.tm = 0; } }
  else if (c.st === MERGULHO) { if (noChao) { const k = gelo ? 0.6 : 4.2; c.vx += (gx - c.vx) * k * DT; c.vz += (gz - c.vz) * k * DT; if (--c.tm <= 0) { c.st = NORMAL; c.tm = 0; c.rec = Math.max(c.rec, 6); } } else { c.vx += ux * 5 * DT; c.vz += uz * 5 * DT; } }
  else {
    const forca = (noChao ? (gelo ? 9 : 62) : c.vo > 0 ? 5 : 21) * DT, alvo = noChao ? vel : Math.max(vel, c.vx * ux + c.vz * uz), qx = gx + ux * alvo - c.vx, qz = gz + uz * alvo - c.vz, l = Math.hypot(qx, qz); if ((noChao || d) && l > 0) { const k = Math.min(1, forca / l); c.vx += qx * k; c.vz += qz * k; } else if (!noChao) { c.vx *= 0.995; c.vz *= 0.995; }
    if (d) c.a = Math.atan2(ux, -uz);
    if (bt & PULA) c.qd = 5; else if (c.qd > 0) c.qd--; // apertou um pouco antes de chegar ao chão: vale
    if (c.qd > 0 && c.ch < (c.f ? 7 : 4)) { c.vy = PULO * (c.f ? 1.04 : 1) + (g ? Math.max(0, VP[1]) * 0.7 : 0); c.ch = 9; c.gr = -1; c.qd = 0; if (!M.ens) M.ev.push(["p", i]); }
    else if (bt & MERGULHA && c.rec === 0) { const s = Math.sin(c.a), k = -Math.cos(c.a); c.st = MERGULHO; c.tm = 13; c.rec = 26; c.qd = 0; c.vx = c.vx * 0.35 + s * 7.4; c.vz = c.vz * 0.35 + k * 7.4; c.vy = Math.max(c.vy * 0.5, 0) + (c.ch < 4 ? 3.6 : 2.6); if (c.ch < 4) c.ch = 9; if (!M.ens) M.ev.push(["d", i]); }
  }
  c.vx += ax * DT; c.vz += az * DT;
  if (sopro) c.vy += Math.max(-1, Math.min(1, (sopro - c.vy) / 3)) * 46 * DT - 0; else c.vy -= G * DT; c.vy += ay * DT; if (c.vy < -19) c.vy = -19;

  const y0 = c.y; c.x += c.vx * DT; c.y += c.vy * DT; c.z += c.vz * DT;
  const alto = c.st === MERGULHO ? 0.62 : c.st === TOMBO ? 0.8 : ALTO; let melhor = -1e9, piso = null;

  for (let n = 0; n < L.length; n++) {
    const p = L[n]; if (p.k > DISCO) continue; const o = noPasso(p, t), q = p.q; if (!q[o] || !solida(p, M, t)) continue;
    const X = q[o + 1], Y = q[o + 2], Z = q[o + 3], cs = q[o + 4], sn = q[o + 5], su = p.gang ? 0 : q[o + 6], sv = p.gang ? (M.din[p.i]?.[0] ?? 0) : q[o + 7], dx = c.x - X, dz = c.z - Z; let u = dx * cs + dz * sn, v = dx * sn - dz * cs, fora, nu = 0, nv = 0, cu, cv;
    if (p.k === DISCO) { const l = Math.hypot(u, v); fora = l - p.r; if (fora > RAIO) continue; nu = l ? u / l : 1; nv = l ? v / l : 0; const k = l > p.r ? p.r / l : 1; cu = u * k; cv = v * k; }
    else { const eu = Math.abs(u) - p.hw, ev = Math.abs(v) - p.hl; if (eu > RAIO || ev > RAIO) continue; cu = Math.max(-p.hw, Math.min(p.hw, u)); cv = Math.max(-p.hl, Math.min(p.hl, v)); if (eu > 0 || ev > 0) { nu = u - cu; nv = v - cv; fora = Math.hypot(nu, nv); if (fora > RAIO) continue; nu /= fora; nv /= fora; } else if (eu > ev) { nu = u < 0 ? -1 : 1; fora = eu; } else { nv = v < 0 ? -1 : 1; fora = ev; } }
    const ty = topo(p, Y, su, sv, cu, cv), fundo = Y - p.h;
    if (c.y >= ty - DEGRAU || y0 >= ty - DEGRAU * 0.9) { // por cima
      if (fora < 0.2 && ty > melhor && (c.y <= ty + 0.01 || (noChao && c.vy <= 0.5 && c.y <= ty + 0.34))) { melhor = ty; piso = p; }
      continue;
    }
    if (c.y + alto <= fundo) continue;
    const w = velPiso(p, t, c.x, c.z), wy = p.m ? w[1] : 0, wx = p.m ? w[0] : 0, wz = p.m ? w[2] : 0;
    if (p.esm && wy < -1 && fora < 0 && c.y + alto * 0.5 < fundo + 0.7) { if (tombar(M, i, c, 26)) { c.vx = c.vz = 0; if (!M.ens) M.ev.push(["a", i]); } continue; }
    if (p.esm && c.st === TOMBO) continue;
    if (fora < 0.1 && c.y + alto * 0.6 < fundo) { if (c.vy > wy) c.vy = Math.min(c.vy, wy); c.y = Math.min(c.y, fundo - alto); continue; } // cabeça no teto
    // de lado: empurra para fora
    const nx = nu * cs + nv * sn, nz = nu * sn - nv * cs, pen = RAIO - fora; c.x += nx * pen; c.z += nz * pen; const vn = (c.vx - wx) * nx + (c.vz - wz) * nz;
    if (p.porta && !M.ens && M.falsas && M.est[p.i] === undefined) { M.est[p.i] = M.falsas.includes(p.i) ? -t : t; M.ev.push([M.est[p.i] > 0 ? "q" : "f", i, p.i]); }
    if (p.espuma && !M.ens && M.est[p.i] === undefined) { M.est[p.i] = t; M.ev.push(["q", i, p.i]); }
    if (p.espuma) { c.vx *= 0.75; c.vz *= 0.75; continue; }
    if (vn < 0) { const k = -vn * (1 + (p.quica ?? 0)); c.vx += nx * k; c.vz += nz * k; if (p.tomba && Math.abs(wx * nx + wz * nz) > 2.5) { c.vy = 4.5; if (!tombar(M, i, c, p.tomba)) { c.vx += nx * 2; c.vz += nz * 2; } } }
    if (p.fresta && c.f && noChao && c.rec === 0 && c.st === NORMAL && ux * nx + uz * nz < -0.5) { c.st = MERGULHO; c.tm = 13; c.rec = 26; c.vx = -nx * 7.4; c.vz = -nz * 7.4; }
    // beirada: agarrar, mergulhar ou o modo Fácil ajudam a subir
    if (ty - c.y < (c.f ? 1.25 : 1.05) && !p.liso && c.ch > 2 && c.vy < 4 && ux * nx + uz * nz < -0.35 && (b & AGARRA || c.f || c.st === MERGULHO) && c.st !== TOMBO) { c.vy = Math.sqrt(2 * G * (ty - c.y + 0.18)); c.st = NORMAL; if (!M.ens) M.ev.push(["b", i]); }
  }
  if (piso && c.vy <= Math.max(0.6, velPiso(piso, t, c.x, c.z)[1] + 0.6)) {
    const p = piso, queda = -c.vy; c.y = melhor;
    if (p.mola) { c.vy = p.mola; c.ch = 9; c.gr = -1; if (c.st === MERGULHO) c.st = NORMAL; if (!M.ens) M.ev.push(["m", i, p.i]); }
    else if (p.joga) { c.vx = p.joga[0]; c.vy = p.joga[1]; c.vz = p.joga[2]; c.vo = p.joga[3]; c.ch = 9; c.gr = -1; c.st = NORMAL; c.y += 0.05; c.a = Math.atan2(c.vx, -c.vz); if (!M.ens) M.ev.push(["l", i, p.i]); }
    else {
      if (c.ch > 6 && queda > 9 && !M.ens) M.ev.push(["c", i]);
      c.vy = Math.max(p.m ? VP[1] : 0, 0) * 0.5; c.ch = 0; c.gr = p.i;
      const o = noPasso(p, t), q = p.q, cs = q[o + 4], sn = q[o + 5], dx = c.x - q[o + 1], dz = c.z - q[o + 3], u = dx * cs + dz * sn, v = dx * sn - dz * cs; let su = p.gang ? 0 : q[o + 6], sv = p.gang ? (M.din[p.i]?.[0] ?? 0) : q[o + 7];
      if (p.cu) su -= u / Math.sqrt(Math.max(0.05, p.cu * p.cu - u * u)); if (p.cv) sv -= v / Math.sqrt(Math.max(0.05, p.cv * p.cv - v * v));
      const s = Math.hypot(su, sv), k = p.gelo || gelo ? 0.8 : c.st === TOMBO || c.st === MERGULHO ? 0.7 : s > 0.24 ? 0.55 : 0; if (k && s) { const f = G * k * DT * (c.f ? 0.6 : 1); c.vx -= (su * cs + sv * sn) * f; c.vz -= (su * sn - sv * cs) * f; }
      if (!M.ens) {
        if (p.cai) { const e = M.est[p.i]; if (e === undefined || (p.volta && t - e >= p.volta)) { M.est[p.i] = t; M.ev.push(["e", i, p.i]); } }
        else if (p.sec && M.falsas) { if (M.est[p.i] === undefined) { M.est[p.i] = M.falsas.includes(p.i) ? t : -t; M.ev.push([M.est[p.i] > 0 ? "x" : "o", i, p.i]); } }
        else if (p.botao && M.est[p.i] === undefined && (p.antes === undefined || M.est[p.antes] !== undefined)) { M.est[p.i] = t; M.ev.push(["o", i, p.i]); }
        if (p.pinta && M.times && M.dono) { const q2 = M.times[i]; if (M.dono[p.i] !== q2) { M.dono[p.i] = q2; M.ev.push(["i", i, p.i]); } }
      }
    }
  } else { if (c.ch < 60) c.ch++; if (c.ch > 3) c.gr = -1; }

  // o que bate
  const h0 = c.y + Math.min(RAIO, alto / 2), h1 = c.y + Math.max(alto - RAIO, alto / 2);
  for (let n = 0; n < L.length; n++) {
    const p = L[n]; if (p.k !== BATE) continue; const o = noPasso(p, t), q = p.q; if (!q[o]) continue; const A0 = q[o + 1], A1 = q[o + 2], A2 = q[o + 3], ex = q[o + 4] - A0, ey = q[o + 5] - A1, ez = q[o + 6] - A2;
    if (p.cipo) { if (c.st === TOMBO || c.rec > 0 || c.ch < 2) continue; const X = q[o + 4], Y = q[o + 5], Z = q[o + 6]; if (Math.hypot(c.x - X, c.z - Z) < (c.f ? 1.35 : 1.05) && c.y + 1 > Y - 1.1 && c.y + 1 < Y + 1.6) { c.st = CIPO; c.gr = p.i; c.tm = 0; c.ch = 9; if (!M.ens) M.ev.push(["g", i]); return; } continue; }
    // o ponto do batedor mais perto do corpo em pé
    const ee = ex * ex + ey * ey + ez * ez, hy = (h0 + h1) / 2; let k = ee ? ((c.x - A0) * ex + (hy - A1) * ey + (c.z - A2) * ez) / ee : 0; k = k < 0 ? 0 : k > 1 ? 1 : k; let py = A1 + ey * k; const my = py < h0 ? h0 : py > h1 ? h1 : py; if (ee) { k = ((c.x - A0) * ex + (my - A1) * ey + (c.z - A2) * ez) / ee; k = k < 0 ? 0 : k > 1 ? 1 : k; py = A1 + ey * k; }
    const X = A0 + ex * k, Z = A2 + ez * k; let nx = c.x - X, ny = my - py, nz = c.z - Z, l = Math.hypot(nx, ny, nz); const R = p.R + RAIO; if (l >= R) continue; if (l < 1e-6) { nx = 1; l = 1; } nx /= l; ny /= l; nz /= l;
    const a = noPasso(p, t - 1), vivo = q[a], wx = vivo ? (X - (q[a + 1] + (q[a + 4] - q[a + 1]) * k)) * 30 : 0, wy = vivo ? (py - (q[a + 2] + (q[a + 5] - q[a + 2]) * k)) * 30 : 0, wz = vivo ? (Z - (q[a + 3] + (q[a + 6] - q[a + 3]) * k)) * 30 : 0;
    const hor = Math.hypot(nx, nz), pen = R - l; if (hor > 0.05) { const s = pen / Math.max(0.35, hor); c.x += (nx / hor) * s; c.z += (nz / hor) * s; } if (ny > 0.75 && c.vy < 0) c.y += pen;
    const bruto = wx * nx + wy * ny + wz * nz, vn = bruto - (c.vx * nx + c.vy * ny + c.vz * nz); if (vn <= 0) continue; const f = c.f ? 0.6 : 1, fo = (vn * (p.forca ?? 1.1) + (p.quica ?? 0)) * f; const hx = hor > 0.05 ? nx / hor : 1, hz = hor > 0.05 ? nz / hor : 0;
    c.vx += hx * fo; c.vz += hz * fo; const v = Math.hypot(c.vx, c.vz), max = 15 * f; if (v > max) { c.vx *= max / v; c.vz *= max / v; }
    if (p.quica && !p.tomba) { c.vy = Math.max(c.vy, 3 * f); c.ch = 9; if (!M.ens) M.ev.push(["n", i, p.i]); } else if (p.tomba && bruto > 1.6 && tombar(M, i, c, p.tomba, vn / 10)) { c.vy = Math.max(c.vy, Math.min(7.5, 3.2 + vn * 0.25) * f); c.ch = 9; }
  }
  for (const q of M.bolas) { const dx = c.x - q[0], dz = c.z - q[2], dy = c.y + 0.6 - q[1], l = Math.hypot(dx, dy, dz), R = q[6] + RAIO; if (l < R && l > 0) { const hor = Math.hypot(dx, dz) || 1, s = (R - l) * 0.6; c.x += (dx / hor) * s; c.z += (dz / hor) * s; if (!M.ens) { const k = -(R - l) * 9; q[3] += (dx / hor) * k; q[5] += (dz / hor) * k; if (c.st === MERGULHO) { q[3] += c.vx * 0.12; q[5] += c.vz * 0.12; } } } }
  if (c.y < P.fundoDe(c)) { c.st = FORA; c.tm = c.f ? 16 : 26; c.seg = -1; c.vx = c.vy = c.vz = 0; if (!M.ens) M.ev.push(["k", i]); }
}

/** Uns com os outros: ninguém ocupa o mesmo lugar, mergulho derruba, quem agarra segura. */
function encontros(M) {
  const C = M.c, n = C.length;
  for (let i = 0; i < n; i++) { const a = C[i]; if (a.st >= CIPO) continue; for (let j = i + 1; j < n; j++) {
    const b = C[j]; if (b.st >= CIPO) continue; let dx = b.x - a.x, dz = b.z - a.z; const dy = b.y - a.y; if (dx > 0.9 || dx < -0.9 || dz > 0.9 || dz < -0.9 || dy > 1.2 || dy < -1.2) continue; let l = Math.hypot(dx, dz); if (l >= 0.84) continue; if (l < 0.01) { dx = 0.01 * (i & 1 ? 1 : -1); dz = 0.01; l = 0.014; }
    dx /= l; dz /= l; const pen = (0.84 - l) * 0.3; a.x -= dx * pen; a.z -= dz * pen; b.x += dx * pen; b.z += dz * pen;
    const vn = (a.vx - b.vx) * dx + (a.vz - b.vz) * dz; if (vn > 0) { const k = vn * 0.42; a.vx -= dx * k; a.vz -= dz * k; b.vx += dx * k; b.vz += dz * k; }
    for (const [p, q, s, w] of [[a, b, 1, j], [b, a, -1, i]]) if (p.st === MERGULHO && q.st !== MERGULHO && vn > 3.2 && !q.f) { q.vx += dx * s * 2.6; q.vz += dz * s * 2.6; q.vy = Math.max(q.vy, 2.6); tombar(M, w, q, 16); }
  } }
  for (let i = 0; i < n; i++) { const a = C[i];
    if (a.seg >= 0) { const b = C[a.seg]; if (!(a.bt & AGARRA) || a.st !== NORMAL || !b || b.st >= CIPO || --a.tm <= 0 || Math.hypot(b.x - a.x, b.z - a.z) > 1.7 || Math.abs(b.y - a.y) > 1.2) { a.seg = -1; a.rec = 45; a.tm = 0; } else { b.sg = 2; const dx = a.x + Math.sin(a.a) * 0.85 - b.x, dz = a.z - Math.cos(a.a) * 0.85 - b.z; b.vx += dx * 0.8; b.vz += dz * 0.8; } }
    else if (a.bt & AGARRA && a.st === NORMAL && a.rec === 0 && !M.ens) { let m = 1.35, q = -1; const s = Math.sin(a.a), k = -Math.cos(a.a); for (let j = 0; j < n; j++) { if (j === i) continue; const b = C[j]; if (b.st >= CIPO || Math.abs(b.y - a.y) > 1) continue; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < m && (dx * s + dz * k) / (l || 1) > 0.45) { m = l; q = j; } } if (q >= 0) { a.seg = q; a.tm = C[q].f ? 14 : 40; M.ev.push(["s", i, q]); } }
  }
}

/** As bolas grandes dos jogos em equipe. */
function passoBola(M, q) {
  const P = M.pista, r = q[6]; q[4] -= G * DT; const l = Math.hypot(q[3], q[5]), max = P.arena?.pesada ?? 8; if (l > max) { q[3] *= max / l; q[5] *= max / l; } q[3] *= 0.988; q[5] *= 0.988; q[0] += q[3] * DT; q[1] += q[4] * DT; q[2] += q[5] * DT; let piso = false;
  for (const p of P.perto(q[0], q[2])) { if (p.k > DISCO) continue; const o = noPasso(p, M.p), w = p.q; if (!w[o] || !solida(p, M, M.p)) continue; const cs = w[o + 4], sn = w[o + 5], dx = q[0] - w[o + 1], dz = q[2] - w[o + 3], u = dx * cs + dz * sn, v = dx * sn - dz * cs; let cu, cv; if (p.k === DISCO) { const k = Math.hypot(u, v), f = k > p.r ? p.r / k : 1; cu = u * f; cv = v * f; } else { cu = Math.max(-p.hw, Math.min(p.hw, u)); cv = Math.max(-p.hl, Math.min(p.hl, v)); }
    const ty = topo(p, w[o + 2], w[o + 6], w[o + 7], cu, cv), fora = Math.hypot(u - cu, v - cv), nu = u - cu, nv = v - cv; if (fora > r) continue;
    if (q[1] - r * 0.45 >= ty) { if (fora < r * 0.6 && q[1] - r <= ty) { q[1] = ty + r; if (q[4] < 0) q[4] = q[4] < -3 ? -q[4] * 0.35 : 0; piso = true; q[3] -= (w[o + 6] * cs + w[o + 7] * sn) * G * 0.5 * DT; q[5] -= (w[o + 6] * sn - w[o + 7] * cs) * G * 0.5 * DT; } }
    else if (q[1] > w[o + 2] - p.h) { const pen = r - fora, a = fora ? nu / fora : 0, b = fora ? nv / fora : 1, nx = a * cs + b * sn, nz = a * sn - b * cs; q[0] += nx * pen; q[2] += nz * pen; const vn = q[3] * nx + q[5] * nz; if (vn < 0) { q[3] -= nx * vn * 1.55; q[5] -= nz * vn * 1.55; } } }
  void piso;
}

/** Um passo do mundo inteiro. cmds[i]: o que cada um está apertando. */
export function andar(M, cmds) {
  M.p++; M.ev = [];
  for (const p of M.pista.gangs) { // a gangorra pesa para onde tem mais gente
    const g = M.din[p.i] ??= [0, 0]; let f = 0; for (const c of M.c) if (c.gr === p.i && c.ch === 0) f += Math.max(-1, Math.min(1, ((c.x - p.x) * Math.sin(p.a) - (c.z - p.z) * Math.cos(p.a)) / p.hl)); g[1] += (-f * 0.011 / (1 + Math.abs(f) * 0.35) - g[0] * 0.012); g[1] *= 0.93; g[0] += g[1]; if (Math.abs(g[0]) > p.gang) { g[0] = Math.sign(g[0]) * p.gang; g[1] = 0; } g[0] = Math.round(g[0] * 1e4) / 1e4; g[1] = Math.round(g[1] * 1e5) / 1e5; }
  for (let i = 0; i < M.c.length; i++) passoCorpo(M, i, M.c[i], cmds[i] ?? 0);
  encontros(M);
  for (const q of M.bolas) passoBola(M, q);
  if (M.tr.length && M.p - M.tr[0][3] > 160) M.tr.shift();
}
export const mundoNovo = (pista) => ({ pista, p: 0, c: [], est: {}, din: {}, bolas: [], cham: [], tr: [], ev: [], falsas: null, times: null, dono: null });
export const copiarCorpo = (c) => ({ ...c });

/** Quanto do caminho o boneco já andou, em metros. Procura só perto de onde ele estava. */
export function progresso(P, c, larga = false) {
  const R = P.rota, n = R.length - 1; if (n < 1) return 0; let m = 1e9, s = 0, k = c.ri; const de = larga ? 0 : Math.max(0, c.ri - 2), ate = larga ? n : Math.min(n, c.ri + 4);
  for (let i = de; i < ate; i++) { const a = R[i], b = R[i + 1], ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z, l2 = ex * ex + ey * ey + ez * ez || 1; let f = ((c.x - a.x) * ex + (c.y - a.y) * ey + (c.z - a.z) * ez) / l2; f = f < 0 ? 0 : f > 1 ? 1 : f; const d = Math.hypot(c.x - a.x - ex * f, (c.y - a.y - ey * f) * 1.4, c.z - a.z - ez * f); if (d < m - 0.01) { m = d; s = a.s + Math.sqrt(l2) * f; k = i; } }
  c.ri = k; return s;
}

// ---------- o recado curto: cada boneco em 30 letras ----------
const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", VALOR = new Map([...LETRAS].map((l, i) => [l, i]));
const poe = (v, n) => { let r = ""; for (let i = 0; i < n; i++) { r = LETRAS[v & 63] + r; v = Math.floor(v / 64); } return r; };
const num = (v, max) => Math.max(0, Math.min(max, Math.round(v)));
export function empacotar(c, i) { // o lugar em centímetros, a velocidade em 2 cm/s
  if (c.st >= CHEGOU) return LETRAS[i] + LETRAS[c.st];
  return LETRAS[i] + LETRAS[c.st] + poe(num(c.x * 100 + 131072, 262143), 3) + poe(num(c.y * 100 + 131072, 262143), 3) + poe(num(c.z * 100 + 131072, 262143), 3) + poe(num(c.vx * 50 + 2048, 4095), 2) + poe(num(c.vy * 50 + 2048, 4095), 2) + poe(num(c.vz * 50 + 2048, 4095), 2) + poe(num(((c.a / TAU + 2) % 1) * 64, 63), 1) + poe(num(c.tm + 60, 4095), 2) + poe(num(c.ch, 15) * 4 + (c.f ? 1 : 0) + (c.qd > 0 ? 2 : 0), 1) + poe(num(c.im, 63), 1) + poe(num(c.rec, 63), 1) + poe(c.gr + 1, 2) + poe(c.seg + 1, 1) + poe(num(c.cmd, 4095), 2) + poe(num(c.ri, 4095), 2) + poe(num(c.vo, 63), 1);
}
export function desempacotar(t, C) {
  let k = 0; const le = (n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 64 + VALOR.get(t[k++]); return v; };
  while (k < t.length) { const i = le(1), st = le(1), c = (C[i] ??= corpoNovo(0, 0, 0, 0)); c.st = st; if (st >= CHEGOU) continue; c.x = (le(3) - 131072) / 100; c.y = (le(3) - 131072) / 100; c.z = (le(3) - 131072) / 100; c.vx = (le(2) - 2048) / 50; c.vy = (le(2) - 2048) / 50; c.vz = (le(2) - 2048) / 50; c.a = (le(1) / 64) * TAU; c.tm = le(2) - 60; const f = le(1); c.ch = f >> 2; c.f = f & 1; c.qd = f & 2 ? 3 : 0; c.im = le(1); c.rec = le(1); c.gr = le(2) - 1; c.seg = le(1) - 1; c.cmd = le(2); c.bt = (c.cmd >> 6) & 7; c.ri = le(2); c.vo = le(1); c.sg = 0; }
  return C;
}
