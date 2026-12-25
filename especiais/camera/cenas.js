// Uma cena por jogo: o que medir (`ler`), o que mandar (`enviar`), o que desenhar e o que a gente de mentira faz (`simular`).
// q = { d: dados do servidor, gente: [{ id, nome, cor, visto, corpo, canais, base, mem }], api, u: unidade de letra, agora: relógio do servidor }
import { acertou, angulos, balaoNoQuadro, Corrida, distancia, DOS_BRACOS, encaixe, esqueleto, Mexida, noGol, P, parecida, Piloto, Salto, sorriso } from "./medidas.js";
import { barra, boneco, bola, cabeca, caixa, COR, estrela, silhueta, texto, tom } from "./massinha.js";
import { formasDe, PARADO } from "./simular.js";

const cem = (v) => Math.round(100 * Math.min(1, Math.max(0, v)));
/** Uma medida por pessoa vista, para mandar. Quem não está na câmera fica de fora: não ganha nem perde de graça. */
const medidas = (q, f) => {
  const v = q.gente.map((g, m) => (g.visto && (g.corpo || g.canais) ? [m, f(g)] : null)).filter((x) => x && x[1] !== null).map(([m, n]) => [m, ...[n].flat()]);
  return v.length ? { tipo: "medida", v } : null;
};
const vale = (g, nome, criar) => (g.mem[nome] ??= criar());

/** Faixas iguais, uma por pessoa: centro, chão e tamanho do boneco. */
function faixas(q, W, H, { alto = 0.02, chao = 0.86, larga = 3.6 } = {}) {
  // Com a pessoa no fundo, cada um fica onde está na imagem, no tamanho em que foi medido.
  if (q.v) return q.gente.map((g, i) => {
    const L = q.v.l / q.gente.length, r = g.ref ?? { x: (q.v.de + q.v.ate) / 2, y: 0.55, t: 0.2 };
    return { g, i, x: g.ref ? q.v.X(r.x) : q.v.x0 + L * (i + 0.5), L, x0: q.v.x0 + L * i, s: r.t * q.v.a, y: q.v.Y(r.y) };
  });
  const n = q.gente.length, L = W / n;
  const s = Math.min(L / larga, (H * (chao - alto)) / 4.35);
  return q.gente.map((g, i) => ({ g, i, x: L * (i + 0.5), L, x0: L * i, s, y: H * chao - 1.8 * s }));
}
function chao(ctx, W, H, y, cor = COR.cartao, q = null) { if (q?.v) return; ctx.fillStyle = cor; ctx.fillRect(0, H * y, W, H * (1 - y)); }
function etiqueta(ctx, q, f, H, extra) {
  const u = q.u, y = H - u * 1.05;
  texto(ctx, f.g.nome + (extra === undefined ? "" : `  ${extra}`), f.x, y, u * 0.95, tom(f.g.cor, 0.25), { largura: f.L * 0.94 });
}
/** O pedaço da imagem que é desta pessoa, na medida dos pontos. */
const pedaco = (q, g) => { const l = (q.v.ate - q.v.de) / q.gente.length, i = q.gente.indexOf(g); return [q.v.de + l * i, q.v.de + l * (i + 1)]; };
const pontos = (q, g) => q.d.pontos?.[g.id] ?? 0;
function luzes(ctx, W, H, t) {
  for (let i = 0; i < 5; i++) {
    const x = (W * (i + 0.5)) / 5, a = Math.sin(t / 600 + i * 1.7) * 0.35;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + Math.tan(a - 0.13) * H, H); ctx.lineTo(x + Math.tan(a + 0.13) * H, H); ctx.closePath();
    ctx.fillStyle = [COR.amarelo, COR.coral, COR.agua, COR.roxo, "#ffffff"][i] + "26"; ctx.fill();
  }
}
const danca = (m, t, jeito = 0) => {
  const f = (t / 1000) * (1.6 + m * 0.15) * Math.PI, a = Math.sin(f), b = Math.cos(f * (jeito % 2 ? 0.5 : 1));
  return [[-90 + a * 60, -90 + b * 80, 90 + a * 60, 90 + b * 80], [-150 + a * 30, 170, 150 + a * 30, -170], [-60, 40 + a * 70, 60, -40 + a * 70]][(jeito + m) % 3].concat([-8 + a * 8, -4, 8 + a * 8, 4]);
};
/** Todos em cena, com nome e pontos. */
function turma(ctx, W, H, q, op = {}, cada = () => ({})) {
  const fs = faixas(q, W, H, op);
  if (q.v) {
    // O nome e os pontos ficam no lugar de cada um, embaixo; a pessoa já está no fundo.
    for (const f of fs) { f.x = f.x0 + f.L / 2;  }
    return fs;
  }
  for (const f of fs) {
    bola(ctx, f.x, H * (op.chao ?? 0.86) + f.s * 0.12, f.s * 1.25, f.s * 0.26); ctx.fillStyle = tom(f.g.cor, -0.35); ctx.fill();
    const jeito = cada(f) ?? {};
    boneco(ctx, f.g.corpo, { x: f.x, y: f.y, s: f.s, cor: f.g.cor, apagado: !f.g.visto, agora: q.agora, sombra: false, ...jeito });
  }
  return fs;
}

const medirMexida = (q, g, t, nome = "mexida", op) => vale(g, nome, () => new Mexida(op)).por(t, g.corpo);
const mexeu = (g, nome = "mexida") => g.mem[nome]?.valor() ?? null;

export const CENAS = {
  // ---------- 12 ----------
  estatua: {
    fundo: true,
    musica: (d) => (d.fase === "danca" ? [118, d.semente] : null),
    /** Guarda, só na memória deste aparelho, a imagem do pior momento da parada. Some na dança seguinte. */
    ler(q, _g, _t, video) {
      if (q.d.fase === "danca") { q.foto = null; return; }
      if (q.d.fase !== "parada" || q.agora < q.d.de + 1200 || q.mov.v < 0.12 || q.mov.v <= (q.foto?.v ?? 0)) return;
      const c = q.foto?.c ?? document.createElement("canvas");
      if (video) { c.width = 640; c.height = Math.round((640 * video.videoHeight) / video.videoWidth); c.getContext("2d").drawImage(video, 0, 0, c.width, c.height); }
      q.foto = { v: q.mov.v, manchas: q.mov.manchas, c: video ? c : null };
    },
    enviar: (q) => (q.mov && (q.d.fase === "danca" || q.d.fase === "parada") ? { tipo: "medida", v: [[0, cem(q.mov.v)]] } : null),
    desenhar(ctx, W, H, q) {
      const { fase } = q.d, v = q.v, valendo = q.agora > q.d.de + 1200;
      if (fase === "danca") return luzes(ctx, W, H, q.agora);
      const circular = (manchas) => { for (const m of manchas) {
        const x = v.fx + (m.x + m.l / 2) * v.inteiro, y = v.fy + (m.y + m.a / 2) * v.a, pulso = 1 + Math.sin(q.agora / 90) * 0.05;
        bola(ctx, x, y, (m.l * v.inteiro * 0.6 + q.u * 0.7) * pulso, (m.a * v.a * 0.6 + q.u * 0.7) * pulso);
        ctx.fillStyle = "rgba(255,107,94,.22)"; ctx.fill(); ctx.lineWidth = q.u * 0.28; ctx.strokeStyle = COR.coral; ctx.stroke();
      } };
      if (fase === "parada") {
        const mexe = q.mov?.v ?? 0;
        if (valendo && mexe > 0.12) { circular(q.mov.manchas); texto(ctx, "MEXEU!", W / 2, q.u * 3, q.u * 2.4, COR.coral); }
        barra(ctx, W * 0.2, q.u * 0.6, W * 0.6, q.u * 0.8, mexe, mexe > 0.12 ? COR.coral : COR.agua);
        return;
      }
      const nota = Object.values(q.d.nota ?? {})[0], minha = q.d.turma ? nota : q.d.nota?.[q.gente[0]?.id];
      if (q.foto) {
        if (q.foto.c) { ctx.save(); ctx.translate(v.fx + v.inteiro, v.fy); ctx.scale(-1, 1); ctx.drawImage(q.foto.c, 0, 0, v.inteiro, v.a); ctx.restore(); }
        circular(q.foto.manchas);
      }
      if (!minha) return;
      texto(ctx, minha.visto ? `+${minha.ganhou}` : "A câmera não viu", W / 2, q.u * 1.7, q.u * 2.4, minha.ganhou > 60 ? COR.agua : COR.coral);
      texto(ctx, minha.parado ? "Faltou dançar!" : q.foto ? "Olha quem mexeu!" : "Ninguém mexeu!", W / 2, H - q.u * 1.3, q.u * 1.5, COR.amarelo, { largura: W * 0.9 });
    },
    simular: (q, m, t) => (q.d.fase !== "danca" ? { angs: q.d.rodada % 2 && m === 1 && Math.sin(t / 900) > 0.4 ? danca(m, t) : (q.gente[m].mem.pose ??= danca(m, t)) } : (delete q.gente[m].mem.pose, { angs: danca(m, t, q.d.rodada) })),
  },

  // ---------- 13 ----------
  molde: {
    pes: true, fundo: true,
    ler(q, g) { g.mem.encaixe = encaixe(q.d.pose, angulos(g.corpo)); },
    enviar: (q) => (q.d.fase === "vindo" && q.agora > q.d.chega - 1000 ? medidas(q, (g) => g.mem.encaixe ?? null) : null),
    desenhar(ctx, W, H, q) {
      const d = q.d, falta = d.fase === "vindo" ? Math.max(0, (d.chega - q.agora) / (d.chega - d.de)) : 0;
      chao(ctx, W, H, 0.82, COR.cartao, q);
      const passou = d.fase === "bateu" ? Math.min(1, (q.agora - d.de) / 900) : 0;
      const parede = () => {
        for (const f of faixas(q, W, H)) {
          const ok = d.fase === "bateu" && d.nota[f.g.id] >= d.passou;
          // Vem do fundo crescendo; se encaixou, passa pela pessoa e some para cima da tela.
          const z = (d.fase === "vindo" ? 0.72 + 0.28 * (1 - falta) ** 1.6 : ok ? 1 + passou * 0.6 : 1), s = f.s * z;
          const L = Math.min(f.L * 0.96, f.s * 3.7) * z, A = f.s * 4.3 * z, x = f.x, y = H * 0.82 - (H * 0.82 - f.y) * z;
          const o = (q.tela ??= document.createElement("canvas")); o.width = Math.ceil(L); o.height = Math.ceil(A);
          const c = o.getContext("2d");
          const topo = y - 2.45 * s, g = c.createLinearGradient(0, 0, L, A);
          g.addColorStop(0, "#ffe600"); g.addColorStop(1, "#ffc400"); // amarelo forte: o formato do buraco precisa saltar aos olhos
          c.fillStyle = g; caixa(c, 0, 0, L, A, s * 0.35); c.fill();
          c.strokeStyle = "rgba(120,70,0,.22)"; c.lineWidth = s * 0.05;
          for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(0, (A * k) / 6); c.lineTo(L, (A * k) / 6); c.stroke(); }
          c.strokeStyle = "#1d1300"; silhueta(c, esqueleto(d.pose), { x: L / 2, y: y - topo, s, folga: 0.42 }); // borda escura do buraco
          c.globalCompositeOperation = "destination-out"; c.strokeStyle = "#000";
          silhueta(c, esqueleto(d.pose), { x: L / 2, y: y - topo, s });
          ctx.globalAlpha = ok ? 1 - passou : 0.95; ctx.drawImage(o, x - L / 2, topo); ctx.globalAlpha = 1;
        }
      };
      if (falta > 0.02) parede();
      const fs = turma(ctx, W, H, q, {}, (f) => ({ humor: falta < 0.25 ? "susto" : "feliz", y: f.y + (d.fase === "bateu" && d.nota[f.g.id] < d.passou ? Math.sin(q.agora / 40) * 4 * (1 - passou) : 0) }));
      if (falta <= 0.02) parede();
      for (const f of fs) {
        const v = d.fase === "bateu" ? d.nota[f.g.id] ?? 0 : f.g.mem.encaixe ?? 0, bom = v >= d.passou;
        barra(ctx, f.x - f.L * 0.36, q.u * 0.5, f.L * 0.72, q.u * 0.8, v / 100, bom ? COR.agua : COR.coral);
        if (d.fase === "bateu") texto(ctx, bom ? `Encaixou! +${v}` : "Ploft!", f.x, q.u * 2.6, q.u * 1.6, bom ? COR.agua : COR.coral, { largura: f.L * 0.95 });
        etiqueta(ctx, q, f, H, pontos(q, f.g));
      }
      texto(ctx, `${q.d.rodada}/${q.d.total}`, W - q.u * 1.8, q.u * 0.95, q.u * 0.9, COR.suave);
    },
    simular: (q, m, t) => ({ angs: q.d.fase === "vindo" && q.agora > q.d.de + 2000 ? q.d.pose.map((a, i) => a + Math.sin(t / 700 + i) * (6 + m * 10) + (m && q.d.rodada % 4 === 0 ? 70 : 0)) : PARADO }),
  },

  // ---------- 14 ----------
  balao: {
    pes: true, fundo: true,
    ler(q, g) {
      const antes = g.mem.maos; g.mem.maos = g.cru.pontos;
      if (q.d.fase !== "jogo" || !q.v) return;
      const feitos = vale(g, "feitos", () => new Map());
      for (const b of q.d.baloes) {
        const p = balaoNoQuadro(b, q.lida, g.ref, ...pedaco(q, g));
        if (!p || feitos.has(b.i) || q.d.foi[g.id]?.includes(b.i) || !(b.tipo === "espinho" ? acertou(g.cru.pontos, antes, { ...p, r: p.r * 0.75 }, true) : acertou(g.cru.pontos, antes, p))) continue; // espinho: só com a mão e encostando mesmo, senão o pé parado perde ponto
        feitos.set(b.i, { ...p, tipo: b.tipo, quando: q.agora, enviado: 0 });
        q.api.som(b.tipo === "cor" ? "certo" : b.tipo === "espinho" ? "errado" : "tique");
      }
      for (const [i, f] of feitos) if (q.agora - f.quando > 4000) feitos.delete(i);
    },
    // Repete até o servidor confirmar: mensagem perdida não perde balão.
    enviar(q) {
      if (q.d.fase !== "jogo") return null;
      const v = q.gente.map((g, m) => {
        const ids = [...(g.mem.feitos ?? [])].filter(([i, f]) => q.agora - f.quando < 1500 && q.agora - f.enviado > 700 && !q.d.foi[g.id]?.includes(i)).slice(0, 12);
        for (const [, f] of ids) f.enviado = q.agora;
        return ids.length ? [m, ...ids.map(([i]) => i)] : null;
      }).filter(Boolean);
      return v.length ? { tipo: "estouro", v } : null;
    },
    desenhar(ctx, W, H, q) {
      const fs = turma(ctx, W, H, q);
      for (const f of fs) {
        if (f.i) { ctx.setLineDash([q.u, q.u]); ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(f.x0, 0); ctx.lineTo(f.x0, H); ctx.stroke(); ctx.setLineDash([]); }
        const feitos = f.g.mem.feitos ?? new Map();
        if (q.d.fase === "jogo") for (const b of q.d.baloes) {
          const p = balaoNoQuadro(b, q.agora, f.g.ref, ...pedaco(q, f.g));
          if (!p || feitos.has(b.i) || q.d.foi[f.g.id]?.includes(b.i)) continue;
          const x = q.v.X(p.x), y = q.v.Y(p.y), r = p.r * q.v.a;
          if (b.tipo === "espinho") {
            ctx.beginPath(); for (let k = 0; k < 20; k++) { const a = (k * Math.PI) / 10 + q.agora / 900, z = k % 2 ? r * 0.7 : r * 1.25; ctx.lineTo(x + Math.cos(a) * z, y + Math.sin(a) * z); }
            ctx.closePath(); ctx.fillStyle = "#11152e"; ctx.fill(); ctx.lineWidth = r * 0.12; ctx.strokeStyle = COR.coral; ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x - r * 0.4, y - r * 0.3); ctx.lineTo(x - r * 0.1, y - r * 0.1); ctx.moveTo(x + r * 0.4, y - r * 0.3); ctx.lineTo(x + r * 0.1, y - r * 0.1); ctx.stroke();
          } else {
            const cor = b.tipo === "cor" ? f.g.cor : "#8b93ad";
            ctx.beginPath(); ctx.moveTo(x, y + r); ctx.quadraticCurveTo(x + r * 0.4, y + r * 1.6, x, y + r * 2.1); ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2; ctx.stroke();
            bola(ctx, x, y, r, r * 1.15); ctx.fillStyle = cor; ctx.fill(); bola(ctx, x - r * 0.35, y - r * 0.45, r * 0.2, r * 0.32, 0.5); ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.fill();
            if (b.tipo === "outro") texto(ctx, "✕", x, y, r, COR.fundo, { contorno: false });
          }
        }
        for (const p of feitos.values()) {
          const k = (q.agora - p.quando) / 600; if (k > 1) continue;
          const x = q.v.X(p.x), y = q.v.Y(p.y), r = p.r * q.v.a;
          for (let j = 0; j < 9; j++) { const a = j * 0.698; bola(ctx, x + Math.cos(a) * r * (1 + 2.4 * k), y + Math.sin(a) * r * (1 + 2.4 * k), r * 0.22 * (1 - k)); ctx.fillStyle = p.tipo === "cor" ? f.g.cor : "#8b93ad"; ctx.fill(); }
          texto(ctx, p.tipo === "cor" ? "+1" : p.tipo === "espinho" ? "Ai! −1" : "puf", x, y - r * 2 * k, q.u * 1.2, p.tipo === "espinho" ? COR.coral : COR.branco);
        }
        texto(ctx, String(pontos(q, f.g)), f.x, q.u * 1.5, q.u * 2, tom(f.g.cor, 0.3));
        etiqueta(ctx, q, f, H);
      }
      if (q.d.fase === "descanso") texto(ctx, `Rodada ${q.d.rodada + 1} de ${q.d.total} já vem`, W / 2, H * 0.4, q.u * 1.5, COR.amarelo, { largura: W * 0.9 });
    },
    simular(q, m) {
      const g = q.gente[m], alvo = q.d.fase === "jogo" && q.v && g.ref && q.d.baloes.filter((b) => b.tipo === "cor" && !g.mem.feitos?.has(b.i) && b.i % 4 !== m).map((b) => balaoNoQuadro(b, q.agora, g.ref, ...pedaco(q, g))).map((p) => p && { x: (p.x - g.ref.x) / g.ref.t, y: (p.y - g.ref.y) / g.ref.t }).find((p) => p && p.y < 0.4 && p.y > -2.2);
      if (!alvo) return { angs: PARADO };
      const a = (o) => (Math.atan2(alvo.x - o, alvo.y + 1) * 180) / Math.PI;
      return alvo.x < 0 ? { angs: [a(-0.36), a(-0.36), 10, 6, -3, -3, 3, 3], rapido: true } : { angs: [-10, -6, a(0.36), a(0.36), -3, -3, 3, 3], rapido: true };
    },
  },

  // ---------- 15 ----------
  goleiro: {
    pes: true, fundo: true,
    ler(q, g) {
      const { bola: b, n, fase } = q.d, m = g.mem;
      if (fase !== "voo" || !b) return;
      if (m.n !== n) { m.n = n; m.d = Infinity; m.feito = false; }
      // Vale o melhor toque logo antes e logo depois da chegada, pela hora em que a imagem foi feita, não pela hora em que ficou lida.
      // Mergulho rápido passa pela bola entre duas leituras: conta também o meio do caminho.
      const antes = m.corpo; m.corpo = g.corpo;
      if (q.lida > b.chega - 120 && q.lida < b.chega + 200) {
        const p = noGol(b.x, b.y), entre = antes && g.lidaAntes > b.chega - 220 ? [antes.map((o, k) => ({ x: (o.x + g.corpo[k].x) / 2, y: (o.y + g.corpo[k].y) / 2, v: Math.min(o.v, g.corpo[k].v) }))] : [];
        for (const c of [g.corpo, ...entre]) m.d = Math.min(m.d, distancia(c, p.x, p.y));
      }
    },
    enviar(q) {
      const { bola: b, n, fase } = q.d, m = q.gente[0]?.mem;
      if (fase !== "voo" || !b || !m || m.n !== n || m.feito || q.agora < b.chega + 300 || m.d === Infinity) return null;
      m.feito = true;
      return { tipo: "defesa", v: { n, d: Math.min(9999, Math.round(m.d * 100)) } };
    },
    desenhar(ctx, W, H, q) {
      const d = q.d, g = q.gente[0], eu = q.v && g?.ref && faixas(q, W, H)[0], s = eu ? eu.s : Math.min(W / 6.2, (H * 0.8) / 4.1), x = eu ? eu.x : W / 2, y = eu ? eu.y : H * 0.83 - 1.75 * s;
      if (!q.v) { ctx.fillStyle = "#2f7d5b"; ctx.fillRect(0, H * 0.72, W, H * 0.28); }
      const [a, z] = [noGol(-4, -6), noGol(104, 100)], gx = x + a.x * s, gy = y + a.y * s, gl = (z.x - a.x) * s, ga = (z.y - a.y) * s;
      ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 2; ctx.beginPath();
      for (let k = 1; k < 16; k++) { ctx.moveTo(gx + (gl * k) / 16, gy); ctx.lineTo(gx + (gl * k) / 16, gy + ga); }
      for (let k = 1; k < 10; k++) { ctx.moveTo(gx, gy + (ga * k) / 10); ctx.lineTo(gx + gl, gy + (ga * k) / 10); }
      ctx.stroke();
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = s * 0.17; ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.moveTo(gx, gy + ga); ctx.lineTo(gx, gy); ctx.lineTo(gx + gl, gy); ctx.lineTo(gx + gl, gy + ga); ctx.stroke();
      const b = d.bola, p = b && noGol(b.x, b.y), olhar = b ? { x: Math.sign(b.x - 50) * 0.8, y: 0.2 } : { x: 0, y: 0.6 };
      if (g && !q.v) boneco(ctx, g.corpo, { x, y, s, cor: g.cor, apagado: !g.visto, agora: q.agora, olhar, humor: d.fase === "voo" ? "susto" : d.fase === "nota" && !d.defendeu ? "reto" : "feliz" });
      if (b && (d.fase === "voo" || d.fase === "nota")) {
        const f = Math.min(1, Math.max(0, (q.agora - b.saiu) / (b.chega - b.saiu))), ax = x + p.x * s, ay = y + p.y * s;
        // Sombra do destino: a criança vê para onde a bola vai.
        if (d.fase === "voo") { bola(ctx, ax, ay, s * (0.75 - 0.4 * f)); ctx.lineWidth = s * 0.06; ctx.strokeStyle = COR.amarelo; ctx.setLineDash([s * 0.15, s * 0.12]); ctx.stroke(); ctx.setLineDash([]); }
        const volta = d.fase === "nota" && d.defendeu ? Math.min(1, (q.agora - d.de) / 700) : 0;
        const bx = W / 2 + (ax - W / 2) * f + volta * (ax - W / 2 || s) * 1.2, by = H * 0.98 + (ay - H * 0.98) * f - Math.sin(f * Math.PI) * s * 0.7 + volta * volta * H * 0.6, r = s * (0.55 - 0.27 * f);
        bola(ctx, bx, by, r); ctx.fillStyle = "#fff"; ctx.fill();
        for (let k = 0; k < 5; k++) { const w = k * 1.2566 + q.agora / 160; bola(ctx, bx + Math.cos(w) * r * 0.62, by + Math.sin(w) * r * 0.62, r * 0.2); ctx.fillStyle = COR.fundo; ctx.fill(); }
      }
      for (let k = 0; k < d.chutes; k++) { bola(ctx, q.u * (1 + k * 1.3), q.u, q.u * 0.45); ctx.fillStyle = k < d.chute ? COR.amarelo : "rgba(255,255,255,.2)"; ctx.fill(); }
      if (g) texto(ctx, `${g.nome}: ${pontos(q, g)}`, W - q.u * 0.6, q.u, q.u * 1.1, tom(g.cor, 0.3), { alinha: "right", largura: W * 0.5 });
      if (d.fase === "mira") texto(ctx, "Goleiro no meio!", W / 2, H - q.u * 1.1, q.u * 1.1, COR.branco);
    },
    simular(q) {
      const b = q.d.fase === "voo" && q.d.bola;
      if (!b || q.agora < b.saiu + 350) return { angs: [-50, -40, 50, 40, -12, -6, 12, 6] };
      const p = noGol(b.x, b.y), dx = Math.max(-1.2, Math.min(1.2, p.x * 0.6)) * (q.d.n % 3 ? 1 : 0.2), lado = p.x < 0 ? -1 : 1;
      const a = (Math.atan2(p.x - dx - lado * 0.36, p.y + 1) * 180) / Math.PI;
      return { angs: lado < 0 ? [a, a, 50, 40, -14, -6, 14, 6] : [-50, -40, a, a, -14, -6, 14, 6], dx, rapido: true };
    },
  },

  // ---------- 16 ----------
  danca: {
    pes: true, fundo: true,
    musica: (d) => (d.fase === "danca" ? [112, d.semente] : null),
    ler: (q, g, t) => medirMexida(q, g, t),
    enviar: (q) => (q.d.fase === "danca" ? medidas(q, (g) => (mexeu(g) === null ? null : cem(mexeu(g)))) : null),
    desenhar(ctx, W, H, q) {
      if (q.d.fase === "danca") luzes(ctx, W, H, q.agora);
      chao(ctx, W, H, 0.82, "#4a3480", q);
      for (const f of turma(ctx, W, H, q)) { texto(ctx, String(f.i + 1), f.x, q.u * 1.2, q.u * 1.5, tom(f.g.cor, 0.3)); etiqueta(ctx, q, f, H); }
      if (q.d.fase === "ler") {
        ctx.fillStyle = "rgba(29,43,79,.72)"; ctx.fillRect(0, 0, W, H);
        texto(ctx, "Próximos a dançar:", W / 2, H * 0.3, q.u * 1.4, COR.suave);
        texto(ctx, q.gente.map((g) => g.nome).join(", "), W / 2, H * 0.45, q.u * 2, COR.amarelo, { largura: W * 0.92 });
        texto(ctx, `Já leram: ${q.d.prontos} de ${q.d.gente}`, W / 2, H * 0.62, q.u * 1.2);
        texto(ctx, `Dança ${q.d.rodada} de ${q.d.total}`, W / 2, H * 0.76, q.u, COR.suave);
      }
    },
    simular: (q, m, t) => ({ angs: q.d.fase === "danca" ? danca(0, t - (m === 1 ? 700 : 0), q.d.rodada) : PARADO }),
  },

  // ---------- 37 ----------
  careta: {
    onde: (q, W, H, i) => { const empe = W < H * 1.2, x0 = empe ? 0 : W * 0.28, l = (W - x0) / q.gente.length; return { x: x0 + l * (i + 0.5), y: H * (empe ? 0.67 : 0.44), l }; },
    ler(q, g) { g.mem.nota = parecida(q.d.alvo, g.canais, g.base); },
    enviar: (q) => (q.d.fase === "imitar" ? medidas(q, (g) => g.mem.nota ?? null) : null),
    desenhar(ctx, W, H, q) {
      const d = q.d, n = q.gente.length, so = d.fase === "ver", empe = W < H * 1.2;
      const alvo = Object.fromEntries(Object.entries(d.alvo).map(([k, v]) => [k, Math.min(1, v * 1.35)]));
      const r0 = so ? Math.min(W, H) * 0.34 : Math.min(W * (empe ? 0.2 : 0.13), H * (empe ? 0.145 : 0.26));
      const ax = so || empe ? W / 2 : W * 0.15, ay = so ? H * 0.47 : empe ? H * 0.2 : H * 0.46;
      cabeca(ctx, alvo, { x: ax, y: ay + Math.sin(q.agora / 400) * 3, r: r0, cor: "#ffc9a3" });
      if (so) return texto(ctx, "Prepare a careta!", W / 2, H - q.u * 1.2, q.u * 1.4, COR.amarelo);
      if (!empe) texto(ctx, "Imite!", ax, H * 0.88, q.u * 1.3, COR.amarelo);
      const x0 = empe ? 0 : W * 0.28, L = (W - x0) / n, cy = empe ? H * 0.67 : H * 0.44, r = Math.min(L * 0.4, H * (empe ? 0.15 : 0.27));
      q.gente.forEach((g, i) => {
        const x = x0 + L * (i + 0.5), v = d.fase === "nota" ? d.melhor[g.id] ?? 0 : g.mem.nota ?? 0;
        cabeca(ctx, g.canais, { x, y: cy, r, cor: g.cor, apagado: !g.visto });
        barra(ctx, x - L * 0.4, cy + r * 1.38, L * 0.8, q.u * 0.9, v / 100, v > 70 ? COR.agua : v > 40 ? COR.amarelo : COR.coral);
        const melhor = d.melhor[g.id] ?? 0;
        texto(ctx, d.fase === "nota" ? `+${melhor}` : `melhor: ${melhor}`, x, cy - r * 1.3, q.u * (d.fase === "nota" ? 1.8 : 0.9), d.fase === "nota" ? COR.amarelo : COR.suave, { largura: L * 0.95 });
        texto(ctx, `${g.nome}  ${pontos(q, g)}`, x, H - q.u, q.u * 0.95, tom(g.cor, 0.3), { largura: L * 0.95 });
      });
    },
    simular: (q, m, t) => (q.d.fase === "imitar" && q.agora > q.d.de + 1500 + m * 900 ? formasDe(q.d.alvo, 1.05 - m * 0.22 + Math.sin(t / 500) * 0.03) : {}),
  },

  // ---------- 38 ----------
  naoria: {
    essenciais: 1, // basta o rosto de quem segura o riso
    serio: true,   // a calibração quer a cara séria
    ler(q, g) { g.mem.riso = sorriso(g.canais, g.base); },
    enviar: (q) => (q.d.fase === "segurar" ? medidas(q, (g) => g.mem.riso ?? null) : null),
    desenhar(ctx, W, H, q) {
      const n = q.gente.length;
      q.gente.forEach((g, i) => {
        const x = (W * (i + 0.5)) / n, serio = g.id === q.d.serio, r = Math.min((W / n) * 0.36, H * 0.29) * (serio ? 1.08 : 0.9);
        const treme = q.d.fase === "nota" && q.d.riu && serio ? Math.sin(q.agora / 30) * 5 : 0;
        cabeca(ctx, g.canais, { x: x + treme, y: H * 0.42, r, cor: g.cor, apagado: !g.visto });
        texto(ctx, serio ? `${g.nome}: não ria!` : `${g.nome}: faça graça!`, x, H - q.u * 1.1, q.u * 1.1, tom(g.cor, 0.3), { largura: (W / n) * 0.95 });
        if (serio) {
          const v = g.mem.riso ?? 0;
          barra(ctx, x - W / n * 0.38, H * 0.8, (W / n) * 0.76, q.u, v / q.d.limite, v > q.d.limite * 0.7 ? COR.coral : COR.agua);
          if (!g.visto && q.d.fase === "segurar") texto(ctx, "O tempo parou!", x, H * 0.1, q.u * 1.1, COR.coral, { largura: (W / n) * 0.95 });
        }
      });
      const s = `${q.d.segundos} s`;
      texto(ctx, s, W / 2, q.u * 1.5, q.u * 2.2, COR.amarelo);
      if (q.d.fase === "nota") texto(ctx, q.d.riu ? "RIU!" : "Não riu!", W / 2, H * 0.62, q.u * 3, q.d.riu ? COR.coral : COR.agua);
    },
    simular: (q, m, t) => (m ? { formas: { jawOpen: 0.3 + 0.3 * Math.sin(t / 150), mouthSmileLeft: 0.5, mouthSmileRight: 0.5 }, tomba: Math.sin(t / 400) }
      : { formas: q.d.fase === "segurar" && q.agora > q.d.de + 6000 + ((q.d.rodada * 7919) % 30000) ? { mouthSmileLeft: 0.75, mouthSmileRight: 0.75, jawOpen: 0.3 } : {} }),
  },

  // ---------- 39 ----------
  orquestra: {
    fundo: true,
    musica: (d) => (d.fase === "tocar" ? [96, d.semente] : null),
    ler(q, g, t) {
      medirMexida(q, g, t, "som", { pontos: DOS_BRACOS, cheio: 1 });
      const v = mexeu(g, "som") ?? 0, m = g.mem;
      // Braço mais solto toca mais vezes e mais alto.
      if (q.d.fase !== "tocar" || v < 0.12 || t - (m.toque ?? 0) < 620 - 440 * v) return;
      m.toque = t; q.api.som(INSTRUMENTOS[m.lugar % 4].som, 0.25 + 0.75 * v);
    },
    enviar: (q) => (q.d.fase === "tocar" ? medidas(q, (g) => (mexeu(g, "som") === null ? null : cem(mexeu(g, "som")))) : null),
    desenhar(ctx, W, H, q) {
      const d = q.d, cor = { forte: COR.coral, fraco: COR.agua, silencio: COR.roxo }[d.pedido];
      chao(ctx, W, H, 0.84, "#4b2f3a", q);
      const fs = turma(ctx, W, H, q, { alto: 0.3, larga: 3.4 }, () => ({ humor: d.pedido === "silencio" ? "reto" : "feliz" }));
      // maestro
      const f = q.agora / (d.pedido === "forte" ? 130 : 330), a = d.pedido === "silencio" ? 0 : Math.sin(f) * (d.pedido === "forte" ? 50 : 14), ms = H * 0.075;
      boneco(ctx, esqueleto(d.pedido === "silencio" ? [-20, 165, 20, -165, -3, -3, 3, 3] : [-100 + a, -140 + a, 100 - a, 140 - a, -3, -3, 3, 3]), { x: W * 0.1 + ms, y: H * 0.17, s: ms, cor: COR.branco, sombra: false, agora: q.agora });
      if (d.fase === "tocar") {
        const x = q.v ? W / 2 : W * 0.48, l = Math.min(W * 0.5, q.u * 13), dy = q.v ? H * 0.56 : 0; // sobre a imagem, a placa desce para não tampar rosto
        caixa(ctx, x - l / 2, H * 0.04 + dy, l, H * 0.17, H * 0.05); ctx.fillStyle = cor; ctx.fill();
        texto(ctx, NOMES[d.pedido], x, H * 0.115 + dy, q.u * 1.7, COR.branco, { largura: l * 0.9 });
        barra(ctx, x - l / 2, H * 0.23 + dy, l, q.u * 0.45, (d.prazo - q.agora) / (d.prazo - d.de), COR.amarelo);
        if (d.depois) texto(ctx, `Depois: ${NOMES[d.depois]}`, x, H * 0.285 + dy, q.u * 0.8, COR.suave);
      } else texto(ctx, "Descansem os braços!", W * 0.55, H * 0.13, q.u * 1.5, COR.amarelo);
      for (let i = 0; i < 5; i++) estrela(ctx, W - q.u * (0.9 + i * 1.35), q.u * 0.95, q.u * 0.42, 5 - i <= d.estrelas);
      for (const f of fs) {
        const v = mexeu(f.g, "som") ?? 0, ins = INSTRUMENTOS[f.g.mem.lugar % 4];
        barra(ctx, f.x - f.L * 0.36, H * 0.33, f.L * 0.72, q.u * 0.6, v, v > 0.45 ? COR.coral : v > 0.14 ? COR.agua : COR.roxo);
        for (let k = 0; k < Math.round(v * 5); k++) texto(ctx, "♪", f.x + Math.sin(q.agora / 300 + k * 2) * f.L * 0.38, H * 0.6 - ((q.agora / 9 + k * 60) % (H * 0.28)), q.u * 1.2, tom(f.g.cor, 0.3));
        etiqueta(ctx, q, f, H, ins.nome);
      }
    },
    simular: (q, m, t) => {
      const w = { forte: 60, fraco: 13, silencio: 0 }[q.d.fase === "tocar" && !(m === 1 && q.d.rodada % 5 === 0) ? q.d.pedido : "silencio"], a = Math.sin((t / 1000) * 2 * Math.PI * 1.2) * w;
      return { angs: [-70 + a, -80 + a, 70 + a, 80 + a, -3, -3, 3, 3], rapido: true };
    },
  },

  // ---------- 40 ----------
  feira: {
    ler(q, g, t) {
      const p = vale(g, "piloto", () => new Piloto()), m = g.mem, antes = p.pista;
      if (p.por(t, g.corpo)) { m.alto = q.agora; q.api.som("tique"); }
      if (p.pista !== antes) q.api.som("tique");
      if (q.d.fase !== "corrida") return;
      if (m.trecho !== q.d.de) { m.trecho = q.d.de; m.n = Math.max(0, q.d.pista.findIndex((l) => q.d.de + l[0] > q.agora)); m.fila = []; }
      const l = q.d.pista[m.n];
      if (!l || q.lida < q.d.de + l[0] + 260) return;
      const passou = t - (q.lida - q.d.de - l[0]);
      if (!p.l.some((x) => Math.abs(x.t - passou) < 500)) { m.n++; return; } // ninguém na câmera quando a linha passou: não ganha nem tromba
      const r = p.melhor(passou, l[1]);
      if (r) {
        m.fila.push([m.n, r.pista, r.acao]);
        const c = l[1][r.pista], ima = m.n <= (q.d.corre[g.id]?.ima ?? -1) && l[1].includes("1");
        if (r.v < 0) { m.bateu = q.agora; m.diz = { t: q.agora, v: "Ai! -3", ruim: true }; q.api.som("errado"); }
        else if (r.v > 0 || ima) { m.pegou = m.n; m.diz = { t: q.agora, v: c === "5" ? "Ímã!" : c === "2" || c === "3" ? "Boa! +2" : "+1" }; q.api.som("certo"); }
      }
      m.n++;
    },
    enviar(q) {
      if (q.d.fase !== "corrida") return null;
      const v = q.gente.map((g, m) => (g.mem.fila?.length ? [m, ...g.mem.fila.shift()] : null)).filter(Boolean);
      return v.length ? { tipo: "medida", v } : null;
    },
    desenhar(ctx, W, H, q) {
      const d = q.d, n = q.gente.length, u = q.u, anda = d.fase === "corrida" ? Math.max(0, q.agora - d.de - 2200) : 0;
      q.gente.forEach((g, i) => {
        const f = { L: W / n, x0: (W * i) / n, x: (W * (i + 0.5)) / n }, r = rua(f, W, H), m = g.mem, c = d.corre[g.id] ?? { moedas: 0 };
        const p = m.piloto, tonto = q.agora - (m.bateu ?? -1e9) < 900;
        ctx.save(); ctx.beginPath(); ctx.rect(f.x0, -H, f.L, H * 3); ctx.clip();
        if (tonto) ctx.translate(Math.sin(q.agora / 25) * u * 0.25 * (1 - (q.agora - m.bateu) / 900), 0);
        const ceu = ctx.createLinearGradient(0, 0, 0, r.ceu); ceu.addColorStop(0, "#4aa8ff"); ceu.addColorStop(1, "#ffe3b0");
        ctx.fillStyle = ceu; ctx.fillRect(f.x0 - u, -H, f.L + u * 2, H + r.ceu + 1);
        ctx.fillStyle = "#79c267"; ctx.fillRect(f.x0 - u, r.ceu, f.L + u * 2, H * 3);
        // rua: vai do fundo até passar de quem corre
        const faixa = (a, b, cor) => { ctx.beginPath(); ctx.moveTo(r.x(a, 9e3), r.y(9e3)); ctx.lineTo(r.x(b, 9e3), r.y(9e3)); ctx.lineTo(r.x(b, -400), r.y(-400)); ctx.lineTo(r.x(a, -400), r.y(-400)); ctx.closePath(); ctx.fillStyle = cor; ctx.fill(); };
        faixa(-1.95, 1.95, "#e8d3ae"); faixa(-1.55, 1.55, "#565d78");
        for (let k = Math.ceil(anda / 420) + 14; k * 420 - anda > -350; k--) { const a = k * 420 - anda, b = a + 170; ctx.fillStyle = "#ffffffcc"; for (const l of [-0.5, 0.5]) { ctx.beginPath(); ctx.moveTo(r.x(l - 0.02, a), r.y(a)); ctx.lineTo(r.x(l + 0.02, a), r.y(a)); ctx.lineTo(r.x(l + 0.02, b), r.y(b)); ctx.lineTo(r.x(l - 0.02, b), r.y(b)); ctx.fill(); } }
        // barracas dos dois lados
        const barraca = (k, a) => { for (const l of [-1, 1]) {
          const s = r.e(a) * r.larga, x = r.x(l * 2.55, a), y = r.y(a), cor = LONA[(k * 2 + (l > 0 ? 1 : 0)) % 5];
          ctx.fillStyle = tom(cor, -0.45); ctx.fillRect(x - s * 0.55, y - s * 1.2, s * 1.1, s * 1.2); caixa(ctx, x - s * 0.62, y - s * 0.55, s * 1.24, s * 0.55, s * 0.05); ctx.fillStyle = "#b9814f"; ctx.fill();
          for (let z = 0; z < 5; z++) { bola(ctx, x - s * 0.45 + s * 0.225 * z, y - s * 0.58, s * 0.12); ctx.fillStyle = LONA[(z + k) % 5]; ctx.fill(); }
          for (let z = 0; z < 6; z++) { caixa(ctx, x - s * 0.72 + s * 0.24 * z, y - s * 1.65, s * 0.245, s * 0.5, s * 0.1); ctx.fillStyle = z % 2 ? "#fff" : cor; ctx.fill(); }
        } };
        const fila = [];
        for (let k = Math.floor(anda / 700); k * 700 - anda < 6000; k++) if (k * 700 - anda > -350) fila.push([k * 700 - anda, () => barraca(k, k * 700 - anda)]);
        if (d.fase === "corrida") d.pista.forEach(([t, cs], k) => {
          const dz = d.de + t - q.agora;
          if (dz > VISAO || dz < -380) return;
          [...cs].forEach((x, lado) => { if (x === "0" || ((x === "1" || x === "5") && m.pegou === k)) return; fila.push([dz, () => coisa(ctx, r, x, lado - 1, dz, q.agora)]); });
        });
        // quem corre, na sua pista
        const alvo = (p?.pista ?? 1) - 1; m.lado = m.lado === undefined ? alvo : m.lado + (alvo - m.lado) * 0.25;
        const s = Math.min(r.larga * 0.43, H * 0.115), pulo = q.agora - (m.alto ?? -1e9), alto = pulo < 650 ? Math.sin((pulo / 650) * Math.PI) * s * 1.7 : 0;
        const baixo = (m.baixo = (m.baixo ?? 0) + ((p?.abaixado ? 1 : 0) - (m.baixo ?? 0)) * 0.3);
        fila.push([0, () => {
          const x = r.x(m.lado, 0);
          bola(ctx, x, r.chao, s * 0.9, s * 0.17); ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fill();
          if (c.ima > (m.n ?? 0) - 1) { bola(ctx, x, r.chao - s * 1.9 - alto, s * 2.1); ctx.fillStyle = "rgba(255,210,31,.25)"; ctx.fill(); }
          let corpo = g.corpo;
          if (corpo) { // os braços são os da pessoa; as pernas correm sozinhas
            const hx = (corpo[P.quadrilE].x + corpo[P.quadrilD].x) / 2, hy = (corpo[P.quadrilE].y + corpo[P.quadrilD].y) / 2, passo = d.fase === "corrida" && !tonto ? Math.sin(q.agora / 85) : 0;
            const pernas = { [P.joelhoE]: [-0.22, 0.85, passo], [P.joelhoD]: [0.22, 0.85, -passo], [P.pePE]: [-0.24, 1.7, passo], [P.pePD]: [0.24, 1.7, -passo] };
            corpo = corpo.map((o, k) => (pernas[k] ? { x: pernas[k][0], y: pernas[k][1] - Math.max(0, pernas[k][2]) * 0.55, v: 1 } : { ...o, x: o.x - hx, y: o.y - hy }));
          }
          ctx.save(); ctx.translate(x, r.chao - alto); ctx.scale(1 + baixo * 0.12, 1 - baixo * 0.42);
          boneco(ctx, corpo, { x: 0, y: -1.85 * s, s, cor: g.cor, apagado: !g.visto, humor: tonto ? "susto" : "feliz", sombra: false, agora: q.agora });
          ctx.restore();
        }]);
        fila.sort((a, b) => b[0] - a[0]).forEach((z) => z[1]());
        ctx.restore();
        if (i) { ctx.fillStyle = "#fff"; ctx.fillRect(f.x0 - 2, -H, 4, H * 3); }
        texto(ctx, `🪙 ${c.moedas}`, f.x, u * 1.2, u * 1.7, COR.amarelo);
        const diz = m.diz, idade = q.agora - (diz?.t ?? -1e9);
        if (idade < 700) texto(ctx, diz.v, r.x(m.lado, 0), r.chao - s * 4.4 - (idade / 700) * u, u * 1.5, diz.ruim ? COR.coral : COR.branco);
        // o que fazer no próximo obstáculo, enquanto se aprende
        const vem = d.fase === "corrida" ? d.pista.find(([t, cs]) => { const z = d.de + t - q.agora; return z > 150 && z < 1700 && /[234]/.test(cs); }) : null;
        const aqui = vem?.[1][p?.pista ?? 1];
        if (aqui > "1" && aqui < "5") texto(ctx, aqui === "2" ? "PULE!" : aqui === "3" ? "ABAIXE!" : "DESVIE!", f.x, H * 0.24, u * 2.1, COR.branco, { largura: f.L * 0.9 });
        etiqueta(ctx, q, { ...f, g }, H);
        const conta = Math.ceil((d.de + 3000 - q.agora) / 1000);
        if (d.fase === "corrida" && conta > 0) texto(ctx, String(conta), f.x, H * 0.45, u * 6, COR.amarelo);
        if (d.fase === "descanso") texto(ctx, d.rodada < d.total ? "Respire fundo!" : `${c.moedas} moedas!`, f.x, H * 0.45, u * 2, COR.amarelo, { largura: f.L * 0.9 });
      });
    },
    simular(q, m, t) {
      const solto = { angs: [-25 + Math.sin(t / 130) * 20, 40, 25 + Math.sin(t / 130) * 20, -40, -3, -3, 3, 3], rapido: true };
      if (q.d.fase !== "corrida") return { angs: PARADO };
      const l = q.d.pista.find((x) => q.d.de + x[0] > q.agora - 100);
      if (!l || (m && l[0] % 5 === 0)) return solto; // o segundo erra de vez em quando
      const falta = q.d.de + l[0] - q.agora, k = [..."512340"].map((c) => l[1].indexOf(c)).find((x) => x >= 0 && l[1][x] !== "4") ?? 1, c = l[1][k];
      return { ...solto, dx: (k - 1) * 0.62, dy: c === "3" && falta < 500 ? 0.45 : c === "2" && falta < 260 ? -0.4 : 0 };
    },
  },
  renas: {
    pes: true,
    onde: (q, W, H, i) => { const topo = q.u * 2.6, A = (H - topo) / q.gente.length; return { x: W / 2, y: topo + A * (i + 0.5), l: W }; }, // um embaixo do outro
    ler(q, g, t) {
      vale(g, "corrida", () => new Corrida()).por(t, g.corpo);
      if (vale(g, "salto", () => new Salto()).por(t, g.corpo)) { g.mem.pulou = true; g.mem.alto = q.agora; q.api.som("tique"); }
    },
    enviar(q) {
      if (q.d.fase !== "corrida" || q.agora < q.d.de + 3050) { for (const g of q.gente) g.mem.pulou = false; return null; }
      const r = medidas(q, (g) => [cem(g.mem.corrida?.valor() ?? 0), g.mem.pulou ? 1 : 0]);
      for (const g of q.gente) if (g.visto) g.mem.pulou = false;
      return r;
    },
    desenhar(ctx, W, H, q) {
      const d = q.d, n = q.gente.length, topo = q.u * 2.6, A0 = (H - topo) / n, empe = A0 > W * 0.55;
      // Em pé (celular), quem corre fica em cima e a pista embaixo; deitado, lado a lado.
      const A = empe ? A0 * 0.4 : A0, B = empe ? 0 : Math.min(W * 0.27, A * 1.05);
      // Caminho inteiro, com todos os trenós.
      const cx = (p) => q.u + (W - q.u * 3) * (p / d.chegada);
      barra(ctx, q.u, q.u * 1.35, W - q.u * 3, q.u * 0.5, 1, "rgba(255,255,255,.25)");
      texto(ctx, "🏁", W - q.u * 1.1, q.u * 1.5, q.u * 1.3, COR.branco, { contorno: false });
      for (const j of q.api.jogadores ?? []) if (d.renas[j.id]) { bola(ctx, cx(d.renas[j.id].pos), q.u * 1.6, q.u * 0.55); ctx.fillStyle = q.cor(j.id); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#fff"; ctx.stroke(); }
      q.gente.forEach((g, i) => {
        const cima = topo + A0 * i, y0 = empe ? cima + A0 * 0.6 : cima, r = d.renas[g.id], m = g.mem;
        m.pos = m.pos === undefined || Math.abs(m.pos - r.pos) > 40 ? r.pos : m.pos + (r.pos - m.pos) * 0.12;
        const caiu = q.agora < r.tombo, corre = d.fase === "corrida" && !caiu ? g.mem.corrida?.valor() ?? 0 : 0;
        ctx.save(); caixa(ctx, 4, cima + 4, W - 8, A0 - 8, q.u); ctx.clip();
        const ceu = ctx.createLinearGradient(0, y0, 0, y0 + A); ceu.addColorStop(0, "#15204a"); ceu.addColorStop(1, "#3a4f8f"); ctx.fillStyle = ceu; ctx.fillRect(0, y0, W, A);
        const px = W / 75, base = y0 + A * 0.8, eu = B + (empe ? A * 0.85 : W * 0.2); // pixels por passo de pista
        for (let k = 0; k < 14; k++) { const x = ((k * 97 - m.pos * px * 0.5) % (W + 60) + W + 60) % (W + 60) - 30; ctx.beginPath(); ctx.moveTo(x, base - A * 0.42); ctx.lineTo(x + A * 0.13, base); ctx.lineTo(x - A * 0.13, base); ctx.closePath(); ctx.fillStyle = "rgba(94,211,184,.22)"; ctx.fill(); }
        ctx.fillStyle = "#eef3ff"; ctx.fillRect(0, base, W, A);
        const pulo = q.agora - (m.alto ?? -1e9), alto = pulo < 900 ? Math.sin((pulo / 900) * Math.PI) * A * 0.38 : 0;
        for (const p of d.tocos) { const x = eu + (p - m.pos) * px + A * 0.3; if (x < B - 30 || x > W + 40) continue; caixa(ctx, x - A * 0.07, base - A * 0.18, A * 0.14, A * 0.22, 6); ctx.fillStyle = "#8a5a3c"; ctx.fill(); bola(ctx, x, base - A * 0.18, A * 0.07, A * 0.03); ctx.fillStyle = "#d9a878"; ctx.fill(); }
        const fim = eu + (d.chegada - m.pos) * px + A * 0.3; if (fim < W + 40) for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? "#fff" : COR.fundo; ctx.fillRect(fim, y0 + (A * k) / 10, A * 0.08, A / 10); }
        trenoComRena(ctx, eu, base - alto, A * 0.3, g.cor, corre, q.agora, caiu);
        // quem corre, do lado de cá
        const bl = empe ? W : B, ba = empe ? A0 * 0.6 : A, s = Math.min(bl / 3.1, ba / 4.5);
        ctx.fillStyle = COR.cartao; ctx.fillRect(0, cima, bl, ba);
        boneco(ctx, g.corpo, { x: bl / 2, y: cima + ba * 0.53, s, cor: g.cor, apagado: !g.visto, humor: caiu ? "susto" : "feliz", agora: q.agora });
        barra(ctx, B + q.u * 0.6, y0 + q.u * 0.6, W * 0.22, q.u * 0.55, corre, COR.amarelo);
        texto(ctx, g.nome, W - q.u * 0.6, y0 + q.u, q.u * 0.95, tom(g.cor, 0.3), { alinha: "right", largura: W * 0.35 });
        const perto = d.tocos[r.passou] - r.pos;
        if (caiu) texto(ctx, "Tropeçou!", eu + A * 0.5, y0 + A * 0.3, q.u * 1.4, COR.coral);
        else if (d.fase === "corrida" && perto < 9) texto(ctx, "Braços para cima!", W * 0.62, y0 + A * 0.3, q.u * 1.3, COR.amarelo, { largura: W * 0.5 });
        ctx.restore();
      });
      const conta = Math.ceil((d.de + 3000 - q.agora) / 1000);
      if (d.fase === "corrida" && conta > 0) texto(ctx, String(conta), W / 2, H / 2, q.u * 6, COR.amarelo);
      if (d.fase === "descanso") texto(ctx, "Respirem fundo!", W / 2, H / 2, q.u * 2, COR.amarelo);
    },
    simular(q, m, t) {
      if (q.d.fase !== "corrida") return { angs: PARADO };
      const r = q.d.renas[q.gente[m].id], f = Math.sin((t / 1000) * 2 * Math.PI * (1.6 - m * 0.15));
      const pula = q.d.tocos[r.passou] - r.pos < 5 && !(m && r.passou % 3 === m);
      const e = Math.max(0, f) * 0.38, d = Math.max(0, -f) * 0.38;
      return { angs: pula ? [-172, 175, 172, -175, -3, -3, 3, 3] : [-30 + f * 20, 40, 30 + f * 20, -40, -3, -3, 3, 3], sobe: { 25: e, 27: e, 31: e, 26: d, 28: d, 32: d }, rapido: true };
    },
  },
};

// ---------- Disparada na Feira ----------
const VISAO = 3600; // ms de pista que se vê à frente
const LONA = ["#ff6b5e", "#ffc83d", "#5ed3b8", "#9b6bff", "#4aa8ff"];
/** Um pedaço da tela com a rua em perspectiva. `dz` = ms até chegar em quem corre; `lado` = -1, 0, 1 (pista) ou além da calçada. */
function rua(f, W, H) {
  const chao = H * 0.86, ceu = H * 0.3, larga = Math.min(f.L * 0.27, H * 0.34);
  const e = (dz) => 1 / (1 + dz / 620);
  return { chao, ceu, larga, e, y: (dz) => ceu + (chao - ceu) * e(dz), x: (lado, dz) => f.x + lado * larga * e(dz) };
}
function coisa(ctx, r, c, lado, dz, t) {
  const s = r.e(dz) * r.larga, x = r.x(lado, dz), y = r.y(dz);
  const sombra = () => { bola(ctx, x, y, s * 0.42, s * 0.09); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fill(); };
  if (c === "1") { sombra(); const l = Math.abs(Math.cos(t / 260 + lado)); bola(ctx, x, y - s * 0.42, s * 0.2 * (0.3 + 0.7 * l), s * 0.2); ctx.fillStyle = "#ffd21f"; ctx.fill(); ctx.lineWidth = s * 0.045; ctx.strokeStyle = "#b97a00"; ctx.stroke(); }
  else if (c === "5") {
    sombra(); ctx.lineCap = "butt"; ctx.lineWidth = s * 0.15; ctx.strokeStyle = "#ff3b3b"; const cy = y - s * 0.42;
    ctx.beginPath(); ctx.moveTo(x - s * 0.17, cy + s * 0.12); ctx.lineTo(x - s * 0.17, cy); ctx.arc(x, cy, s * 0.17, Math.PI, 0); ctx.lineTo(x + s * 0.17, cy + s * 0.12); ctx.stroke();
    ctx.strokeStyle = "#fff"; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + k * s * 0.17, cy + s * 0.1); ctx.lineTo(x + k * s * 0.17, cy + s * 0.23); ctx.stroke(); }
  } else if (c === "2") { // caixote de laranjas
    const l = s * 0.86, a = s * 0.4;
    for (let k = 0; k < 5; k++) { bola(ctx, x - l * 0.38 + (l * 0.76 * k) / 4, y - a, s * 0.13); ctx.fillStyle = k % 2 ? "#ff9a1f" : "#ffae3d"; ctx.fill(); }
    caixa(ctx, x - l / 2, y - a, l, a, s * 0.04); ctx.fillStyle = "#a8683a"; ctx.fill();
    ctx.fillStyle = "#d79a62"; for (const k of [0.08, 0.4, 0.72]) ctx.fillRect(x - l / 2, y - a + a * k, l, a * 0.2);
  } else if (c === "3") { // faixa esticada: passar por baixo
    const l = s * 0.98, y0 = y - s * 1.62, a = s * 0.62;
    ctx.fillStyle = "#6d4b8f"; for (const k of [-1, 1]) ctx.fillRect(x + (k * l) / 2 - s * 0.035, y0 - s * 0.05, s * 0.07, s * 1.67);
    caixa(ctx, x - l / 2, y0, l, a, s * 0.05); ctx.fillStyle = "#ff4fa0"; ctx.fill(); ctx.lineWidth = s * 0.05; ctx.strokeStyle = "#fff"; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - s * 0.18, y0 + a * 0.35); ctx.lineTo(x, y0 + a * 0.7); ctx.lineTo(x + s * 0.18, y0 + a * 0.35); ctx.lineWidth = s * 0.09; ctx.lineCap = ctx.lineJoin = "round"; ctx.stroke();
  } else if (c === "4") { // carroça de frutas: só desviando
    const l = s * 0.92, a = s * 1.25;
    sombra(); ctx.fillStyle = "#2b2140"; for (const k of [-1, 1]) { bola(ctx, x + k * l * 0.33, y - s * 0.1, s * 0.13); ctx.fill(); }
    caixa(ctx, x - l / 2, y - a * 0.62, l, a * 0.5, s * 0.06); ctx.fillStyle = "#2f7fd6"; ctx.fill(); ctx.fillStyle = "#ffffff55"; ctx.fillRect(x - l / 2, y - a * 0.4, l, s * 0.06);
    for (let k = 0; k < 4; k++) { bola(ctx, x - l * 0.33 + l * 0.22 * k, y - a * 0.64, s * 0.12); ctx.fillStyle = ["#e53b3b", "#7ac943", "#ffd21f", "#e53b3b"][k]; ctx.fill(); }
    for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? "#fff" : "#e53b3b"; ctx.fillRect(x - l * 0.55 + (l * 1.1 * k) / 6, y - a * 1.12, (l * 1.1) / 6 + 0.5, a * 0.24); }
    ctx.fillStyle = "#8a5a3c"; for (const k of [-1, 1]) ctx.fillRect(x + k * l * 0.46 - s * 0.025, y - a * 0.9, s * 0.05, a * 0.35);
  }
}

const INSTRUMENTOS = [{ nome: "Tambor", som: "tambor" }, { nome: "Sininho", som: "certo" }, { nome: "Chocalho", som: "tique" }, { nome: "Palmas", som: "aplauso" }];
const NOMES = { forte: "FORTE!", fraco: "fraquinho", silencio: "SILÊNCIO" };

function trenoComRena(ctx, x, y, s, cor, corre, t, caiu) {
  ctx.save(); ctx.translate(x, y); if (caiu) ctx.rotate(0.18);
  ctx.lineCap = ctx.lineJoin = "round";
  // corda e trenó
  ctx.strokeStyle = COR.amarelo; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.moveTo(-s * 0.9, -s * 0.45); ctx.lineTo(s * 0.5, -s * 0.6); ctx.stroke();
  ctx.strokeStyle = "#c9d3ea"; ctx.lineWidth = s * 0.1; ctx.beginPath(); ctx.moveTo(-s * 2.2, -s * 0.05); ctx.lineTo(-s * 0.8, -s * 0.05); ctx.quadraticCurveTo(-s * 0.55, -s * 0.05, -s * 0.6, -s * 0.35); ctx.stroke();
  caixa(ctx, -s * 2.2, -s * 0.75, s * 1.4, s * 0.55, s * 0.25); ctx.fillStyle = COR.coral; ctx.fill();
  bola(ctx, -s * 1.5, -s * 1.05, s * 0.42); ctx.fillStyle = cor; ctx.fill();
  for (const l of [-0.02, 0.24]) { bola(ctx, -s * 1.5 + l * s, -s * 1.12, s * 0.11); ctx.fillStyle = "#fff"; ctx.fill(); bola(ctx, -s * 1.46 + l * s, -s * 1.12, s * 0.055); ctx.fillStyle = "#1a1f3c"; ctx.fill(); }
  // rena
  const passo = t / 70; ctx.strokeStyle = "#8a5a3c"; ctx.lineWidth = s * 0.17;
  [0.35, 0.55, 1.05, 1.25].forEach((k, i) => { const g = corre > 0.05 ? Math.sin(passo + i * 1.9) * 0.28 : 0; ctx.beginPath(); ctx.moveTo(s * k, -s * 0.5); ctx.lineTo(s * (k + g), -s * 0.08); ctx.stroke(); });
  bola(ctx, s * 0.8, -s * 0.7, s * 0.68, s * 0.36); ctx.fillStyle = "#b0754d"; ctx.fill();
  ctx.strokeStyle = "#b0754d"; ctx.lineWidth = s * 0.3; ctx.beginPath(); ctx.moveTo(s * 1.25, -s * 0.8); ctx.lineTo(s * 1.45, -s * 1.2); ctx.stroke();
  bola(ctx, s * 1.58, -s * 1.28, s * 0.33, s * 0.25, 0.2); ctx.fillStyle = "#c58a5e"; ctx.fill();
  ctx.strokeStyle = "#e8cfa5"; ctx.lineWidth = s * 0.07; ctx.beginPath(); ctx.moveTo(s * 1.42, -s * 1.45); ctx.lineTo(s * 1.3, -s * 1.9); ctx.moveTo(s * 1.36, -s * 1.68); ctx.lineTo(s * 1.15, -s * 1.78); ctx.moveTo(s * 1.52, -s * 1.47); ctx.lineTo(s * 1.6, -s * 1.9); ctx.stroke();
  bola(ctx, s * 1.62, -s * 1.36, s * 0.08); ctx.fillStyle = "#fff"; ctx.fill(); bola(ctx, s * 1.64, -s * 1.36, s * 0.04); ctx.fillStyle = "#1a1f3c"; ctx.fill();
  bola(ctx, s * 1.9, -s * 1.22, s * 0.1); ctx.fillStyle = COR.coral; ctx.fill();
  ctx.restore();
}
