// A cabeça dos robôs. Só roda na sala: o que sai daqui é um comando igual ao de uma pessoa, e é ele que vai para os aparelhos.
import { ATIRA, CHEIO, ESPECIAL, FERRAMENTAS, MERGULHA, PULA, SUJINHOS } from "./ferramentas.js?v=33adc944dd";
import { alturaMeio, C, POR_M } from "./mapas.js?v=33adc944dd";
import { altura, carroEm, cos, dono, juntar, sen, YAW } from "./motor.js?v=33adc944dd";

export const NIVEIS = [
  { nome: "Calmos", erro: 210, reage: 22, ve: 9, para: 0.4, mira: 0.35, gasta: 0.5 },
  { nome: "Médios", erro: 95, reage: 11, ve: 12, para: 0.12, mira: 0.75, gasta: 0.85 },
  { nome: "Espertos", erro: 38, reage: 4, ve: 15, para: 0, mira: 1, gasta: 1 },
];
/** Até onde cada ferramenta alcança bem, em metros. */
const ALCANCE = [7.5, 5, 3.4, 3, 8, 9.5, 17, 9.5, 4.8, 5, 7, 6.5];
export const menteNova = () => ({ alvo: -1, ate: 0, rival: -1, viu: 0, x: 0, z: 0, preso: 0, solta: 0, yaw: 0, ondula: 0, para: 0, fuga: 0, erro: 0 });

// ---------- os caminhos: de cada quadrado para um destino, calculados quando alguém precisa ----------
const guardados = new WeakMap();
function rotas(M, para) {
  let g = guardados.get(M); if (!g) { g = { viz: null, r: new Map() }; guardados.set(M, g); }
  if (!g.viz) { // vizinhos ao contrário: de onde se chega em cada quadrado
    g.viz = Array.from({ length: M.n }, () => []); const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (let i = 0; i < M.n; i++) if (!M.sol[i]) for (const [a, b] of D) {
      const x = (i % M.W) + a, z = Math.floor(i / M.W) + b, j = z * M.W + x; if (x < 0 || z < 0 || x >= M.W || z >= M.H || M.sol[j]) continue;
      if (a && b) { const p = i + a, q = i + b * M.W; if (M.sol[p] || M.sol[q] || M.rampa[i] || M.rampa[j] || M.rampa[p] || M.rampa[q] || M.h0[p] !== M.h0[i] || M.h0[q] !== M.h0[i] || M.h0[j] !== M.h0[i]) continue; g.viz[j].push([i, 1.42]); continue; }
      const dh = alturaMeio(M, j, i) - alturaMeio(M, i, j); if (dh <= 1.05) g.viz[j].push([i, dh > 0.3 ? 2.6 : 1]);
    }
  }
  let r = g.r.get(para); if (r) return r; if (g.r.size > 260) g.r.clear();
  const d = new Float32Array(M.n).fill(1e9), prox = new Int32Array(M.n).fill(-1), baldes = [[para]]; d[para] = 0; // Dijkstra com baldes de um décimo
  for (let q = 0; q < baldes.length; q++) for (const i of baldes[q] ?? []) { if (Math.round(d[i] * 10) !== q) continue; for (const [j, c] of g.viz[i]) { const n = d[i] + c; if (n < d[j] - 1e-6) { d[j] = n; prox[j] = i; (baldes[Math.round(n * 10)] ??= []).push(j); } } }
  r = { d, prox }; g.r.set(para, r); return r;
}

/** Uma conta por passo para todos os robôs: quanto de cada cor há em cada quadrado. Refeita a cada meio segundo. */
function resumir(v, x) {
  if (x.contas && v.passo - x.contasEm < 10 && v.passo >= x.contasEm) return x.contas; const M = v.M, l = C * POR_M, c = (x.contas ??= Array.from({ length: v.n + 1 }, () => new Uint8Array(M.n))); for (const a of c) a.fill(0); x.contasEm = v.passo;
  for (let z = 0; z < M.gh; z += 2) { const tz = Math.floor(z / l) * M.W; for (let q = 0; q < M.gw; q += 2) { const k = z * M.gw + q; if (M.conta[k]) c[v.g[k]][tz + Math.floor(q / l)]++; } } return c; // 16 amostras por quadrado
}
const casa = (M, x, z) => Math.floor(z / C) * M.W + Math.floor(x / C), meio = (M, i) => [(i % M.W) * C + 1, Math.floor(i / M.W) * C + 1];
const rumo = (dx, dz) => ((Math.round((Math.atan2(-dx, -dz) * YAW) / (2 * Math.PI)) % YAW) + YAW) % YAW, difere = (a, b) => { let d = (a - b) % YAW; if (d > YAW / 2) d -= YAW; if (d < -YAW / 2) d += YAW; return d; };
function enxerga(M, a, b) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.sqrt(dx * dx + dz * dz), n = Math.ceil(d / 0.8), y0 = a.y + 1, y1 = b.y + 0.8; for (let k = 1; k < n; k++) if (altura(M, a.x + (dx * k) / n, a.z + (dz * k) / n) > y0 + ((y1 - y0) * k) / n) return false; return true; }

/** Escolhe para onde ir. */
function escolher(v, x, i, m, s, N) {
  const M = v.M, j = v.j[i], c = resumir(v, x), aqui = casa(M, j.x, j.z), modo = v.cfg.modo, meu = c[j.tm + 1]; let melhor = -1e9, alvo = -1;
  if (modo === 2 && s.real() < 0.62) { const [a, b] = carroEm(v); m.ate = v.passo + 24; return casa(M, a + (s.real() - 0.5) * 3, b + (s.real() - 0.5) * 3); }
  const colegas = x.mentes.flatMap((o, k) => (k !== i && v.j[k].tm === j.tm && o.alvo >= 0 ? [o.alvo] : [])), { d } = rotas(M, aqui); // a distância de volta serve de medida
  const soZona = modo === 1 && s.real() < 0.72;
  for (let t = 0; t < (soZona ? 60 : 70); t++) {
    const k = s.int(0, M.n - 1); if (M.sol[k] || d[k] > 1e8 || (M.base[k] >= 0 && v.dona[M.base[k]] >= 0) || (soZona && !M.zonaT[k])) continue; const [a, b] = meio(M, k); let falta = 0; for (const q of [0, 1, -1, M.W, -M.W]) if (k + q >= 0 && k + q < M.n && !M.sol[k + q]) falta += 16 - meu[k + q];
    let nota = (falta + 3) / (4 + d[k]) * (0.75 + s.real() * 0.5); for (const o of colegas) { const [e, f] = meio(M, o); if (Math.abs(e - a) + Math.abs(f - b) < 7) nota *= 0.55; } if (nota > melhor) { melhor = nota; alvo = k; }
  }
  if (modo === 3) { let perto = 1e9; for (const q of v.m) { const D = d[casa(M, q.x, q.z)] * (q.k === 3 ? 0.6 : 1); if (D < perto) { perto = D; if (D < 14 || s.real() < 0.4) alvo = casa(M, q.x, q.z); } } }
  m.ate = v.passo + 90; return alvo;
}

/** O comando deste robô agora (número empacotado). `x`: o que os robôs desta partida dividem: { mentes }. */
export function pensar(v, x, i, s, nivel = 1) {
  const M = v.M, j = v.j[i], m = x.mentes[i], N = NIVEIS[nivel], F = FERRAMENTAS[j.f]; if (!j.vi) { m.alvo = -1; m.rival = -1; m.yaw = 0; m.nasci = 0; return juntar(0, 0, 20, j.yaw); }
  if (!m.nasci) { m.nasci = 1; m.yaw = rumo(M.larg / 2 - j.x, M.fundo / 2 - j.z); m.x = j.x; m.z = j.z; m.preso = 0; }
  const aqui = casa(M, j.x, j.z), alc = ALCANCE[j.f]; let b = 0;
  // Preso num canto? Pula e muda de ideia.
  if (Math.abs(j.x - m.x) + Math.abs(j.z - m.z) > 0.7) { m.x = j.x; m.z = j.z; m.preso = 0; } else m.preso++; if (m.preso > 14) { m.alvo = -1; m.preso = 0; m.solta = v.passo + 12; m.lado = s.int(1, 36); }
  if (m.alvo < 0 || m.alvo === aqui || v.passo > m.ate) m.alvo = escolher(v, x, i, m, s, N);
  // Quem está por perto?
  let rival = null, perto = N.ve; for (const [k, q] of [...v.j.entries(), ...v.m.map((q, k) => [1000 + k, q])]) { if (k < 1000 ? !q.vi || q.tm === j.tm || (q.mg && dono(v, M, q.x, q.z) === q.tm + 1 && m.rival !== k) || v.passo < q.bo : j.tm !== 0) continue; const d = Math.sqrt((q.x - j.x) ** 2 + (q.z - j.z) ** 2); if (d < perto && enxerga(M, j, q)) { perto = d; rival = { k, q, d }; } }
  if (!rival) m.rival = -1; else if (m.rival !== rival.k) { m.rival = rival.k; m.viu = v.passo + N.reage; m.erro = (s.real() - 0.5) * 2 * N.erro; }
  // O caminho.
  let wx = 0, wz = 0, pula = false, falta = 0; if (v.passo < m.solta) { const g = m.lado * 60; wx = -sen(g); wz = -cos(g); pula = (v.passo + i) % 6 === 0; }
  else if (m.alvo >= 0) { const r = rotas(M, m.alvo); falta = r.d[aqui]; let p = r.prox[aqui]; if (p >= 0) { const [a, c] = meio(M, p); wx = a - j.x; wz = c - j.z; if (altura(M, a, c) > j.y + 0.35 && !M.rampa[p] && !M.rampa[aqui] && Math.abs(wx) + Math.abs(wz) < 2.4) pula = true; } else { const [a, c] = meio(M, m.alvo); wx = a - j.x; wz = c - j.z; } }
  const l = Math.sqrt(wx * wx + wz * wz); if (l > 0) { wx /= l; wz /= l; }
  if (v.passo % 40 === i % 40 && s.real() < N.para) m.para = v.passo + s.int(10, 30);
  const combate = rival && v.passo > m.viu && rival.d < alc * 1.25; let quer = m.yaw, pit = 20;
  if (combate) {
    const e = rival.q, lento = F.tipo === "balao" || j.f === 4 ? 10 : F.tipo === "canudo" ? 3 : 5, ax = e.x + e.vx * 0.05 * lento * N.mira - j.x, az = e.z + e.vz * 0.05 * lento * N.mira - j.z; if ((v.passo + i) % 12 === 0) m.erro = (s.real() - 0.5) * 2 * N.erro; quer = rumo(ax, az) + Math.round(m.erro);
    const dy = e.y - j.y; pit = Math.max(4, Math.min(38, Math.round(19 + (dy / Math.max(1, rival.d)) * 28 + (F.sobe ? (rival.d - alc * 0.75) * 2.2 : rival.d > alc * 0.8 ? 4 : 0))));
    if (rival.d < alc * 0.55 && F.tipo !== "rolo" && F.tipo !== "pincel") { wx = -wx * 0.3 - ax / rival.d; wz = -wz * 0.3 - az / rival.d; } else if (rival.d > alc * 0.8 || F.tipo === "rolo" || F.tipo === "pincel") { wx = ax; wz = az; } else { const g = ((v.passo >> 5) + i) % 2 ? 1 : -1; wx = (-az / rival.d) * g; wz = (ax / rival.d) * g; }
  } else if (wx || wz) { m.ondula += 0.21; quer = rumo(wx, wz) + (F.tipo === "rolo" || F.balanca ? 0 : Math.round(Math.sin(m.ondula + i) * (F.tipo === "canudo" ? 60 : 200))); pit = F.tipo === "canudo" ? 17 : 12 + (Math.floor(m.ondula) % 3) * 4; }
  // Olhar vira aos poucos, como o dedo de uma pessoa.
  const vira = difere(quer, m.yaw), max = nivel === 0 ? 70 : nivel === 1 ? 130 : 220; m.yaw = (((m.yaw + Math.max(-max, Math.min(max, Math.round(vira)))) % YAW) + YAW) % YAW;
  // Tinta: mergulha para encher; se não há tinta minha, continua a pé até o tanque voltar.
  const chao = dono(v, M, j.x, j.z) === j.tm + 1; if (j.tq < 130) m.fuga = 1; else if (j.tq > (combate ? 450 : 880)) m.fuga = 0; const c = resumir(v, x), px = casa(M, Math.max(0.5, Math.min(M.larg - 0.5, j.x + wx * 3)), Math.max(0.5, Math.min(M.fundo - 0.5, j.z + wz * 3))), aFrente = c[j.tm + 1][px];
  if (m.fuga && chao) b |= MERGULHA; else if (!combate && chao && aFrente >= 13 && falta > 3) b |= MERGULHA; // o caminho já é meu: vai nadando
  else if (!m.fuga && (combate || (F.tipo === "canudo" ? true : aFrente < 14 || falta < 2.5))) { b |= ATIRA; if (F.tipo === "canudo" && (combate ? (j.cg >= 16 && Math.abs(vira) < 40) || (rival.d < 6 && j.cg > 8) : j.cg >= 11)) b &= ~ATIRA; if (F.tipo === "rolo" && combate && (v.passo + i) % 18 === 0) b &= ~ATIRA; }
  if (pula && j.ch && !(j.ba & PULA)) b |= PULA;
  if (j.esp >= CHEIO && !(j.ba & ESPECIAL) && s.real() < 0.09 * N.gasta && (combate || (v.cfg.modo === 0 && (aFrente < 8 || F.esp === 5)) || (v.cfg.modo === 1 && M.zonaT[aqui]) || v.cfg.modo > 1)) b |= ESPECIAL;
  let d = 0; if ((wx || wz) && v.passo > m.para) d = (((Math.round(difere(m.yaw, rumo(wx, wz)) / 60) % 36) + 36) % 36) + 1; void SUJINHOS;
  return juntar(b, d, pit, m.yaw);
}
