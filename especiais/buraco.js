// Buraco Comilão na tela: o celular é o jogo inteiro (tela cheia, em volta do próprio buraco); a TV, se houver, só assiste: o mapa todo e, de vez em quando, quem está na frente.
// Cada aparelho roda o mesmo motor da sala. `certo` é o jogo até onde a sala confirmou; `visto` é uma cópia adiantada até AGORA, com os meus toques que ainda
// estão no caminho: por isso o buraco obedece na hora. Engolir rival, bônus e troca de cenário só valem quando vêm no `certo`.
import { andar, clonar, daFoto, DIRS, ESPERA, GRADE, haTroca, limpo, maior, nivelDe, PARADO, PASSO, PRECISA, raioDe, resumo, tirarFoto } from "./buraco/motor.js?v=76cacd76d3";
import { BIOMAS } from "./buraco/biomas.js?v=76cacd76d3";
import { Cena, NIVEIS } from "./buraco/cena.js?v=76cacd76d3";
import { boneco as carinha, corDe, h } from "../comum/h.js?v=76cacd76d3";
import { deVerdade, seguidor } from "../comum/seguir.js?v=76cacd76d3";

export const css = true;
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const AMEACA = [255, 138, 122], PRESA = [158, 255, 178], suave = (t) => t * t * (3 - 2 * t);
/** Aparelho modesto já começa um degrau abaixo; o resto o próprio jogo descobre medindo. */
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0;

export function montar(el, dados, api) {
  let { cfg } = dados; const { gente } = dados, eu = dados.eu, jogo = eu >= 0, k = gente.length;
  const cores = gente.map((g, i) => (dados.times ? dados.times[cfg.lados[i]].cor : corDe(g.boneco)));
  const aviso = h("div", { class: "buraco-aviso", role: "status", hidden: true }), relogio = h("b", { class: "buraco-relogio" }), minha = h("b", { class: "buraco-minha" }), lideres = h("ol", { class: "buraco-lideres" }), efeito = h("span", { class: "buraco-bonus" }), tamanho = h("span", { class: "buraco-tamanho" });
  const cheio = h("i"), faixa = h("div", { class: "buraco-limpo", hidden: true }, cheio, h("b")), soma = h("div", { class: "buraco-somas", "aria-hidden": "true" }), rodada = h("span", { class: "buraco-rodada" });
  const acaba = h("button", { type: "button", class: "buraco-acaba", "aria-label": "Acabar a partida", hidden: true, onclick: () => { pergunta.hidden = !pergunta.hidden; } }, "🏁");
  const pergunta = h("div", { class: "buraco-fim", role: "group", hidden: true }, h("b", {}, "Acabar a partida agora?"), h("div", {}, h("button", { type: "button", class: "bt forte", onclick: () => { pergunta.hidden = true; api.enviar("acabar"); } }, "Sim, acabar"), h("button", { type: "button", class: "bt", onclick: () => { pergunta.hidden = true; } }, "Não")));
  const problema = h("div", { class: "buraco-fim buraco-sem3d", role: "alert", hidden: true }, h("b"), h("span"), h("button", { type: "button", class: "bt forte", onclick: () => { problema.hidden = true; raiz.classList.remove("sem-3d"); quedas = 0; ligar(); } }, "Tentar de novo"));
  const moldura = h("div", { class: "buraco-quadro" }), raiz = h("div", { class: "buraco " + (jogo ? "buraco-jogo" : "buraco-tv"), cor: jogo ? cores[eu] : null });
  if (jogo) raiz.append(moldura, h("div", { class: "buraco-alto" }, minha, relogio, tamanho), faixa, lideres, efeito, soma, acaba, aviso, problema, pergunta);
  else raiz.append(moldura, h("aside", { class: "buraco-lado" }, h("div", { class: "buraco-topo" }, relogio, rodada), faixa, lideres, aviso), problema);
  el.append(raiz);

  // ---------- o jogo: o que a sala confirmou e o que eu vejo ----------
  let certo = null, visto = null, viradas = new Map(), minhas = [], seq = null, pediu = 0, recebeu = 0, vistoAte = 0, corrige = 0, antes = null, tempoCerto = null, fracao = 0;
  let cena = null, tela = null, quedas = 0, vivo = true, ultimoQuadro = 0, quadros = [], somaMs = 0, cam = null, larg = 1, alto = 1, visao = null, esperaMedir = 0;
  const lista = gente.map(() => ({ x: 0, y: 0 })), desvio = gente.map(() => ({ x: 0, y: 0 })), pos = lista, buracos = gente.map(() => ({ x: 0, z: 0, r: 0, dir: 16, v: 0, bate: 0 }));
  const mata = () => cfg.renasce === false, saiu = () => jogo && !!certo?.p[eu].saiu; let longe = 0; // no mata-mata, quem saiu vê o mapa inteiro e joga bônus nele
  const agoraP = () => (api.agora() - dados.t0) / PASSO; // em passos, com fração: negativo durante a contagem
  function pedir() { if (!vivo || performance.now() - pediu < 700) return; pediu = performance.now(); api.enviar("vivo"); }
  const guardar = (p, i, d) => { if (!viradas.has(p)) viradas.set(p, []); viradas.get(p).push([i, d]); if (i === eu) { const q = minhas.findIndex((m) => m.d === d); if (q >= 0) minhas.splice(0, q + 1); } };

  function chegou({ detail: m }) {
    if (!vivo) return;
    recebeu = performance.now();
    if (m.f) { // a foto inteira: acabei de chegar, recarreguei, ou me perdi
      certo = daFoto(cfg, m.f); viradas = new Map(); for (let i = 0; i < m.e.length; i += 3) guardar(m.e[i], m.e[i + 1], m.e[i + 2]);
    } else {
      if (!certo) return pedir();
      if (seq !== null && m.s !== seq + 1) { seq = null; certo = null; return pedir(); } // faltou um pedaço, ou a sala voltou de uma cópia
      for (let i = 0; i < (m.e?.length ?? 0); i += 3) guardar(m.p + m.e[i], m.e[i + 1], m.e[i + 2]);
    }
    seq = m.s;
    while (certo.passo < m.p) { const p = certo.passo + 1; andar(certo, viradas.get(p)); viradas.delete(p); if (!m.f) for (const e of certo.ev) aconteceu(e); }
    if (m.h !== undefined && m.h !== resumo(certo)) { console.warn("buraco: o mapa daqui ficou diferente do da sala; pedindo outro"); raiz.dataset.diferente = 1 + +(raiz.dataset.diferente ?? 0); certo = null; pediu = 0; return pedir(); }
    refazer();
  }
  /** Refaz o adiantado: a partir do confirmado, até agora. O que mudou de lugar escorrega em vez de pular. */
  function refazer() {
    if (!certo) return;
    const era = visto && pos.map((p) => ({ ...p }));
    minhas = minhas.filter((m) => m.p > certo.passo - 20); visto = clonar(certo); antes = null; ate(Math.floor(tempoCerto ?? agoraP()) + 1);
    if (!era) return ler();
    for (const d of desvio) d.x = d.y = 0; ler();
    for (const [i, p] of pos.entries()) { const d = desvio[i], ex = era[i].x - p.x, ey = era[i].y - p.y, q = Math.hypot(ex, ey); if (q <= 9) { d.x = ex; d.y = ey; } if (i === eu && q <= 9) corrige = Math.max(corrige, q); }
    ler();
  }
  function ate(passo) {
    passo = Math.min(passo, certo.passo + 30); // sem notícia da sala há muito tempo: espera
    while (visto.passo < passo) {
      const p = visto.passo + 1, vs = [...(viradas.get(p) ?? [])];
      for (const m of minhas) if (Math.max(m.p, certo.passo + 1) === p) vs.push([eu, m.d]);
      if (p === passo) antes = visto.p.map((q) => ({ x: q.x, y: q.y }));
      andar(visto, vs, true);
      if (p > vistoAte) { vistoAte = p; for (const e of visto.ev) if (e.i === eu) { if (e.t === "come") comi(e); else if (e.t === "cresce") cresci(e.n); } }
    }
  }
  function ler() { if (!visto) return; const f = fracao = Math.max(0, Math.min(1, (tempoCerto ?? agoraP()) - visto.passo + 1)); for (const [i, q] of visto.p.entries()) { const a = antes?.[i] ?? q; pos[i].x = a.x + (q.x - a.x) * f + desvio[i].x; pos[i].y = a.y + (q.y - a.y) * f + desvio[i].y; } }

  // ---------- o que acontece vira som, tremida e enfeite ----------
  let avisoAte = 0, junto = 0, juntoEm = 0, somEm = 0; const bolhas = Array.from({ length: 5 }, () => h("b")); soma.append(...bolhas); let bolha = 0;
  const avisar = (texto, ms = 1800, classe = "") => { if (aviso.textContent !== texto) aviso.textContent = texto; aviso.className = "buraco-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  function mostrar(texto, grande = false) { const b = bolhas[bolha = (bolha + 1) % bolhas.length]; b.textContent = texto; b.classList.toggle("grande", grande); b.getAnimations?.().forEach((a) => a.cancel()); b.animate([{ transform: "translate(-50%, 0) scale(.6)", opacity: 0 }, { transform: "translate(-50%, -1.2rem) scale(1.1)", opacity: 1, offset: 0.2 }, { transform: "translate(-50%, -4rem) scale(1)", opacity: 0 }], { duration: 850, easing: "ease-out" }); }
  /** Muita coisa miúda de uma vez vira um "+12" só e um som só. */
  function comi(e) { const agora = performance.now(), r = visto.mapa.R[visto.mapa.t[e.o]]; junto += e.g; buracos[eu].bate = 1; if (r > 2.4) { api.som("tambor", Math.min(0.6, 0.2 + r * 0.05)); vibra(Math.min(45, 10 + r * 5)); somEm = agora; } else if (agora - somEm > 110) { somEm = agora; api.som("tique", 0.3); if (r > 0.8) vibra(8); } if (!juntoEm) juntoEm = agora; }
  function cresci(n) { api.som("certo", 0.4); vibra([15, 25, 30]); avisar(`Tamanho ${n + 1}!`, 900, "bom"); }
  const eNosso = (i) => cfg.lados[i] === cfg.lados[eu];
  function aconteceu(e) {
    if (e.t === "come" && e.i !== eu) buracos[e.i].bate = 1;
    else if (e.t === "engole") {
      if (e.j === eu) { avisar(`${gente[e.i].nome} engoliu você! ${mata() ? "Você está fora." : "Já já você volta."}`, mata() ? 2600 : ESPERA * PASSO, "ruim"); if (mata()) { minhas = []; clearTimeout(depois); dedo = null; guia.hidden = true; } api.som("errado"); vibra([120, 60, 120]); ultD = null; }
      else if (e.i === eu) { avisar(`Você engoliu ${gente[e.j].nome}!`, 1600, "bom"); mostrar("+" + e.g, true); api.som("tambor"); vibra([30, 40, 70]); }
      else if (!jogo || mata()) { api.som("tambor", 0.5); avisar(`😮 ${gente[e.i].nome} engoliu ${gente[e.j].nome}!`, 2600); }
    } else if (e.t === "bonus" && e.i === eu) { avisar(["⚡ Mais rápido!", "🧲 Puxa de longe!", "🍞 Cresceu por um tempo!"][e.b], 1300, "bom"); api.som("dia", 0.6); vibra(15); }
    else if (e.t === "presente") { if (e.i === eu) { api.som("dia", 0.6); vibra(15); } }
    else if (e.t === "volta" && e.i === eu) { if (dedo?.d !== undefined) mandar(dedo.d); else avisar("Arraste o dedo para andar", 2500); }
    else if (e.t === "troca") { nomear(e.b); api.som("dia", 0.6); }
  }
  const nomear = (b) => avisar(`${BIOMAS[b].emoji} ${BIOMAS[b].nome}`, 2200, "lugar");

  // ---------- o dedo ----------
  let dedo = null, ultD = null, ultEm = 0, depois = 0; const teclas = new Set();
  function jogar(ev) { // já saí: o toque joga um bônus ali
    if (!cena || !cfg.bonus || longe < 0.9 || certo.passo < certo.p[eu].volta) return;
    const r = tela.getBoundingClientRect(), q = cena.chaoEm(ev.clientX - r.left, ev.clientY - r.top); if (!q) return;
    const [a, b] = q.map((x) => Math.floor((x / (cfg.meia - 4) + 1) * (GRADE / 2))); if (a < -2 || b < -2 || a > GRADE + 1 || b > GRADE + 1) return; // um dedo na beirada vale a beirada
    const casa = (x) => Math.max(0, Math.min(GRADE - 1, x)); api.enviar("vira", [Math.max(1, Math.floor(tempoCerto ?? agoraP()) + 1), DIRS + 1 + casa(b) * GRADE + casa(a)]);
  }
  function mandar(d) {
    if (saiu() || !certo || agoraP() < -100) return;
    const dif = ultD === null || (d === PARADO) !== (ultD === PARADO) ? 99 : d === PARADO ? 0 : Math.min((d - ultD) & (DIRS - 1), (ultD - d) & (DIRS - 1)), agora = performance.now();
    clearTimeout(depois); if (dif < 2) return;
    if (agora - ultEm < 90) { depois = setTimeout(() => mandar(d), 92 - (agora - ultEm)); return; } // no máximo 11 toques por segundo; o último sempre vai
    ultD = d; ultEm = agora; if (aviso.textContent.startsWith("Arraste")) avisoAte = 0;
    const p = Math.max(1, Math.floor(tempoCerto ?? agoraP()) + 1);
    minhas.push({ p, d }); api.enviar("vira", [p, d]); raiz.dataset.virou = agora; refazer();
  }
  const direcao = (dx, dy) => (Math.round((Math.atan2(dy, dx) * DIRS) / (2 * Math.PI)) + DIRS) % DIRS;
  const botao = (ev) => ev.target.closest?.("button, .buraco-fim, dialog");
  const desce = (ev) => { if (botao(ev)) return; ev.preventDefault(); if (saiu()) return jogar(ev); if (dedo) return; try { moldura.setPointerCapture(ev.pointerId); } catch { /* dedo de mentira */ } dedo = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, px: ev.clientX, py: ev.clientY }; guia.hidden = false; guiar(); };
  const mexe = (ev) => {
    if (!dedo || ev.pointerId !== dedo.id) return;
    dedo.px = ev.clientX; dedo.py = ev.clientY; const dx = dedo.px - dedo.x, dy = dedo.py - dedo.y, r = Math.hypot(dx, dy);
    if (r > 46) { dedo.x += dx * (1 - 46 / r); dedo.y += dy * (1 - 46 / r); } // o centro vem atrás do dedo: para voltar, basta voltar
    if (r > 10) mandar(dedo.d = direcao(dx, dy)); guiar();
  };
  const sobe = (ev) => { if (dedo?.id !== ev.pointerId) return; dedo = null; guia.hidden = true; mandar(PARADO); };
  const ponta = h("i"), guia = h("div", { class: "buraco-guia", hidden: true, "aria-hidden": "true" }, ponta), guiar = () => { const r = raiz.getBoundingClientRect(); guia.style.transform = `translate(${dedo.x - r.left}px, ${dedo.y - r.top}px)`; ponta.style.transform = `translate(${dedo.px - dedo.x}px, ${dedo.py - dedo.y}px)`; };
  const teclar = (ev) => {
    const t = { ArrowUp: "u", w: "u", W: "u", ArrowDown: "d", s: "d", S: "d", ArrowLeft: "l", a: "l", A: "l", ArrowRight: "r", d: "r", D: "r" }[ev.key]; if (!t || document.querySelector("dialog[open]")) return;
    ev.preventDefault(); const era = teclas.size; if (ev.type === "keydown") teclas.add(t); else teclas.delete(t);
    const dx = teclas.has("r") - teclas.has("l"), dy = teclas.has("d") - teclas.has("u"); if (dx || dy) mandar(direcao(dx, dy)); else if (era) mandar(PARADO);
  };
  const quieto = (ev) => { if (!ev.target.closest?.("button, dialog")) ev.preventDefault(); }, foraJogo = [];
  const ouvir = (alvo, tipo, f, op) => { alvo.addEventListener(tipo, f, op); foraJogo.push(() => alvo.removeEventListener(tipo, f, op)); };
  if (jogo) {
    raiz.append(guia); document.documentElement.classList.add("buraco-cheia"); // some com o resto da página e trava rolagem, zoom e puxar para atualizar
    ouvir(moldura, "pointerdown", desce); ouvir(moldura, "pointermove", mexe); for (const t of ["pointerup", "pointercancel"]) ouvir(moldura, t, sobe);
    ouvir(document, "touchmove", quieto, { passive: false }); ouvir(document, "gesturestart", quieto, { passive: false }); ouvir(raiz, "contextmenu", (ev) => ev.preventDefault());
    ouvir(window, "keydown", teclar); ouvir(window, "keyup", teclar); ouvir(window, "blur", () => { if (teclas.size) { teclas.clear(); mandar(PARADO); } });
  }

  // ---------- o 3D: se o aparelho não abrir, ou a placa soltar a imagem no meio, a gente avisa e tenta de novo ----------
  function ligar() {
    desligar();
    tela = h("canvas", { class: "buraco-tela", "aria-label": jogo ? "O jogo. Arraste o dedo para andar." : "O mapa da partida" }); moldura.replaceChildren(tela);
    tela.addEventListener("webglcontextlost", perdeu); tela.addEventListener("webglcontextcreationerror", (ev) => ev.preventDefault());
    try { cena = new Cena(tela, { cores, nomes: gente.map((g) => g.nome), eu, jogo, nivel: nivelBom }); } catch (e) { console.info("buraco: sem 3D", e?.message); cena = null; return sem3d("O 3D não abriu neste aparelho", "Feche outras abas ou o jogo que estiver aberto e tente de novo. Seus pontos continuam guardados."); }
    medir(); esperaMedir = performance.now() + 1500; const essa = cena; document.fonts?.ready.then(() => { if (cena === essa) cena.selar(); });
  }
  function perdeu(ev) { ev.preventDefault(); if (!vivo) return; tela.style.visibility = "hidden"; /* sem imagem, o navegador pinta de branco: clarão */ if (++quedas > 3) { desligar(); return sem3d("A imagem parou neste aparelho", "Os pontos estão guardados. Toque para abrir de novo."); } avisar("Abrindo a imagem de novo...", 1500); nivelBom = Math.min(NIVEIS.length - 1, nivelBom + 1); setTimeout(() => vivo && ligar(), 500); }
  function desligar() { if (!cena) return; const c = cena; cena = null; tela.removeEventListener("webglcontextlost", perdeu); try { c.solta(); } catch { /* a placa já tinha soltado tudo */ } }
  function sem3d(titulo, texto) { problema.children[0].textContent = titulo; problema.children[1].textContent = texto; problema.hidden = false; raiz.classList.add("sem-3d"); }

  function medir() { const r = moldura.getBoundingClientRect(); if (!r.width || !r.height) return; larg = r.width; alto = r.height; cena?.tamanho(larg, alto); }
  const vigia = new ResizeObserver(() => { arrumar(); medir(); }); vigia.observe(raiz); vigia.observe(moldura);
  /** Na tela que assiste: em pé ou deitada, e a altura de cada linha dos líderes. */
  function arrumar() {
    if (jogo) return;
    const r = raiz.getBoundingClientRect(), pe = r.width < r.height * 1.15, linhas = dados.times ? 2 : dados.juntos ? Math.min(k, 8) : k, rem = parseFloat(getComputedStyle(document.documentElement).fontSize); raiz.classList.toggle("em-pe", pe);
    const colunas = pe && linhas > 2 ? 2 : 1, alt = pe ? r.height * 0.36 / Math.ceil(linhas / colunas) : (r.height - 13 * rem) / linhas; raiz.style.setProperty("--colunas", colunas); raiz.style.setProperty("--linha", Math.max(17, Math.min(50, alt, (pe ? r.width / colunas : r.width * 0.27) / 7.4)) + "px");
  }

  // ---------- cada quadro ----------
  const pontosDe = (i) => dados.soma[i] + certo.p[i].pontos, foiVisto = { a: new Uint8Array(0) };
  const emPe = () => (certo ? certo.p.flatMap((p, i) => (p.saiu || (mata() && !p.vivo) ? [] : [i])) : []), seg = jogo ? null : seguidor({ tela: moldura, dentro: raiz, gente, cores, podem: emPe, ponto: (i) => cena.naTela(buracos[i].x, buracos[i].z) }); let chega = 0;
  function tudo() { const m = visto.mapa.meia, s = 1.02, a = larg / alto; return { x: 0, z: m * 0.1, alto: Math.max(1.92 * m, (2.4 * m) / a), sobe: s }; }
  function olhar(dt, em) {
    const a = larg / alto;
    if (jogo) {
      const h0 = buracos[eu], R = Math.max(1.35, raioDe(visto, visto.p[eu])), quer = Math.max(11 + 6.2 * R, (8.5 + 4.9 * R) / a);
      if (!cam) cam = { x: h0.x, z: h0.z, alto: quer * 1.5, sobe: 0.98 }; const f = 1 - Math.exp(-dt / (Math.hypot(cam.x - h0.x, cam.z - h0.z) > 12 ? 0.22 : 0.075)); cam.x += (h0.x - cam.x) * f; cam.z += (h0.z - cam.z) * f; cam.alto += (quer - cam.alto) * (1 - Math.exp(-dt / 0.6)); if (!saiu()) { longe = 0; return cam; }
      longe = Math.min(1, longe + dt / 2); const g = tudo(), p = suave(Math.max(0, longe * 2 - 1)); return { x: cam.x + (g.x - cam.x) * p, z: cam.z + (g.z - cam.z) * p, alto: cam.alto * (g.alto / cam.alto) ** p, sobe: g.sobe }; // um segundo no lugar do tombo, e o mapa inteiro aparece
    }
    // A TV: 14 segundos do mapa todo, 9 perto da pessoa de verdade que está na frente (nunca um robô). Com alguém escolhido, fica perto dele.
    const t = Math.max(0, tempoCerto * PASSO / 1000) % 23, fixo = seg.alvo(), lider = deVerdade(emPe(), gente).sort((x, y) => pontosDe(y) - pontosDe(x))[0] ?? -1; if (fixo >= 0) visao = { i: fixo }; else if (t < 13 || !visao || !emPe().includes(visao.i)) visao = { i: lider }; const g = tudo(), b = buracos[Math.max(0, visao.i)], alvo = fixo >= 0 ? 1 : visao.i < 0 ? 0 : suave(Math.max(0, Math.min(1, t < 20 ? (t - 13.5) / 2 : (23 - t) / 2))), p = (chega += (alvo - chega) * (1 - Math.exp(-dt / 0.3))), perto = { x: b.x, z: b.z, alto: Math.min(g.alto, 24 + 6.5 * b.r) };
    if (!cam) cam = { x: perto.x, z: perto.z }; const f = 1 - Math.exp(-dt / 0.5); cam.x += (perto.x - cam.x) * f; cam.z += (perto.z - cam.z) * f; return { x: g.x + (cam.x - g.x) * p, z: g.z + (cam.z - g.z) * p, alto: g.alto * (perto.alto / g.alto) ** p, sobe: g.sobe };
  }
  function quadro(em) {
    if (!vivo) return;
    requestAnimationFrame(quadro);
    const ms = Math.min(250, em - ultimoQuadro), dt = ms / 1000; ultimoQuadro = em;
    const alvo = agoraP(); // o relógio da sala chega aos pouquinhos: corrige sem soluço
    if (tempoCerto === null || Math.abs(alvo - tempoCerto) > 12) tempoCerto = alvo; else { tempoCerto += ms / PASSO; tempoCerto += (alvo - tempoCerto) * Math.min(1, ms / 400); }
    if (em - recebeu > 1500) pedir();
    if (!visto) return;
    if (certo && (dados.fase === "corrida" || tempoCerto > 0)) ate(Math.floor(tempoCerto) + 1);
    for (const d of desvio) { const f = Math.exp(-ms / 90); d.x *= f; d.y *= f; }
    ler();
    const topo = Math.max(...visto.p.map((q) => q.pontos)), meu = jogo ? visto.p[eu] : null, meuR = meu ? raioDe(visto, meu) : 0;
    for (const [i, q] of visto.p.entries()) {
      const b = buracos[i], c = (certo ?? visto).p[i], quer = c.vivo ? raioDe(visto, q) : 0; b.x = pos[i].x; b.z = pos[i].y; b.r += (quer - b.r) * (1 - Math.exp(-dt / (c.vivo ? 0.13 : 0.07))); if (b.r < 0.02) b.r = 0; b.dir = q.dir; b.v = Math.min(1, Math.abs(q.vx) + Math.abs(q.vy)); b.bate *= Math.exp(-dt / 0.12);
      b.pisca = visto.passo < q.prot && tempoCerto > 0; b.coroa = !dados.times && !dados.juntos && q.pontos === topo && topo > 0; b.voce = i === eu && tempoCerto < 40; b.nome = jogo || gente[i].id !== null || k <= 8;
      b.marca = null; if (jogo && !cfg.manso && !eNosso(i) && !saiu()) { const r = raioDe(visto, q); b.marca = r >= meuR * maior(visto) ? AMEACA : meuR >= r * maior(visto) ? PRESA : null; }
    }
    if (junto && em - juntoEm > 260) { mostrar("+" + junto, junto > 30); junto = 0; juntoEm = 0; }
    if (cena) {
      // Quem come de verdade é a sala: o que os outros comeram só cai quando ela confirma; o que eu comi cai na hora.
      let foi = visto.foi; if (jogo && certo && certo.qual === visto.qual && certo.foi.length === foi.length) { if (foiVisto.a.length !== foi.length) foiVisto.a = new Uint8Array(foi.length); const a = foiVisto.a, c = certo.foi, meuN = eu + 1; for (let i = 0; i < a.length; i++) a[i] = foi[i] === meuN ? meuN : c[i]; foi = a; }
      const v = visto, l = v.mapas.slice(v.qual * 3);
      try {
        cena.quadro({ mapa: v.mapa, chave: l[0] + "/" + l[1], foi, pend: v.pend, passo: v.passo - 1 + fracao, itens: (certo ?? v).itens, buracos, anel: jogo && !saiu() ? progresso(meu.massa) : null, olhar: olhar(dt, em), letra: jogo ? Math.max(15, Math.min(22, Math.min(larg, alto) / 22)) : Math.max(16, alto / 26) }, dt);
        if (haTroca(v)) cena.adiantar(l[3], l[4], v.meia); nitidez(ms, em);
      } catch (e) { console.error(e); desligar(); sem3d("A imagem parou neste aparelho", "Os pontos estão guardados. Toque para abrir de novo."); }
    }
    if (em - paineis > 200) { paineis = em; painel(); }
  }
  const progresso = (m) => { const n = nivelDe(m); return n + 1 >= PRECISA.length ? 1 : (m - PRECISA[n]) / (PRECISA[n + 1] - PRECISA[n]); };
  let paineis = 0, somS = 0;
  /** O aparelho não dá conta de 40 quadros por segundo? Desce um degrau: menos pontos, menos sombra, coisa pequena mais simples. */
  function nitidez(ms, em) { if (em < esperaMedir || document.visibilityState !== "visible") { quadros = []; return; } quadros.push(ms); somaMs = quadros.length > 1 ? somaMs + ms : ms; if (quadros.length < 45 && (somaMs < 1800 || quadros.length < 6)) return; const m = quadros.sort((a, b) => a - b)[quadros.length >> 1]; quadros = []; if (m > 24 && cena.nivel < NIVEIS.length - 1) { nivelBom = cena.nivel = Math.min(NIVEIS.length - 1, cena.nivel + (m > 55 ? 2 : 1)); /* aparelho muito lento não espera 45 quadros nem desce de um em um */ medir(); esperaMedir = em + 700; } }
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  let ordemEra = "";
  function painel() {
    if (!certo) return;
    if (!aviso.hidden && performance.now() > avisoAte) aviso.hidden = true;
    const falta = Math.ceil((-tempoCerto * PASSO) / 1000), t = dados.dura ? Math.max(0, Math.ceil(((dados.dura - tempoCerto) * PASSO) / 1000)) : null, B = BIOMAS[visto.mapas[visto.qual * 3]];
    if (falta > 0) { avisar(`${B.emoji} ${B.nome}\n${falta}`, 400, "contagem"); if (falta !== somS && falta <= 3) api.som("tique"); somS = falta; }
    else if (jogo && certo.p[eu].vivo && certo.p[eu].quer === PARADO && certo.passo < 200 && !minhas.length && aviso.hidden) avisar("Arraste o dedo para andar", 400);
    poe(relogio, falta > 0 ? "" : (t === null ? (mata() ? "" : "sem tempo") : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`) + (mata() ? `  👥 ${certo.p.filter((p) => p.vivo).length}` : ""));
    if (saiu() && aviso.hidden) { const s = Math.ceil(((certo.p[eu].volta - certo.passo) * PASSO) / 1000); avisar(!cfg.bonus ? "Você está fora. Veja quem fica de pé!" : s > 0 ? `Você está fora. Próximo bônus em ${s}` : "Você está fora. Toque no mapa para jogar um bônus!", 260, "baixo"); }
    relogio.classList.toggle("acabando", t !== null && t <= 10 && falta <= 0); if (t !== null && t <= 5 && t > 0 && t !== somS && falta <= 0) { api.som("tique"); somS = t; }
    if (dados.meta) { const p = Math.min(100, limpo(visto)); faixa.hidden = false; cheio.style.width = Math.min(100, (p * 100) / dados.meta) + "%"; poe(faixa.lastChild, `🧹 ${Math.floor(p)}% de ${dados.meta}%`); }
    const lados = dados.times ? [0, 1] : [...gente.keys()], total = lados.map((l) => (dados.times ? gente.reduce((s, _, i) => s + (cfg.lados[i] === l ? pontosDe(i) : 0), 0) : pontosDe(l))), caido = lados.map((l) => mata() && certo.p.every((p, i) => (dados.times ? cfg.lados[i] : i) !== l || !p.vivo)), ordem = lados.map((_, i) => i).sort((a, b) => caido[a] - caido[b] || total[b] - total[a] || a - b);
    const mostra = jogo ? ordem.slice(0, dados.times ? 2 : 3) : dados.juntos ? ordem.slice(0, 8) : ordem, chave = mostra.join();
    if (chave !== ordemEra) { ordemEra = chave; lideres.replaceChildren(...mostra.map((l, q) => h("li", { ...(jogo || dados.times ? {} : { "data-seguir": l }), cor: dados.times ? dados.times[l].cor : cores[l], class: jogo && l === (dados.times ? cfg.lados[eu] : eu) ? "minha" : "" }, h("i", {}, q ? String(q + 1) : "👑"), dados.times ? null : carinha(gente[l].boneco), h("span", {}, dados.times ? dados.times[l].nome : gente[l].nome, !jogo && !dados.times && !gente[l].id ? " 🤖" : ""), h("b")))); }
    for (const [q, l] of mostra.entries()) poe(lideres.children[q].lastChild, caido[l] ? "fora" : String(total[l]));
    seg?.pintar(chega > 0.3 ? visao?.i ?? -1 : -1);
    if (!jogo) return poe(rodada, dados.rodadas > 1 ? `Partida ${dados.rodada} de ${dados.rodadas}` : "");
    const q = certo.p[eu]; poe(minha, q.saiu ? "Fora" : dados.juntos ? String(pontosDe(eu)) : `${ordem.indexOf(dados.times ? cfg.lados[eu] : eu) + 1}º  ${pontosDe(eu)}`); poe(tamanho, `Tamanho ${nivelDe(visto.p[eu].massa) + 1}`); tamanho.hidden = !!q.saiu;
    poe(efeito, [certo.passo < q.raio && "⚡", certo.passo < q.ima && "🧲", certo.passo < q.fermento && "🍞"].filter(Boolean).join(" ")); acaba.hidden = !dados.chefe || falta > 0;
  }

  addEventListener("bp-vivo", chegou); pedir(); arrumar(); ligar(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora (testes e ferramentas): nada aqui muda o jogo.
  raiz.prova = () => ({ passo: certo?.passo, visto: visto?.passo, agora: tempoCerto, eu, quer: visto?.p[eu]?.quer, dirs: visto?.p.map((p) => p.quer), pos: pos.map((p) => [p.x, p.y]), raios: buracos.map((b) => b.r), pontos: certo?.p.map((p) => p.pontos) ?? null, massa: certo?.p.map((p) => p.massa), vivo: certo?.p[eu]?.vivo, caiu: certo?.p[eu]?.caiu, saiu: certo?.p[eu]?.saiu, longe, itens: certo?.itens.map((q) => [q.t, q.x, q.y]), meio: cena?.naTela(20, 10), limpo: certo ? limpo(certo) : null, bioma: visto ? BIOMAS[visto.mapas[visto.qual * 3]].id : null, foto: certo ? tirarFoto(certo).length : 0, nivel: cena?.nivel ?? null, corrige, conta: cena?.conta() ?? null, resumo: certo ? [certo.passo, resumo(certo)] : null });
  return {
    atualizar(d) { const era = dados; dados = d; if (era.t0 !== d.t0) tempoCerto = null; if (d.cfg.semente !== era.cfg.semente) { cfg = d.cfg; certo = visto = antes = null; seq = null; viradas = new Map(); minhas = []; vistoAte = 0; longe = 0; cam = visao = null; pediu = 0; pedir(); } },
    desmontar() { vivo = false; seg?.fechar(); clearTimeout(depois); removeEventListener("bp-vivo", chegou); vigia.disconnect(); for (const f of foraJogo.splice(0)) f(); document.documentElement.classList.remove("buraco-cheia"); desligar(); raiz.remove(); },
  };
}
