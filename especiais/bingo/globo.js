// O globo do bingo: a gaiola gira, as bolas de dentro caem de verdade umas sobre as outras, e a sorteada escorre pela saída e vem para a frente.
// Só desenho: qual bola sai vem pronta das regras. Contas numa esfera de raio 1; o eixo da gaiola é deitado (x).
// Leve de propósito: o suporte é pintado uma vez; as bolas são carimbos de uma folha só; a bola grande é um elemento da página, animado pelo CSS; parado, nada é
// redesenhado; e, se o aparelho não der conta, a figura fica menor e com menos quadros.
const CORES = ["#4aa8ff", "#ff6b5e", "#ffd23d", "#5ed3b8", "#c08bff", "#ff9f1c", "#8ff0c8", "#ff8fab", "#d8e04a", "#7f8cff"];
export const corDaColuna = (k) => CORES[((k % 10) + 10) % 10];
const TAU = Math.PI * 2, PASSO = 1 / 90, OURO = "#e9b949", OURO2 = "#8d6414";
/** De quanto em quanto tempo desenha (ms) e até que largura, em pontos. Começa no primeiro e desce se faltar fôlego. */
const NIVEIS = [[31, 480], [45, 340], [70, 240]];
let nivel = 0; // o aparelho é o mesmo na partida que vem

/** `caixa`: o elemento que o globo enche. `bolas`: [{ v, txt, letra, cor }], as que ainda estão dentro. */
export function globo(caixa, bolas) {
  const pinta = (classe) => { const t = document.createElement("canvas"); t.className = classe; caixa.append(t); return t; };
  const base = pinta("bg-base"), tela = pinta("bg-gaiola"), folha = document.createElement("canvas"), c = tela.getContext("2d");
  const n = bolas.length, r = Math.min(0.17, Math.cbrt(0.2 / Math.max(1, n + 8)));
  const dentro = bolas.map((b, i) => { const a = i * 2.4, d = 0.75 * Math.sqrt((i + 0.5) / n); return { ...b, i, x: d * Math.cos(a), y: 0.35 - (i / n) * 0.7, z: d * Math.sin(a) * 0.8, vx: 0, vy: 0, vz: 0 }; });
  let larg = 0, alt = 0, R = 0, esc = 1, lado = 0, giro = 0, vel = 0, quer = 0, ate = 0, quadro = 0, antes = 0, sobra = 0, quieto = 0, lentos = 0, vivo = true, frente = null;

  function carimbo(x, cx, cy, raio, b, fonte) {
    x.fillStyle = b.cor; x.beginPath(); x.arc(cx, cy, raio, 0, TAU); x.fill(); x.strokeStyle = "#0005"; x.lineWidth = raio * 0.1; x.beginPath(); x.arc(cx, cy, raio * 0.95, 0, TAU); x.stroke();
    x.fillStyle = "#fff"; x.beginPath(); x.arc(cx, cy, raio * 0.66, 0, TAU); x.fill(); x.beginPath(); x.arc(cx - raio * 0.5, cy - raio * 0.58, raio * 0.13, 0, TAU); x.fill();
    x.fillStyle = "#1d2b4f"; x.font = `800 ${raio * (b.figura ? 0.85 : b.txt.length > 2 ? 0.6 : 0.82)}px ${fonte}`; x.fillText(b.txt, cx, cy + raio * 0.05);
  }
  /** Todas as bolas, uma vez só, numa folha única. */
  function fazerFolha() {
    const raio = r * R * esc, fonte = getComputedStyle(caixa).fontFamily; lado = Math.ceil(raio * 2) + 2; folha.width = lado * 10; folha.height = lado * Math.max(1, Math.ceil(n / 10));
    const x = folha.getContext("2d"); x.textAlign = "center"; x.textBaseline = "middle"; for (const b of dentro) carimbo(x, (b.i % 10 + 0.5) * lado, (Math.floor(b.i / 10) + 0.5) * lado, raio, b, fonte);
  }

  function passo() {
    vel += ((performance.now() < ate ? quer : 0) - vel) * PASSO * 2.2; giro += vel * PASSO;
    let agito = 0;
    for (const b of dentro) {
      b.vy += 7 * PASSO; // y cresce para baixo, como na tela
      b.x += b.vx * PASSO; b.y += b.vy * PASSO; b.z += b.vz * PASSO;
      const d = Math.hypot(b.x, b.y, b.z), lim = 1 - r;
      if (d > lim) {
        const nx = b.x / d, ny = b.y / d, nz = b.z / d, vn = b.vx * nx + b.vy * ny + b.vz * nz; b.x = nx * lim; b.y = ny * lim; b.z = nz * lim;
        if (vn > 0) { b.vx -= nx * vn * 1.35; b.vy -= ny * vn * 1.35; b.vz -= nz * vn * 1.35; }
        const f = 9 * PASSO; b.vx -= b.vx * f; b.vy += (vel * b.z - b.vy) * f; b.vz += (-vel * b.y - b.vz) * f; // a grade arrasta a bola com ela
        if (Math.abs(vel) > 0.8 && ny > 0.3 && Math.random() < PASSO * 1.6) { b.vy -= 2 + Math.random() * 1.6; b.vx += (Math.random() - 0.5) * 2.4; b.vz += (Math.random() - 0.5) * 2; } // a pá joga a bola para cima
      }
    }
    for (let i = 0; i < dentro.length; i++) for (let j = i + 1; j < dentro.length; j++) {
      const a = dentro[i], b = dentro[j], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, q = x * x + y * y + z * z;
      if (q >= 4 * r * r || q < 1e-9) continue;
      const d = Math.sqrt(q), nx = x / d, ny = y / d, nz = z / d, p = (2 * r - d) * 0.45, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
      a.x -= nx * p; a.y -= ny * p; a.z -= nz * p; b.x += nx * p; b.y += ny * p; b.z += nz * p;
      if (v < 0) { const k = v * 0.62; a.vx += nx * k; a.vy += ny * k; a.vz += nz * k; b.vx -= nx * k; b.vy -= ny * k; b.vz -= nz * k; }
    }
    for (const b of dentro) { b.vx *= 0.9985; b.vy *= 0.9985; b.vz *= 0.9985; agito = Math.max(agito, Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.vz)); }
    return agito;
  }


  /** Um lado da gaiola: todos os arames num traço só. */
  function grade(m, Q, frenteDela) {
    c.strokeStyle = frenteDela ? OURO : OURO2; c.lineWidth = Math.max(1.2, Q * 0.017); c.beginPath();
    for (let k = 0; k < 10; k++) {
      const f = giro + (k * TAU) / 10, a = Math.cos(f); if (Math.sin(f) > 0 !== frenteDela) continue;
      c.moveTo(a > 0 ? m + Q : m - Q, m); c.ellipse(m, m, Q, Math.abs(a) * Q, 0, a > 0 ? 0 : Math.PI, a > 0 ? Math.PI : TAU);
    }
    if (frenteDela) for (const x of [-0.6, 0.6]) { const a = 0.8 * Q; c.moveTo(m + x * Q, m - a); c.lineTo(m + x * Q, m + a); }
    c.stroke();
  }
  function pintar() {
    const Q = R * esc, m = Q * 1.04; c.clearRect(0, 0, tela.width, tela.height); grade(m, Q, false);
    dentro.sort((a, b) => a.z - b.z); for (const b of dentro) c.drawImage(folha, (b.i % 10) * lado, Math.floor(b.i / 10) * lado, lado, lado, Math.round(m + b.x * Q - lado / 2), Math.round(m + b.y * Q - lado / 2), lado, lado);
    grade(m, Q, true);
    const mx = m + Q * 1.2, my = m + Math.cos(giro) * Q * 0.3; c.strokeStyle = OURO; c.lineWidth = Q * 0.05; c.beginPath(); c.moveTo(mx, m); c.lineTo(mx, my); c.stroke(); c.fillStyle = "#e0457b"; c.beginPath(); c.arc(mx, my, Q * 0.08, 0, TAU); c.fill(); // a manivela
  }
  /** O que não se mexe: pés, eixo, saída e o fundo do globo. */
  function pintarBase() {
    const d = Math.min(1.5, devicePixelRatio || 1), x = base.getContext("2d"), cx = larg / 2, cy = R * 1.08, pe = cy + R * 1.34; base.width = larg * d; base.height = alt * d; x.scale(d, d); x.lineCap = "round";
    const risco = (cor, l, ...p) => { x.strokeStyle = cor; x.lineWidth = R * l; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[2], p[3]); x.stroke(); };
    for (const l of [-1, 1]) risco("#7a4a22", 0.09, cx + l * R * 1.12, cy, cx + l * R * 1.2, pe); risco("#94602f", 0.12, cx - R * 1.3, pe, cx + R * 1.3, pe); risco(OURO2, 0.05, cx - R * 1.14, cy, cx + R * 1.2, cy);
    x.fillStyle = "#2f4177"; x.beginPath(); x.moveTo(cx - R * 0.2, cy + R * 0.96); x.lineTo(cx + R * 0.2, cy + R * 0.96); x.lineTo(cx + R * 0.14, cy + R * 1.4); x.lineTo(cx - R * 0.14, cy + R * 1.4); x.fill();
    const g = x.createRadialGradient(cx - R * 0.4, cy - R * 0.5, 0, cx, cy, R); g.addColorStop(0, "#4a5a8c"); g.addColorStop(1, "#141d3d"); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
    x.fillStyle = OURO; for (const l of [-1, 1]) { x.beginPath(); x.arc(cx + l * R * 1.03, cy, R * 0.07, 0, TAU); x.fill(); }
  }
  function medir(forcar) {
    const l = caixa.clientWidth, a = caixa.clientHeight; if (!l || !a || (l === larg && a === alt && forcar !== true)) return; larg = l; alt = a; R = Math.min(l * 0.37, a * 0.3);
    esc = Math.min(devicePixelRatio || 1, 1.5, NIVEIS[nivel][1] / (R * 2)); const w = R * 2.36, h = R * 2.08; tela.width = Math.ceil(w * esc); tela.height = Math.ceil(h * esc);
    tela.style.cssText = `width:${w}px;height:${h}px;left:${l / 2 - R * 1.04}px;top:${R * 0.04}px`; const G = Math.min(l * 0.24, a * 0.155); caixa.style.setProperty("--g", (G * 2) / 2.7 + "px"); caixa.style.setProperty("--sobe", -(a - G * 2.24 - R * 2.03 + G) + "px"); caixa.style.setProperty("--desce", -(a - G * 2.24 - R * 2.48 + G) + "px"); caixa.style.setProperty("--p", (r * R) / G);
    pintarBase(); fazerFolha(); pintar(); acordar();
  }
  function volta(agora) {
    quadro = 0; if (!vivo) return; const passou = agora - antes;
    if (passou < NIVEIS[nivel][0] - 2) { quadro = requestAnimationFrame(volta); return; }
    antes = agora; if (passou < 1000) lentos = Math.max(0, lentos + (passou > NIVEIS[nivel][0] * 1.7 ? 1 : -0.5)); // aba escondida não conta
    if (lentos > 8 && nivel < NIVEIS.length - 1) { nivel++; lentos = 0; medir(true); }
    sobra = Math.min(0.08, sobra + passou / 1000); let agito = 0; while (sobra >= PASSO) { agito = passo(); sobra -= PASSO; }
    pintar(); quieto = performance.now() < ate || Math.abs(vel) > 0.05 || agito > 0.4 ? 0 : quieto + 1; if (quieto < 12) quadro = requestAnimationFrame(volta); // tudo parado: a tela descansa
  }
  function acordar() { quieto = 0; if (!quadro && vivo) { antes = performance.now(); quadro = requestAnimationFrame(volta); } }
  const olho = new ResizeObserver(() => medir()); olho.observe(caixa); medir();
  return {
    /** Gira por `ms`. */
    girar(ms, forca = 3) { quer = forca; ate = performance.now() + ms; acordar(); },
    parar() { ate = 0; acordar(); },
    /** A bola `v` sai do globo; `el` é ela em tamanho grande. `pronta`: já aparece no lugar (quem abriu a tela no meio). */
    tirar(v, el, pronta) {
      const i = dentro.findIndex((x) => x.v === v); if (i >= 0) dentro.splice(i, 1);
      if (frente) { const f = frente; f.className += " vai"; setTimeout(() => f.remove(), 450); }
      frente = el; el.classList.add("da-vez"); if (!pronta) el.classList.add("sai"); caixa.append(el); acordar();
    },
    quantas: () => dentro.length, nivel: () => nivel,
    fim() { vivo = false; cancelAnimationFrame(quadro); olho.disconnect(); },
  };
}
