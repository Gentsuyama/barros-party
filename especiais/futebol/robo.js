// Os robôs. Pensam dentro do motor, com a mesma conta em todo aparelho: nada deles passa pela rede, e a previsão também acerta o que eles vão fazer.
// Cada time decide junto: um vai na bola, um acompanha para o rebote, um fica entre a bola e o próprio gol. Gente conta na divisão, e quem está perto da bola tem a vez.
import { codigo, FREIO, JOGA, PODER, PULA, rolar, sorte, TURBO } from "./motor.js?v=54c78d4f9d";

/** Os quatro níveis: força do pé, erro da pontaria (m), se usa turbo, se pula, se dá cambalhota na bola, de quantas em quantas decisões pensa, quanto adivinha à frente. */
const NIVEL = [null,
  { pe: 0.62, erro: 4.2, turbo: 0, pulo: 0, gira: 0, cada: 4, ve: 14, defesa: 0.4 },
  { pe: 0.82, erro: 2.2, turbo: 0.35, pulo: 0.5, gira: 0, cada: 2, ve: 26, defesa: 0.7 },
  { pe: 1, erro: 1, turbo: 0.8, pulo: 1, gira: 0.5, cada: 1, ve: 40, defesa: 0.9 },
  { pe: 1, erro: 0.3, turbo: 1, pulo: 1, gira: 1, cada: 1, ve: 50, defesa: 1 }];
export const NOMES_NIVEL = [null, "Soneca", "Esperto", "Craque", "Foguete"];
const TQ = 5, DTQ = 1 / 20, N = 50, cam = new Float64Array(N * 3), bb = { p: [0, 0, 0], v: [0, 0, 0], w: [0, 0, 0] };
const corta = (v, a, b) => (v < a ? a : v > b ? b : v), hip = (a, b) => Math.sqrt(a * a + b * b);

/** Onde a bola vai estar nos próximos 2,5 segundos, se ninguém tocar nela. */
function caminho(M, v) { for (let k = 0; k < 3; k++) { bb.p[k] = v.b.p[k]; bb.v[k] = v.gelo ? 0 : v.b.v[k]; bb.w[k] = v.b.w[k]; } for (let q = 0; q < N; q++) { if (!v.gelo) rolar(M, bb, DTQ); cam[q * 3] = bb.p[0]; cam[q * 3 + 1] = bb.p[1]; cam[q * 3 + 2] = bb.p[2]; } }
const ALTO = 3.3;
/** Em quanto tempo este carro alcança a bola, e onde. */
function alcance(M, v, c, ate) {
  const vel = c.v[0] * c.f[0] + c.v[2] * c.f[2]; for (let q = 0; q < ate; q++) { const x = cam[q * 3] - c.p[0], z = cam[q * 3 + 2] - c.p[2], d = Math.max(0, hip(x, z) - M.P.r), t = (q + 1) * DTQ, volta = (1 - (x * c.f[0] + z * c.f[2]) / (hip(x, z) || 1)) * 0.45; if (cam[q * 3 + 1] - M.P.r < ALTO - 1 && d < (Math.max(6, vel) + (16.5 - Math.max(6, vel)) * Math.min(1, t)) * Math.max(0, t - volta)) return q; }
  return ate - 1;
}

export function pensar(M, v) {
  if (v.p % TQ) return; const vez = v.p / TQ; let algum = false; for (let i = 0; i < M.n; i++) if (v.c[i].rb && (vez + i) % NIVEL[v.c[i].rb].cada === 0) algum = true; if (!algum) return;
  caminho(M, v); const lados = M.cfg.lados, chega = v.c.map((c) => alcance(M, v, c, N));
  for (let i = 0; i < M.n; i++) { const c = v.c[i], K = NIVEL[c.rb]; if (!K || (vez + i) % K.cada) continue;
    const t = lados[i], s = t ? -1 : 1; let papel = 0, meus = 0; const nota = (j) => chega[j] + (s * (v.c[j].p[2] - v.b.p[2]) > 0 ? 9 : 0) - (v.c[j].rb ? 0 : 5) + (v.c[j].ton ? 20 : 0); // do lado errado da bola demora mais; gente tem preferência
    for (let j = 0; j < M.n; j++) if (lados[j] === t) { meus++; if (j !== i && (nota(j) < nota(i) || (nota(j) === nota(i) && j < i))) papel++; }
    c.ent = decidir(M, v, i, c, K, s, papel, meus, chega);
  }
}

function decidir(M, v, i, c, K, s, papel, meus, chega) {
  const { P } = M, r = P.r, meuGol = -s * M.L, golDeles = s * (P.cesta ? M.zc : M.L + 2); let tx, tz, pe = K.pe, turbo = false, pula = false, b = 0;
  // O erro da mão muda devagar, para a corrida não tremer.
  if (sorte(v) < 0.12) { c.ax = Math.round((sorte(v) * 2 - 1) * K.erro * 64); c.az = Math.round((sorte(v) * 2 - 1) * K.erro * 64); }
  const ex = c.ax / 64, ez = c.az / 64, bz = v.b.p[2] * s, perigo = v.b.v[2] * s < -5 && bz < 0;
  if (papel === 0 || v.fase !== JOGA) {
    const q = Math.min(K.ve - 1, v.fase === JOGA ? alcance(M, v, c, K.ve) : 0), bx = cam[q * 3], by = cam[q * 3 + 1], b2 = cam[q * 3 + 2];
    let gx = -bx, gz = golDeles - b2; const l = hip(gx, gz) || 1; gx /= l; gz /= l; const dx = bx - c.p[0], dz = b2 - c.p[2], d = hip(dx, dz) || 1, certo = (dx * gx + dz * gz) / d; // 1 = estou bem atrás da bola
    if (certo > 0.15) { const f = Math.min(d * 0.5, r + 0.6 + (1 - certo) * 7); tx = bx - gx * f + ex * Math.min(1, d / 10); tz = b2 - gz * f + ez * Math.min(1, d / 10); if (d < r + 3.2) { tx = bx - gx * 0.6 + ex * 0.25; tz = b2 - gz * 0.6 + ez * 0.25; } turbo = d > 9 || certo > 0.85; }
    else { const lad = (c.p[0] - bx) * 1 >= 0 ? 1 : -1, abre = Math.abs(dz) < r + 3 ? r + 3.4 : r + 2; tx = bx + lad * abre; tz = b2 - s * (r + 6); if (Math.abs(tx) > M.W - 3) tx = bx - lad * abre; turbo = s * (c.p[2] - b2) > 7; } // do lado errado: dá a volta por fora, sem empurrar para o próprio gol
    const alto = v.b.p[1] - c.p[1], perto = hip(v.b.p[0] - c.p[0], v.b.p[2] - c.p[2]); if (K.pulo && v.fase === JOGA) { const vai = (v.b.p[0] - c.p[0]) * c.f[0] + (v.b.p[2] - c.p[2]) * c.f[2] > perto * 0.75;
      if (c.ch && vai && alto > r + 0.9 && alto < r + 3.6 && perto < 4.6 + r && by > 1.5 && sorte(v) < K.pulo) pula = true; if (!c.ch && c.pl === 1 && c.tp > 9 && perto < r + 3 && alto > 0.5 && sorte(v) < K.pulo * 0.7) pula = true;
      if (K.gira && certo > 0.7 && vai && perto < r + 3.6 && alto < r + 1.2 && ((c.ch && sorte(v) < K.gira * 0.35) || (c.pl === 1 && c.tp > 4 && c.tp < 40))) { b |= 64; pula = true; } }
    void by;
  } else if (papel === 1 && meus > 2 || papel === 1 && !perigo && bz > -M.L * 0.2) { // acompanha, uns metros atrás e do lado, para pegar o rebote
    const longe = 11 + (4 - K.pe * 3), lad = v.b.p[0] > 0 ? -1 : 1; tx = v.b.p[0] * 0.55 + lad * 4 + ex; tz = v.b.p[2] - s * longe + ez; if (tz * s < -M.L + 5) tz = -s * (M.L - 5); pe *= 0.9;
  } else { // defende: na linha entre a bola e o gol, e sai quando ela vem
    const k = perigo ? 0.22 : 0.36; tx = v.b.p[0] * k * 0.8 + ex * 0.4; tz = meuGol + (v.b.p[2] - meuGol) * k; const lim = -s * (M.L - 2.5); if ((tz - lim) * s < 0) tz = lim; if (hip(tx - c.p[0], tz - c.p[2]) < 3) pe = 0; if (perigo && chega[i] < 24 * K.defesa) { tx = cam[chega[i] * 3]; tz = cam[chega[i] * 3 + 2] - s * 1.2; pe = K.pe; turbo = true; }
  }
  // Pastilha no caminho, quando não há pressa.
  if (papel > 0 && c.tu < 40 && K.turbo && !perigo) { let bem = 14; for (const [k, q] of M.pastilhas.entries()) if (!v.past[k]) { const d = hip(q[0] - c.p[0], q[1] - c.p[2]); if (d < bem && (q[1] - v.b.p[2]) * s < 0) { bem = d; tx = q[0]; tz = q[1]; pe = K.pe; } } }
  // ---- ao volante ----
  let dx = tx - c.p[0], dz = tz - c.p[2]; const d = hip(dx, dz) || 1; dx /= d; dz /= d;
  for (const q of M.pilares) { const x = q[0] - c.p[0], z = q[1] - c.p[2], a = x * dx + z * dz, l = x * dz - z * dx; if (a > 0 && a < 9 && Math.abs(l) < q[2] + 1.6 && d > a) { const g = l > 0 ? -1 : 1; dx += dz * g * 0.7; dz -= dx * g * 0.7; } }
  const fx = c.f[0], fz = c.f[2], q = dx * fx + dz * fz, sd = dx * -fz + dz * fx, vel = c.v[0] * fx + c.v[2] * fz; // sd > 0: está à direita
  if (b & 64) { const cx = (v.b.p[0] - c.p[0]), cz = (v.b.p[2] - c.p[2]), l = hip(cx, cz) || 1; return codigo(Math.round(((cx * -fz + cz * fx) / l) * 7), Math.round(((cx * fx + cz * fz) / l) * 7), !c.ch && (c.mo & 1) ? 0 : PULA); }
  if (!c.ch) return codigo(0, 0, (pula && !(c.mo & 1) ? PULA : 0));
  let y = pe * 7, x = corta(sd * 2.6, -1, 1) * 7; if (pe === 0) { y = vel > 2 ? -3 : 0; x = 0; }
  if (q < 0) { x = sd < 0 ? -7 : 7; if (vel > 10) b |= FREIO; if (q < -0.75 && d < 8 && vel < 6) { y = -7; x = corta(-sd * 2, -1, 1) * 7; } } else if (q < 0.6 && vel > 11 && d < 9) b |= FREIO;
  // Empacou na parede ou em outro carro: ré por meio segundo.
  if (Math.abs(vel) < 1.2 && pe > 0 && v.fase === JOGA) c.pre = Math.min(30, c.pre + K.cada); else if (c.pre > 0 && c.pre < 8) c.pre = 0; if (c.pre >= 9) { c.pre += K.cada; if (c.pre > 20) c.pre = 0; return codigo(sd > 0 ? -7 : 7, -7, 0); }
  if (turbo && K.turbo && q > 0.86 && c.tu > (papel ? 30 : 6) && sorte(v) < K.turbo && vel < 23) b |= TURBO; if (pula && !(c.mo & 1)) b |= PULA;
  if (c.pod && v.fase === JOGA) { const p2 = hip(v.b.p[0] - c.p[0], v.b.p[2] - c.p[2]), dir = ((v.b.p[2] - c.p[2]) * s) / (p2 || 1); if ((c.pod === 1 && p2 < 11 && dir > 0.6) || (c.pod === 2 && p2 < 9) || (c.pod === 3 && perigo && bz < -M.L * 0.5) || (c.pod === 4 && p2 < 14) || (c.pod === 5 && p2 < 12)) b |= PODER; }
  return codigo(Math.round(x), Math.round(y), b);
}
