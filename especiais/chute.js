// Goleiro, no celular de quem chuta: arraste para mirar no gol e deslize a bola para cima para chutar.
import { boneco, bola, COR, texto } from "./camera/massinha.js?v=54c78d4f9d";

export const css = true;

export function montar(raiz, dados, api) {
  const tela = document.createElement("canvas"); tela.className = "chute-tela"; raiz.append(tela);
  const ctx = tela.getContext("2d");
  let d = dados, vivo = true, quadro = 0, W = 0, H = 0, mira = { x: 50, y: 50 }, dedo = null, chutou = null;
  const gol = () => ({ x: W * 0.05, y: H * 0.05, l: W * 0.9, a: H * 0.46 });
  const parada = () => ({ x: W / 2, y: H * 0.8 });
  const limite = (v) => Math.min(100, Math.max(0, v));

  function medir() {
    W = raiz.clientWidth || 340; H = Math.min(W * 1.2, innerHeight * 0.62);
    const z = Math.min(2, devicePixelRatio || 1);
    tela.width = W * z; tela.height = H * z; tela.style.height = H + "px";
  }
  const ponto = (e) => { const r = tela.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp }; };
  const mirar = (p) => { const g = gol(); mira = { x: limite(((p.x - g.x) / g.l) * 100), y: limite(((p.y - g.y) / g.a) * 100) }; };

  function desceu(e) {
    if (chutou || dedo) return;
    const p = ponto(e), g = gol();
    dedo = { id: e.pointerId, mira: p.y < g.y + g.a + H * 0.06, rastro: [p] };
    tela.setPointerCapture(e.pointerId);
    if (dedo.mira) mirar(p);
  }
  function andou(e) {
    if (dedo?.id !== e.pointerId) return;
    const p = ponto(e);
    if (dedo.mira) return mirar(p);
    dedo.rastro.push(p);
    while (dedo.rastro.length > 2 && p.t - dedo.rastro[0].t > 160) dedo.rastro.shift();
  }
  function subiu(e) {
    if (dedo?.id !== e.pointerId) return;
    const r = dedo.rastro, era = dedo; dedo = null;
    if (era.mira || e.type === "pointercancel") return;
    const a = r[0], b = ponto(e), sobe = a.y - b.y, ms = Math.max(16, b.t - a.t);
    if (sobe < H * 0.05) return; // foi só um toque: não chuta sem querer
    // Força pela velocidade; torto para o lado, a bola vai um pouco para o lado.
    const f = limite(((Math.hypot(b.x - a.x, sobe) / H / ms) * 1000 - 0.3) * 38);
    chutou = { x: limite(mira.x + ((b.x - a.x) / Math.max(sobe, 1)) * 14), y: mira.y, f, t: performance.now() };
    api.enviar("chute", { x: chutou.x, y: chutou.y, f });
    api.som("tambor");
  }
  function laco() {
    if (!vivo) return;
    quadro = requestAnimationFrame(laco);
    const z = tela.width / W; ctx.setTransform(z, 0, 0, z, 0, 0);
    ctx.fillStyle = "#2f7d5b"; ctx.fillRect(0, 0, W, H);
    const g = gol(), b = parada(), u = W / 18;
    ctx.fillStyle = COR.fundo; ctx.fillRect(0, 0, W, g.y + g.a);
    ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let k = 1; k < 12; k++) { ctx.moveTo(g.x + (g.l * k) / 12, g.y); ctx.lineTo(g.x + (g.l * k) / 12, g.y + g.a); }
    for (let k = 1; k < 7; k++) { ctx.moveTo(g.x, g.y + (g.a * k) / 7); ctx.lineTo(g.x + g.l, g.y + (g.a * k) / 7); }
    ctx.stroke();
    ctx.lineWidth = u * 0.45; ctx.lineJoin = "round"; ctx.strokeStyle = "#fff"; ctx.beginPath(); ctx.moveTo(g.x, g.y + g.a); ctx.lineTo(g.x, g.y); ctx.lineTo(g.x + g.l, g.y); ctx.lineTo(g.x + g.l, g.y + g.a); ctx.stroke();
    const s = g.a / 4;
    boneco(ctx, null, { x: W / 2 + Math.sin(performance.now() / 700) * u, y: g.y + g.a - 1.85 * s, s, cor: (api.jogadores ?? []).find((j) => j.id === d.goleiro)?.cor ?? COR.agua, agora: performance.now() });
    const ax = g.x + (g.l * mira.x) / 100, ay = g.y + (g.a * mira.y) / 100;
    ctx.lineWidth = u * 0.22; ctx.strokeStyle = COR.amarelo; bola(ctx, ax, ay, u * 0.95); ctx.stroke(); bola(ctx, ax, ay, u * 0.22); ctx.fillStyle = COR.amarelo; ctx.fill();
    let bx = b.x, by = b.y, r = u * 1.5;
    if (chutou) { const f = Math.min(1, (performance.now() - chutou.t) / 500); bx += (g.x + (g.l * chutou.x) / 100 - b.x) * f; by += (ay - b.y) * f; r *= 1 - 0.55 * f; }
    else if (dedo && !dedo.mira) { const p = dedo.rastro.at(-1); by = b.y + Math.max(-u, Math.min(u * 2, p.y - dedo.rastro[0].y)) * 0.3; }
    bola(ctx, bx, by, r); ctx.fillStyle = "#fff"; ctx.fill();
    for (let k = 0; k < 5; k++) { const w = k * 1.2566 + (chutou ? performance.now() / 90 : 0.3); bola(ctx, bx + Math.cos(w) * r * 0.62, by + Math.sin(w) * r * 0.62, r * 0.2); ctx.fillStyle = COR.fundo; ctx.fill(); }
    texto(ctx, chutou ? "Lá vai!" : "1. Toque no gol para mirar", W / 2, g.y + g.a + u * 1.3, u, COR.branco, { largura: W * 0.95 });
    if (!chutou) texto(ctx, "2. Deslize a bola para cima", W / 2, H - u, u, COR.amarelo, { largura: W * 0.95 });
  }
  tela.addEventListener("pointerdown", desceu); tela.addEventListener("pointermove", andou);
  tela.addEventListener("pointerup", subiu); tela.addEventListener("pointercancel", subiu);
  const olheiro = new ResizeObserver(medir); olheiro.observe(raiz);
  medir(); laco();
  return {
    atualizar(novos) { if (novos.n !== d.n) { chutou = null; dedo = null; } d = novos; },
    desmontar() { vivo = false; cancelAnimationFrame(quadro); olheiro.disconnect(); tela.remove(); },
  };
}
