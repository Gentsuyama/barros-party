// Os ajudantes robôs: ficam perto do bolo, atiram em quem está mais perto dele, levantam quem caiu e, entre as ondas, montam barreiras e torres.
import { ARMAS, ATIRA, HABIL, MONSTROS, OBRAS, precoMelhora, precoObra, ROLA } from "./dados.js?v=54c78d4f9d";
import { campo, casaDe, desce, enxerga, meioX, meioZ, podeObra } from "./mapas.js?v=54c78d4f9d";
import { comprarArma, maxTorres, mexerObra, montarObra, vida } from "./mundo.js?v=54c78d4f9d";

const volta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const rumoPara = (dx, dz, yaw) => { const g = Math.atan2(-dx, -dz); return ((((Math.round(((yaw - g) / (2 * Math.PI)) * 32) % 32) + 32) % 32) + 1); };
/** Um comando para este passo: { b, d, yaw, pit }. `acaso()` devolve de 0 a 1. */
export function pensar(w, i, acaso) {
  const x = vida(w), L = x.L, j = w.j[i], e = (x.mentes[i] ??= { alvo: 0, erro: 0, vai: null, d: null, casa: -1, lado: 1, seg: 0 }); let b = 0, d = 0, yaw = j.ya;
  if (j.est === 1) return { b: 0, d: 0, yaw, pit: 0 };
  if ((w.tk + i) % 6 === 0) { // escolhe em quem mirar e aonde ir
    e.erro = (acaso() - 0.5) * 0.1; if (acaso() < 0.04) e.lado = -e.lado; let nota = 1e9; e.alvo = 0; const longe = ARMAS[j.a[j.mao]].longe;
    for (const m of w.m) { const T = MONSTROS[m.t], dm = Math.hypot(m.x - j.x, m.z - j.z), db = Math.hypot(m.x - L.bx, m.z - L.bz); if ((T.cava && !m.a) || (T.some && dm > 9)) continue; const n = dm * 0.8 + db * 0.7 - (T.cura || T.batuque || T.escudo ? 4 : 0) + (dm > longe ? 8 : 0) + (enxerga(L, j.x, j.z, m.x, m.z) ? 0 : 14); if (n < nota) { nota = n; e.alvo = m.n; } }
    const caido = j.est ? null : w.j.map((q, k) => [k, Math.hypot(q.x - j.x, q.z - j.z), q]).filter(([k, , q]) => k !== i && q.est === 1 && !w.j.some((r, y) => y < i && !r.h && !r.est && y !== k && Math.hypot(r.x - q.x, r.z - q.z) < Math.hypot(j.x - q.x, j.z - q.z))).sort((a, c) => a[1] - c[1])[0];
    const m = w.m.find((q) => q.n === e.alvo), a = (i * 2.4) + 0.6, posto = [L.bx + Math.cos(a) * 3.6, L.bz + Math.sin(a) * 3.6]; let quer = posto; e.perto = 0.8;
    if (caido) { quer = [caido[2].x, caido[2].z]; e.perto = 1.2; } else if (j.hp < 30 && !j.est) { quer = [L.bx, L.bz]; e.perto = 1.6; } else if (m && Math.hypot(m.x - L.bx, m.z - L.bz) < 17) { quer = [m.x, m.z]; e.perto = Math.min(longe * 0.7, 7); if (!enxerga(L, j.x, j.z, m.x, m.z)) e.perto = 1; }
    e.vai = quer; const c = casaDe(L, ...quer); if (c !== e.casa && !L.solido[c]) { e.casa = c; e.d = campo(L, [c], null, e.d ?? undefined); }
  }
  const m = w.m.find((q) => q.n === e.alvo && q.h > 0); let passo = null;
  if (e.vai) { const dx = e.vai[0] - j.x, dz = e.vai[1] - j.z, l = Math.hypot(dx, dz); if (l > e.perto) { if (enxerga(L, j.x, j.z, ...e.vai) && l < 3) passo = [dx, dz]; else if (e.d) { const n = desce(L, e.d, casaDe(L, j.x, j.z)); passo = n < 0 ? [dx, dz] : [meioX(L, n) - j.x, meioZ(L, n) - j.z]; } } }
  if (m) {
    const dx = m.x - j.x, dz = m.z - j.z, l = Math.hypot(dx, dz), quer = Math.atan2(-dx, -dz) + e.erro, giro = volta(quer - j.ya); yaw = j.ya + Math.max(-0.35, Math.min(0.35, giro)); const A = ARMAS[j.a[j.mao]];
    if (l < 2.6 + MONSTROS[m.t].r && !A.perto && !j.est) { passo = [-dx + dz * 0.6 * e.lado, -dz - dx * 0.6 * e.lado]; if (j.hp < 45 && !j.rc) b |= ROLA; }
    if (Math.abs(giro) < 0.35 + 0.6 / Math.max(1, l) && l < (j.est === 2 ? 9 : A.longe) + 0.5 && enxerga(L, j.x, j.z, m.x, m.z)) b |= ATIRA;
    if (w.tk >= j.hb && !j.est) { const roda = w.m.filter((q) => Math.hypot(q.x - j.x, q.z - j.z) < 6).length; if (j.of === 0 ? w.j.some((q) => (q.est === 1 || (!q.est && q.hp < 45)) && Math.hypot(q.x - j.x, q.z - j.z) < 8) : j.of === 1 ? w.m.length > 7 : roda >= 4 || (MONSTROS[m.t].chefe && l < 9)) b |= HABIL; }
  }
  if (passo) d = rumoPara(passo[0], passo[1], yaw); return { b: b | (e.troca ? (e.troca << 4) : 0), d, yaw, pit: 0 };
}

/** Entre as ondas: gasta as estrelas e, com as moedas do time que lhe cabem, monta ou melhora uma coisa por vez. `teto`: até quanto pode gastar agora. */
export function arrumar(w, i, acaso, teto = w.moedas) {
  const j = w.j[i]; if (j.es > 0) { const minha = j.a[1] < 0 ? null : j.a[1]; if (minha === null) { const l = ARMAS.map((_, a) => a).filter((a) => ARMAS[a].preco && ARMAS[a].onda <= w.onda && ARMAS[a].preco <= j.es && a !== 4 && a !== 8); const a = l[Math.floor(acaso() * l.length)]; if (a !== undefined) comprarArma(w, i, a); } else if (j.nv[1] < 3) { if (j.es >= precoMelhora(minha)) comprarArma(w, i, minha); } else { const l = [9, 11, 12, 13, 7].filter((a) => ARMAS[a].onda <= w.onda && !j.a.includes(a)); if (j.a[2] < 0 && l.length) { const a = l[Math.floor(acaso() * l.length)]; if (j.es >= ARMAS[a].preco) comprarArma(w, i, a); } else if (j.a[2] >= 0 && j.nv[2] < 3) comprarArma(w, i, j.a[2]); } }
  const o = ideia(w, i, acaso, teto); if (!o) return null; const L = vida(w).L, { x, z } = j; j.x = meioX(L, o.c); j.z = meioZ(L, o.c); const r = o.q ? mexerObra(w, i, o.c, o.q) : montarObra(w, i, o.c, o.o); j.x = x; j.z = z; return r ? null : o; // o robô não precisa ir até lá: entre as ondas ninguém o atrapalha
}
/** O que vale a pena montar: { c, o } ou { c, q: 1 melhora }. */
export function ideia(w, i, acaso, teto) {
  const x = vida(w), L = x.L, dela = campo(L, [L.bolo]), of = w.j[i].of === 1; const vagas = [], usadas = new Set(w.c.map((c) => c.c));
  for (const p of w.por) { let c = L.entra[p]; for (let k = 0; k < 60 && c >= 0; k++) { const d = dela[c]; if (d >= 2.5 && d <= 8.5) vagas.push([c, d]); c = desce(L, dela, c); } }
  if (!vagas.length) return null; const torres = w.c.filter((c) => OBRAS[c.o].tipo === "torre"), chao = w.c.filter((c) => OBRAS[c.o].tipo === "chao"), muros = w.c.filter((c) => OBRAS[c.o].tipo === "muro");
  const quer = torres.length <= chao.length + 1 && torres.length < maxTorres(w) ? "torre" : muros.length < w.por.length && acaso() < 0.5 ? "muro" : acaso() < 0.4 && chao.length < 18 ? "chao" : "melhora";
  if (quer === "melhora" || w.c.length > 45) { const l = w.c.filter((c) => c.nv < 3 && OBRAS[c.o].tipo !== "muro" && precoObra(c.o, c.nv + 1, of) <= teto); if (l.length) return { c: l[Math.floor(acaso() * l.length)].c, q: 1 }; }
  const l = OBRAS.map((_, o) => o).filter((o) => OBRAS[o].tipo === quer && OBRAS[o].onda <= w.onda && precoObra(o, 1, of) <= teto); if (!l.length) return null; const o = l[Math.floor(acaso() * l.length)];
  for (let k = 0; k < 30; k++) { let [c] = vagas[Math.floor(acaso() * vagas.length)]; if (quer === "torre") c += [1, -1, L.W, -L.W][Math.floor(acaso() * 4)]; if (!usadas.has(c) && podeObra(L, c) && dela[c] < 9 && (quer !== "torre" || !vagas.some((v) => v[0] === c))) return { c, o }; }
  return null;
}
