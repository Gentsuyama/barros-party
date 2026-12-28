// Cobrinhas na tela: o celular é o jogo inteiro, em volta da própria cobrinha; a TV, se houver, só assiste à arena toda.
// Cada aparelho roda o mesmo motor da sala. `certo` é o jogo até onde a sala confirmou; daí até AGORA cada cabeça é adivinhada (`adiante`), a minha com
// os meus toques que ainda estão no caminho: por isso ela obedece na hora mesmo com a rede lenta. Trombada só vale quando vem no `certo`.
import { alcance, andar, contaVidas, daFoto, DIRS, encosta, FUJONA, mover, mundoDe, PASSO, PODERES, pontosDe, rabo, raioDaArena, raioDe, resumo, solta, U } from "./cobrinhas/motor.js?v=2917761bb5";
import { arena, bola, cabeca, corBase, corpo, desenharFruta, ehEscura, grao, limpar, obstaculos, retrato, TAM_GRAO } from "./cobrinhas/desenho.js?v=2917761bb5";
import { ENFEITES } from "./cobrinhas/enfeites.js?v=2917761bb5";
import { boneco as carinha, h } from "../comum/h.js?v=2917761bb5";
import { estaMudo } from "../comum/som.js?v=2917761bb5";

export const css = true;
const TAU = Math.PI * 2, NIVEIS = [2, 1.5, 1.15, 0.85], EMOJI = ["⚡", "🧲", "🛡️", "👻", "✖️2", "❄️", "🌟"];
const NOME_PODER = ["⚡ Corra de graça!", "🧲 A comida vem até você!", "🛡️ Protegida de uma batida!", "👻 Passe por dentro de todos!", "✖️2 Comida em dobro!", "❄️ Rivais no gelo!", "🌟 Pegou a estrelinha! +20"];
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const GUARDA = "bp-cobrinha", lembrado = () => { try { const v = JSON.parse(localStorage.getItem(GUARDA)); return Array.isArray(v) && v.length === 4 && v.every((q, k) => Number.isInteger(q) && q >= 0 && q < ENFEITES[["cores", "estampas", "chapeus", "rostos"][k]].length) ? v : null; } catch { return null; } };

// Sons curtinhos de comer: agudos conforme a sequência. O resto usa os sons da casa.
let ac = null; function nhac(k) { if (estaMudo()) return; try { ac ??= new AudioContext(); if (ac.state !== "running") return void ac.resume().catch(() => {}); const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(300 + 45 * Math.min(14, k), t); o.frequency.exponentialRampToValueAtTime(520 + 60 * Math.min(14, k), t + 0.06); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.1); } catch { /* sem som */ } }

export function montar(el, dados, api) {
  let peca = null, tipo = "";
  const qual = (d) => (d.fase === "vestir" ? "vestir" : d.fase === "fim" ? "fim" : "jogo");
  const abrir = (d) => { const t = qual(d); el.closest(".tp")?.classList.toggle("cob-vestindo", t === "vestir"); if (t === tipo) return peca.atualizar(d); peca?.desmontar(); el.replaceChildren(); tipo = t; peca = (t === "vestir" ? vestir : t === "fim" ? fim : jogar)(el, d, api); };
  abrir(dados);
  return { atualizar: abrir, desmontar() { peca?.desmontar(); el.closest(".tp")?.classList.remove("cob-vestindo"); limpar(); ac?.close().catch(() => {}); ac = null; } };
}

const prende = () => { document.documentElement.classList.add("cobrinhas-cheia"); }, solta_ = () => document.documentElement.classList.remove("cobrinhas-cheia");
/** Um quadro (canvas) com a nitidez do aparelho. */
function quadroDe(c) { const r = c.getBoundingClientRect(), e = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * e), a = Math.round(r.height * e); if (c.width !== w || c.height !== a) { c.width = w; c.height = a; } const x = c.getContext("2d"); x.setTransform(e, 0, 0, e, 0, 0); x.clearRect(0, 0, r.width, r.height); return [x, r.width, r.height]; }

/** O armário: cor, estampa, chapéu e rosto. Serve antes da partida e no meio dela. */
function armario(visual, aoMudar, time) {
  const CHAVES = ["cores", "estampas", "chapeus", "rostos"], abas = ["🎨 Cor", "〰️ Estampa", "🎩 Chapéu", "👀 Rosto"]; let aba = time ? 1 : 0; // em equipe, a cor é a do time: a aba Cor não aparece
  const grade = h("div", { class: "cob-grade" }), linha = h("div", { class: "cob-abas", role: "tablist" });
  function pintar() {
    linha.replaceChildren(...abas.map((a, i) => (i === 0 && time ? null : h("button", { type: "button", role: "tab", "aria-selected": String(i === aba), class: i === aba ? "sim" : "", onclick: () => { aba = i; pintar(); } }, a))).filter(Boolean));
    grade.replaceChildren(...ENFEITES[CHAVES[aba]].map((q, i) => {
      const c = h("canvas", { width: 128, height: 100 }), x = c.getContext("2d"), v = [...visual]; v[aba] = i; if (aba === 0) v[1] = 0;
      if (aba < 2) { const xs = [], ys = []; for (let k = 0; k < 13; k++) { xs.push(108 - k * 7.6); ys.push(52 + Math.sin(k * 0.55) * 12); } corpo(x, xs, ys, 13, 17, v, { time }); } else cabeca(x, 64, aba === 2 ? 66 : 52, aba === 2 ? 21 : 27, 0.9, v, { time, olha: 0.9 });
      return h("button", { type: "button", class: visual[aba] === i ? "sim" : "", "aria-label": Array.isArray(q) ? q[0] : q, onclick: () => { visual[aba] = i; guardar(); } }, c, h("span", {}, Array.isArray(q) ? q[0] : q));
    }));
  }
  const guardar = () => { try { localStorage.setItem(GUARDA, JSON.stringify(visual)); } catch { /* sem lugar */ } aoMudar([...visual]); pintar(); };
  const sorteia = () => { CHAVES.forEach((k, i) => { visual[i] = Math.floor(Math.random() * ENFEITES[k].length); }); guardar(); };
  pintar(); return { el: h("div", { class: "cob-armario" }, linha, grade), sorteia };
}

// ---------- antes da partida ----------
function vestir(el, dados, api) {
  const eu = dados.eu, meu = eu >= 0; let vivo = true;
  const cor = (i) => dados.times?.[dados.cfg.lados[i]].cor ?? null;
  if (!meu) { // a TV: todas as cobrinhas em fila, com quem já está pronto
    const c = h("canvas", { class: "cob-desfile" }); el.append(h("div", { class: "cobrinhas cob-tv-vestir" }, c));
    const pinta = (em) => { if (!vivo) return; requestAnimationFrame(pinta); const [x, L, A] = quadroDe(c), k = dados.gente.length, col = L > A * 1.2 ? (k > 12 ? 4 : k > 4 ? 3 : 2) : k > 8 ? 3 : 2, lin = Math.ceil(k / col), l = L / col, a = Math.min(A / lin, l * 0.62), topo = (A - a * lin) / 2; if (L < 2) return;
      for (let i = 0; i < k; i++) { const X = (i % col) * l, Y = topo + Math.floor(i / col) * a, r = Math.min(a * 0.15, l * 0.07); x.fillStyle = dados.prontos[i] ? "#48c77455" : "#ffffff18"; x.beginPath(); x.roundRect(X + 5, Y + 5, l - 10, a - 10, 18); x.fill(); retrato(x, X + l * 0.74, Y + a * 0.46, l * 0.5, r, dados.visual[i], em + i * 400, { time: cor(i) }); letra(x, (dados.prontos[i] && dados.gente[i].id ? "✅ " : "") + dados.gente[i].nome, X + l / 2, Y + a * 0.84, Math.min(a * 0.17, l * 0.1)); } };
    requestAnimationFrame(pinta); return { atualizar(d) { dados = d; }, desmontar() { vivo = false; } };
  }
  prende();
  const visual = [...dados.visual[eu]], era = lembrado(); if (era && dados.visual[eu].slice(1).every((q) => !q) && !dados.prontos[eu]) { visual.splice(0, 4, ...era); api.enviar("enfeite", [...visual]); }
  const previa = h("canvas", { class: "cob-previa", "aria-label": "Sua cobrinha" }), arm = armario(visual, (v) => api.enviar("enfeite", v), cor(eu));
  const facil = h("button", { type: "button", class: "cob-facil", onclick: () => api.enviar("facil", !dados.cfg.facil[eu]) }), pronto = h("button", { type: "button", class: "bt forte cob-pronto", onclick: () => api.enviar("pronto") }), quem = h("p", { class: "cob-quem" });
  el.append(h("div", { class: "cobrinhas cob-vestir" }, h("div", { class: "cob-topo" }, previa, h("div", { class: "cob-botoes" }, h("button", { type: "button", class: "cob-dado", onclick: arm.sorteia }, "🎲 Sortear"), facil)), arm.el, h("div", { class: "cob-pe" }, quem, pronto)));
  const por = () => { const f = dados.cfg.facil[eu]; facil.textContent = f ? (dados.cfg.renasce === false ? "🐢 Fácil: aguenta 2 batidas" : "🐢 Fácil: bater só encolhe") : "🏃 Normal. Mudar para Fácil"; facil.classList.toggle("sim", f); facil.setAttribute("aria-pressed", String(f)); pronto.textContent = dados.prontos[eu] ? "Esperando os outros..." : "Pronto!"; pronto.disabled = dados.prontos[eu]; const falta = dados.gente.filter((g, i) => g.id && !dados.prontos[i] && i !== eu).map((g) => g.nome); quem.textContent = falta.length ? `Faltam: ${falta.slice(0, 4).join(", ")}${falta.length > 4 ? ` e mais ${falta.length - 4}` : ""}` : "É só enfeite: todas andam igual."; };
  por();
  const pinta = (em) => { if (!vivo) return; requestAnimationFrame(pinta); const [x, L, A] = quadroDe(previa); if (L < 2) return; const r = Math.min(A * 0.19, L * 0.1); retrato(x, L * 0.72, A * 0.56, L * 0.58, r, visual, em, { time: cor(eu) }); };
  requestAnimationFrame(pinta);
  return { atualizar(d) { dados = d; por(); }, desmontar() { vivo = false; solta_(); } };
}
function letra(x, v, a, b, t, cor = "#fff") { x.font = `800 ${t}px Baloo, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = t * 0.26; x.strokeStyle = "#1a1030"; x.strokeText(v, a, b); x.fillStyle = cor; x.fillText(v, a, b); }

// ---------- o fim: as cobrinhas lado a lado, cada uma do tamanho que ficou ----------
function fim(el, dados) {
  let vivo = true; const c = h("canvas", { class: "cob-podio", "aria-label": "O tamanho de cada cobrinha" }); el.append(h("div", { class: "cobrinhas cob-fim-foto" + (dados.eu < 0 ? " cob-fim-tv" : "") }, c)); const i0 = performance.now();
  const pinta = (em) => { if (!vivo) return; requestAnimationFrame(pinta); const [x, L, A] = quadroDe(c); if (L < 2) return; const mostra = dados.ordem.slice(0, Math.max(3, Math.min(8, Math.floor(A / 44)))), a = A / mostra.length, maior = Math.max(12, ...dados.tam.filter((_, i) => i !== dados.cfg.giga)), cresce = Math.min(1, (em - i0) / 1400), r = Math.min(a * 0.22, L * 0.035);
    for (const [q, i] of mostra.entries()) { const Y = a * (q + 0.56), cheio = L * 0.2 + (L * 0.42 * Math.sqrt(dados.tam[i] / maior)), k = cheio * (1 - (1 - cresce) ** 3); if (i === dados.eu) { x.fillStyle = "#ffffff26"; x.beginPath(); x.roundRect(2, a * q + 2, L - 4, a - 4, 12); x.fill(); } retrato(x, L * 0.03 + k + r, Y, k, r, dados.visual[i], em + i * 300, { time: dados.times?.[dados.cfg.lados[i]].cor }); x.textAlign = "left"; const t = Math.min(a * 0.36, L * 0.045); x.font = `800 ${t}px Baloo, sans-serif`; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = t * 0.26; x.strokeStyle = "#1a1030"; x.fillStyle = "#fff"; const v = `${q ? q + 1 + "º" : "👑"} ${dados.gente[i].nome} ${dados.saiu?.[i] ? "saiu com " + dados.saiu[i] : dados.tam[i]}`, X = L * 0.03 + k + r * 3.4; x.strokeText(v, X, Y, L - X - 6); x.fillText(v, X, Y, L - X - 6); } };
  requestAnimationFrame(pinta); return { atualizar(d) { dados = d; }, desmontar() { vivo = false; } };
}

// ---------- a partida ----------
function jogar(el, dados, api) {
  const { cfg, gente } = dados, eu = dados.eu, jogo = eu >= 0, k = gente.length, giga = cfg.giga, visual = dados.visual.map((v) => [...v]);
  const time = (i) => dados.times?.[cfg.lados[i]].cor ?? null, corI = (i) => corBase(visual[i], time(i));
  const tela = h("canvas", { class: "cob-tela", "aria-label": jogo ? "O jogo. Arraste o dedo para virar, segure parado para correr." : "A arena da partida" }), x = tela.getContext("2d", { alpha: false });
  const aviso = h("div", { class: "cob-aviso", role: "status", hidden: true }), relogio = h("b", { class: "cob-relogio" }), mini = h("canvas", { class: "cob-mini", width: 176, height: 176 }), minha = h("b", { class: "cob-minha" }), lideres = h("ol", { class: "cob-lideres" }), efeito = h("span", { class: "cob-efeitos" }), meta = h("span", { class: "cob-meta" });
  const corre = h("button", { type: "button", class: "cob-corre", "aria-label": "Correr" }, "⚡");
  const acaba = h("button", { type: "button", class: "cob-redondo", "aria-label": "Acabar a partida", hidden: true, onclick: () => { pergunta.hidden = !pergunta.hidden; } }, "🏁");
  const pergunta = h("div", { class: "cob-pergunta", role: "group", hidden: true }, h("b", {}, "Acabar a partida agora?"), h("div", {}, h("button", { type: "button", class: "bt forte", onclick: () => { pergunta.hidden = true; api.enviar("acabar"); } }, "Sim, acabar"), h("button", { type: "button", class: "bt", onclick: () => { pergunta.hidden = true; } }, "Não")));
  const botaoFacil = h("button", { type: "button", class: "cob-redondo", hidden: contaVidas(cfg), onclick: () => { const q = !certo?.p[eu].facil; api.enviar("facil", q); avisar(q ? "🐢 Fácil: bater só encolhe" : "🏃 Normal", 1600); } });
  const troca = h("button", { type: "button", class: "cob-redondo", "aria-label": "Trocar o enfeite", onclick: () => { gaveta.hidden = !gaveta.hidden; } }, "🎨"), arm = jogo ? armario(visual[eu], (v) => api.enviar("enfeite", v), time(eu)) : null, gaveta = h("div", { class: "cob-gaveta", hidden: true }, arm?.el, h("button", { type: "button", class: "bt", onclick: () => { gaveta.hidden = true; } }, "Voltar ao jogo"));
  const raiz = h("div", { class: "cobrinhas " + (jogo ? "cob-jogo" : "cob-tv"), cor: jogo ? corI(eu) : null });
  if (jogo) raiz.append(tela, h("div", { class: "cob-alto" }, minha, relogio), h("div", { class: "cob-esq" }, mini, meta, efeito), lideres, corre, h("div", { class: "cob-canto" }, troca, botaoFacil, acaba), aviso, pergunta, gaveta);
  else raiz.append(h("div", { class: "cob-quadro" }, tela), h("aside", { class: "cob-lado" }, h("div", {}, relogio, meta), lideres, aviso));
  el.append(raiz);

  // ---------- o confirmado e o adivinhado ----------
  let certo = null, w = null, viradas = new Map(), minhas = [], seq = null, pediu = 0, recebeu = 0, adiante = [], feito = 0, t0 = dados.t0, diferente = 0, conferiu = 0, corrige = 0;
  let agora = null, ultimoQuadro = 0, quadros = [], nivel = 0, zoom = 0, cam = null, vivo = true, larg = 1, alto = 1, escala = 1, batendo = -1;
  const desvio = gente.map(() => ({ x: 0, y: 0 })), pos = gente.map(() => ({ x: 0, y: 0, a: 0 })), marcas = [], somem = new Map(); let seguidas = 0, ultNhac = 0;
  const mata = cfg.renasce === false, caiu = (p) => mata && (p.fant || p.vidas <= 0), saiu = () => jogo && !!certo && caiu(certo.p[eu]); // no mata-mata quem sai vira vaga-lume e solta docinhos
  const agoraP = () => (api.agora() - t0) / PASSO; // em passos, com fração: negativo durante a contagem
  function pedir() { if (performance.now() - pediu < 700) return; pediu = performance.now(); api.enviar("vivo"); }
  const guardar = (p, i, c) => { if (!viradas.has(p)) viradas.set(p, []); viradas.get(p).push([i, c]); if (i === eu && c < 256) { const q = minhas.findIndex((m) => m.c === c); if (q >= 0) minhas.splice(0, q + 1); } };
  const vestirTodos = (g) => { for (const [i, ...v] of g ?? []) if (i !== eu || gaveta.hidden) visual[i].splice(0, 4, ...v); };

  function chegou({ detail: m }) {
    recebeu = performance.now(); vestirTodos(m.g);
    if (m.t && m.t !== t0) { t0 = m.t; agora = null; }
    if (m.f) { certo = daFoto(cfg, m.f); w = mundoDe(certo); viradas = new Map(); adiante = []; for (let i = 0; i < m.e.length; i += 3) guardar(m.e[i], m.e[i + 1], m.e[i + 2]); }
    else {
      if (!certo) return pedir();
      if (seq !== null && m.s !== seq + 1) { seq = null; certo = null; return pedir(); } // faltou um pedaço, ou a sala voltou de uma cópia
      for (let i = 0; i < (m.e?.length ?? 0); i += 3) guardar(m.p + m.e[i], m.e[i + 1], m.e[i + 2]);
    }
    seq = m.s;
    while (certo.passo < m.p) { const p = certo.passo + 1; andar(certo, viradas.get(p)); viradas.delete(p); if (!m.f) for (const e of certo.ev) aconteceu(e); }
    if (m.h !== undefined) conferiu++;
    if (m.h !== undefined && m.h !== resumo(certo)) { console.warn("cobrinhas: a arena daqui ficou diferente da da sala; pedindo outra"); raiz.dataset.diferente = ++diferente; certo = null; pediu = 0; return pedir(); }
    refazer();
  }
  /** Refaz o adivinhado a partir do confirmado. O que mudou de lugar escorrega em vez de pular. */
  function refazer() {
    if (!certo) return;
    const era = adiante.length ? pos.map((p) => [p.x, p.y]) : null;
    minhas = minhas.filter((m) => m.p > certo.passo - 20);
    adiante = certo.p.map((p) => ({ q: { ...p, ef: p.ef, bx: [p.x], by: [p.y], sal: [], ini: 0 }, n: [0] })); feito = certo.passo; batendo = -1;
    ate(Math.floor(agora ?? agoraP()) + 1); if (!era) return;
    ler(); for (const [i, p] of pos.entries()) { const d = desvio[i], ex = era[i][0] - p.x, ey = era[i][1] - p.y, r = Math.hypot(ex, ey); if (r > 5) d.x = d.y = 0; else { d.x += ex; d.y += ey; } if (i === eu && r < 5) corrige = Math.max(corrige, r); } ler();
  }
  function ate(passo) {
    passo = Math.min(passo, certo.passo + 30); // sem notícia da sala há muito tempo: espera
    while (feito < passo) {
      const p = ++feito, vs = viradas.get(p) ?? [];
      const vira = (i, c) => { const q = adiante[i].q; if (c < 256) { q.quer = c & 127; q.boost = c >= 128; } };
      for (const [i, c] of vs) vira(i, c); for (const m of minhas) if (Math.max(m.p, certo.passo + 1) === p) vira(eu, m.c);
      for (let i = 0; i < k; i++) {
        const a = adiante[i], o = certo.p[i]; if ((o.vivo || o.fant) && !(i === eu && batendo >= 0 && p - batendo < 14)) mover(certo, a.q, p); a.n.push(a.q.bx.length - 1);
      }
      // Encostei num corpo que já está confirmado? A cabeça para ali e espera a sala dizer.
      if (jogo && batendo < 0) { const o = certo.p[eu], q = adiante[eu].q; if (o.vivo && !o.facil && o.ef[2] <= p && !solta(o, p)) for (let j = 0; j < k; j++) { const r = certo.p[j], z = adiante[j]; if (j === eu || !r.vivo || cfg.lados[j] === cfg.lados[eu] || solta(r, p)) continue; if (encosta(r, q.x, q.y, alcance(o, r), Math.min(r.bx.length, r.ini + z.n.at(-1) + (r.giga ? 16 : 2)), r.bx.length) >= 0) { batendo = p; break; } } }
    }
  }
  /** Onde está cada cabeça agora, com fração de passo. */
  function ler() {
    if (!certo) return;
    const T = Math.max(0, Math.min(feito - certo.passo, (agora ?? agoraP()) - certo.passo)), s = Math.floor(T), f = T - s;
    for (const [i, a] of adiante.entries()) {
      const n0 = a.n[s], n1 = a.n[Math.min(a.n.length - 1, s + 1)], c = n0 + (n1 - n0) * f, j = Math.floor(c), g = c - j, u = a.q.bx.length - 1, X = a.q.bx, Y = a.q.by, z = Math.min(u, j + 1), pula = Math.abs(X[z] - X[j]) > 2 * U || Math.abs(Y[z] - Y[j]) > 2 * U ? 0 : g;
      const p = pos[i]; p.c = j + pula; p.x = (X[j] + (X[z] - X[j]) * pula) / U + desvio[i].x; p.y = (Y[j] + (Y[z] - Y[j]) * pula) / U + desvio[i].y;
      const dir = a.q.bx.length > 1 && z > 0 ? Math.atan2(Y[z] - Y[Math.max(0, z - 1)], X[z] - X[Math.max(0, z - 1)]) : (a.q.dir * TAU) / DIRS, certoA = Number.isFinite(dir) && !pulou(a, z) ? dir : (a.q.dir * TAU) / DIRS, dif = Math.atan2(Math.sin(certoA - p.a), Math.cos(certoA - p.a)); p.a += dif * 0.35;
    }
  }
  const pulou = (a, z) => z > 0 && (Math.abs(a.q.bx[z] - a.q.bx[z - 1]) > 2 * U || (a.q.bx[z] === a.q.bx[z - 1] && a.q.by[z] === a.q.by[z - 1]));

  // ---------- o que acontece vira som, tremida e enfeite ----------
  let avisoAte = 0, treme = 0;
  const avisar = (texto, ms = 1800, classe = "") => { aviso.textContent = texto; aviso.className = "cob-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const marca = (m) => { if (marcas.length < 60) marcas.push({ em: performance.now(), ...m }); };
  function aconteceu(e) {
    const nome = (i) => gente[i]?.nome ?? "", p = certo.p[e.i];
    if (e.t === "cai" || e.t === "bate") {
      marca({ t: "pingos", x: (e.x ?? p.x) / U, y: (e.y ?? p.y) / U, cor: corI(e.i), dura: 800 });
      if (e.i === eu) { avisar(e.t === "bate" ? `Opa! Bateu em ${nome(e.por)} e encolheu.` : `${nome(e.por)} cercou você!${mata ? "" : " Já já você volta."}`, 1500, "ruim"); api.som("errado", 0.8); vibra([90, 50, 90]); treme = performance.now(); ult = null; }
      else if (e.por === eu) { avisar(`Você cercou ${nome(e.i)}! Coma tudo!`, 1700, "bom"); api.som("tambor"); vibra([30, 40, 60]); }
      else if ((!jogo || mata) && e.t === "cai") { api.som("tambor", 0.35); avisar(`${nome(e.por)} cercou ${nome(e.i)}!`, 2200); }
    } else if (e.t === "escudo") { marca({ t: "anel", x: p.x / U, y: p.y / U, cor: "#fff", dura: 500 }); if (e.i === eu) { avisar("🛡️ O escudo salvou você!", 1500, "bom"); api.som("certo", 0.6); vibra(40); } }
    else if (e.t === "poder") { if (e.i === eu) { avisar(NOME_PODER[e.b], 1500, "bom"); api.som("dia", 0.6); vibra(20); } else if (e.b === 5 && jogo && certo.p[eu].ef[5] > certo.passo) avisar(`❄️ ${nome(e.i)} gelou você!`, 1400, "ruim"); marca({ t: "anel", x: p.x / U, y: p.y / U, cor: "#ffe27a", dura: 450 }); }
    else if (e.t === "volta" && e.i === eu) { cam = null; avisar("😋 Com fome: comida vale o dobro!", 1600, "bom"); if (dedo?.d !== undefined) mandar(dedo.d, dedo.corre); }
    else if (e.t === "pegou") { avisar(e.i === eu ? "Pegou! Leve para a sua cesta!" : `${nome(e.i)} pegou a fruta ${dados.times[e.f].nome.replace("Time ", "do ")}!`, 1900, e.i === eu || jogo && cfg.lados[e.i] === cfg.lados[eu] ? "bom" : "ruim"); api.som("tique"); }
    else if (e.t === "ponto") { avisar(`🧺 Ponto do ${dados.times[cfg.lados[e.i]].nome}!`, 2000, jogo && cfg.lados[e.i] !== cfg.lados[eu] ? "ruim" : "bom"); api.som("certo"); marca({ t: "anel", x: p.x / U, y: p.y / U, cor: "#ffe27a", dura: 800 }); }
    else if (e.t === "fora") { if (e.i === eu) { if (mata) { ult = null; cam = null; } avisar(mata ? `${nome(e.por)} cercou você! Você está fora. Agora é um vaga-lume.` : "✨ Agora você é um vaga-lume! Segure para soltar um docinho.", mata ? 2600 : 4500, mata ? "ruim" : ""); } else if (!mata) avisar(`${nome(e.i)} saiu da arena.`, 1600); }
    else if (e.t === "chuva") { marca({ t: "chuva", x: e.x / U, y: e.y / U, dura: 4200 }); if (jogo) avisar("🍬 Chuva de doces! Siga a seta.", 1700); api.som("tique", 0.6); }
    else if (e.t === "fujona" && jogo) avisar("🌟 Uma estrelinha fujona apareceu!", 1500);
    else if (e.t === "mordeu") { marca({ t: "pingos", x: e.x / U, y: e.y / U, cor: "#ff5d8f", dura: 500 }); if (e.i === eu) { api.som("certo", 0.6); vibra(25); marca({ t: "texto", v: "Nhac!", x: e.x / U, y: e.y / U - 1, dura: 700 }); } else if (!jogo) api.som("tique", 0.5); }
    else if (e.t === "tonta") { avisar(e.por === eu ? "Você cercou a gigante! Ela ficou tonta." : `💫 ${nome(e.por)} deixou a gigante tonta!`, 1900, "bom"); api.som("tambor"); }
    else if (e.t === "venceram") { for (let q = 0; q < 6; q++) marca({ t: "pingos", x: e.x / U + Math.random() * 6 - 3, y: e.y / U + Math.random() * 6 - 3, cor: ["#ffc531", "#ff5d8f", "#4fd1b0"][q % 3], dura: 1200 }); api.som("aplauso"); }
  }

  // ---------- dedo, mouse, teclado e controle ----------
  let dedo = null, segundo = null, ult = null, ultEm = 0, depois = 0, botaoCorre = false, mouse = null; const teclas = new Set(); let controle = false;
  /** Manda direção e corrida. No máximo umas 11 vezes por segundo; a última sempre vai. */
  function mandar(d, c) {
    if (!certo || agoraP() < 0) return; const p0 = certo.p[eu]; if (!p0.vivo && !p0.fant) return;
    d ??= ult?.d ?? adiante[eu]?.q.quer ?? 0; c = !!(c || botaoCorre || segundo !== null || teclas.has("c") || controle);
    const dif = ult ? Math.min((d - ult.d) & 127, (ult.d - d) & 127) : 99, em = performance.now(); if (dif < 2 && c === ult?.c) return;
    clearTimeout(depois); if (em - ultEm < 85 && c === ult?.c) { depois = setTimeout(() => mandar(d, c), 87 - (em - ultEm)); return; }
    ult = { d, c }; ultEm = em; const p = Math.max(1, Math.floor(agora ?? agoraP()) + 1), cod = d + (c ? 128 : 0);
    minhas.push({ p, c: cod }); api.enviar("vira", [p, cod]); raiz.dataset.virou = em; refazer();
  }
  const direcao = (dx, dy) => (Math.round((Math.atan2(dy, dx) * DIRS) / TAU) + DIRS) % DIRS;
  const PARADO = 300, ENGANO = 450; // quanto segurar para correr; quem arrasta logo em seguida só estava com o dedo pousado: para de correr
  const desce = (ev) => {
    ev.preventDefault(); try { tela.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ }
    if (ev.pointerType === "mouse") { mouse = { x: ev.clientX, y: ev.clientY }; botaoCorre = true; return seguirMouse(true); }
    if (dedo) { if (segundo === null) { segundo = ev.pointerId; mandar(dedo.d, true); } return; } // o segundo dedo também corre
    dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, px: ev.clientX, py: ev.clientY, corre: false };
    dedo.espera = setTimeout(() => { if (dedo && dedo.d === undefined) { dedo.corre = true; dedo.desde = performance.now(); mandar(undefined, true); vibra(12); } }, PARADO); // segurou parado: corre
  };
  const mexe = (ev) => {
    if (ev.pointerType === "mouse") { mouse = { x: ev.clientX, y: ev.clientY }; return seguirMouse(false); }
    if (!dedo || ev.pointerId !== dedo.id) return;
    dedo.px = ev.clientX; dedo.py = ev.clientY; const dx = dedo.px - dedo.x, dy = dedo.py - dedo.y, r = Math.hypot(dx, dy);
    if (r > 46) { dedo.x += dx * (1 - 46 / r); dedo.y += dy * (1 - 46 / r); } // o centro vem atrás do dedo: para voltar, basta voltar
    if (r > 11 && dedo.corre && dedo.d === undefined && performance.now() - dedo.desde < ENGANO) dedo.corre = false;
    if (r > 11) mandar(dedo.d = direcao(dx, dy), dedo.corre);
  };
  const sobe = (ev) => { if (ev.pointerType === "mouse") { botaoCorre = false; return mandar(undefined, false); } if (segundo === ev.pointerId) { segundo = null; return mandar(dedo?.d, dedo?.corre); } if (dedo?.id === ev.pointerId) { clearTimeout(dedo.espera); dedo = null; mandar(undefined, false); } };
  function seguirMouse() { if (!mouse || !certo) return; const r = tela.getBoundingClientRect(), a = pos[eu].tx, b = pos[eu].ty; if (a === undefined) return; const dx = mouse.x - r.left - a, dy = mouse.y - r.top - b; if (Math.hypot(dx, dy) > 12) mandar(direcao(dx, dy), false); else mandar(undefined, false); }
  const teclar = (ev) => {
    const t = { ArrowUp: "u", w: "u", W: "u", ArrowDown: "d", s: "d", S: "d", ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r", " ": "c", Shift: "c" }[ev.key]; if (!t || document.querySelector("dialog[open]") || !gaveta.hidden) return;
    ev.preventDefault(); if (ev.type === "keydown") teclas.add(t); else teclas.delete(t); mouse = null;
    const dx = teclas.has("r") - teclas.has("l"), dy = teclas.has("d") - teclas.has("u"); mandar(dx || dy ? direcao(dx, dy) : undefined, false);
  };
  function lerControle() { const g = navigator.getGamepads?.().find?.((q) => q?.connected); if (!g) return; const [a, b] = g.axes, era = controle; controle = !!(g.buttons[0]?.pressed || g.buttons[7]?.pressed || g.buttons[5]?.pressed); const dx = Math.abs(a) > 0.35 || Math.abs(b) > 0.35 ? a : (g.buttons[15]?.pressed ? 1 : 0) - (g.buttons[14]?.pressed ? 1 : 0), dy = Math.abs(a) > 0.35 || Math.abs(b) > 0.35 ? b : (g.buttons[13]?.pressed ? 1 : 0) - (g.buttons[12]?.pressed ? 1 : 0); if (dx || dy) mandar(direcao(dx, dy), false); else if (era !== controle) mandar(undefined, false); }
  const quieto = (ev) => { if (!ev.target.closest?.("button, dialog, .cob-gaveta")) ev.preventDefault(); }, fora = [], ouvir = (alvo, t, f, op) => { alvo.addEventListener(t, f, op); fora.push(() => alvo.removeEventListener(t, f, op)); };
  if (jogo) {
    prende(); ouvir(tela, "pointerdown", desce); ouvir(tela, "pointermove", mexe); for (const t of ["pointerup", "pointercancel"]) ouvir(tela, t, sobe);
    const aperta = (v) => (ev) => { ev.preventDefault(); botaoCorre = v; corre.classList.toggle("sim", v); mandar(dedo?.d, dedo?.corre); };
    ouvir(corre, "pointerdown", aperta(true)); for (const t of ["pointerup", "pointercancel", "pointerleave"]) ouvir(corre, t, aperta(false));
    ouvir(document, "touchmove", quieto, { passive: false }); ouvir(document, "gesturestart", quieto, { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
    ouvir(window, "keydown", teclar); ouvir(window, "keyup", teclar); ouvir(window, "blur", () => { teclas.clear(); botaoCorre = false; segundo = null; mandar(undefined, false); });
  }

  // ---------- desenho ----------
  const carimbos = new Map();
  /** Letra e figurinha saem de um carimbo já pronto (do jogo 52): escrever de novo a cada quadro pesa no celular lento. */
  function carimbo(v, t, a, b, nome = true, cor = "#fff") {
    const T = Math.ceil((t * escala) / 6) * 6, chave = v + T + cor; let c = carimbos.get(chave);
    if (!c) { if (carimbos.size > 160) carimbos.clear(); c = document.createElement("canvas"); let z = c.getContext("2d"); const fonte = nome ? `800 ${T}px Baloo, sans-serif` : `${T}px sans-serif`; z.font = fonte; c.width = Math.ceil(z.measureText(v).width + T * 0.5); c.height = Math.ceil(T * 1.5); z = c.getContext("2d"); z.font = fonte; z.textAlign = "center"; z.textBaseline = "middle"; z.lineJoin = "round"; if (nome) { z.lineWidth = T * 0.28; z.strokeStyle = "#1a1030"; z.strokeText(v, c.width / 2, c.height / 2); } z.fillStyle = cor; z.fillText(v, c.width / 2, c.height / 2); carimbos.set(chave, c); }
    const f = t / T, l = c.width * f, q = c.height * f; x.drawImage(c, a - l / 2, b - q / 2, l, q); return l;
  }
  document.fonts?.ready.then(() => { carimbos.clear(); arrumar(); });
  function medir() { const r = tela.getBoundingClientRect(); if (!r.width) return; escala = Math.min(devicePixelRatio || 1, NIVEIS[nivel]); larg = r.width; alto = r.height; const l = Math.round(larg * escala), a = Math.round(alto * escala); if (tela.width !== l || tela.height !== a) { tela.width = l; tela.height = a; } }
  const vigia = new ResizeObserver(() => { arrumar(); medir(); }); vigia.observe(raiz);
  /** Na tela que assiste: em pé ou deitada, e a altura de cada linha dos líderes. */
  function arrumar() { if (jogo) return; const r = raiz.getBoundingClientRect(), pe = r.width < r.height * 1.15, linhas = dados.times ? 2 : Math.min(16, k - (giga >= 0 ? 1 : 0)), sobra = pe ? r.height - r.width - 90 : 0, col = pe && linhas > 4 ? 2 : 1; raiz.classList.toggle("em-pe", pe); raiz.style.setProperty("--colunas", col); raiz.style.setProperty("--linha", Math.max(16, Math.min(56, pe ? sobra / Math.ceil(linhas / col) : (r.height - 210) / linhas, (pe ? r.width / col : r.width - r.height) / 7)) + "px"); }
  const XS = [], YS = [];
  /** Os pontos do corpo de `i` na tela, a partir da cabeça, de `esp` em `esp` pontos do motor. */
  function pontos(i, esp, z, X, Y) {
    const p = certo.p[i], a = adiante[i], n = p.bx.length, tam = Math.min(pontosDe(p), n - p.ini + Math.floor(pos[i].c)), d = desvio[i], solto = 14; let q = 0, dentro = false; quebras.clear();
    const abs = n - 1 + pos[i].c; let ax = 0, ay = 0;
    for (let s = 0; s <= tam && q < 460; s += esp) {
      const c = abs - s, j = Math.floor(c), f = c - j; if (j < p.ini) break; let x0, y0, x1, y1;
      if (j >= n - 1) { const t = j - (n - 1), v = Math.min(a.q.bx.length - 1, t + 1); x0 = a.q.bx[t]; y0 = a.q.by[t]; x1 = a.q.bx[v]; y1 = a.q.by[v]; } else { x0 = p.bx[j]; y0 = p.by[j]; x1 = p.bx[j + 1]; y1 = p.by[j + 1]; }
      const pula = Math.abs(x1 - x0) > 2 * U || Math.abs(y1 - y0) > 2 * U, g = pula ? 0 : f, k2 = Math.max(0, 1 - s / solto), wx = (x0 + (x1 - x0) * g) / U + d.x * k2, wy = (y0 + (y1 - y0) * g) / U + d.y * k2;
      if (q && Math.abs(wx - ax) + Math.abs(wy - ay) > 1.6 + esp * 0.4) quebras.add(q); ax = wx; ay = wy;
      XS[q] = wx * z + X; YS[q] = wy * z + Y; if (!dentro && XS[q] > -z * 2 && YS[q] > -z * 2 && XS[q] < larg + z * 2 && YS[q] < alto + z * 2) dentro = true; q++;
    }
    return dentro ? q : 0;
  }
  const quebras = new Set(), quebra = (i) => quebras.has(i) || quebras.has(i - 1);
  const luz = document.createElement("canvas"); let luzEra = "";
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro);
    const dt = Math.min(250, em - ultimoQuadro); ultimoQuadro = em; const alvo = agoraP(); // o relógio da sala chega aos pouquinhos: corrige sem soluço
    if (agora === null || Math.abs(alvo - agora) > 12) agora = alvo; else { agora += dt / PASSO; agora += (alvo - agora) * Math.min(1, dt / 400); }
    if (em - recebeu > 1500) pedir(); if (larg < 2) medir();
    if (!certo) { x.fillStyle = "#1a1030"; x.fillRect(0, 0, tela.width, tela.height); return; }
    if (agora > 0) ate(Math.floor(agora) + 1); for (const d of desvio) { const f = Math.exp(-dt / 110); d.x *= f; d.y *= f; } ler(); nitidez(dt); if (jogo) lerControle(); if (larg < 2) return;
    const curto = Math.min(larg, alto), n = cfg.n, passo = Math.max(0, agora), R = raioDaArena(cfg, passo); let z, X, Y;
    if (jogo) {
      const quer = saiu() ? curto / 28 : curto / (15.5 + Math.min(7, Math.sqrt(certo.p[eu].m) * 0.33)); zoom = zoom ? zoom + (quer - zoom) * Math.min(1, dt / 700) : quer; z = zoom;
      const p = pos[eu]; if (!cam || Math.hypot(cam.x - p.x, cam.y - p.y) > 14) cam = { x: p.x, y: p.y }; else { const f = Math.min(1, dt / 60); cam.x += (p.x - cam.x) * f; cam.y += (p.y - cam.y) * f; }
      X = larg / 2 - cam.x * z; Y = alto / 2 - cam.y * z; const tr = em - treme; if (tr < 280) { X += Math.sin(em / 17) * 7 * (1 - tr / 280); Y += Math.cos(em / 13) * 5 * (1 - tr / 280); }
      p.tx = p.x * z + X; p.ty = p.y * z + Y; if (mouse && !dedo) seguirMouse();
    } else { z = (curto - 6) / (n + 2); X = (larg - n * z) / 2; Y = (alto - n * z) / 2; }
    x.setTransform(escala, 0, 0, escala, 0, 0); x.fillStyle = w.a.fora; x.fillRect(0, 0, larg, alto);
    const mundo_ = (f) => { x.save(); x.translate(X, Y); x.scale(z, z); f(); x.restore(); }; mundo_(() => arena(x, w, R, passo, { bases: cfg.modo === 2, times: dados.times, frutas: certo.frutas }));
    // comida
    const min = jogo ? 0 : 2.1, eq = adiante[eu]?.q, boca = jogo && certo.p[eu].vivo ? raioDe(certo.p[eu]) + 52 + (certo.p[eu].ef[1] > passo ? 3 * U : 0) : 0, hx = jogo ? pos[eu].x * U : 0, hy = jogo ? pos[eu].y * U : 0; let bicho = 0;
    for (let i = 0; i < certo.cx.length; i++) {
      const cx = certo.cx[i], cy = certo.cy[i], a = (cx / U) * z + X, b = (cy / U) * z + Y; if (a < -z || b < -z || a > larg + z || b > alto + z) continue;
      const t = certo.ct[i];
      if (boca && Math.abs(cx - hx) < boca && Math.abs(cy - hy) < boca && Math.hypot(cx - hx, cy - hy) < boca) { const ch = cx * 65536 + cy; if (!somem.has(ch)) { somem.set(ch, em); marca({ t: "boca", x: cx / U, y: cy / U, g: grao(t, i, visual), dura: 110 }); if (em - ultNhac > 700) seguidas = 0; if (em - ultNhac > 45) { nhac(seguidas++); ultNhac = em; } } }
      if (somem.size) { const s = somem.get(cx * 65536 + cy); if (s !== undefined) { if (em - s < 1300) continue; somem.delete(cx * 65536 + cy); } }
      const r = Math.max(min, z * (TAM_GRAO[t] ?? 0.3) * (1 + 0.1 * Math.sin(em / 260 + cx))); x.drawImage(grao(t, cx + cy, visual), a - r, b - r, r * 2, r * 2); bicho++;
    }
    if (somem.size > 200) for (const [ch, t] of somem) if (em - t > 1300) somem.delete(ch);
    const grande = jogo ? z : Math.max(z, curto / 48);
    for (const it of certo.itens) { const a = (it.x / U) * z + X, b = (it.y / U) * z + Y, r = grande * (0.82 + 0.06 * Math.sin(em / 200 + it.x)); if (a < -r || b < -r || a > larg + r || b > alto + r) continue; x.fillStyle = "#1a103035"; x.beginPath(); x.ellipse(a, b + r * 1.05, r * 0.8, r * 0.3, 0, 0, TAU); x.fill(); if (it.t !== FUJONA) x.drawImage(bola("#fff6e6"), a - r, b - r, r * 2, r * 2); carimbo(EMOJI[it.t], r * (it.t === FUJONA ? 1.7 : it.t === 4 ? 0.8 : 1.1), a, b + r * 0.06, it.t === 4); }
    mundo_(() => obstaculos(x, w, Math.floor(passo), em));
    // cobrinhas: a minha por cima
    const cabecas = [], gordo = jogo ? 1 : Math.max(1, (curto / 110) / (0.45 * z)), ordem = [...gente.keys()].sort((a, b) => (a === eu) - (b === eu) || (b === giga) - (a === giga) || certo.p[b].m - certo.p[a].m);
    for (const i of ordem) {
      const p = certo.p[i]; if (!p.vivo) continue; const r = (raioDe(p) / U) * z * gordo, esp = Math.max(1, ((nivel > 1 ? 0.8 : 0.62) * r) / (z * 0.28)), q = pontos(i, esp, z, X, Y); if (!q) continue;
      const some = solta(p, passo); x.globalAlpha = some ? 0.5 + 0.2 * Math.sin(em / 90) : 1;
      corpo(x, XS, YS, q, r, visual[i], { time: time(i), passo: i === giga ? 1 : Math.max(1, Math.round(esp / 2)), quebra, brilho: p.boost && !p.giga ? 0.35 : p.ef[2] > passo ? 0.75 : 0, sombra: nivel < 3 || i === eu });
      if (i === giga) { const g = Math.min(q, Math.ceil(16 / esp)); for (let s = Math.max(1, q - g); s < q; s++) { x.globalAlpha = 0.55 + 0.35 * Math.sin(em / 110 + s); x.drawImage(bola("#ffe27a"), XS[s] - r * 0.6, YS[s] - r * 0.6, r * 1.2, r * 1.2); } }
      x.globalAlpha = 1; cabecas.push([i, XS[0], YS[0], r, some]);
    }
    for (const [i, a, b, r, some] of cabecas) {
      const p = certo.p[i], q = adiante[i].q; x.globalAlpha = some ? 0.7 : 1;
      cabeca(x, a, b, r, pos[i].a, visual[i], { olha: (q.quer * TAU) / DIRS, time: time(i), em, tonta: p.tonta > passo || (i === eu && batendo >= 0), pisca: (em + i * 700) % 3300 < 120, boca: i === giga ? 0.6 + 0.4 * Math.sin(em / 160) : i === eu && em - ultNhac < 130 ? 1 : 0 }); x.globalAlpha = 1;
      if (p.ef[5] > passo) { x.fillStyle = "#9fe3ff88"; x.beginPath(); x.arc(a, b, r * 1.5, 0, TAU); x.fill(); }
      if (p.leva) desenharFruta(x, a, b - r * 2.5, r * 1.15, 1 - cfg.lados[i]);
    }
    for (const [i, p] of certo.p.entries()) if (p.fant) { const a = pos[i].x * z + X, b = pos[i].y * z + Y, r = grande * 0.42; x.fillStyle = `rgba(255,240,140,${0.3 + 0.15 * Math.sin(em / 150 + i)})`; x.beginPath(); x.arc(a, b, r * 2.6, 0, TAU); x.fill(); x.drawImage(bola(corI(i)), a - r, b - r, r * 2, r * 2); cabecas.push([i, a, b, r, false]); }
    for (let i = marcas.length - 1; i >= 0; i--) {
      const m = marcas[i], f = (em - m.em) / m.dura; if (f >= 1) { marcas.splice(i, 1); continue; } let a = m.x * z + X, b = m.y * z + Y;
      if (m.t === "boca") { a += (pos[eu].tx - a) * f; b += (pos[eu].ty - b) * f; const r = z * 0.2 * (1 - f * 0.5); x.drawImage(m.g, a - r, b - r, r * 2, r * 2); continue; }
      x.globalAlpha = 1 - f * f; if (m.t === "texto") carimbo(m.v, z * 1.1, a, b - f * z * 2); else if (m.t === "anel") { x.strokeStyle = m.cor; x.lineWidth = grande * 0.25; x.beginPath(); x.arc(a, b, grande * (1 + 3 * f), 0, TAU); x.stroke(); }
      else if (m.t === "chuva") { x.globalAlpha = 0.35 + 0.2 * Math.sin(em / 120); x.strokeStyle = "#fff"; x.lineWidth = grande * 0.2; x.beginPath(); x.arc(a, b, z * 4, 0, TAU); x.stroke(); }
      else { const g = bola(m.cor); for (let q = 0; q < 12; q++) { const c = (q * TAU) / 12, d = grande * (0.6 + 3.2 * f * (q % 3 ? 1 : 0.6)), r = grande * 0.4 * (1 - f); x.drawImage(g, a + Math.cos(c) * d - r, b + Math.sin(c) * d - r, r * 2, r * 2); } } x.globalAlpha = 1;
    }
    if (w.a.noite) escuro(z, X, Y, em);
    // nomes por cima de tudo, setas e dedo
    const lider = cfg.modo === 0 ? certo.p.reduce((m, p, i) => (!caiu(p) && (m < 0 || p.m > certo.p[m].m) ? i : m), -1) : -1;
    const etiquetas = [];
    for (const [i, a, b, r] of cabecas) {
      if (a < -40 || b < -40 || a > larg + 40 || b > alto + 40) continue; if (w.a.noite && jogo && i !== eu && Math.hypot(a - pos[eu].tx, b - pos[eu].ty) > z * 9) continue;
      if (i === lider) carimbo("👑", r * 1.6, a, b - r * 3.3, false);
      if (i === eu) { if (agora < 20) { const f = (em % 900) / 900; x.strokeStyle = "#fff"; x.lineWidth = r * 0.25; x.globalAlpha = 1 - f; x.beginPath(); x.arc(a, b, r * (1.6 + f * 2.4), 0, TAU); x.stroke(); x.globalAlpha = 1; carimbo("VOCÊ", z * 1.1, a, b + r * 3); } continue; }
      if (!jogo && !gente[i].id && i !== giga && k > 12) continue; const t = jogo ? Math.max(12, z * 0.62) : Math.max(13, curto / 34), baixo = b + r * 1.7 + t * 0.6, cima = b - r * 1.8 - t * 0.6, meia = gente[i].nome.length * t * 0.28, cx = jogo ? a : Math.max(meia, Math.min(larg - meia, a)); let y = baixo > alto - t * 0.6 ? cima : baixo;
      if (!jogo) { y = [y, cima, baixo + t, cima - t, baixo + 2 * t].find((q) => q > t * 0.6 && q < alto - t * 0.6 && !etiquetas.some((e) => Math.abs(e[0] - cx) < e[2] + meia && Math.abs(e[1] - q) < t)) ?? y; etiquetas.push([cx, y, meia]); } // na TV um nome não cobre o outro
      carimbo(gente[i].nome, t, cx, y);
    }
    if (jogo) { setas(z, X, Y, em); if (dedo) { const r = tela.getBoundingClientRect(); x.fillStyle = dedo.corre || segundo !== null ? "#ffc53140" : "#ffffff22"; x.beginPath(); x.arc(dedo.x - r.left, dedo.y - r.top, 46, 0, TAU); x.fill(); x.fillStyle = "#ffffff66"; x.beginPath(); x.arc(dedo.px - r.left, dedo.py - r.top, 17, 0, TAU); x.fill(); } }
    if (em - paineis > 250) { paineis = em; painel(); }
  }
  /** De noite: tudo escuro, menos em volta da minha cabeça. Na TV, só uma sombra leve. */
  function escuro(z, X, Y) {
    if (!jogo) { x.fillStyle = "#0a123059"; x.fillRect(0, 0, larg, alto); return; }
    const l = Math.ceil(larg / 4), a = Math.ceil(alto / 4); if (luz.width !== l || luz.height !== a) { luz.width = l; luz.height = a; } const c = luz.getContext("2d"); c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, l, a); c.fillStyle = "#070d24ee"; c.fillRect(0, 0, l, a); c.globalCompositeOperation = "destination-out";
    const furo = (px, py, r, f) => { const g = c.createRadialGradient(px / 4, py / 4, (r * f) / 4, px / 4, py / 4, r / 4); g.addColorStop(0, "#000"); g.addColorStop(1, "#0000"); c.fillStyle = g; c.beginPath(); c.arc(px / 4, py / 4, r / 4, 0, TAU); c.fill(); };
    furo(pos[eu].tx, pos[eu].ty, z * 9, 0.45); for (const [i, p] of certo.p.entries()) if (i !== eu && p.vivo) { c.globalAlpha = 0.35; furo(pos[i].x * z + X, pos[i].y * z + Y, z * 1.6, 0.1); } for (const it of certo.itens) { c.globalAlpha = 0.6; furo((it.x / U) * z + X, (it.y / U) * z + Y, z * 1.5, 0.1); } c.globalAlpha = 1;
    x.imageSmoothingEnabled = true; x.drawImage(luz, 0, 0, larg, alto);
  }
  /** Setinhas na beirada: o rabo da gigante, as cestas, a chuva de doces. */
  function setas(z, X, Y, em) {
    const alvos = []; if (cfg.modo === 4 && certo.p[giga].vivo) { const g = certo.p[giga], r = rabo(g); alvos.push([g.bx[r] / U, g.by[r] / U, "#ffe27a", "🍖"]); }
    if (cfg.modo === 2) { const l = cfg.lados[eu], q = certo.p[eu].leva ? l : 1 - l, ladrao = certo.frutas[l]; alvos.push([w.bases[q].x / U, w.bases[q].y / U, dados.times[q].cor, certo.p[eu].leva ? "🧺" : ["🍍", "🍓"][q]]); if (ladrao >= 0) alvos.push([pos[ladrao].x, pos[ladrao].y, "#ff5d8f", "❗"]); }
    const ch = marcas.find((m) => m.t === "chuva"); if (ch) alvos.push([ch.x, ch.y, "#fff", "🍬"]);
    for (const [wx, wy, cor, e] of alvos) { const a = wx * z + X, b = wy * z + Y, m = 46; if (a > m && b > m && a < larg - m && b < alto - m) continue; const cx = larg / 2, cy = alto / 2, dx = a - cx, dy = b - cy, f = Math.min((larg / 2 - m) / Math.abs(dx || 1), (alto / 2 - m - 30) / Math.abs(dy || 1)), px = cx + dx * f, py = cy + dy * f, g = Math.atan2(dy, dx), s = 1 + 0.08 * Math.sin(em / 160); x.save(); x.translate(px, py); x.rotate(g); x.scale(s, s); x.fillStyle = "#1a1030b0"; x.beginPath(); x.arc(0, 0, 20, 0, TAU); x.fill(); x.fillStyle = cor; x.beginPath(); x.moveTo(33, 0); x.lineTo(19, -11); x.lineTo(19, 11); x.fill(); x.restore(); carimbo(e, 20, px, py, false); }
  }
  let paineis = 0, somS = 0, ordemEra = "";
  /** O aparelho não dá conta de 45 quadros? Desenha com menos pontos. */
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 90) return; const m = quadros.sort((a, b) => a - b)[45]; quadros = []; if (m > 22 && nivel < NIVEIS.length - 1 && document.visibilityState === "visible") { nivel++; medir(); } }
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function painel() {
    if (!aviso.hidden && performance.now() > avisoAte) aviso.hidden = true;
    const falta = Math.ceil((-agora * PASSO) / 1000), fimEm = cfg.modo === 3 ? 0 : dados.dura, t = fimEm ? Math.max(0, Math.ceil(((fimEm - agora) * PASSO) / 1000)) : null, vivas = certo.p.filter((p) => p.vidas > 0 && !p.fant).length;
    if (falta > 0) { avisar(jogo ? `${falta}... ${w.a.emoji} ${w.a.nome}: ${w.a.regra}` : `${falta}`, 400, jogo ? "" : "contagem"); if (falta !== somS && falta <= 3) api.som("tique"); somS = falta; }
    else if (jogo && !ult && certo.passo < 200 && aviso.hidden) avisar("Arraste para virar. Segure parado para correr.", 400);
    poe(relogio, (falta > 0 ? "" : cfg.modo === 3 ? `⭕ ${vivas} na arena` : t === null ? (mata ? "" : cfg.modo === 0 || cfg.modo === 1 ? `até ${dados.meta}` : "sem tempo") : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`) + (mata && cfg.modo !== 3 && falta <= 0 ? `  👥 ${vivas}` : ""));
    if (saiu() && aviso.hidden) avisar("Você está fora. Voe e segure parado para soltar um docinho!", 400, "baixo"); relogio.classList.toggle("acabando", t !== null && t <= 10 && falta <= 0); if (t !== null && t <= 5 && t > 0 && t !== somS && falta <= 0) { api.som("tique"); somS = t; }
    poe(meta, cfg.modo === 4 ? `🐲 ${Math.ceil((certo.p[giga].m * 100) / certo.vidaG)}%  ❤️ ${Math.max(0, certo.cora)}` : cfg.modo === 2 ? `🧺 ${certo.pontos[0]} x ${certo.pontos[1]}` : !jogo ? `${w.a.emoji} ${w.a.nome}` : (cfg.modo === 3 || (mata && certo.p[eu].facil)) && !certo.p[eu].fant ? "❤️".repeat(Math.max(0, certo.p[eu].vidas)) : "");
    const lados = dados.times ? [0, 1] : [...gente.keys()].filter((i) => i !== giga), vale = (l) => (cfg.modo === 2 ? certo.pontos[l] : dados.times ? certo.p.reduce((s, p, i) => s + (cfg.lados[i] === l && !caiu(p) ? p.m : 0), 0) : caiu(certo.p[l]) ? 0 : cfg.modo === 3 && certo.p[l].vidas <= 0 ? 0 : certo.p[l].m), v = new Map(lados.map((l) => [l, vale(l)])), ordem = [...lados].sort((a, b) => v.get(b) - v.get(a) || a - b), mostra = jogo ? ordem.slice(0, 3) : ordem, chave = mostra.join() + visual.map((q) => q[0]).join();
    if (chave !== ordemEra) { ordemEra = chave; lideres.replaceChildren(...mostra.map((l, q) => h("li", { cor: dados.times ? dados.times[l].cor : corI(l), class: jogo && (dados.times ? l === cfg.lados[eu] : l === eu) ? "minha" : !jogo && ehEscura(dados.times ? dados.times[l].cor : corI(l)) ? "escura" : "" }, h("i", {}, q ? String(q + 1) : "👑"), dados.times || jogo ? null : carinha(gente[l].boneco), h("span", {}, dados.times ? dados.times[l].nome : gente[l].nome, !jogo && !dados.times && !gente[l].id ? " 🤖" : ""), h("b")))); }
    for (const [q, l] of mostra.entries()) poe(lideres.children[q].lastChild, mata && !v.get(l) ? "fora" : String(v.get(l)));
    if (!jogo) return; const p = certo.p[eu];
    poe(minha, caiu(p) ? "Fora" : dados.times || cfg.modo === 4 ? String(p.m) : `${ordem.indexOf(eu) + 1}º  ${p.m}`); raiz.style.setProperty("--cor", corI(eu)); minha.classList.toggle("escura", ehEscura(corI(eu)));
    poe(efeito, PODERES.map((_, i) => (p.ef[i] > certo.passo ? `${EMOJI[i]}${i === 2 ? "" : " " + Math.ceil(((p.ef[i] - certo.passo) * PASSO) / 1000)}` : "")).filter(Boolean).join("  "));
    poe(botaoFacil, p.facil ? "🐢" : "🏃"); botaoFacil.setAttribute("aria-label", p.facil ? "Está no Fácil. Mudar para o Normal" : "Está no Normal. Mudar para o Fácil"); corre.classList.toggle("vazio", p.vivo && p.m <= 10); acaba.hidden = !dados.chefe || falta > 0;
    const m = mini.getContext("2d"), e = 88 / (cfg.n * U / 2), ri = raioDaArena(cfg, agora) * e; m.clearRect(0, 0, 176, 176); m.fillStyle = "#1a1030b0"; m.beginPath(); m.arc(88, 88, 87, 0, TAU); m.fill(); m.fillStyle = w.a.chao + "90"; m.beginPath(); m.arc(88, 88, Math.max(2, ri - 3), 0, TAU); m.fill();
    if (cfg.modo === 2) for (const [i, b] of w.bases.entries()) { m.fillStyle = dados.times[i].cor; m.beginPath(); m.arc(b.x * e, b.y * e, 13, 0, TAU); m.fill(); }
    for (const [i, q] of certo.p.entries()) { if (!q.vivo) continue; if (w.a.noite && i !== eu) continue; m.strokeStyle = m.fillStyle = i === eu ? "#fff" : i === giga ? "#ff5d8f" : corI(i); m.lineWidth = i === giga ? 7 : 4; m.lineCap = "round"; m.beginPath(); for (let c = q.bx.length - 1; c >= q.ini; c -= 6) quebraMini(q, c) ? m.moveTo(q.bx[c] * e, q.by[c] * e) : m.lineTo(q.bx[c] * e, q.by[c] * e); m.stroke(); m.beginPath(); m.arc(q.x * e, q.y * e, i === eu ? 8 : 5, 0, TAU); m.fill(); }
  }
  const quebraMini = (q, c) => c === q.bx.length - 1 || Math.abs(q.bx[c] - q.bx[Math.min(q.bx.length - 1, c + 6)]) > 4 * U || Math.abs(q.by[c] - q.by[Math.min(q.bx.length - 1, c + 6)]) > 4 * U;

  addEventListener("bp-vivo", chegou); pedir(); arrumar(); medir(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora (testes e ferramentas): nada aqui muda o jogo.
  raiz.prova = () => ({ passo: certo?.passo, agora, eu, nivel, corrige, diferente, conferiu, vivo: certo?.p[eu]?.vivo, m: certo?.p[eu]?.m, caiu: certo?.p[eu]?.caiu, saiu: saiu(), comida: certo?.cx.length, cercou: certo?.p[eu]?.cercou, dir: adiante[eu]?.q.dir, quer: adiante[eu]?.q.quer, queres: adiante.map((a) => a.q.quer), corre: adiante[eu]?.q.boost, resumo: certo ? [certo.passo, resumo(certo)] : null, pos: pos.map((p) => [p.x, p.y]), tam: certo?.p.map((p) => p.m), n: cfg.n, batendo, pontos: certo?.p.reduce((s, p) => s + p.bx.length - p.ini, 0) });
  raiz.jogo = () => certo; // para o robô de teste enxergar o que a pessoa vê
  return {
    atualizar(d) { if (d.t0 !== dados.t0) { t0 = d.t0; agora = null; } dados = d; vestirTodos(d.visual.map((v, i) => [i, ...v])); },
    desmontar() { vivo = false; clearTimeout(depois); clearTimeout(dedo?.espera); for (const f of fora.splice(0)) f(); solta_(); removeEventListener("bp-vivo", chegou); vigia.disconnect(); carimbos.clear(); tela.width = tela.height = luz.width = 1; },
  };
}
