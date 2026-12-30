// Pega Bumerangue na tela: o aparelho é o jogo inteiro (tela cheia, seguindo o próprio boneco); a TV, se houver, só assiste à plataforma toda. O esqueleto veio do Bola de Neve.
import { PLATAFORMAS } from "./plataformas.js?v=f77ef1637f";
import { Cena } from "./cena.js?v=f77ef1637f";
import { Cliente } from "./cliente.js?v=f77ef1637f";
import { Controles } from "./controles.js?v=f77ef1637f";
import { falta, JANELA, lugares, MELHORIAS, noAr, pode, quantos } from "./motor.js?v=f77ef1637f";
import { barulho, calar } from "./som.js?v=f77ef1637f";
import { PASSO } from "../ultimo/conta.js?v=f77ef1637f";
import { boneco as carinha, corDe, h } from "../../comum/h.js?v=f77ef1637f";

const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo
const GAVETA = "bp-bumerangue-facil", BR = { r: 1, g: 1, b: 1 }, GOTA = { r: 0.62, g: 0.9, b: 1 };

export function montar(el, dados, api) {
  const eu = dados.eu, jogo = eu >= 0, { gente } = dados, cores = gente.map((g) => corDe(g.boneco)), A = PLATAFORMAS[dados.cfg.arena], nome = (i) => gente[i].nome;
  const tela = h("canvas", { class: "psh-tela", "aria-label": jogo ? "A plataforma. Arraste o dedo para andar e toque para lançar." : "A plataforma inteira" });
  const vidas = h("b", { class: "psh-vidas" }), dePe = h("b"), derr = h("b", { hidden: true }), alto = h("div", { class: "psh-alto" }, jogo && vidas, dePe, derr), tenho = h("div", { class: "psh-tenho" });
  const aviso = h("div", { class: "psh-aviso", role: "status", hidden: true }), placa = h("div", { class: "psh-placa", role: "status", hidden: true }), conta = h("div", { class: "psh-conta", hidden: true }), lado = h("ol", { class: "psh-lado" }), problema = h("div", { class: "psh-sem3d", role: "alert", hidden: true });
  const dica = h("div", { class: "psh-dica", hidden: true }, h("i", { "aria-hidden": "true" }, "👆"), h("span", {}, "Arraste para andar"));
  const abre = h("section", { class: "psh-abertura" }, h("div", { class: "psh-cartao" }, h("i", { "aria-hidden": "true" }, A.emoji), h("div", {}, h("b", {}, A.nome), h("span", {}, A.regra))), h("ul", {}, [["👆", "Arraste: anda"], ["🪃", "Toque: lança. Ele vai e volta!"], ["🌊", "Empurre os outros para a água"], ...(dados.cfg.vidas === 1 ? [["❤️", "Uma vida só: caiu, saiu"]] : [])].map(([i, t]) => h("li", {}, h("i", { "aria-hidden": "true" }, i), t))));
  const botao = h("button", { type: "button", class: "psh-lanca", "aria-label": "Lançar o bumerangue" }, h("i", { "aria-hidden": "true" }, "🪃"), h("b"));
  const cartas = h("div", { class: "psh-cartas", role: "group", "aria-label": "Escolha uma melhoria", hidden: true });
  const fecha = h("button", { type: "button", class: "psh-canto", "aria-label": "Acabar", hidden: true, onclick: () => { menu.hidden = !menu.hidden; } }, "🏁"), facil = h("button", { type: "button", class: "psh-canto psh-facil", hidden: !!dados.facilDeTodos, onclick: () => ligarFacil(!meuFacil, true) }, h("span", {}, "🐢"), h("small"));
  const menu = h("div", { class: "psh-menu", role: "group", hidden: true }, h("b", {}, "Acabar o jogo agora?"), h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar("acabar"); } }, "Acabar"), h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando"));
  const raiz = h("div", { class: "psh " + (jogo ? "psh-jogo" : "psh-tv"), cor: jogo ? cores[eu] : null }, tela, alto, tenho, lado, placa, aviso, conta, dica, abre, jogo && cartas, jogo && botao, problema, jogo && h("div", { class: "psh-cantos" }, fecha, facil), jogo && menu); el.append(raiz);
  let cena = null, controles = null, vivo = true, ultimo = 0, quadros = [], avisoAte = 0, contaEra = null, ladoEra = "", paineis = 0, quadrosMs = [], lancou = 0, andou = 0, cartasEra = 0, meuFacil = false, tenhoEra = "", vidasEra = "";

  // ---------- 3D ----------
  const erro3d = (titulo, texto, b) => { problema.replaceChildren(h("b", {}, titulo), h("span", {}, texto), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, b)); problema.hidden = false; };
  try { cena = new Cena(tela, { palco: !jogo, nivel: nivelBom }); cena.turma(gente.map((g, i) => ({ boneco: g.boneco, cor: cores[i], nome: g.id && i !== eu ? g.nome : null }))); } catch (e) { console.warn("bumerangue: sem 3D", String(e?.message ?? e)); erro3d("Este aparelho não abriu o 3D", "Feche outras abas ou jogos e tente de novo. Se não der, entre na sala por outro navegador.", "Tentar de novo"); }
  const perdeu = (ev) => { ev.preventDefault(); if (vivo) erro3d("O desenho parou", "O aparelho precisou da memória. O jogo continua na sala.", "Voltar ao jogo"); }; tela.addEventListener("webglcontextlost", perdeu);
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena?.medir(r.width, r.height); }); vigia.observe(tela);

  // ---------- o que acontece vira som, tremida e aviso ----------
  const avisar = (texto, ms = 1700, classe = "") => { aviso.textContent = texto; aviso.className = "psh-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const perto = (x, z) => { if (!jogo) return 0.5; const p = cliente.pos[eu]; return Math.max(0, 1 - Math.hypot(p.x - x, p.z - z) / 12) * 0.7; };
  function aoVisto(e) { if (e.i !== eu || !jogo || !cena) return; if (e.t === "lanca") { barulho("lanca"); vibra(12); lancou++; cena.gente[eu].lanca = 1; } else if (e.t === "pega") { barulho("pega"); vibra(8); } }
  function aoCerto(e, w) {
    const meu = e.i === eu && jogo, v = e.x !== undefined ? perto(e.x, e.z) : 0.5; if (!cena) return;
    if (e.t === "bate") { const f = Math.min(1, e.J / 12); barulho("bate", meu ? 0.6 + f * 0.4 : v * (0.5 + f)); cena.estoura(e.x, 0.6, e.z, BR, 6 + f * 10, 2.5 + f * 3, 1.1); if (meu) { cena.treme = Math.min(1, 0.35 + f); vibra(20 + f * 60); } else if (e.por === eu && jogo) { cena.treme = Math.max(cena.treme, 0.3); if (e.volta) avisar("Na volta! 🪃", 900, "bom"); } }
    else if (e.t === "clang") { barulho("clang", v + 0.2); cena.estoura(e.x, 0.6, e.z, { r: 1, g: 0.85, b: 0.3 }, 8, 3); } else if (e.t === "poste") barulho("poste", v); else if (e.t === "lanca" && !meu) { barulho("lanca", v * 0.6); cena.gente[e.i].lanca = 1; } else if (e.t === "foi") barulho("foi", 0.4);
    else if (e.t === "splash") { barulho("splash", meu ? 1 : v + 0.15); cena.estoura(e.x, -1.3, e.z, GOTA, 16, 5, 1.5); }
    else if (e.t === "caiu") {
      if (meu) { vibra([90, 50, 90]); avisar(e.vidas ? `${e.por >= 0 ? `${nome(e.por)} derrubou você!` : "Caiu na água!"} ${e.vidas === 1 ? "Última vida!" : "Você já volta."}` : `${w.cfg.vidas === 1 ? "Você está fora, de" : "Você ficou de"} boia! Ainda dá para lançar daí.`, e.vidas ? 2300 : 3600, "ruim"); }
      else if (e.por === eu && jogo) { barulho("derrubou"); avisar(`Você derrubou ${nome(e.i)}!`, 1500, "bom"); vibra([30, 30, 60]); } else if (!jogo) avisar(e.por >= 0 ? `${nome(e.por)} derrubou ${nome(e.i)}!` : `${nome(e.i)} caiu!`, 1600);
    } else if (e.t === "voltou") { if (meu) barulho("voltou"); } else if (e.t === "salvo") { if (meu) { barulho("voltou"); avisar("Essa não valeu! De volta à plataforma.", 1800, "bom"); } }
    else if (e.t === "melhorou") { if (meu) { const q = MELHORIAS[e.q]; barulho("melhorou"); avisar(`${q.emoji} ${q.nome}${e.ouro ? " em dobro" : ""}!`, 1300, "bom"); cena.estoura(cliente.pos[eu].x, 0.8, cliente.pos[eu].z, { r: 1, g: 0.8, b: 0.2 }, 14, 3.5); } }
    if (e.t === "venceu") { const l = lugares(w), q = w.j.flatMap((o, i) => (o.vidas > 0 && !l[i] ? [i] : [])); api.som("fim", 0.7); if (q.length) avisar(q.includes(eu) ? "Você ficou de pé até o fim!" : `${nome(q[0])} ficou de pé até o fim!`, 2600, "bom"); else avisar("Caíram juntos: empate!", 2600); for (const i of q) cena.estoura(w.j[i].x, 1.2, w.j[i].z, { r: 1, g: 0.8, b: 0.1 }, 30, 6, 1.2); if (q.includes(eu)) vibra([40, 40, 40, 40, 120]); }
  }

  // ---------- começo ----------
  const cliente = new Cliente({ cfg: dados.cfg, r: dados.r, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto }); cliente.pedir();
  if (jogo) controles = new Controles(raiz, tela, botao, (c) => cliente.apertar(cliente.passoAgora() < 0 ? c & 1024 : c));
  function ligarFacil(sim, guarda) { meuFacil = sim; if (guarda) { try { localStorage.setItem(GAVETA, sim ? "1" : "0"); } catch { /* navegação privada */ } avisar(sim ? "🐢 Fácil ligado: mira ajudada e empurrão fraco" : "Fácil desligado", 1600); } facil.setAttribute("aria-pressed", String(sim)); facil.setAttribute("aria-label", sim ? "Modo Fácil ligado" : "Modo Fácil desligado"); facil.lastChild.textContent = sim ? "Fácil ligado" : "Fácil"; if (controles) { controles.facil = sim; controles.manda(); } }
  if (jogo) { let g = false; try { g = localStorage.getItem(GAVETA) === "1"; } catch { /* navegação privada */ } ligarFacil(g && !dados.facilDeTodos, false); }
  const arrumar = () => { raiz.dataset.fase = dados.fase; cliente.t0 = dados.t0; fecha.hidden = !dados.chefe || dados.fase !== "corrida"; if (fecha.hidden) menu.hidden = true; };

  // ---------- as cartas ----------
  const escolher = (k) => { const j = cliente.visto.j[eu]; if (!controles || !j?.of || controles.carta) return; controles.carta = k; cartas.children[k]?.classList.add("foi"); barulho("pega"); vibra(15); controles.manda(); };
  raiz.addEventListener("psh-carta", (ev) => escolher(ev.detail));
  function verCartas(j) {
    if (j.of !== cartasEra) { cartasEra = j.of; if (controles) controles.carta = 0; cartas.hidden = !j.of; cartas.classList.toggle("ouro", !!j.ouro); if (j.of) { barulho(j.ouro ? "ouro" : "cartas"); cartas.replaceChildren(h("strong", {}, j.ouro ? "⭐ Carta dourada: vale em dobro!" : "Escolha uma melhoria"), ...[j.o0, j.o1, j.o2].map((q, k) => { const b = h("button", { type: "button" }, h("i", { "aria-hidden": "true" }, MELHORIAS[q].emoji), h("b", {}, MELHORIAS[q].nome), h("small", {}, MELHORIAS[q].faz)); b.addEventListener("pointerdown", (ev) => { ev.preventDefault(); escolher(k + 1); }); b.addEventListener("click", () => escolher(k + 1)); return b; }), h("span", { class: "psh-tempo" }, h("i"))); } }
    if (j.of) cartas.lastChild.firstChild.style.transform = `scaleX(${Math.max(0, (j.of - cliente.tempo) / JANELA).toFixed(3)})`;
  }

  // ---------- cada quadro ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function painel(w) {
    { const n = w.j.filter((j) => j.vidas > 0).length; poe(dePe, jogo ? `🙂 ${n}` : `${n} no jogo`); dePe.setAttribute("aria-label", `${n} no jogo`); } const meu = jogo ? w.j[eu] : null, anda = cliente.tempo > 0 && !w.fimEm;
    if (meu) {
      const v = "❤️".repeat(meu.vidas) + "🤍".repeat(Math.max(0, (w.cfg.vidas ?? 3) - meu.vidas)); if (v !== vidasEra) { if (vidasEra) vidas.animate?.([{ transform: "scale(1.35)" }, { transform: "scale(1)" }], 400); vidasEra = v; vidas.textContent = v; vidas.setAttribute("aria-label", `${meu.vidas} vidas`); }
      derr.hidden = !meu.nDer; poe(derr, `💦 ${meu.nDer}`); const t = MELHORIAS.map((q, k) => (meu["m" + k] ? q.emoji + meu["m" + k] : "")).filter(Boolean).join(" "); if (t !== tenhoEra) { tenhoEra = t; tenho.textContent = t; }
      const livres = Math.max(0, quantos(meu) - noAr(w, eu)), da = anda && pode(w, eu); botao.classList.toggle("vazio", !da); poe(botao.lastChild, quantos(meu) > 1 ? String(livres) : ""); botao.hidden = !!w.fimEm;
      const risco = meu.est === 1 && meu.k >= 0 && falta(w.P, meu.k, w.t) < 90, p = !anda ? "" : risco ? "Saia daí, vai afundar!" : meu.est === 3 ? `Você volta em ${Math.max(1, Math.ceil((meu.em - w.passo) / 30))}` : meu.est === 0 ? "🛟 De boia: toque para atrapalhar" : ""; placa.hidden = !p; poe(placa, p); placa.classList.toggle("alerta", risco); placa.classList.toggle("baixo", meu.est === 0);
      if (meu.c & 31) andou++; const q = !anda || p || meu.est !== 1 || meu.of ? "" : andou < 6 ? "Arraste para andar" : lancou < 2 && da ? "Toque para lançar!" : ""; dica.hidden = !q; if (q) { poe(dica.lastChild, q); poe(dica.firstChild, andou < 6 ? "👆" : "🪃"); }
    } else { const ch = w.j.map((j) => j.vidas + "." + j.nDer).join(); if (ch !== ladoEra) { ladoEra = ch; const l = lugares(w), ordem = gente.map((_, i) => i).sort((a, b) => l[a] - l[b] || a - b); lado.replaceChildren(...ordem.map((i) => h("li", { class: w.j[i].vidas ? "" : "saiu", cor: cores[i] }, carinha(gente[i].boneco), h("span", {}, nome(i)), h("small", {}, w.j[i].nDer ? `💦${w.j[i].nDer}` : ""), h("b", {}, w.j[i].vidas ? "❤️".repeat(w.j[i].vidas) : "🛟")))); lado.style.setProperty("--n", gente.length); } }
  }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 75) return; const m = [...quadros].sort((a, b) => a - b)[37]; quadros = []; if (m > 23 && document.visibilityState === "visible" && cena?.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (!cena || document.hidden) return; const t0 = performance.now();
    controles?.olharControle(); controles?.manda(); cliente.quadro(dt); const t = cliente.tempo, f = Math.ceil((-t * PASSO) / 1000), c = f > 0 ? (f <= 3 ? String(f) : "") : t < 24 ? "Já!" : ""; if (c !== contaEra) { contaEra = c; poe(conta, c); conta.hidden = !c; if (c) barulho(c === "Já!" ? "vai" : "conta"); abre.hidden = f <= 0; }
    cena.quadro({ w: cliente.visto, pos: cliente.pos, frac: cliente.fracao, dt: dt / 1000, tempo: em / 1000, eu }); if (jogo) verCartas(cliente.visto.j[eu]); if (em - paineis > 100) { paineis = em; painel(cliente.visto); }
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } quadrosMs.push(performance.now() - t0); if (quadrosMs.length > 120) quadrosMs.shift(); if (dt < 240) nitidez(dt);
  }
  const chegou = ({ detail }) => cliente.chegou(detail);
  addEventListener("bp-vivo", chegou); if (jogo) document.documentElement.classList.add("psh-cheia"); arrumar(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora: nada aqui muda o jogo.
  raiz.prova = () => { const w = cliente.visto, j = jogo ? w.j[eu] : null; return { fase: dados.fase, r: dados.r, arena: dados.cfg.arena, eu, passo: cliente.certo?.passo, visto: w.passo, agora: cliente.tempo, pos: cliente.pos.map((p) => [p.x, p.y, p.z]), vidas: w.j.map((q) => q.vidas), est: j?.est, cartas: j?.of ? 1 : 0, ganhas: j ? j.m0 + j.m1 + j.m2 + j.m3 + j.m4 : 0, tiros: j?.nTiro, ida: j?.nIda, volta: j?.nVolta, pega: j?.nPega, der: j?.nDer, facil: j?.facil, fimEm: w.fimEm, corrige: cliente.corrige, diferentes: cliente.diferentes, nivel: cena?.nivel, chamadas: cena?.r.info.render.calls, triangulos: cena?.r.info.render.triangles, ms: quadrosMs.reduce((a, b) => a + b, 0) / (quadrosMs.length || 1) }; };
  raiz.mundo = () => cliente.visto;
  return {
    atualizar(d) { dados = d; arrumar(); },
    desmontar() { vivo = false; removeEventListener("bp-vivo", chegou); tela.removeEventListener("webglcontextlost", perdeu); vigia.disconnect(); controles?.soltar(); cena?.soltar(); calar(); document.documentElement.classList.remove("psh-cheia"); },
  };
}
