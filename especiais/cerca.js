// Cerca Tudo na tela: o celular é o jogo inteiro (tela cheia, em volta do próprio boneco); a TV, se houver, só assiste ao mapa todo.
// Cada aparelho roda o mesmo motor da sala. `certo` é o jogo até onde a sala confirmou; `visto` é uma cópia adiantada até AGORA, com as minhas
// viradas que ainda estão no caminho: por isso o boneco obedece na hora, mesmo com a rede lenta. Corte só vale quando vem no `certo`.
import { andar, casa, clonar, daFoto, DIRS, ESPERA, PASSO, resumo, tirarFoto, U } from "./cerca-motor.js?v=54c78d4f9d";
import { boneco as carinha, corDe, h } from "../comum/h.js?v=54c78d4f9d";

export const css = true;
const FUNDO = "#22305a", CHUNK = 16, FINO = 16, SOMBRA = 6; // casas por ladrilho; pontos por casa; altura da beirada de massinha
const PESO = Array.from({ length: FINO }, (_, i) => { const t = (i + 0.5) / FINO; return [0.5 * (1 - t) ** 2, 0.75 - (t - 0.5) ** 2, 0.5 * t * t]; });
const NIVEIS = [2, 1.5, 1, 0.75]; // nitidez: aparelho lento desce sozinho
const pct = (x) => (x >= 9.95 ? String(Math.round(x)) : x.toFixed(1).replace(".", ",").replace(",0", "")) + "%";
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const tinta = ([r, g, b], k = 1) => { const f = (x) => Math.max(0, Math.min(255, Math.round(k > 1 ? x + (255 - x) * (k - 1) : x * k))); return (255 << 24) | (f(b) << 16) | (f(g) << 8) | f(r); };

/** O terreno pintado em ladrilhos: só se refaz o ladrilho em que alguma casa mudou de dono. As quinas saem arredondadas e com beirada, como massinha. */
class Chao {
  constructor(n, cores) {
    this.n = n; this.l = Math.ceil(n / CHUNK); this.mapa = new Uint8Array(n * n); this.sujos = new Set();
    this.lado = CHUNK * FINO; this.larg = this.lado + 2 * SOMBRA; this.qual = new Uint8Array(this.larg * this.larg); this.img = new ImageData(this.lado, this.lado); this.px = new Uint32Array(this.img.data.buffer);
    this.claro = [0, ...cores.map((c) => tinta(rgb(c), 1.35))]; this.cor = [0, ...cores.map((c) => tinta(rgb(c)))]; this.escuro = [0, ...cores.map((c) => tinta(rgb(c), 0.62))];
    this.tela = document.createElement("canvas"); this.tela.width = this.tela.height = n * FINO; this.ctx = this.tela.getContext("2d"); // um quadro só: ladrilhos soltos deixam risco na emenda
  }
  acertar(dono) {
    const { n, l, mapa } = this;
    for (let c = 0; c < dono.length; c++) if (mapa[c] !== dono[c]) {
      mapa[c] = dono[c]; const x = c % n, y = (c / n) | 0; // a casa da beira também muda o desenho do ladrilho vizinho
      for (const a of [x - 1, x + 1]) for (const b of [y - 1, y + 1]) { const i = Math.min(l - 1, Math.max(0, (a / CHUNK) | 0)), j = Math.min(l - 1, Math.max(0, (b / CHUNK) | 0)); this.sujos.add(j * l + i); }
    }
  }
  /** Repinta até `quantos` ladrilhos, primeiro os que estão à vista. */
  pintar(quantos, avista = () => true) {
    for (const olha of [true, false]) for (const k of this.sujos) { if (!quantos) return; if (olha && !avista(k)) continue; this.sujos.delete(k); this.ladrilho(k); quantos--; }
  }
  ladrilho(k) {
    const { n, mapa, larg: L, qual } = this, x0 = (k % this.l) * CHUNK, y0 = ((k / this.l) | 0) * CHUNK, dono = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? 0 : mapa[y * n + x]);
    // Casa cercada de iguais pinta de uma vez; na beira, cada ponto fica com o dono que mais pesa nas nove casas em volta: a escadinha vira curva.
    const nove = new Uint8Array(9), quem = new Uint8Array(9), soma = new Float64Array(9);
    for (let cy = -1; cy <= CHUNK; cy++) for (let cx = -1; cx <= CHUNK; cx++) {
      const ox = cx * FINO + SOMBRA, oy = cy * FINO + SOMBRA; let m = 0;
      for (let q = 0; q < 9; q++) { const d = dono(x0 + cx - 1 + (q % 3), y0 + cy - 1 + ((q / 3) | 0)); let s = 0; while (s < m && quem[s] !== d) s++; if (s === m) quem[m++] = d; nove[q] = s; }
      for (let j = Math.max(0, -oy); j < FINO && oy + j < L; j++) {
        const linha = (oy + j) * L, pj = PESO[j];
        if (m === 1) { qual.fill(quem[0], linha + Math.max(0, ox), linha + Math.min(L, ox + FINO)); continue; }
        for (let i = Math.max(0, -ox); i < FINO && ox + i < L; i++) {
          const pi = PESO[i]; soma.fill(0, 0, m);
          for (let q = 0; q < 9; q++) soma[nove[q]] += pi[q % 3] * pj[(q / 3) | 0];
          let b = 0; for (let s = 1; s < m; s++) if (soma[s] > soma[b]) b = s;
          qual[linha + ox + i] = quem[b];
        }
      }
    }
    const { px, lado, cor, claro, escuro } = this;
    for (let j = 0; j < lado; j++) for (let i = 0, p = j * lado, q = (j + SOMBRA) * L + SOMBRA; i < lado; i++, p++, q++) {
      const o = qual[q];
      px[p] = !o ? (qual[q - L * SOMBRA] ? 0x59000000 : 0) : qual[q + L * 3] !== o || qual[q + L * 5] !== o ? escuro[o] : qual[q - L * 3] !== o || qual[q - 2] !== o ? claro[o] : cor[o];
    }
    this.ctx.putImageData(this.img, x0 * FINO, y0 * FINO);
  }
}

export function montar(el, dados, api) {
  const { cfg, gente } = dados, n = cfg.n, eu = dados.eu, jogo = eu >= 0, k = gente.length;
  const cores = dados.times ? dados.times.map((t) => t.cor) : gente.map((g) => corDe(g.boneco)), corI = (i) => cores[cfg.lados[i]], nomeLado = (l) => (dados.times ? dados.times[l].nome : gente[l].nome);
  const tela = h("canvas", { class: "cerca-tela", "aria-label": jogo ? "O jogo. Arraste o dedo para andar." : "O mapa da partida" }), x = tela.getContext("2d", { alpha: false });
  const chao = new Chao(n, cores), aviso = h("div", { class: "cerca-aviso", role: "status", hidden: true }), relogio = h("b", { class: "cerca-relogio" }), mini = h("canvas", { class: "cerca-mini", width: n, height: n }), minha = h("b", { class: "cerca-minha" }), lideres = h("ol", { class: "cerca-lideres" }), efeito = h("span", { class: "cerca-bonus" });
  const acaba = h("button", { type: "button", class: "cerca-acaba", "aria-label": "Acabar a partida", hidden: true, onclick: () => { perguntaFim.hidden = !perguntaFim.hidden; } }, "🏁");
  const perguntaFim = h("div", { class: "cerca-fim", role: "group", hidden: true }, h("b", {}, "Acabar a partida agora?"), h("div", {}, h("button", { type: "button", class: "bt forte", onclick: () => { perguntaFim.hidden = true; api.enviar("acabar"); } }, "Sim, acabar"), h("button", { type: "button", class: "bt", onclick: () => { perguntaFim.hidden = true; } }, "Não")));
  const raiz = h("div", { class: "cerca " + (jogo ? "cerca-jogo" : "cerca-tv"), cor: jogo ? corI(eu) : null });
  if (jogo) raiz.append(tela, h("div", { class: "cerca-alto" }, minha, relogio), mini, lideres, efeito, acaba, aviso, perguntaFim);
  else raiz.append(h("div", { class: "cerca-quadro" }, tela), h("aside", { class: "cerca-lado" }, relogio, lideres, aviso));
  el.append(raiz);

  // ---------- o jogo: o que a sala confirmou e o que eu vejo ----------
  let certo = null, visto = null, viradas = new Map(), minhas = [], seq = null, ultimo = 0, pediu = 0, recebeu = 0, previuFecho = 0, vistoAte = 0, corrige = 0;
  let antes = null, tempoCerto = null, ultimoQuadro = 0, quadros = [], nivel = 0, zoom = 0, cam = null, vista = null, acabou = dados.fase === "fim", vivo = true, larg = 1, alto = 1, escala = 1;
  const desvio = gente.map(() => ({ x: 0, y: 0 })), pos = gente.map(() => ({ x: 0, y: 0 })), marcas = [];
  // O caminho de cada um, ponto a ponto, só para desenhar: o rastro das regras é feito de casas e ficaria em escadinha.
  let linhas = null, linhasVistas = null;
  const casas = (v) => v.p.map((q) => q.trilha.flatMap((c, k, t) => { const e = t[Math.max(0, k - 1)]; return [((c % n) + (e % n) + 1) / 2, (((c / n) | 0) + ((e / n) | 0) + 1) / 2]; }));
  const riscar = (v, ls, antes) => { for (const [i, q] of v.p.entries()) if (!q.trilha.length) { if (ls[i].length) ls[i] = []; } else { if (!ls[i].length) ls[i].push(antes[i][0], antes[i][1]); if (v.passo % 2 === 0) ls[i].push(q.x / U, q.y / U); } };
  const passar = (v, vs, ls, so) => { const era = v.p.map((q) => [q.x / U, q.y / U]); andar(v, vs, so); riscar(v, ls, era); };
  const mata = cfg.renasce === false, saiu = () => jogo && !!certo?.p[eu].saiu; // no mata-mata, quem saiu vê o mapa inteiro e joga bônus nele
  const agoraP = () => (api.agora() - dados.t0) / PASSO; // em passos, com fração: negativo durante a contagem
  function pedir() { if (acabou || performance.now() - pediu < 700) return; pediu = performance.now(); api.enviar("vivo"); }
  const guardar = (p, i, d) => { if (!viradas.has(p)) viradas.set(p, []); viradas.get(p).push([i, d]); if (i === eu) { const q = minhas.findIndex((m) => m.d === d); if (q >= 0) minhas.splice(0, q + 1); } };

  function chegou({ detail: m }) {
    if (acabou) return;
    recebeu = performance.now();
    if (m.f) { // a foto inteira: acabei de chegar, recarreguei, ou me perdi
      certo = daFoto(cfg, m.f); linhas = casas(certo); viradas = new Map();
      for (let i = 0; i < m.e.length; i += 3) guardar(m.e[i], m.e[i + 1], m.e[i + 2]);
    } else {
      if (!certo) return pedir();
      if (seq !== null && m.s !== seq + 1) { seq = null; certo = null; return pedir(); } // faltou um pedaço, ou a sala voltou de uma cópia
      for (let i = 0; i < (m.e?.length ?? 0); i += 3) guardar(m.p + m.e[i], m.e[i + 1], m.e[i + 2]);
    }
    seq = m.s; ultimo = m.p;
    while (certo.passo < m.p) { const p = certo.passo + 1; passar(certo, viradas.get(p), linhas); viradas.delete(p); if (!m.f) for (const e of certo.ev) aconteceu(e); }
    if (m.h !== undefined && m.h !== resumo(certo)) { console.warn("cerca: o mapa daqui ficou diferente do da sala; pedindo outro"); raiz.dataset.diferente = 1 + +(raiz.dataset.diferente ?? 0); certo = null; pediu = 0; return pedir(); }
    refazer();
  }
  /** Refaz o adiantado: a partir do confirmado, até agora. O que mudou de lugar escorrega em vez de pular. */
  function refazer() {
    if (!certo) return;
    const era = visto && pos.map((p) => ({ ...p }));
    minhas = minhas.filter((m) => m.p > certo.passo - 20);
    visto = clonar(certo); linhasVistas = linhas.map((l) => l.slice()); antes = null;
    ate(Math.floor(tempoCerto ?? agoraP()) + 1);
    if (!era) return;
    ler();
    for (const [i, p] of pos.entries()) { const d = desvio[i], ex = era[i].x - p.x, ey = era[i].y - p.y; if (Math.hypot(ex, ey) > 7) d.x = d.y = 0; else { d.x = ex; d.y = ey; } if (i === eu) corrige = Math.max(corrige, Math.hypot(ex, ey)); }
    ler();
  }
  function ate(passo) {
    passo = Math.min(passo, certo.passo + 30); // sem notícia da sala há muito tempo: espera
    while (visto.passo < passo) {
      const p = visto.passo + 1, vs = [...(viradas.get(p) ?? [])];
      for (const m of minhas) if (Math.max(m.p, certo.passo + 1) === p) vs.push([eu, m.d]);
      if (visto.passo + 1 === passo) antes = visto.p.map((q) => ({ x: q.x, y: q.y }));
      passar(visto, vs, linhasVistas, eu);
      if (p > vistoAte) { vistoAte = p; for (const e of visto.ev) if (e.t === "fecha" && e.i === eu) { previuFecho = p; fechei(e.n); } }
    }
  }
  function ler() {
    if (!visto) return;
    const f = Math.max(0, Math.min(1, (tempoCerto ?? agoraP()) - visto.passo + 1));
    for (const [i, q] of visto.p.entries()) { const a = antes?.[i] ?? q; pos[i].x = (a.x + (q.x - a.x) * f) / U + desvio[i].x; pos[i].y = (a.y + (q.y - a.y) * f) / U + desvio[i].y; }
  }

  // ---------- o que acontece vira som, tremida e enfeite ----------
  let avisoAte = 0;
  const avisar = (texto, ms = 1800, classe = "") => { aviso.textContent = texto; aviso.className = "cerca-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  function fechei(m) { if (m < 4) return; api.som("certo", Math.min(1, 0.35 + m / 150)); vibra(m > 60 ? [25, 30, 40] : 20); marcas.push({ t: "texto", v: "+" + pct((m * 100) / n / n), x: pos[eu].x, y: pos[eu].y - 1.5, cor: "#fff", em: performance.now(), dura: 1100, l: m > 60 ? 1.5 : 1 }); }
  function aconteceu(e) {
    const em = performance.now(), aqui = (i) => ({ x: certo.p[i].x / U, y: certo.p[i].y / U });
    if (e.t === "fecha") {
      if (e.i === eu) { if (certo.passo - previuFecho > 25) fechei(e.n); } else if (!jogo && (e.n * 100) / n / n >= 1.5) { api.som("certo", 0.4); marcas.push({ t: "texto", v: "+" + pct((e.n * 100) / n / n), ...aqui(e.i), cor: "#fff", em, dura: 1500, l: 1 }); }
    } else if (e.t === "corta") {
      const por = e.quem.filter((i) => i !== e.j);
      marcas.push({ t: "pingos", ...aqui(e.j), cor: corI(e.j), em, dura: 700 });
      if (e.j === eu) { const fim = mata ? "Você está fora." : "Já já você volta."; avisar(por.length ? `${gente[por[0]].nome} cortou você! ${fim}` : `Você pisou no seu rastro! ${fim}`, mata ? 2400 : ESPERA * PASSO, "ruim"); if (mata) { minhas = []; clearTimeout(depois); } api.som("errado"); vibra([120, 60, 120]); ultD = null; }
      else if (por.includes(eu)) { avisar(`Você cortou ${gente[e.j].nome}!`, 1600, "bom"); api.som("tambor"); vibra([30, 40, 70]); }
      else if (!jogo || mata) { api.som("tambor", 0.5); avisar(por.length ? `✂️ ${gente[por[0]].nome} cortou ${gente[e.j].nome}!` : `${gente[e.j].nome} pisou no próprio rastro!`, 2600); }
    } else if (e.t === "bonus") {
      const que = ["⚡ Mais rápido!", "🛡️ Rastro protegido!", "❄️ Rivais no gelo!"][e.b];
      if (e.i === eu) { avisar(que, 1300, "bom"); api.som("dia", 0.6); vibra(15); } else if (e.b === 2 && jogo && cfg.lados[e.i] !== cfg.lados[eu]) avisar(`❄️ ${gente[e.i].nome} gelou quem estava perto!`, 1300);
    } else if (e.t === "presente") {
      marcas.push({ t: "pingos", x: (e.c % n) + 0.5, y: ((e.c / n) | 0) + 0.5, cor: corI(e.i), em, dura: 700 }); if (e.i === eu) { api.som("dia", 0.6); vibra(15); }
    } else if (e.t === "volta" && e.i === eu) { cam = null; if (dedo?.d !== undefined) mandar(dedo.d); else avisar("Arraste o dedo para andar", 2500); }
  }

  // ---------- o dedo ----------
  let dedo = null, ultD = null, ultEm = 0, depois = 0; const teclas = new Set();
  function jogar(ev) { // já saí: o toque joga um bônus ali
    if (!vista || !cfg.bonus || certo.passo < certo.p[eu].volta) return;
    const r = tela.getBoundingClientRect(), a = Math.floor((ev.clientX - r.left - vista.X) / vista.z), b = Math.floor((ev.clientY - r.top - vista.Y) / vista.z); if (a < 0 || b < 0 || a >= n || b >= n) return;
    api.enviar("vira", [Math.max(1, Math.floor(tempoCerto ?? agoraP()) + 1), DIRS + b * n + a]);
  }
  function mandar(d) {
    if (saiu() || !certo || acabou || dados.fase === "contagem" && agoraP() < -100) return;
    const dif = ultD === null ? 99 : Math.min((d - ultD) & (DIRS - 1), (ultD - d) & (DIRS - 1)), agora = performance.now();
    if (dif < 2) return;
    clearTimeout(depois);
    if (agora - ultEm < 90) { depois = setTimeout(() => mandar(d), 92 - (agora - ultEm)); return; } // no máximo 11 viradas por segundo; a última sempre vai
    ultD = d; ultEm = agora; if (aviso.textContent.startsWith("Arraste")) avisoAte = 0;
    const p = Math.max(1, Math.floor(tempoCerto ?? agoraP()) + 1);
    minhas.push({ p, d }); api.enviar("vira", [p, d]);
    raiz.dataset.virou = agora; refazer();
  }
  const direcao = (dx, dy) => (Math.round((Math.atan2(dy, dx) * DIRS) / (2 * Math.PI)) + DIRS) % DIRS;
  const desce = (ev) => { ev.preventDefault(); if (saiu()) { dedo = null; return jogar(ev); } if (dedo) return; try { tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, px: ev.clientX, py: ev.clientY }; };
  const mexe = (ev) => {
    if (!dedo || ev.pointerId !== dedo.id) return;
    dedo.px = ev.clientX; dedo.py = ev.clientY;
    const dx = dedo.px - dedo.x, dy = dedo.py - dedo.y, r = Math.hypot(dx, dy);
    if (r > 46) { dedo.x += dx * (1 - 46 / r); dedo.y += dy * (1 - 46 / r); } // o centro vem atrás do dedo: para voltar, basta voltar
    if (r > 11) mandar(dedo.d = direcao(dx, dy));
  };
  const sobe = (ev) => { if (dedo?.id === ev.pointerId) dedo = null; };
  const teclar = (ev) => {
    const t = { ArrowUp: "u", w: "u", ArrowDown: "d", s: "d", ArrowLeft: "l", a: "l", ArrowRight: "r", d: "r" }[ev.key]; if (!t || document.querySelector("dialog[open]")) return;
    ev.preventDefault(); if (ev.type === "keydown") teclas.add(t); else teclas.delete(t);
    const dx = teclas.has("r") - teclas.has("l"), dy = teclas.has("d") - teclas.has("u"); if (dx || dy) mandar(direcao(dx, dy));
  };
  const quieto = (ev) => { if (!ev.target.closest?.("button, dialog")) ev.preventDefault(); };
  const foraJogo = [];
  const ouvir = (alvo, tipo, f, op) => { alvo.addEventListener(tipo, f, op); foraJogo.push(() => alvo.removeEventListener(tipo, f, op)); };
  if (jogo && !acabou) {
    document.documentElement.classList.add("cerca-cheia"); // some com o resto da página e trava rolagem, zoom e puxar para atualizar
    ouvir(tela, "pointerdown", desce); ouvir(tela, "pointermove", mexe); for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, sobe);
    ouvir(document, "touchmove", quieto, { passive: false }); ouvir(document, "gesturestart", quieto, { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
    ouvir(window, "keydown", teclar); ouvir(window, "keyup", teclar);
  }

  // ---------- desenho ----------
  const caras = gente.map((g, i) => {
    const c = document.createElement("canvas"), t = c.width = c.height = 112, z = c.getContext("2d"), foto = new Image();
    const faz = () => { z.clearRect(0, 0, t, t); z.beginPath(); z.arc(56, 56, 54, 0, 7); z.fillStyle = "#fff"; z.fill(); z.beginPath(); z.arc(56, 56, 47, 0, 7); z.fillStyle = corDe(g.boneco); z.fill(); if (foto.complete && foto.naturalWidth) { z.save(); z.clip(); const r = foto.naturalWidth / foto.naturalHeight, w = 94 * Math.max(1, r), a = 94 * Math.max(1, 1 / r); z.drawImage(foto, 56 - w / 2, 56 - a / 2, w, a); z.restore(); } if (dados.times) { z.beginPath(); z.arc(56, 56, 51, 0, 7); z.lineWidth = 9; z.strokeStyle = corI(i); z.stroke(); } };
    foto.onload = faz; foto.src = carinha(g.boneco).src; faz();
    return c;
  });
  /** Letra e figurinha saem de um carimbo já pronto: escrever de novo a cada quadro custava 15% do tempo num celular lento. */
  const carimbos = new Map();
  function carimbo(v, t, a, b, nome = true) {
    const T = Math.ceil((t * escala) / 6) * 6, chave = v + T; let c = carimbos.get(chave);
    if (!c) { if (carimbos.size > 160) carimbos.clear(); c = document.createElement("canvas"); let z = c.getContext("2d"); const fonte = nome ? `800 ${T}px Baloo, sans-serif` : `${T}px sans-serif`; z.font = fonte; c.width = Math.ceil(z.measureText(v).width + T * 0.5); c.height = Math.ceil(T * 1.5); z = c.getContext("2d"); z.font = fonte; z.textAlign = "center"; z.textBaseline = "middle"; z.lineJoin = "round"; if (nome) { z.lineWidth = T * 0.28; z.strokeStyle = "#0b1330"; z.strokeText(v, c.width / 2, c.height / 2); } z.fillStyle = "#fff"; z.fillText(v, c.width / 2, c.height / 2); carimbos.set(chave, c); }
    const f = t / T, w = c.width * f, h2 = c.height * f; x.drawImage(c, a - w / 2, b - h2 / 2, w, h2); return w;
  }
  document.fonts?.ready.then(() => { carimbos.clear(); arrumar(); });
  function medir() {
    const r = tela.getBoundingClientRect(); if (!r.width) return;
    escala = Math.min(devicePixelRatio || 1, NIVEIS[nivel]); larg = r.width; alto = r.height;
    const w = Math.round(larg * escala), a = Math.round(alto * escala); if (tela.width !== w || tela.height !== a) { tela.width = w; tela.height = a; }
  }
  const vigia = new ResizeObserver(() => { arrumar(); medir(); }); vigia.observe(raiz);
  /** Na tela que assiste: em pé ou deitada, e a altura de cada linha dos líderes. A linha para de crescer quando o nome mais comprido deixaria de caber. */
  function arrumar() {
    if (jogo) return;
    const r = raiz.getBoundingClientRect(), pe = r.width < r.height * 1.15, linhas = dados.times ? 2 : k, rem = parseFloat(getComputedStyle(document.documentElement).fontSize); raiz.classList.toggle("em-pe", pe);
    x.save(); x.font = "800 100px Baloo, sans-serif"; const nome = Math.max(...(dados.times ?? gente).map((g) => x.measureText(g.nome).width)) / 100; x.restore();
    const sobra = pe ? r.height - r.width - 7 * rem : 0, colunas = pe && sobra / linhas < 26 ? 2 : 1, larg = (pe ? r.width / colunas : r.width - r.height - 1.6 * rem) - 1.8 * rem;
    raiz.style.setProperty("--colunas", colunas);
    raiz.style.setProperty("--linha", Math.max(18, Math.min(58, pe ? sobra / Math.ceil(linhas / colunas) : (r.height - 150) / linhas, larg / (0.82 + 0.6 * (nome + 5.2)))) + "px");
  }

  function rastro(i, c, z, X, Y) {
    const t = visto.p[i].trilha; if (!t.length) return;
    let fora = true; for (let q = 0; q < t.length && fora; q += 4) { const a = (t[q] % n) * z + X, b = ((t[q] / n) | 0) * z + Y; fora = a < -4 * z || b < -4 * z || a > larg + 4 * z || b > alto + 4 * z; } if (fora) return;
    const l = linhasVistas[i]; if (!l.length) return;
    x.beginPath(); x.moveTo(l[0] * z + X, l[1] * z + Y);
    for (let q = 2; q < l.length - 2; q += 2) x.quadraticCurveTo(l[q] * z + X, l[q + 1] * z + Y, (l[q] + l[q + 2]) / 2 * z + X, (l[q + 1] + l[q + 3]) / 2 * z + Y);
    x.lineTo(pos[i].x * z + X, pos[i].y * z + Y);
    x.lineWidth = z * 0.95; x.strokeStyle = "#0004"; x.save(); x.translate(0, z * 0.14); x.stroke(); x.restore(); x.strokeStyle = c; x.globalAlpha = 0.78; x.stroke(); x.globalAlpha = 1;
    if (visto.passo < visto.p[i].escudo) { x.lineWidth = z * 0.25; x.strokeStyle = "#fff"; x.stroke(); }
  }
  function quadro(em) {
    if (!vivo) return;
    requestAnimationFrame(quadro);
    const dt = Math.min(250, em - ultimoQuadro); ultimoQuadro = em;
    const alvo = agoraP(); // o relógio da sala chega aos pouquinhos: corrige sem soluço
    if (tempoCerto === null || Math.abs(alvo - tempoCerto) > 12) tempoCerto = alvo; else { tempoCerto += dt / PASSO; tempoCerto += (alvo - tempoCerto) * Math.min(1, dt / 400); }
    if (!acabou && em - recebeu > 1500) pedir();
    if (!visto || !certo) { if (visto) return; x.fillStyle = FUNDO; x.fillRect(0, 0, tela.width, tela.height); return; }
    if (!acabou && dados.fase === "corrida" || tempoCerto > 0 && !acabou) ate(Math.floor(tempoCerto) + 1);
    for (const d of desvio) { const f = Math.exp(-dt / 90); d.x *= f; d.y *= f; }
    ler();
    nitidez(dt);
    if (larg < 2) return;
    // câmera
    const curto = Math.min(larg, alto); let z, X, Y;
    const foraJa = saiu(), perto = jogo && !foraJa;
    if (perto && !acabou) {
      const quer = curto / (19 + Math.min(11, Math.sqrt(certo.area[cfg.lados[eu]]) * 0.28)); zoom = zoom ? zoom + (quer - zoom) * Math.min(1, dt / 700) : quer; z = zoom;
      const p = pos[eu]; if (!cam || Math.hypot(cam.x - p.x, cam.y - p.y) > 25) cam = { x: p.x, y: p.y }; else { const f = Math.min(1, dt / 70); cam.x += (p.x - cam.x) * f; cam.y += (p.y - cam.y) * f; }
      // Perto da parede a câmera para antes: no máximo um quarto da tela mostra o lado de fora.
      const segura = (c, tam) => { const meia = tam / 2 / z, folga = (tam * 0.25) / z; return meia * 2 - folga * 2 > n ? n / 2 : Math.max(meia - folga, Math.min(n - meia + folga, c)); };
      X = larg / 2 - segura(cam.x, larg) * z; Y = alto / 2 - segura(cam.y, alto) * z;
    } else { z = (curto - 8) / n; X = (larg - n * z) / 2; Y = (alto - n * z) / 2; }
    vista = { z, X, Y };
    // chão
    chao.acertar(visto.dono);
    const lad = CHUNK * z, i0 = Math.max(0, Math.floor(-X / lad)), i1 = Math.min(chao.l - 1, Math.floor((larg - X) / lad)), j0 = Math.max(0, Math.floor(-Y / lad)), j1 = Math.min(chao.l - 1, Math.floor((alto - Y) / lad));
    chao.pintar(pintouTudo ? (nivel ? 1 : 2) : 999, (q) => { const a = q % chao.l, b = (q / chao.l) | 0; return a >= i0 && a <= i1 && b >= j0 && b <= j1; }); pintouTudo = true;
    x.setTransform(escala, 0, 0, escala, 0, 0);
    x.fillStyle = "#141d3a"; x.fillRect(0, 0, larg, alto);
    x.fillStyle = "#3d5190"; x.beginPath(); x.roundRect(X - z * 0.7, Y - z * 0.7, n * z + z * 1.4, n * z + z * 1.4, z); x.fill(); x.fillStyle = FUNDO; x.fillRect(X, Y, n * z, n * z);
    if (jogo && !acabou) { x.fillStyle = "#2b3b6b"; for (let a = Math.max(0, Math.floor(-X / z / 4)); a * 4 * z + X < larg && a * 4 < n; a++) for (let b = Math.max(0, Math.floor(-Y / z / 4)); b * 4 * z + Y < alto && b * 4 < n; b++) if ((a + b) & 1) x.fillRect(a * 4 * z + X, b * 4 * z + Y, Math.min(4, n - a * 4) * z, Math.min(4, n - b * 4) * z); }
    x.imageSmoothingEnabled = true; x.save(); x.beginPath(); x.rect(X, Y, n * z, n * z); x.clip();
    const sx = Math.max(0, -X / z), sy = Math.max(0, -Y / z), sl = Math.min(n, (larg - X) / z) - sx, sa = Math.min(n, (alto - Y) / z) - sy;
    if (sl > 0 && sa > 0) x.drawImage(chao.tela, sx * FINO, sy * FINO, sl * FINO, sa * FINO, sx * z + X, sy * z + Y, sl * z, sa * z);
    x.restore();
    if (acabou) return;
    // bônus, rastros, bonecos
    const grande = perto ? z : Math.max(z, curto / 46); // na TV o boneco é maior que o mapa pede: dá para achar do sofá
    for (const it of certo.itens) { const a = (it.c % n + 0.5) * z + X, b = (((it.c / n) | 0) + 0.5) * z + Y, r = grande * (1.05 + 0.08 * Math.sin(em / 200)); if (a < -r || b < -r || a > larg + r || b > alto + r) continue; x.fillStyle = "#fff"; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); carimbo(["⚡", "🛡️", "❄️"][it.t], r * 1.2, a, b + r * 0.08, false); }
    x.lineCap = x.lineJoin = "round";
    for (let i = 0; i < k; i++) if (certo.p[i].vivo) rastro(i, corI(i), z, X, Y);
    const lider = certo.area.indexOf(Math.max(...certo.area)), ordem = [...gente.keys()].sort((a, b) => (a === eu) - (b === eu) || pos[a].y - pos[b].y), s = visto.passo;
    for (const i of ordem) {
      const q = visto.p[i], a = pos[i].x * z + X, b = pos[i].y * z + Y, r = grande * 1.4; if (!certo.p[i].vivo || a < -r * 3 || b < -r * 3 || a > larg + r * 3 || b > alto + r * 3) continue;
      const novo = s < q.prot && tempoCerto > 0;
      const seta = () => { const g = (q.dir * 2 * Math.PI) / DIRS; x.fillStyle = "#fff"; x.beginPath(); x.moveTo(a + Math.cos(g) * r * 1.42, b + Math.sin(g) * r * 1.42); x.lineTo(a + Math.cos(g + 0.5) * r, b + Math.sin(g + 0.5) * r); x.lineTo(a + Math.cos(g - 0.5) * r, b + Math.sin(g - 0.5) * r); x.fill(); };
      x.fillStyle = "#0005"; x.beginPath(); x.ellipse(a, b + r * 0.22, r, r, 0, 0, 7); x.fill(); if (q.quer >= 0) seta();
      if (novo) x.globalAlpha = 0.55 + 0.35 * Math.sin(em / 90);
      x.drawImage(caras[i], a - r, b - r, r * 2, r * 2); x.globalAlpha = 1;
      if (s < q.gelo) { x.fillStyle = "#9fe3ffaa"; x.beginPath(); x.arc(a, b, r * 1.05, 0, 7); x.fill(); }
      if (s < q.escudo) { x.lineWidth = r * 0.16; x.strokeStyle = "#fff"; x.beginPath(); x.arc(a, b, r * 1.22, 0, 7); x.stroke(); }
      if (s < q.rapido) carimbo("⚡", r, a - r, b + r * 0.7, false);
      if (cfg.lados[i] === lider && !dados.times) carimbo("👑", r * 1.05, a, b - r * 1.35, false);
      if (i === eu && perto && tempoCerto < 20) { const f = (em % 900) / 900; x.lineWidth = r * 0.16; x.strokeStyle = "#fff"; x.globalAlpha = 1 - f; x.beginPath(); x.arc(a, b, r * (1.3 + f * 1.6), 0, 7); x.stroke(); x.globalAlpha = 1; carimbo("VOCÊ", z * 1.3, a, b + r * 2); }
      if (i !== eu && (perto || gente[i].id)) { const t = perto ? Math.max(12, z * 0.72) : Math.max(13, curto / 30), y = !perto && b + r + t * 1.3 > alto ? b - r - t * 0.6 : b + r + t * 0.75; const m = perto ? 0 : gente[i].nome.length * t * 0.3 + 6; carimbo(gente[i].nome, t, perto ? a : Math.max(m, Math.min(larg - m, a)), y); }
    }
    for (let i = marcas.length - 1; i >= 0; i--) {
      const m = marcas[i], f = (em - m.em) / m.dura; if (f >= 1) { marcas.splice(i, 1); continue; }
      const a = m.x * z + X, b = m.y * z + Y; x.globalAlpha = 1 - f * f;
      if (m.t === "texto") { const t = (perto ? z * 1.3 : curto / 24) * m.l; carimbo(m.v, t, a, b - f * t * 2); }
      else { x.fillStyle = m.cor; for (let q = 0; q < 12; q++) { const g = (q * 6.283) / 12, d = grande * (0.8 + 3.4 * f * (q % 3 ? 1 : 0.6)); x.beginPath(); x.arc(a + Math.cos(g) * d, b + Math.sin(g) * d, grande * 0.42 * (1 - f), 0, 7); x.fill(); } }
      x.globalAlpha = 1;
    }
    if (dedo && Math.hypot(dedo.px - dedo.x, dedo.py - dedo.y) > 8) { const r = tela.getBoundingClientRect(); x.fillStyle = "#fff2"; x.beginPath(); x.arc(dedo.x - r.left, dedo.y - r.top, 46, 0, 7); x.fill(); x.fillStyle = "#fff5"; x.beginPath(); x.arc(dedo.px - r.left, dedo.py - r.top, 17, 0, 7); x.fill(); }
    if (em - paineis > 250) { paineis = em; painel(); }
  }
  let pintouTudo = false, paineis = 0, somS = 0;
  /** O aparelho não dá conta de 45 quadros? Desenha com menos pontos. */
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 90) return; const m = quadros.sort((a, b) => a - b)[45]; quadros = []; if (m > 22 && nivel < NIVEIS.length - 1 && document.visibilityState === "visible") { nivel++; medir(); } }
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  let ordemEra = "";
  function painel() {
    if (aviso.hidden === false && performance.now() > avisoAte) aviso.hidden = true;
    const falta = Math.ceil(-tempoCerto * PASSO / 1000), t = dados.dura ? Math.max(0, Math.ceil(((dados.dura - tempoCerto) * PASSO) / 1000)) : null;
    if (falta > 0) { avisar(jogo ? `${falta}... Arraste o dedo para andar` : `${falta}`, 400, jogo ? "" : "contagem"); if (falta !== somS && falta <= 3) api.som("tique"); somS = falta; }
    else if (jogo && certo.p[eu].vivo && certo.p[eu].quer < 0 && !minhas.length && aviso.hidden) avisar("Arraste o dedo para andar", 400);
    const restam = mata ? `  👥 ${certo.p.filter((p) => p.vivo).length}` : "";
    poe(relogio, falta > 0 ? "" : (t === null ? (mata ? "" : "sem tempo") : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`) + restam);
    if (saiu() && aviso.hidden) { const s = Math.ceil(((certo.p[eu].volta - certo.passo) * PASSO) / 1000); avisar(!cfg.bonus ? "Você saiu. Veja quem fica de pé!" : s > 0 ? `Próximo bônus em ${s}` : "Toque no mapa para jogar um bônus!", 260, "baixo"); }
    relogio.classList.toggle("acabando", t !== null && t <= 10 && falta <= 0); if (t !== null && t <= 5 && t > 0 && t !== somS && falta <= 0) { api.som("tique"); somS = t; }
    const parte = certo.area.map((a) => (a * 100) / n / n), ordem = parte.map((_, i) => i).sort((a, b) => parte[b] - parte[a] || a - b);
    const mostra = jogo ? ordem.slice(0, 3) : ordem, chave = JSON.stringify(mostra);
    if (chave !== ordemEra) { ordemEra = chave; lideres.replaceChildren(...mostra.map((l, q) => h("li", { cor: cores[l], class: jogo && l === cfg.lados[eu] ? "minha" : "" }, h("i", {}, q ? String(q + 1) : "👑"), dados.times ? null : carinha(gente[l].boneco), h("span", {}, nomeLado(l), !jogo && !dados.times && !gente[l].id ? " 🤖" : ""), h("b")))); }
    for (const [q, l] of mostra.entries()) poe(lideres.children[q].lastChild, pct(parte[l]));
    if (!jogo) return;
    const l = cfg.lados[eu], q = certo.p[eu]; poe(minha, q.saiu ? "Fora" : `${ordem.indexOf(l) + 1}º  ${pct(parte[l])}`);
    poe(efeito, [certo.passo < q.rapido && "⚡", certo.passo < q.escudo && "🛡️", certo.passo < q.gelo && "❄️"].filter(Boolean).join(" "));
    acaba.hidden = !dados.chefe || falta > 0;
    const m = mini.getContext("2d"), img = miniImg ??= m.createImageData(n, n), px = new Uint32Array(img.data.buffer);
    for (let c = 0; c < px.length; c++) px[c] = visto.dono[c] ? chao.cor[visto.dono[c]] : 0xb03a2814;
    m.putImageData(img, 0, 0);
    for (const i of gente.keys()) if (certo.p[i].vivo && i !== eu) { m.fillStyle = "#0b1330"; m.fillRect(pos[i].x - 1.6, pos[i].y - 1.6, 3.2, 3.2); }
    mini.hidden = !!q.saiu; if (q.saiu) return;
    m.fillStyle = "#fff"; m.beginPath(); m.arc(pos[eu].x, pos[eu].y, n / 22, 0, 7); m.fill();
  }
  let miniImg = null;

  addEventListener("bp-vivo", chegou);
  if (acabou) { raiz.classList.add("acabou"); certo = visto = daFoto(cfg, dados.foto); linhasVistas = casas(certo); } else pedir();
  arrumar(); medir(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora (testes e ferramentas): nada aqui muda o jogo.
  raiz.prova = () => ({ passo: certo?.passo, visto: visto?.passo, agora: tempoCerto, eu, dir: visto?.p[eu]?.dir, quer: visto?.p[eu]?.quer, dirs: visto?.p.map((p) => p.quer), pos: pos.map((p) => [p.x, p.y]), area: certo ? [...certo.area] : null, vivo: certo?.p[eu]?.vivo, saiu: certo?.p[eu]?.saiu, itens: certo?.itens.length, vista, trilha: visto?.p[eu]?.trilha.length, casa: visto && jogo ? visto.dono[casa(visto, visto.p[eu])] === cfg.lados[eu] + 1 : null, foto: certo ? tirarFoto(certo).length : 0, nivel, corrige, n, resumo: certo ? [certo.passo, resumo(certo)] : null });
  return {
    atualizar(d) { const era = dados.t0; dados = d; if (era !== d.t0) tempoCerto = null; if (d.fase === "fim" && !acabou) sair(); },
    desmontar() { sair(); vivo = false; removeEventListener("bp-vivo", chegou); vigia.disconnect(); },
  };
  function sair() { acabou = true; clearTimeout(depois); for (const f of foraJogo.splice(0)) f(); document.documentElement.classList.remove("cerca-cheia"); }
}
