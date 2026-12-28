// Os robôs do labirinto de bombas. Só a sala pensa por eles; os aparelhos recebem os comandos prontos, como os de gente.
// Em todos os níveis a regra é a mesma: antes de soltar uma bomba, o robô acha a fuga dela. O que muda é a rapidez, a pontaria e a malícia.
                                              
import { alcance, BOMBA, bombaEm, casa, destino, DX, DY, M, esteira, ESPECIAL, fechada, FOGO, jato, livre, machuca, mareAlta, OPOSTO, passoDe, PAVIO, proximas, U, vizinha } from "../../../especiais/bombas/motor.js?v=76cacd76d3";

                                                                                                    // rota: as casas até o alvo; ruim: casas de onde não dava para fugir, até que passo
export const menteNova = ()        => ({ alvo: -1, pensou: 0, rota: [], ruim: {} });
/** De quantos em quantos passos decide; vontade de soltar bomba; folga de tempo na fuga; se persegue gente; se arma cilada. */
const NIVEL = [
  { pensa: 9, solta: 0.3, folga: 6, caca: 0.3, cilada: 0, passeia: 0.35 },
  { pensa: 6, solta: 0.6, folga: 5, caca: 0.8, cilada: 0, passeia: 0.12 },
  { pensa: 4, solta: 0.9, folga: 4, caca: 1, cilada: 0.5, passeia: 0 },
  { pensa: 3, solta: 1, folga: 4, caca: 1.4, cilada: 1, passeia: 0 },
];
const NUNCA = 1e9, SEMPRE = 1e8;
                                               
                                                 

/** Quando cada casa vai pegar fogo: [ini, fim]. Conta o estouro em cadeia, as bombas que rolam, as paredes que fecham, trem, jato e monstrinhos. */
export function perigo(v     , i        , extra        )         {
  const n2 = v.b.length, n = v.m.n, ini = Array(n2).fill(NUNCA), fim = Array(n2).fill(0), agora = v.passo;
  const poe = (c        , a        , b        ) => { if (a < ini[c]) ini[c] = a; if (b > fim[c]) fim[c] = b; };
  const bs = v.bo.map((b     ) => ({ c: destino(v, b), a: b.a, t: b.ctrl && b.q !== i ? agora + 3 : Math.max(agora + 1, b.ate), ate: b.ate, onde: casa(v, b), anda: !!b.d, amiga: b.q >= 0 && b.q !== i && (v.c.lados[b.q] === v.c.lados[i] || v.c.modo === "aventura") }));
  if (extra) bs.push({ c: extra.c, a: extra.a, t: extra.t, ate: extra.t, onde: extra.c, anda: false, amiga: false });
  const pega = bs.map((b     ) => alcance(v, b.c, b.a));
  for (let muda = true, k = 0; muda && k < 8; k++) { muda = false; for (const [x, b] of bs.entries()) for (const [y, o] of bs.entries()) if (o.t > b.t && x !== y && pega[x].includes(o.c)) { o.t = b.t; muda = true; } }
  for (const [x, b] of bs.entries()) { for (const c of pega[x]) if (!b.amiga) poe(c, b.t, Math.max(b.t, b.ate) + FOGO); if (b.anda && !b.amiga) for (const c of alcance(v, b.onde, b.a)) poe(c, b.t, b.ate + FOGO); }
  for (let c = 0; c < n2; c++) {
    if (v.fa[c] > agora + 1) poe(c, agora, v.fa[c]);
    const l = v.m.chao[c];
    if (l === "J") for (let t = 0; t < 60; t += 3) if (jato(v.m, c, agora + t) === 2) poe(c, agora + t, agora + t + 5);
    if (l === "T") for (let t = 0; t < 70; t += 2) if (machuca(v, c, agora + t)) poe(c, agora + t - 1, agora + t + 4);
  }
  for (const [c, t] of proximas(v, 16)) poe(c, t - 2, SEMPRE);
  for (const [c, t] of v.qu) poe(c, t - 2, t);
  for (const q of v.mo) { const c = casa(v, q), x = c % n, y = (c / n) | 0, raio = q.t >= 10 ? 3 : 2; for (let a = -raio; a <= raio; a++) for (let b = -raio; b <= raio; b++) if (Math.abs(a) + Math.abs(b) <= raio + (q.t >= 10 ? 1 : 0) && x + a >= 0 && y + b >= 0 && x + a < n && y + b < n) poe((y + b) * n + x + a, agora + (Math.abs(a) + Math.abs(b) < raio ? 0 : 6), agora + 24); }
  return { ini, fim };
}
/** Até onde dá para ir sem se queimar, e por onde: [quando chega, de que casa veio]. */
function andavel(v     , p     , de        , P        , folga        , limite = 400) {
  const n2 = v.b.length, chega = Array(n2).fill(NUNCA), veio = Array(n2).fill(-1), tpc = Math.max(3, U / passoDe({ ...v }, p.azar ? { ...p, azar: p.azar === 4 ? 0 : p.azar } : p)), fila = [de]; chega[de] = v.passo;
  for (let k = 0; k < fila.length && k < limite; k++) {
    const c = fila[k]; for (let d = 1; d < 5; d++) {
      if (v.m.chao[c] === "P" && c !== de && v.m.chao[veio[c]] !== "P") break; // entrou no portal: sai do outro lado
      const f = vizinha(v, c, d); if (f < 0 || chega[f] !== NUNCA || !livre(v, f, p)) continue; const l = v.m.chao[f]; if (l === "S") continue;
      const e = esteira(v, f), t = chega[c] + tpc * (e ? (e === d ? 0.8 : 1.5) : l === "m" || (l === "w" && mareAlta(v.passo)) ? 1.7 : 1);
      if (P.ini[f] < t + tpc * 0.6 + folga && P.fim[f] > t - tpc * 0.6 - 1) continue; // ia pegar fogo com ele lá
      chega[f] = t; veio[f] = c; fila.push(f);
      if (l === "P") { const o = n2 - 1 - f; if (chega[o] === NUNCA && !v.b[o] && !bombaEm(v, o) && !(P.ini[o] < t + tpc * 2 + folga && P.fim[o] > t)) { chega[o] = t + 1; veio[o] = f; fila.push(o); } }
    }
  }
  return { chega, veio, fila };
}
const paradaBoa = (v     , c        , P        , t        ) => (P.ini[c] === NUNCA || P.fim[c] < t - 1) && !"><^vJTPS".includes(v.m.chao[c]) && !fechada(v.m.chao[c], v.passo + 60);
function rumo(v     , m       , veio          , de        , para        ) { const r           = []; for (let c = para; c >= 0 && c !== de; c = veio[c]) r.unshift(c); m.rota = r; return lado(v, de, r[0]); }
const lado = (v     , de        , para        ) => { for (let d = 1; d < 5; d++) if (vizinha(v, de, d) === para) return d; return 0; };

/** O que este robô faz agora: os códigos a mandar (nenhum = segue como está). */
export function pensar(v     , i        , m       , nivel        , s         )           {
  const p = v.p[i], N = NIVEL[nivel], c = casa(v, p); if (v.fim || p.voo) return [];
  const virar = (d        )           => { if (p.azar === 1) d = OPOSTO[d]; return d === p.d && !p.e ? [] : [d]; };
  if (!p.vivo) { // na borda: passeia e joga quando alguém está na mira
    if (v.c.modo === "tesouro" || v.c.modo === "aventura" || v.passo - m.pensou < 12) return []; m.pensou = v.passo;
    const r           = []; if (s.real() < 0.5 || !p.d) r.push(1 + s.int(0, 3)); if (p.espera <= v.passo && s.real() < 0.12 + nivel * 0.1) r.push(BOMBA); return r;
  }
  const P = perigo(v, i), ameaca = P.fim[c] >= v.passo && P.ini[c] < NUNCA;
  if (v.passo - m.pensou < (ameaca ? 2 : N.pensa)) { // entre uma decisão e outra, segue a rota: vira na esquina e para no meio da casa certa
    const k = m.rota.indexOf(c); if (k >= 0) m.rota.splice(0, k + 1); if (m.rota.length) { if (v.fa[m.rota[0]] > v.passo + 1) return virar(0); const d = lado(v, c, m.rota[0]); return d ? virar(d) : []; }
    if (k < 0 && c !== m.alvo) return []; const falta = (((c % v.m.n) * U + M - p.x) * DX[p.d] + (((c / v.m.n) | 0) * U + M - p.y) * DY[p.d]); return p.d && falta < 24 ? virar(0) : [];
  }
  m.pensou = v.passo;
  if (v.m.chao[c] === "P" && p.por !== c && p.d) return []; // já está entrando no portal
  const { chega, veio, fila } = andavel(v, p, c, P, ameaca ? 0 : N.folga); // fugindo, não dá para ser exigente
  if (ameaca) {
    let melhor = -1, nota = NUNCA; for (const f of fila) if (f !== c && paradaBoa(v, f, P, chega[f])) { let q = chega[f] - v.passo; let sai = 0; for (let d = 1; d < 5; d++) { const g = vizinha(v, f, d); if (g >= 0 && livre(v, g, p)) sai++; } q -= Math.min(2, sai) * 1.5 * nivel; if (f === m.alvo) q -= 3; if (q < nota) { nota = q; melhor = f; } }
    if (melhor < 0) { // sem saída limpa: a casa que demora mais, contando com menos folga
      const w = andavel(v, p, c, P, 0); let t = P.ini[c]; for (const f of w.fila) if (P.ini[f] > t + 1 || (P.ini[f] === NUNCA)) { t = P.ini[f]; melhor = f; if (t === NUNCA) break; }
      if (p.luva && bombaEm(v, c)) return [ESPECIAL]; if (melhor >= 0) { m.alvo = melhor; return virar(rumo(v, m, w.veio, c, melhor)); } m.rota = []; return virar(0);
    }
    m.alvo = melhor; return virar(rumo(v, m, veio, c, melhor));
  }
  const rivais = v.p.flatMap((q     , k        ) => (k !== i && q.vivo && v.c.lados[k] !== v.c.lados[i] ? [k] : []))            , modo = v.c.modo;
  const alvos           = modo === "aventura" ? v.mo.map((q     ) => casa(v, q)) : modo === "tesouro" && nivel < 2 ? [] : rivais.map((k) => casa(v, v.p[k])), chefe = v.mo.some((q     ) => q.t >= 10);
  const l0 = v.m.chao[c];
  // controle remoto: estoura quando pega alguém e não pega a si mesmo
  const minhas = v.bo.filter((b     ) => b.q === i), remota = minhas.find((b     ) => b.ctrl && !b.voo);
  if (remota && !(alvosPerto(v, remota, alvos) === 0 && v.passo - (remota.ate - 200) < 26)) { const pega = alcance(v, casa(v, remota), remota.a); if (!pega.includes(c) && !minhas.some((b     ) => b.ctrl && alcance(v, casa(v, b), b.a).includes(c))) { const f = p.d ? vizinha(v, c, p.d) : -1; if (f >= 0 && l0 === "~") return []; m.rota = []; m.alvo = -1; return f >= 0 && minhas.some((b     ) => b.ctrl && alcance(v, casa(v, b), b.a).includes(f)) ? [...virar(0), ESPECIAL] : [ESPECIAL]; } }
  // vale a pena uma bomba aqui?
  const l = v.m.chao[c], cabe = minhas.length < p.bombas && !v.b[c] && !"PSTO".includes(l) && !fechada(l, v.passo) && !esteira(v, c) && !bombaEm(v, c) && !(l === "w" && mareAlta(v.passo + 40)), pavio = p.ctrl ? 60 : (v.m.F.pavio ?? PAVIO) + (v.c.facil[i] ? 6 : 0), a = p.azar === 5 ? 1 : p.alc;
  const valor = (k        ) => { let q = 0; for (const f of alcance(v, k, a)) { if (v.b[f] === 1 || v.b[f] === 4) q += 1; else if (v.it[f] && v.it[f] !== 9 && v.it[f] !== 10) q -= 1.5; if (alvos.includes(f)) q += 3 * (modo === "aventura" ? 2 : N.caca); } if (chefe) for (const b of v.mo) if (b.t >= 10) { const z = casa(v, b), n = v.m.n; if (alcance(v, k, a).some((f        ) => Math.abs((f % n) - (z % n)) <= 1 && Math.abs(((f / n) | 0) - ((z / n) | 0)) <= 1)) q += 6; } return q; };
  if (cabe && s.real() < N.solta) {
    let vale = valor(c); const falsa = { c, a, t: v.passo + pavio };
    if (N.cilada && s.real() < N.cilada) for (const k of rivais) { const q = v.p[k], e = casa(v, q), n = v.m.n; if (Math.abs((e % n) - (c % n)) + Math.abs(((e / n) | 0) - ((c / n) | 0)) > a + 1) continue; const R = perigo(v, k, falsa); if (R.ini[e] < NUNCA) { v.bo.push({ x: p.x, y: p.y, d: 0, a: 0, ate: NUNCA, q: i, voo: null, id: -1 }); const w = andavel(v, q, e, R, 0, 40); v.bo.pop(); if (!w.fila.some((f) => paradaBoa(v, f, R, w.chega[f]))) vale += 12; } }
    if (vale >= 1) {
      const Q = perigo(v, i, falsa), w = andavel(v, p, c, Q, N.folga + 1, 90); let boas = 0, perto = NUNCA, ida = -1;
      for (const f of w.fila) if (f !== c && paradaBoa(v, f, Q, w.chega[f])) { const chegaRival = modo === "aventura" ? 99 : Math.min(99, ...rivais.map((k) => { const e = casa(v, v.p[k]), n = v.m.n; return Math.abs((e % n) - (f % n)) + Math.abs(((e / n) | 0) - ((f / n) | 0)); })); if (chegaRival === 0 || (nivel > 1 && chegaRival * 5 <= w.chega[f] - v.passo)) continue; // o rival chegaria antes e fecharia a saída
        boas++; if (w.chega[f] < perto) { perto = w.chega[f]; ida = f; } }
      const calma = Q.ini[c] > v.passo + 9 + N.folga && perto - v.passo + N.folga < pavio - 8; // chega com folga, mesmo se alguém atrapalhar um pouco
      if (calma && boas >= (rivais.some((k) => Math.abs(v.p[k].x - p.x) + Math.abs(v.p[k].y - p.y) < 4 * U) ? 2 : 1)) { m.alvo = ida; return [BOMBA, ...virar(rumo(v, m, w.veio, c, ida))]; }
      m.ruim[c] = v.passo + 50;
    }
  }
  // para onde ir
  let melhor = -1, nota = 0; const n = v.m.n; const centro = (n - 1) / 2;
  for (const f of fila) {
    if (f !== c && !paradaBoa(v, f, P, chega[f])) continue; const dist = (chega[f] - v.passo) / 5 + 1.5; let q = 0; const it = v.it[f];
    if (it) q += it === 9 ? -3 : it === 10 ? 9 : it === 8 || it <= 3 ? 5 : 4;
    if (minhas.length < p.bombas) { const x = m.ruim[f] > v.passo ? 0 : valor(f); if (x > 0) q += Math.min(4, x) * 1.3; }
    if (N.caca && alvos.length && modo !== "tesouro") { let perto = 99; for (const e of alvos) perto = Math.min(perto, Math.abs((e % n) - (f % n)) + Math.abs(((e / n) | 0) - ((f / n) | 0))); q += Math.max(0, 8 - perto) * (v.passo > 500 ? 0.5 : 0.2) * N.caca; }
    if (v.aperto) q += Math.max(0, 8 - Math.abs((f % n) - centro) - Math.abs(((f / n) | 0) - centro)) * 0.9;
    if (N.passeia) q += s.real() * N.passeia * 4; if (f === m.alvo) q *= 1.25; if (f === c) q *= 0.8;
    q /= dist; if (q > nota) { nota = q; melhor = f; }
  }
  if (melhor < 0 || melhor === c) { m.alvo = c; m.rota = []; if ("><^vJTPS".includes(l)) { const f = fila.find((k) => k !== c && paradaBoa(v, k, P, chega[k])); if (f !== undefined) return virar(rumo(v, m, veio, c, f)); } return virar(0); }
  m.alvo = melhor; return virar(rumo(v, m, veio, c, melhor));
}
const alvosPerto = (v     , b     , alvos          ) => { const pega = alcance(v, casa(v, b), b.a); return alvos.filter((e) => pega.includes(e)).length; };
