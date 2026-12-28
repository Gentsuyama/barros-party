// Labirinto Bum na tela: cada aparelho mostra o labirinto e joga; a TV, se houver, só assiste ao labirinto inteiro.
// Como no Cerca Tudo, cada aparelho roda o mesmo motor da sala. `certo` é o jogo até onde a sala confirmou; `visto` é a cópia adiantada até agora,
// com os meus comandos que ainda estão no caminho: o boneco obedece na hora. Quem cai, só a sala diz.
import { alcance, andar, AZARES, casa, clonar, daFoto, destino, esteira, fechada, FOGO, jato, M, naBorda, noJogo, PASSO, pedras, proximas, resumo, tirarFoto, trem, U } from "./bombas/motor.js?v=2917761bb5";
import { AVENTURA, FASES, MONSTROS } from "./bombas/fases.js?v=2917761bb5";
import { bloco, bomba, bonus, chao, figura, folha, massa, moita, monstro, PALETA, parede, seta, tom } from "./bombas/desenho.js?v=2917761bb5";
import { ajustes, controles, guardar } from "./bombas/controles.js?v=2917761bb5";
import { boneco as carinha, corDe, h } from "../comum/h.js?v=2917761bb5";

export const css = true;
const NIVEIS = [2, 1.5, 1, 0.75], LEGIVEL = 24, RITMO = 45; // nitidez que desce sozinha; menor casa legível no celular; menor espaço entre dois comandos, em ms
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };

export function montar(el, dados, api) {
  const eu = dados.eu, jogo = eu >= 0, gente = dados.gente, k = gente.length;
  const corP = (i) => (dados.times ? dados.times[dados.cfg.lados[i]].cor : corDe(gente[i].boneco));
  const tela = h("canvas", { class: "bum-tela", "aria-label": jogo ? "O labirinto. Arraste o dedo para andar." : "O labirinto" }), x = tela.getContext("2d", { alpha: false });
  const relogio = h("b", { class: "bum-relogio" }), placa = h("b", { class: "bum-placa" }), turma = h("ol", { class: "bum-turma" }), forcas = h("div", { class: "bum-forcas" }), aviso = h("div", { class: "bum-aviso", role: "status", hidden: true }), cartao = h("div", { class: "bum-cartao", hidden: true });
  const bBomba = h("button", { type: "button", class: "bum-bt bum-bomba", "aria-label": "Soltar bomba" }, h("span", {}, "💣")), bEsp = h("button", { type: "button", class: "bum-bt bum-especial", "aria-label": "Especial", hidden: true }, h("span", {}, "📡"));
  const lupa = h("button", { type: "button", class: "bum-pequeno bum-lupa", "aria-label": "Ver o labirinto todo", hidden: true, onclick: () => { inteiro = !inteiro; medir(); } }, "🔍"), opcoes = h("button", { type: "button", class: "bum-pequeno bum-opcoes", "aria-label": "Opções do jogo", onclick: () => { menu.hidden = !menu.hidden; pintarMenu(); } }, "⚙️"), menu = h("div", { class: "bum-menu", hidden: true });
  const raiz = h("div", { class: "bum " + (jogo ? "bum-jogo" : "bum-tv") });
  if (jogo) raiz.append(tela, h("div", { class: "bum-alto" }, relogio, placa), h("div", { class: "bum-info" }, turma, forcas), aviso, lupa, opcoes, bEsp, bBomba, cartao, menu);
  else raiz.append(h("div", { class: "bum-quadro" }, tela, cartao), h("aside", { class: "bum-lado" }, placa, relogio, turma, aviso));
  el.append(raiz);

  // ---------- o jogo: o confirmado e o adiantado ----------
  let certo = null, visto = null, chegando = new Map(), minhas = [], seq = null, pediu = 0, recebeu = 0, vistoAte = 0, tempoCerto = null, antes = new Map(), jaBum = new Set(), corrige = 0;
  let vivo = true, ultimoQuadro = 0, quadros = [], nivel = 0, escala = 1, larg = 1, alto = 1, inteiro = false, cam = null, vista = { x: 0, y: 0, l: 1, a: 1 }, z = 24, tamanhoDaPeca = 0, pecas = null, chaveB = "", painelEm = 0, somS = 0, avisoAte = 0, sacode = 0;
  const pos = new Map(), desvio = new Map(), marcas = [];
  const agoraP = () => (api.agora() - dados.t0) / PASSO, correndo = () => dados.fase === "corrida" || dados.fase === "contagem";
  const pedir = () => { if (performance.now() - pediu < 600) return; pediu = performance.now(); api.enviar("vivo"); };
  const anotar = (p, i, c) => { if (!chegando.has(p)) chegando.set(p, []); chegando.get(p).push([i, c]); if (i === eu) { const q = minhas.findIndex((m) => m.c === c); if (q >= 0) minhas.splice(0, q + 1); } };
  function zerar() { certo = visto = null; chegando = new Map(); minhas = []; seq = null; vistoAte = 0; tempoCerto = null; pediu = 0; pos.clear(); desvio.clear(); marcas.length = 0; cam = null; tamanhoDaPeca = 0; jaBum = new Set(); pedir(); }
  function chegou({ detail: m }) {
    recebeu = performance.now();
    if (m.f) { const era = certo; certo = daFoto(dados.cfg, m.f); chegando = new Map(); for (let i = 0; i < m.e.length; i += 3) anotar(m.e[i], m.e[i + 1], m.e[i + 2]); if (era && dados.fase === "rodada") certo.p.forEach((p, i) => { if (!p.vivo && era.p[i]?.vivo) aconteceu({ t: "caiu", i, por: p.quem, c: casa(certo, p) }); }); }
    else { if (!certo) return pedir(); if (seq !== null && m.s !== seq + 1) { certo = null; seq = null; return pedir(); } for (let i = 0; i < (m.e?.length ?? 0); i += 3) anotar(m.p + m.e[i], m.e[i + 1], m.e[i + 2]); }
    seq = m.s; while (certo.passo < m.p) { const p = certo.passo + 1; andar(certo, chegando.get(p) ?? []); chegando.delete(p); if (!m.f) for (const e of certo.ev) aconteceu(e); }
    if (m.h !== undefined && m.h !== resumo(certo)) { console.warn("bombas: o labirinto daqui ficou diferente do da sala; pedindo outro"); raiz.dataset.diferente = 1 + +(raiz.dataset.diferente ?? 0); certo = null; pediu = 0; return pedir(); }
    refazer();
  }
  const ent = (v) => [...v.p.map((q, i) => ["p" + i, q]), ...v.mo.map((q) => ["m" + q.id, q]), ...v.bo.map((q) => ["b" + q.q + "." + (q.voo ? "v" : "") + q.id, q])];
  /** Refaz o adiantado a partir do confirmado. O que mudou de lugar escorrega em vez de pular. */
  function refazer() {
    if (!certo) return; const era = new Map(pos); minhas = minhas.filter((m) => m.p > certo.passo - 20); visto = clonar(certo); antes = new Map();
    if (dados.fase === "corrida") ate(Math.floor(tempoCerto ?? agoraP()) + 1); ler();
    for (const [c, p] of pos) { const a = era.get(c); if (!a || c[0] === "b") continue; const ex = a.x - p.x, ey = a.y - p.y, d = Math.hypot(ex, ey); desvio.set(c, d > 2.2 ? { x: 0, y: 0 } : { x: ex, y: ey }); if (c === "p" + eu) corrige = Math.max(corrige, d); } ler();
  }
  function ate(passo) {
    passo = Math.min(passo, certo.passo + 24);
    while (visto.passo < passo) {
      const p = visto.passo + 1, cs = [...(chegando.get(p) ?? [])]; for (const m of minhas) if (Math.max(m.p, certo.passo + 1) === p) cs.push([eu, m.c]);
      if (p === passo) antes = new Map(ent(visto).map(([c, q]) => [c, { x: q.x, y: q.y, r: q.r }])); andar(visto, cs, jogo ? eu : 99); if (p > vistoAte) { vistoAte = p; for (const e of visto.ev) jaVi(e); }
    }
  }
  function ler() {
    if (!visto) return; const f = dados.fase === "corrida" ? Math.max(0, Math.min(1, (tempoCerto ?? agoraP()) - visto.passo + 1)) : 1; const vivos = new Set();
    for (const [c, q] of ent(visto)) { const a = antes.get(c) ?? q, d = desvio.get(c), salto = Math.abs(a.x - q.x) + Math.abs(a.y - q.y) > U * 1.5; vivos.add(c); const g = salto ? 1 : f; pos.set(c, { x: (a.x + (q.x - a.x) * g) / U + (d?.x ?? 0), y: (a.y + (q.y - a.y) * g) / U + (d?.y ?? 0), r: q.r }); }
    for (const c of pos.keys()) if (!vivos.has(c)) { pos.delete(c); desvio.delete(c); }
  }

  // ---------- o que acontece vira som, tremida e enfeite ----------
  const n = () => dados.cfg.n, centro = (c) => ({ x: (c % n()) + 0.5, y: ((c / n()) | 0) + 0.5 });
  const avisar = (t, ms = 1700, classe = "") => { aviso.textContent = t; aviso.className = "bum-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const nome = (i) => gente[i]?.nome ?? "", pular = (c, cor, q, forca = 1) => { const p = centro(c), menos = nivel > 1 ? 0.4 : 1; for (let i = 0; i < q * menos && marcas.length < 260; i++) { const g = Math.random() * 6.283, v = (0.6 + Math.random() * 2.2) * forca; marcas.push({ t: "ping", x: p.x, y: p.y, vx: Math.cos(g) * v, vy: Math.sin(g) * v - 1.2, cor: i % 3 ? cor : ["#fff", "#ffd23d", "#5ed3b8", "#ff6b5e"][i % 4], em: performance.now(), dura: 480 + Math.random() * 420, r: 0.06 + Math.random() * 0.08 }); } };
  const letreiro = (v, p, cor = "#fff") => marcas.push({ t: "texto", v, x: p.x, y: p.y - 0.6, cor, em: performance.now(), dura: 1000 });
  /** Do adiantado: o que não depende de ninguém confirmar. */
  function jaVi(e) {
    if (e.t === "bum") { const m = jogo && visto.p[eu] ? Math.hypot(visto.p[eu].x / U - centro(e.c).x, visto.p[eu].y / U - centro(e.c).y) : 5; api.som("tambor", Math.max(0.25, 0.95 - m * 0.07)); if (m < 4) { sacode = 1; } for (const c of e.cs) pular(c, e.q < 0 ? "#ffd23d" : corP(e.q), 3); }
    else if (e.t === "poe" && e.i === eu) { api.som("tique", 0.5); vibra(12); } else if (e.t === "cai" || e.t === "parede") pular(e.c, "#8792b5", 5, 0.6);
    else if (e.t === "pegou" && e.i === eu && e.b !== 9) { api.som("certo", 0.45); vibra(15); letreiro(figura(e.b), pos.get("p" + eu) ?? centro(0)); }
  }
  function aconteceu(e) {
    const aqui = (i) => ({ x: certo.p[i].x / U, y: certo.p[i].y / U });
    if (e.t === "caiu") {
      pular(e.c, corP(e.i), 26, 1.5); const bomba = e.por >= 0 && e.por !== e.i; const tes = dados.modo === "tesouro", av = dados.modo === "aventura";
      if (e.i === eu) { avisar(av ? "Você virou bolha! Um amigo pode soltar você." : tes ? "Opa! Metade das pedras caiu. Já já você volta." : certo.c.vidas > 1 && certo.p[eu].vidas ? `${bomba ? nome(e.por) + " pegou você!" : "Bum!"} ${certo.p[eu].vidas === 1 ? "Última vida." : `Restam ${certo.p[eu].vidas} vidas.`}` : bomba ? `${nome(e.por)} pegou você! ${certo.c.mata ? "Você está fora: jogue" : "Agora jogue"} da borda.` : certo.c.mata ? "Você está fora! Jogue confete da borda." : "Você saiu! Agora jogue confete da borda.", 2600, "ruim"); api.som("errado"); vibra([90, 50, 90]); }
      else { api.som("susto", 0.18); if (e.por === eu) { avisar(`Você pegou ${nome(e.i)}!`, 1600, "bom"); api.som("aplauso", 0.5); vibra([25, 30, 50]); } else if (!jogo) avisar(bomba ? `💥 ${nome(e.por)} pegou ${nome(e.i)}!` : `${nome(e.i)} saiu!`, 2400); }
    } else if (e.t === "volta") { if (e.i === eu) { avisar(e.troca ? "Acertou! Você voltou para o jogo!" : "Você voltou!", 1800, "bom"); api.som("dia", 0.7); cs?.repetir(); } else if (!jogo && e.troca) avisar(`🎈 ${nome(e.i)} voltou para o jogo!`, 2200); }
    else if (e.t === "subita") { avisar("As paredes fecham: agora quem sai não volta!", 2800, "ruim"); vibra([60, 40, 60]); }
    else if (e.t === "escudo") { if (e.i === eu) { avisar("🛡️ O escudo segurou!", 1300, "bom"); vibra(60); } letreiro("🛡️", aqui(e.i)); }
    else if (e.t === "pegou" && e.b === 9) { if (e.i === eu) { avisar("🎭 " + AZARES[e.az], 1900, "ruim"); api.som("errado", 0.6); vibra([40, 40, 40]); } letreiro("🎭", aqui(e.i)); }
    else if (e.t === "passou") { if (e.j === eu) avisar(`🎭 ${nome(e.i)} passou o azar para você!`, 1800, "ruim"); if (e.i === eu) avisar(`Você passou o azar para ${nome(e.j)}!`, 1500, "bom"); }
    else if (e.t === "aperto") { avisar("🧱 As paredes estão fechando! Vá para o meio.", 2600, "ruim"); api.som("susto", 0.5); }
    else if (e.t === "esquenta") { avisar("🎉 A festa esquentou: bombas mais fortes para todos!", 2400, "bom"); api.som("dia"); }
    else if (e.t === "roda") { avisar("🌀 Todos trocaram de lugar!", 1600); api.som("noite", 0.5); } else if (e.t === "estoura") { pular(e.c, "#7fd65b", 16, 1.2); api.som("certo", 0.6); } else if (e.t === "chefe") { sacode = 1; letreiro("💢", centro(e.c)); api.som("susto", 0.4); }
    else if (e.t === "nhac") letreiro("Nhac!", centro(e.c)); else if (e.t === "apaga") letreiro("💧", centro(e.c)); else if (e.t === "portal" && (e.i === eu || !jogo)) api.som("dia", 0.25);
  }

  // ---------- comandos ----------
  let ultimoCmd = -1, ultEm = 0, depois = 0;
  function manda(c) {
    if (!certo || !correndo()) return; const agora = performance.now();
    if (c < 25) { clearTimeout(depois); if (agora - ultEm < RITMO) { depois = setTimeout(() => manda(c), RITMO + 2 - (agora - ultEm)); return; } if (c === ultimoCmd && certo.p[eu].d === c % 5) return; ultimoCmd = c; ultEm = agora; } // no máximo uns 20 por segundo; o último sempre vai
    const p = Math.max(1, Math.floor(tempoCerto ?? agoraP()) + 1); minhas.push({ p, c }); api.enviar("cmd", [p, c]); refazer();
  }
  const cs = jogo ? controles(raiz, tela, manda, { bomba: bBomba, especial: bEsp }) : null;
  if (jogo) { document.documentElement.classList.add("bum-cheia"); raiz.classList.toggle("canhoto", ajustes.canhoto); raiz.classList.toggle("sem-toque", !(matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0)); }
  function pintarMenu() {
    const bt = (t, f, forte) => h("button", { type: "button", class: "bt" + (forte ? " forte" : ""), onclick: () => { menu.hidden = true; f(); } }, t), briga = dados.modo === "todos" || dados.modo === "duplas";
    menu.replaceChildren(h("b", {}, "Opções"), bt(ajustes.canhoto ? "✋ Botões na direita" : "✋ Botões na esquerda", () => { ajustes.canhoto = !ajustes.canhoto; guardar(); raiz.classList.toggle("canhoto", ajustes.canhoto); medir(); }),
      ...(dados.chefe ? [...(briga && dados.fase === "corrida" ? [bt("🧱 Fechar as paredes já", () => api.enviar("apertar"))] : []), bt("🏁 Acabar a partida", () => api.enviar("acabar"))] : []), bt("Voltar ao jogo", () => {}, true));
  }

  // ---------- tamanho, câmera e peças ----------
  const caras = gente.map((g, i) => { const c = folha(96), y = c.getContext("2d"), foto = new Image(); const faz = () => { y.clearRect(0, 0, 96, 96); y.save(); y.beginPath(); y.arc(48, 48, 46, 0, 7); y.fillStyle = "#fff"; y.fill(); y.beginPath(); y.arc(48, 48, 41, 0, 7); y.fillStyle = corDe(g.boneco); y.fill(); y.clip(); if (foto.complete && foto.naturalWidth) y.drawImage(foto, 6, 6, 84, 84); y.restore(); if (dados.times) { y.beginPath(); y.arc(48, 48, 43, 0, 7); y.lineWidth = 9; y.strokeStyle = corP(i); y.stroke(); } }; foto.onload = faz; foto.src = carinha(g.boneco).src; faz(); return c; });
  function medir() {
    const r = tela.getBoundingClientRect(); if (!r.width) return; larg = r.width; alto = r.height; escala = Math.min(devicePixelRatio || 1, NIVEIS[nivel]);
    const w = Math.round(larg * escala), a = Math.round(alto * escala); if (tela.width !== w || tela.height !== a) { tela.width = w; tela.height = a; }
    const N = n() + 1.5, pe = alto > larg * 1.05; let segue = false;
    if (!jogo) { vista = { x: 0, y: 0, l: larg, a: alto }; z = Math.min(larg, alto) / N; }
    else {
      const topo = pe ? 54 : 6, baixo = pe ? (raiz.classList.contains("sem-toque") ? 120 : 236) : 6; vista = { x: 0, y: topo, l: larg, a: Math.max(120, alto - topo - baixo) }; z = Math.min(larg, vista.a) / N; segue = z < LEGIVEL; lupa.hidden = !segue;
      if (segue && !inteiro) z = Math.min(30, Math.max(LEGIVEL + 2, Math.min(larg, vista.a) / 13));
    }
    if (jogo) { const base = pe ? vista.y + Math.min(vista.a, z * N) + 4 : 0; raiz.style.setProperty("--info", base + "px"); raiz.classList.toggle("em-pe", pe); if (pe && z * N < vista.a) vista.a = z * N; }
    else { const R = raiz.getBoundingClientRect(); raiz.classList.toggle("em-pe", R.width < R.height * 1.15); raiz.style.setProperty("--linha", Math.max(20, Math.min(54, (R.height - 250) / k)) + "px"); }
    cam = null; tamanhoDaPeca = 0;
  }
  const vigia = new ResizeObserver(medir); vigia.observe(raiz);
  function fazerPecas() {
    const t = Math.max(8, Math.round(z * escala)); if (t === tamanhoDaPeca) return; tamanhoDaPeca = t; const tema = visto.m.F.tema;
    pecas = { t, chao: chao(visto.m, t), blocos: folha(visto.m.n * t), bl: bloco(tema, t), duro: bloco(tema, t, true), parede: parede(t), moita: moita(t), bomba: new Map(), bonus: new Map(), mon: new Map(), P: PALETA[tema] }; chaveB = "";
  }
  const peca = (mapa, chave, faz) => { let c = mapa.get(chave); if (!c) mapa.set(chave, c = faz()); return c; };
  function pintarBlocos() { const v = visto, chave = v.b.join(""); if (chave === chaveB) return; chaveB = chave; const y = pecas.blocos.getContext("2d"), t = pecas.t; y.clearRect(0, 0, pecas.blocos.width, pecas.blocos.height); for (let c = 0; c < v.b.length; c++) if (v.b[c]) { const X = (c % v.m.n) * t, Y = ((c / v.m.n) | 0) * t; if (v.b[c] === 3) { y.fillStyle = "#15112b"; y.beginPath(); y.roundRect(X + t * 0.04, Y + t * 0.04, t * 0.92, t * 0.92, t * 0.2); y.fill(); } else y.drawImage(v.b[c] === 1 ? pecas.bl : v.b[c] === 4 ? pecas.duro : pecas.parede, X, Y); } }

  // ---------- desenho ----------
  const escrever = (v, a, b, t, cor = "#fff") => { x.font = `800 ${t}px Baloo, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.lineWidth = t * 0.26; x.strokeStyle = "#0b1330"; x.strokeText(v, a, b); x.fillStyle = cor; x.fillText(v, a, b); };
  let escuro = null;
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - ultimoQuadro); ultimoQuadro = em; cs?.ler();
    const alvo = agoraP(); if (tempoCerto === null || Math.abs(alvo - tempoCerto) > 12) tempoCerto = alvo; else { tempoCerto += dt / PASSO; tempoCerto += (alvo - tempoCerto) * Math.min(1, dt / 400); }
    if (dados.fase === "corrida" && em - recebeu > 1500 || !certo) pedir();
    if (!visto || !certo || larg < 2) { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "#141d3a"; x.fillRect(0, 0, tela.width, tela.height); return; }
    if (dados.fase === "corrida") ate(Math.floor(tempoCerto) + 1); for (const d of desvio.values()) { const f = Math.exp(-dt / 80); d.x *= f; d.y *= f; } ler(); nitidez(dt); fazerPecas(); pintarBlocos();
    const v = visto, m = v.m, N = m.n, passo = v.passo, t = pecas.t, zz = t / escala; z = zz;
    // câmera
    const eq = jogo ? pos.get("p" + eu) : null, meu = jogo ? certo.p[eu] : null; let onde = eq; if (meu && !meu.vivo && meu.r !== undefined && dados.modo !== "aventura" && dados.modo !== "tesouro") { const [a, b] = naBorda(N, v.p[eu].r); onde = { x: a, y: b }; }
    const total = N * z, prende = (c, tam) => (total + z * 1.3 <= tam + 1 ? N / 2 : Math.max(tam / 2 / z - 0.65, Math.min(N - tam / 2 / z + 0.65, c))), quer = { x: prende(onde?.x ?? N / 2, vista.l), y: prende(onde?.y ?? N / 2, vista.a) };
    if (!cam) cam = quer; else { const f = Math.min(1, dt / 110); cam.x += (quer.x - cam.x) * f; cam.y += (quer.y - cam.y) * f; }
    sacode = Math.max(0, sacode - dt / 220); const tr = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : sacode * z * 0.06, X = Math.round((vista.x + vista.l / 2 - cam.x * z + Math.sin(em / 17) * tr) * escala) / escala, Y = Math.round((vista.y + vista.a / 2 - cam.y * z + Math.cos(em / 13) * tr) * escala) / escala;
    const P = pecas.P, px = (c) => (c % N) * z + X, py = (c) => ((c / N) | 0) * z + Y, dentro = (a, b) => a > -z * 2 && b > -z * 2 && a < larg + z * 2 && b < alto + z * 2;
    x.setTransform(escala, 0, 0, escala, 0, 0); x.fillStyle = P.fundo; x.fillRect(0, 0, larg, alto);
    x.fillStyle = tom(P.fundo, 0.25); x.beginPath(); x.roundRect(X - z * 0.5, Y - z * 0.5, total + z, total + z, z * 0.5); x.fill(); x.fillStyle = "#0003"; x.fillRect(X - z * 0.08, Y - z * 0.08, total + z * 0.16, total + z * 0.16);
    x.imageSmoothingEnabled = false; x.drawImage(pecas.chao, X, Y, total, total); x.imageSmoothingEnabled = true;
    // o chão que mexe
    if (m.tem.size > 2) for (let c = 0; c < N * N; c++) {
      const l = m.chao[c]; if (l === "." || l === "#" || l === "_") continue; const a = px(c), b = py(c); if (!dentro(a, b)) continue; const e = esteira(v, c);
      if (e) { x.save(); x.beginPath(); x.rect(a, b, z, z); x.clip(); x.translate(a, b); const f = ((em / 420) % 1) - 0.5; x.translate([0, 0, 1, 0, -1][e] * f * z, [0, -1, 0, 1, 0][e] * f * z); x.globalAlpha = 0.85; seta(x, z, e, "#ffd98a"); x.restore(); }
      else if (l === "J") { const j = jato(m, c, passo); if (j) { x.globalAlpha = j === 2 ? 1 : 0.35 + 0.3 * Math.sin(em / 60); x.fillStyle = j === 2 ? "#ff7b3d" : "#ffd23d"; x.beginPath(); x.arc(a + z / 2, b + z / 2, z * (j === 2 ? 0.48 : 0.4), 0, 7); x.fill(); if (j === 2) { x.fillStyle = "#fff2b0"; x.beginPath(); x.arc(a + z / 2, b + z / 2, z * 0.26, 0, 7); x.fill(); } x.globalAlpha = 1; } }
      else if (l === "w") { const q = passo % 300, f = q >= 200 ? 1 : q >= 170 ? 0.3 + 0.12 * Math.sin(em / 90) : 0; if (f) { x.globalAlpha = f * 0.72; x.fillStyle = "#37b6e6"; x.fillRect(a, b, z + 0.5, z + 0.5); x.globalAlpha = f; x.strokeStyle = "#d6f5ff"; x.lineWidth = z * 0.06; x.beginPath(); const o = Math.sin(em / 300 + c) * z * 0.06; x.moveTo(a + z * 0.15, b + z * 0.5 + o); x.quadraticCurveTo(a + z * 0.5, b + z * 0.3 + o, a + z * 0.85, b + z * 0.5 + o); x.stroke(); x.globalAlpha = 1; } }
      else if (l === "D" || l === "E") { const f = fechada(l, passo), muda = passo % 120 > 100, cor = l === "D" ? "#4a8cff" : "#ff5a5f"; if (f) { x.save(); x.translate(a, b); massa(x, (q) => q.roundRect(z * 0.05, z * 0.05, z * 0.9, z * 0.82, z * 0.12), cor, z, false); x.restore(); if (muda) { x.fillStyle = "#fff6"; x.fillRect(a + z * 0.2, b + z * 0.4, z * 0.6, z * 0.14); } } else { x.strokeStyle = cor; x.globalAlpha = muda ? 0.5 + 0.5 * Math.sin(em / 50) : 0.55; x.lineWidth = z * 0.1; x.strokeRect(a + z * 0.12, b + z * 0.12, z * 0.76, z * 0.76); x.globalAlpha = 1; } }
      else if (l === "c" && !v.b[c]) { x.fillStyle = "#bfe9ff55"; x.fillRect(a + 1, b + 1, z - 2, z - 2); x.strokeStyle = "#ffffff88"; x.lineWidth = Math.max(1, z * 0.04); x.strokeRect(a + z * 0.08, b + z * 0.08, z * 0.84, z * 0.84); if (v.g[c]) { x.strokeStyle = v.g[c] > 1 ? "#ff5a5f" : "#1d2b4f"; x.lineWidth = z * 0.07; x.beginPath(); x.moveTo(a + z * 0.2, b + z * 0.25); x.lineTo(a + z * 0.5, b + z * 0.5); x.lineTo(a + z * 0.35, b + z * 0.8); if (v.g[c] > 1) { x.moveTo(a + z * 0.5, b + z * 0.5); x.lineTo(a + z * 0.82, b + z * 0.35); x.moveTo(a + z * 0.5, b + z * 0.5); x.lineTo(a + z * 0.75, b + z * 0.82); } x.stroke(); } }
      else if (l === "P") { x.save(); x.translate(a + z / 2, b + z / 2); x.rotate(em / 500); x.strokeStyle = "#fff"; x.lineWidth = z * 0.07; x.beginPath(); x.arc(0, 0, z * 0.3, 0, 2); x.stroke(); x.beginPath(); x.arc(0, 0, z * 0.3, 3.14, 5.14); x.stroke(); x.restore(); }
      else if (l === "T" && c % N === 0) { const tt = trem(m, m.trilhos.indexOf((c / N) | 0), passo); if (tt.avisa && (em / 160 | 0) % 2) { x.fillStyle = "#ff3b3b55"; x.fillRect(X, b, total, z); } }
    }
    x.drawImage(pecas.blocos, X, Y, total, total);
    // sombra do que vai cair: paredes, neve e meteoros
    const cai = [...proximas(v, 10), ...v.qu]; for (const [c, q] of cai) if (q - passo < 30) { const f = 1 - (q - passo) / 30; x.fillStyle = `rgba(20,10,40,${0.2 + 0.45 * f})`; const r = z * (0.25 + 0.25 * f); x.beginPath(); x.roundRect(px(c) + z / 2 - r, py(c) + z / 2 - r, r * 2, r * 2, z * 0.12); x.fill(); }
    // ajuda: por onde o estouro vai passar
    if (jogo && dados.facil[eu] && !v.fim) { x.fillStyle = `rgba(255,70,70,${0.24 + 0.1 * Math.sin(em / 130)})`; const ja = new Set(); for (const b of v.bo) if (!b.voo) for (const c of alcance(v, destino(v, b), b.a)) if (!ja.has(c)) { ja.add(c); x.fillRect(px(c) + 1, py(c) + 1, z - 2, z - 2); } }
    for (let c = 0; c < N * N; c++) if (v.it[c] && !v.b[c]) { const a = px(c), b = py(c); if (dentro(a, b)) x.drawImage(peca(pecas.bonus, v.it[c], () => bonus(v.it[c], t)), a, b + Math.sin(em / 260 + c) * z * 0.04, z, z); }
    // fogo de massinha, tinta ou confete: a mesma área para todos, a cor de quem soltou
    for (let c = 0; c < N * N; c++) if (v.fa[c] > passo) {
      const a = px(c) + z / 2, b = py(c) + z / 2; if (!dentro(a, b)) continue; const f = Math.max(0, Math.min(1, (v.fa[c] - (dados.fase === "corrida" ? tempoCerto : passo)) / FOGO)), r = z * 0.5 * Math.min(1, 0.55 + (1 - f) * 3) * (f < 0.3 ? 0.5 + f * 1.66 : 1); let q = -1; for (let i = 0; i < k; i++) if (v.fq[c] & (1 << i)) { q = i; break; }
      const cor = q < 0 ? "#ffb02e" : corP(q), tipo = q < 0 ? 0 : q % 3; x.fillStyle = tom(cor, -0.15); x.beginPath(); x.roundRect(a - r * 1.04, b - r * 1.04, r * 2.08, r * 2.08, r * 0.45); x.fill(); x.fillStyle = tom(cor, 0.35); x.beginPath(); x.roundRect(a - r * 0.78, b - r * 0.78, r * 1.56, r * 1.56, r * 0.6); x.fill();
      if (tipo === 2) for (let i = 0; i < 5; i++) { x.fillStyle = ["#fff", "#ff6b5e", "#5ed3b8", "#ffd23d", "#a87bff"][i]; x.fillRect(a + Math.sin(i * 2.4 + c) * r * 0.6, b + Math.cos(i * 1.9 + c) * r * 0.6, z * 0.15, z * 0.1); } else { x.fillStyle = "#fff"; x.beginPath(); x.arc(a, b, r * (tipo ? 0.3 : 0.42), 0, 7); x.fill(); if (tipo) for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(a + Math.sin(i * 1.7 + c) * r * 0.62, b + Math.cos(i * 1.7 + c) * r * 0.62, r * 0.13, 0, 7); x.fill(); } }
    }
    for (const [i, y] of m.trilhos.entries()) { const tt = trem(m, i, passo); if (!tt.corre) continue; const f = dados.fase === "corrida" ? tempoCerto - passo : 0, cab = tt.cabeca + f * 0.62; for (let q = 0; q < 4; q++) { const s = cab - q, a = (tt.lado ? N - s : s - 1) * z + X, b = y * z + Y; if (s < 0.2 || s > N + 0.8) continue; x.save(); x.translate(a, b); massa(x, (w) => w.roundRect(z * 0.03, z * 0.1, z * 0.94, z * 0.72, z * (q ? 0.12 : 0.28)), q ? ["#ffc83d", "#5ed3b8", "#ff8fab"][q - 1] : "#e2574c", z, false); x.fillStyle = "#1d2b4f"; for (const w of [0.27, 0.73]) { x.beginPath(); x.arc(z * w, z * 0.84, z * 0.11, 0, 7); x.fill(); } x.restore(); } }
    // bombas, bonecos e monstrinhos, de cima para baixo
    const fila = []; for (const [c, q] of ent(v)) { const p = pos.get(c); if (c[0] === "p" && !q.vivo && dados.modo !== "aventura") continue; fila.push([p.y + (c[0] === "b" ? -0.2 : 0), c, q, p]); } fila.sort((a, b) => a[0] - b[0]);
    const escuridao = !!m.F.escuro;
    for (const [, c, q, p] of fila) {
      const a = p.x * z + X, b = p.y * z + Y; if (!dentro(a, b) && !q.voo) continue;
      if (c[0] === "b") { let alt = 0; if (q.voo) { const f = Math.max(0, Math.min(1, ((tempoCerto - q.voo[4]) / (q.voo[5] - q.voo[4])))); alt = q.voo[1] < 0 ? 0 : Math.sin(f * 3.14) * 1.4 * z; const X2 = q.voo[2] / U * z + X, Y2 = q.voo[3] / U * z + Y; x.fillStyle = "#1b0f3066"; x.beginPath(); x.arc(X2, Y2, z * (0.2 + 0.3 * f), 0, 7); x.fill(); if (q.q < 0 && q.a) { x.strokeStyle = "#ff5a5f"; x.lineWidth = z * 0.07; x.beginPath(); x.arc(X2, Y2, z * 0.44, 0, 7); x.stroke(); } }
        else { x.fillStyle = "#0004"; x.beginPath(); x.ellipse(a, b + z * 0.32, z * 0.36, z * 0.14, 0, 0, 7); x.fill(); }
        const falta = Math.max(0, (q.ate - tempoCerto) / 50), g = (q.ctrl ? 1 : 1 + 0.09 * Math.sin(em / (40 + falta * 90))) * (falta < 0.24 && !q.ctrl ? 1.16 : 1), w = z * 1.2 * g, H = z * 1.3 * g, tipo = q.q < 0 ? 1 : q.q % 3, cor = q.q < 0 ? "#ffb02e" : corP(q.q); x.drawImage(peca(pecas.bomba, cor + tipo + q.ctrl, () => bomba(cor, tipo, t, q.ctrl)), a - w / 2, b - H * 0.6 - alt, w, H);
        if (!q.voo && !q.ctrl) { x.fillStyle = (em / 70 | 0) % 2 ? "#ffd23d" : "#fff"; x.beginPath(); x.arc(a + z * 0.02, b - z * 0.5 * g, z * 0.1, 0, 7); x.fill(); } continue; }
      if (c[0] === "m") { const g = q.t >= 10 ? 3.3 : 1.1, w = z * g, s = 1 + 0.06 * Math.sin(em / 130 + q.id); if (q.prot > passo && (em / 80 | 0) % 2) x.globalAlpha = 0.5; x.fillStyle = "#0003"; x.beginPath(); x.ellipse(a, b + w * 0.36, w * 0.34, w * 0.1, 0, 0, 7); x.fill(); x.drawImage(peca(pecas.mon, q.t, () => monstro(q.t, t)), a - (w * s) / 2, b - w / s * 0.56, w * s, w / s); x.globalAlpha = 1; if (q.t >= 10) { const cheio = 4 + Math.min(6, k) + (q.t - 10), L = z * 2.6; x.fillStyle = "#0b1330"; x.fillRect(a - L / 2, b - z * 1.95, L, z * 0.28); x.fillStyle = "#ff5a5f"; x.fillRect(a - L / 2 + 2, b - z * 1.95 + 2, (L - 4) * (q.hp / cheio), z * 0.28 - 4); } continue; }
      const i = +c.slice(1), l = m.chao[casa(v, q)], certoP = certo.p[i]; if (l === "M" && jogo && i !== eu && dados.cfg.lados[i] !== dados.cfg.lados[eu] && meu?.vivo && dados.fase === "corrida") continue; // escondido na moita
      if (!certoP.vivo && dados.modo === "aventura") { x.fillStyle = "#bfe9ff88"; x.beginPath(); x.arc(a, b, z * 0.6, 0, 7); x.fill(); x.drawImage(caras[i], a - z * 0.36, b - z * 0.36, z * 0.72, z * 0.72); x.strokeStyle = "#fff"; x.lineWidth = z * 0.06; x.beginPath(); x.arc(a, b, z * (0.58 + 0.04 * Math.sin(em / 200)), 0, 7); x.stroke(); continue; }
      let alt = 0; if (q.voo) alt = Math.sin(Math.max(0, Math.min(1, (tempoCerto - q.voo[4]) / (q.voo[5] - q.voo[4]))) * 3.14) * z * 1.3; const anda = q.d && !q.voo, s = anda ? Math.sin(em / 62 + i) : 0, cor = corP(i), Y0 = b - alt;
      x.globalAlpha = q.prot > passo && dados.fase === "corrida" ? 0.6 + 0.35 * Math.sin(em / 60) : 1; x.fillStyle = "#0004"; x.beginPath(); x.ellipse(a, b + z * 0.36, z * 0.34, z * 0.13, 0, 0, 7); x.fill();
      x.fillStyle = tom(cor, -0.35); for (const w of [-1, 1]) { x.beginPath(); x.ellipse(a + w * z * 0.17, Y0 + z * 0.34 + w * s * z * 0.07, z * 0.13, z * 0.1, 0, 0, 7); x.fill(); } x.beginPath(); x.ellipse(a, Y0 + z * 0.16, z * 0.32, z * 0.27, 0, 0, 7); x.fill(); x.fillStyle = cor; x.beginPath(); x.ellipse(a, Y0 + z * 0.13, z * 0.3, z * 0.25, 0, 0, 7); x.fill();
      const R = z * 0.47; x.drawImage(caras[i], a - R + [0, 0, 1, 0, -1][q.olha] * z * 0.05, Y0 - z * 0.24 - R + Math.abs(s) * z * -0.05, R * 2, R * 2); x.globalAlpha = 1;
      if (i === eu) { x.strokeStyle = "#fff"; x.lineWidth = Math.max(1.5, z * 0.07); x.beginPath(); x.ellipse(a, b + z * 0.36, z * 0.42, z * 0.17, 0, 0, 7); x.stroke(); }
      if (q.escudo) { x.strokeStyle = "#8fe3ff"; x.lineWidth = z * 0.09; x.beginPath(); x.arc(a, Y0 - z * 0.08, z * 0.62, 0, 7); x.stroke(); } if (q.azar) { x.font = `${z * 0.5}px sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(["", "🙃", "💣", "🐢", "🚀", "🎈"][q.azar] ?? "🎭", a + z * 0.45, Y0 - z * 0.7); }
      if (dados.modo === "tesouro" && q.gemas) escrever("💎" + q.gemas, a, Y0 - z * 0.92, Math.max(10, z * 0.42)); else if (!jogo && gente[i].id || z > 38 && i !== eu) escrever(nome(i), a, b + z * 0.68, Math.max(11, z * 0.34));
      if (l === "M") x.drawImage(pecas.moita, a - z * 0.6, b - z * 0.35, z * 1.2, z * 1.2);
    }
    if (m.tem.has("M")) for (let c = 0; c < N * N; c++) if (m.chao[c] === "M" && !v.b[c]) x.drawImage(pecas.moita, px(c) - z * 0.1, py(c) - z * 0.14, z * 1.2, z * 1.2);
    // quem já saiu passeia na borda, de carrinho
    if (dados.modo === "todos" || dados.modo === "duplas") for (let i = 0; i < k; i++) if (!certo.p[i].vivo) { const [a, b] = naBorda(N, v.p[i].r), R = z * 0.36, A = Math.max(z * 0.5, Math.min(larg - z * 0.5, a * z + X)), B = Math.max(vista.y + z * 0.5, Math.min(vista.y + vista.a - z * 0.4, b * z + Y)); x.fillStyle = corP(i); x.beginPath(); x.roundRect(A - z * 0.45, B - z * 0.02, z * 0.9, z * 0.38, z * 0.14); x.fill(); x.drawImage(caras[i], A - R, B - R * 1.3, R * 2, R * 2); if (i === eu) { x.strokeStyle = "#fff"; x.lineWidth = z * 0.08; x.beginPath(); x.arc(A, B, z * 0.58, 0, 7); x.stroke(); } if (v.p[i].espera <= passo) { x.fillStyle = "#ffd23d"; x.beginPath(); x.arc(A + z * 0.36, B - z * 0.3, z * 0.12, 0, 7); x.fill(); } }
    for (let i = marcas.length - 1; i >= 0; i--) { const q = marcas[i], f = (em - q.em) / q.dura; if (f >= 1) { marcas.splice(i, 1); continue; } if (q.t === "texto") { x.globalAlpha = 1 - f * f; escrever(q.v, q.x * z + X, (q.y - f) * z + Y, Math.max(14, z * 0.6), q.cor); } else { const s = (f * q.dura) / 1000, a = (q.x + q.vx * s) * z + X, b = (q.y + q.vy * s + 3 * s * s) * z + Y, r = q.r * z * 2 * (1 - f * 0.6); x.fillStyle = q.cor; x.fillRect(a - r / 2, b - r / 2, r, r * 0.7); } x.globalAlpha = 1; }
    // escuridão: um véu com furos de luz em mim, nas bombas e no fogo. Quem assiste enxerga quase tudo
    if (escuridao && dados.fase !== "contagem") {
      const forte = jogo && meu.vivo ? 0.95 : 0.4, w = Math.ceil(larg / 3), a = Math.ceil(alto / 3); if (!escuro || escuro.width !== w || escuro.height !== a) escuro = folha(w, a); const y = escuro.getContext("2d"); y.globalCompositeOperation = "source-over"; y.clearRect(0, 0, w, a); y.fillStyle = `rgba(6,8,30,${forte})`; y.fillRect((X - z / 2) / 3, (Y - z / 2) / 3, (total + z) / 3, (total + z) / 3); y.globalCompositeOperation = "destination-out";
      const luz = (q, b, r) => { const g = y.createRadialGradient(q / 3, b / 3, 0, q / 3, b / 3, r / 3); g.addColorStop(0, "#000"); g.addColorStop(0.55, "#000d"); g.addColorStop(1, "#0000"); y.fillStyle = g; y.fillRect((q - r) / 3, (b - r) / 3, (r * 2) / 3, (r * 2) / 3); };
      for (let i = 0; i < k; i++) if (certo.p[i].vivo && (i === eu || !jogo || dados.cfg.lados[i] === dados.cfg.lados[eu])) { const p = pos.get("p" + i); luz(p.x * z + X, p.y * z + Y, z * 3.4); } for (const b of v.bo) luz((b.x / U) * z + X, (b.y / U) * z + Y, z * 1.6); for (let c = 0; c < N * N; c++) if (v.fa[c] > passo) luz(px(c) + z / 2, py(c) + z / 2, z * 1.5);
      x.drawImage(escuro, 0, 0, larg, alto);
    }
    if (jogo && alto > larg && total + z > vista.a + 1) { x.fillStyle = P.fundo; x.fillRect(0, 0, larg, vista.y - 4); x.fillRect(0, vista.y + vista.a, larg, alto); } // o labirinto grande rola numa janela: não passa por baixo dos rostos
    if (jogo && meu.vivo && eq && (dados.fase === "contagem" || passo < 24)) { const f = (em % 900) / 900, a = eq.x * z + X, b = eq.y * z + Y; x.lineWidth = z * 0.12; x.strokeStyle = "#fff"; x.globalAlpha = 1 - f; x.beginPath(); x.arc(a, b, z * (0.6 + f * 1.2), 0, 7); x.stroke(); x.globalAlpha = 1; escrever("VOCÊ", Math.max(28, Math.min(larg - 28, a)), b + z * (eq.y > N / 2 ? -1.25 : 1.15), Math.max(15, z * 0.62)); }
    const d = cs?.dedo; if (d) { const r = tela.getBoundingClientRect(); x.fillStyle = "#ffffff26"; x.beginPath(); x.arc(d.x - r.left, d.y - r.top, 44, 0, 7); x.fill(); x.fillStyle = "#ffffff70"; const g = cs.atual % 5; x.beginPath(); x.arc(d.x - r.left + [0, 0, 1, 0, -1][g] * 24, d.y - r.top + [0, -1, 0, 1, 0][g] * 24, 19, 0, 7); x.fill(); }
    if (em - painelEm > 180) { painelEm = em; painel(); }
  }
  /** O aparelho não dá conta? Desenha com menos pontos. */
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 80) return; const m = quadros.sort((a, b) => a - b)[40]; quadros = []; if (m > 23 && nivel < NIVEIS.length - 1 && document.visibilityState === "visible") { nivel++; medir(); } }

  // ---------- placas em volta ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; }; let turmaEra = "", forcaEra = "", cartaoEra = "";
  function painel() {
    if (!aviso.hidden && performance.now() > avisoAte) aviso.hidden = true; const v = certo, c = dados.cfg, falta = Math.ceil((-agoraP() * PASSO) / 1000), av = dados.modo === "aventura", tes = dados.modo === "tesouro";
    if (dados.fase === "contagem" && falta > 0 && falta !== somS && falta <= 3) { api.som("tique"); somS = falta; }
    const t = c.limite ? Math.max(0, Math.ceil(((c.limite - Math.max(0, tempoCerto)) * PASSO) / 1000)) : null;
    poe(relogio, dados.fase === "contagem" ? (falta > 0 ? `⏱️ ${Math.min(falta, 9)}` : "Já!") : v.aperto ? "🧱 Fechando!" : t === null ? "∞ sem tempo" : `⏱️ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`); relogio.classList.toggle("acabando", !!v.aperto || (t !== null && t <= 10));
    const F = FASES[c.f]; poe(placa, av ? `❤️ ${v.cor}  👾 ${v.mo.length}` : tes ? `💎 meta ${c.meta}` : c.vidas > 1 ? (jogo ? (v.p[eu].vidas ? "❤️".repeat(v.p[eu].vidas) : v.p[eu].vivo ? "🎈" : "🎊") : `${v.p.filter((p) => noJogo(v, p)).length} no jogo`) : c.mata ? `${jogo ? (v.p[eu].vivo ? "❤️ " : "🎊 ") : ""}👥 ${v.p.filter((p) => p.vivo).length}` : `${Math.min(dados.rodada + (dados.fase === "rodada" ? 0 : 1), 99)} de ${dados.total}`);
    const pts = tes ? pedras(v) : dados.estrelas, chave = JSON.stringify([v.p.map((p) => [p.vivo, p.vidas]), pts, dados.facil]);
    if (chave !== turmaEra) { turmaEra = chave; const ls = [...gente.keys()].sort((a, b) => (dados.times ? c.lados[a] - c.lados[b] : 0)); turma.replaceChildren(...ls.map((i) => h("li", { cor: corP(i), class: (noJogo(v, v.p[i]) ? "" : "fora ") + (i === eu ? "eu" : "") }, carinha(gente[i].boneco), jogo ? null : h("span", {}, nome(i), gente[i].id ? "" : " 🤖"), h("b", {}, av ? (v.p[i].vivo ? "" : "🫧") : tes ? String(pts[c.lados[i]]) : c.vidas > 1 ? (v.p[i].vidas ? (jogo ? "❤️" + v.p[i].vidas : "❤️".repeat(v.p[i].vidas)) : v.p[i].vivo ? "🎈" : "") : c.mata ? (v.p[i].vivo ? "❤️" : "") : jogo && !dados.times && pts[c.lados[i]] > 2 ? "⭐" + pts[c.lados[i]] : "⭐".repeat(pts[c.lados[i]] ?? 0)), dados.facil[i] ? h("i", {}, "🐣") : null))); }
    if (jogo) {
      const p = v.p[eu], f = p.vivo ? `💣${p.bombas} 💥${p.alc} 👟${p.vel}${p.chute ? " 🦶" : ""}${p.luva ? " 🧤" : ""}${p.passa ? " 👻" : ""}${p.ctrl ? " 📡" : ""}${p.escudo ? " 🛡️" : ""}` : av || tes || noJogo(v, p) ? "Já já você volta" : c.volta && !p.voltou ? "Acerte alguém para voltar!" : "O confete deixa tonto e quebra blocos"; if (f !== forcaEra) { forcaEra = f; forcas.textContent = f; }
      bEsp.hidden = !(p.vivo && (p.ctrl || p.luva)); poe(bEsp.firstChild, p.ctrl && !(p.luva && visto.bo.some((b) => !b.voo && Math.abs(b.x - p.x) + Math.abs(b.y - p.y) < U * 1.3)) ? "📡" : "🧤"); poe(bBomba.firstChild, p.vivo ? "💣" : "🎊"); const usadas = v.bo.filter((b) => b.q === eu).length; bBomba.classList.toggle("vazia", p.vivo ? usadas >= p.bombas : p.espera > v.passo);
      bBomba.hidden = !p.vivo && (av || tes); if (dados.fase === "corrida" && p.vivo && !v.aperto && v.passo > 60 && v.passo < 160 && !p.and && !minhas.length && aviso.hidden && p.x % U === M && p.blocos === 0 && !v.bo.some((b) => b.q === eu)) avisar(raiz.classList.contains("sem-toque") ? "Setas para andar, espaço para a bomba" : "Arraste o dedo para andar", 700);
    }
    // o cartão de antes e de depois da rodada
    const qual = dados.fase === "contagem" ? JSON.stringify(["c", dados.rodada, c.semente, dados.facil[eu]]) : dados.fase === "rodada" ? JSON.stringify(["r", dados.rodada, dados.ult, dados.chefe]) : ""; if (qual && dados.fase === "rodada") aviso.hidden = true; if (qual === cartaoEra) return; cartaoEra = qual; cartao.hidden = !qual; if (!qual) return;
    const mostra = (...l) => cartao.replaceChildren(...l.filter(Boolean)); if (dados.fase === "contagem") mostra(h("small", {}, av ? `Aventura, fase ${c.av + 1} de ${AVENTURA.length}` : tes ? "Caça ao tesouro" : c.vidas > 1 ? "Três vidas para cada um" : c.mata ? "Uma vida só: caiu, saiu" : `Partida ${dados.rodada + 1} de ${dados.total}`), h("strong", {}, c.chefe ? "Chefão: " + MONSTROS[AVENTURA[c.av].m[0]] : F.nome), h("p", {}, c.chefe ? "Acerte o chefão várias vezes. Olhe a barra dele." : F.dica), av || !jogo ? null : h("p", { class: "fraco" }, tes ? `Junte ${c.meta} pedras primeiro.` : dados.times ? `Você é do ${dados.times[c.lados[eu]].nome}.` : "O último de pé vence."), jogo ? h("button", { type: "button", class: "bt" + (dados.facil[eu] ? " forte" : ""), "aria-pressed": String(!!dados.facil[eu]), onclick: () => api.enviar("facil") }, dados.facil[eu] ? "🐣 Com ajuda" : "🐣 Quero ajuda") : null);
    else { api.som(dados.ult?.lado >= 0 ? "fim" : "tambor"); mostra(h("strong", {}, dados.ult?.texto ?? ""), av ? null : h("ol", { class: "bum-estrelas" }, dados.estrelas.map((q, l) => [q, l]).sort((a, b) => b[0] - a[0]).slice(0, 5).map(([q, l]) => h("li", {}, dados.times ? h("i", { cor: dados.times[l].cor, class: "bum-cor" }) : carinha(gente[l].boneco), h("span", {}, dados.times ? dados.times[l].nome : nome(l)), h("b", {}, q ? "⭐".repeat(q) : "0")))), jogo ? (dados.chefe ? h("button", { type: "button", class: "bt forte", onclick: () => api.enviar("proxima") }, av ? "Próximo labirinto ▶" : "Próxima partida ▶") : h("p", { class: "fraco" }, dados.semTempo ? "O anfitrião começa a próxima." : "Já vem a próxima.")) : null); }
  }

  addEventListener("bp-vivo", chegou); medir(); pedir(); requestAnimationFrame(quadro);
  raiz.prova = () => ({ passo: certo?.passo, visto: visto?.passo, agora: tempoCerto, fase: dados.fase, rodada: dados.rodada, eu, z, nivel, corrige, n: n(), f: dados.cfg.f, dir: jogo ? visto?.p[eu].d : null, eupos: jogo && visto ? [visto.p[eu].x / U, visto.p[eu].y / U] : null, vivo: jogo ? certo?.p[eu].vivo : null, vivos: certo?.p.filter((p) => p.vivo).length, ev: marcas.length, diferente: +(raiz.dataset.diferente ?? 0), resumo: certo ? [certo.passo, resumo(certo)] : null, estado: visto });
  raiz.foto = () => (visto ? [dados.cfg, tirarFoto(visto)] : null);
  return {
    atualizar(d) { const era = dados, novo = JSON.stringify(era.cfg) !== JSON.stringify(d.cfg); dados = d; if (novo) { zerar(); ultimoCmd = -1; medir(); } else { if (era.t0 !== d.t0) tempoCerto = null; if (era.fase !== d.fase) { if (d.fase === "rodada") { pediu = 0; pedir(); } if (d.fase === "corrida") cs?.repetir(); } } painelEm = 0; if (!menu.hidden) pintarMenu(); },
    desmontar() { vivo = false; clearTimeout(depois); cs?.soltar(); removeEventListener("bp-vivo", chegou); vigia.disconnect(); document.documentElement.classList.remove("bum-cheia"); pecas = escuro = null; tela.width = tela.height = 1; },
  };
}
