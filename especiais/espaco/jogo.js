// Naves de Papel na tela: o aparelho é o jogo inteiro (tela cheia, atrás da própria nave); a TV, se houver, só assiste ao céu todo.
import { Cena } from "./cena.js?v=54c78d4f9d";
import { Cliente } from "./cliente.js?v=54c78d4f9d";
import { FACIL, PASSO, SEG } from "./conta.js?v=54c78d4f9d";
import { Controles } from "./controles.js?v=54c78d4f9d";
import { DOBRAS } from "./dobras.js?v=54c78d4f9d";
import { lugares, POR_VOLTA, VIDAS } from "./motor.js?v=54c78d4f9d";
import { barulho, calar } from "./som.js?v=54c78d4f9d";
import { boneco as carinha, h } from "../../comum/h.js?v=54c78d4f9d";

const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo
const GAVETA = "bp-naves-facil", guarda = (v) => { try { if (v === undefined) return localStorage.getItem(GAVETA); localStorage.setItem(GAVETA, v); } catch { /* navegação privada */ } return null; };
const TONS = ["#ffd23d", "#ff5d50", "#36c9a4", "#9b6bff", "#ff8a1c", "#3a9dff", "#ff7fb2", "#d94fd5", "#c5dc3a", "#5fe0b0", "#e8622f", "#6b78ff", "#1fb0c8", "#e08a60", "#ffe27a", "#7d4ff0"]; // as cores do app, um pouco mais fortes, para aparecerem contra o céu

export function jogar(el, dados, api) {
  const { eu, cfg } = dados, uma = cfg.vidas === 1, jogo = eu >= 0, corrida = cfg.modo === "arcos", equipes = dados.equipes, corDaNave = (g, i) => (equipes ? equipes[cfg.lados[i]].cor : TONS[(g.boneco ?? 0) % 16]), gente = dados.gente.map((g, i) => ({ ...g, cor: corDaNave(g, i) })), pessoas = gente.flatMap((g, i) => (g.id ? [i] : [])), amigo = (i) => equipes && jogo && cfg.lados[i] === cfg.lados[eu];
  const tela = h("canvas", { class: "nvp-tela", "aria-label": jogo ? "O céu. Arraste o dedo para apontar a nave." : "O céu inteiro" });
  const relogio = h("b", { class: "nvp-relogio" }), conta1 = h("b", { class: "nvp-noar" }), vidas = h("b", { class: "nvp-vidas" }), alto = h("div", { class: "nvp-alto" }, relogio, conta1, jogo && !corrida && vidas);
  const cheio = h("i"), nomeD = h("b"), barra = h("div", { class: "nvp-barra" }, cheio, nomeD);
  const aviso = h("div", { class: "nvp-aviso", role: "status", hidden: true }), conta = h("div", { class: "nvp-conta", hidden: true }), lado = h("ol", { class: "nvp-lado" }), problema = h("div", { class: "nvp-problema", role: "alert", hidden: true }), dano = h("div", { class: "nvp-dano" });
  const vidaDele = h("i"), mira = h("div", { class: "nvp-mira", hidden: true }, h("span", {}, vidaDele)), seta = h("div", { class: "nvp-seta", hidden: true }, h("i"), h("small"));
  const facil = h("button", { type: "button", class: "nvp-facil", onclick: () => trocarFacil() }), menu = h("div", { class: "nvp-menu", role: "group", hidden: true }, h("b", {}, "Acabar agora?"), h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar("acabar"); } }, "Acabar e ver o resultado"), h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando"));
  const fecha = h("button", { type: "button", class: "nvp-acaba", "aria-label": "Acabar", hidden: true, onclick: () => { menu.hidden = !menu.hidden; } }, "🏁");
  const inicio = h("section", { class: "nvp-inicio" }, h("h2", {}, corrida ? "🎯 Corrida de arcos" : equipes ? "👥 Duas equipes" : "✈️ Último no ar"), h("p", {}, h("i", {}, "👆"), "Arraste para apontar a nave"), corrida ? h("p", {}, h("i", {}, "⭕"), `Siga a seta por ${cfg.arcos} arcos`) : h("p", {}, h("i", {}, "🎯"), "Rival na mira: atira sozinho"), corrida ? h("p", {}, h("i", {}, "💨"), "Por dentro dá velocidade") : h("p", {}, h("i", {}, "💥"), "Derrube e melhore a dobradura"), uma && h("p", {}, h("i", {}, "❤️"), "Uma vida só: caiu, saiu"));
  const dica = h("div", { class: "nvp-dica", hidden: true }, h("i", {}, "👆"), "Arraste para apontar");
  const raiz = h("div", { class: "nvp " + (jogo ? "nvp-jogo" : "nvp-tv"), cor: jogo ? gente[eu].cor : null }, tela, dano, jogo && mira, jogo && seta, alto, jogo && barra, lado, aviso, conta, inicio, jogo && dica, problema, jogo && facil, jogo && fecha, jogo && menu); el.append(raiz);
  let cena = null, vivo = true, ultimo = 0, quadros = [], avisoAte = 0, contaEra = null, ladoEra = "", paineis = 0, quadrosMs = [], facilAgora = dados.facil, bordaEm = -1e9, finalDito = false, correu = 0, raspou = 0; const caiuPor = { nome: "", fora: false };

  try { cena = new Cena(tela, { palco: !jogo, nivel: nivelBom, cfg, gente: gente.map((g) => ({ cor: g.cor, nome: g.id ? g.nome : null })) }); } catch (e) { console.warn("naves de papel: sem desenho", String(e?.message ?? e)); problema.replaceChildren(h("b", {}, "Este aparelho não abriu o desenho em 3D"), h("span", {}, "Feche outras abas ou jogos e tente de novo."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); problema.hidden = false; }
  const perdeu = (ev) => { ev.preventDefault(); problema.replaceChildren(h("b", {}, "O desenho parou"), h("span", {}, "O seu lugar está guardado."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Continuar")); problema.hidden = false; }; tela.addEventListener("webglcontextlost", perdeu);
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena?.medir(r.width, r.height); }); vigia.observe(tela);

  // ---------- o que acontece vira som, tremida e aviso ----------
  const avisar = (texto, ms = 1700, classe = "") => { aviso.textContent = texto; aviso.className = "nvp-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const perto = (x, y, z) => { if (!jogo) return 0.3; const p = cliente.pos[eu]; return Math.max(0, 1 - Math.hypot(p.x - x, p.y - y, p.z - z) / 45) * 0.45; };
  function aoVisto(e, w) { // na hora, sem esperar a sala
    if (e.t === "tiro") { const j = w.j[e.i]; barulho("tiro", e.i === eu ? 1 : perto(j.x, j.y, j.z)); }
    if (e.t === "arco" && e.i === eu) { barulho("arco"); vibra(12); cena?.estoura(w.j[eu].x, w.j[eu].y, w.j[eu].z, "#ffd45c", 10, 9, 0.35); }
    if (e.t === "raspou" && e.i === eu && raspou++ < 3) avisar("Por fora! Passe por dentro para correr mais.", 1100);
    if (e.t === "acerta" && e.i === eu) barulho("acerta");
  }
  function aoCerto(e, w) {
    const meu = jogo && e.i === eu, emMim = jogo && e.k === eu;
    if (e.t === "acerta") { if (cena) { cena.gente[e.k].leva = 1; cena.estoura(e.x, e.y, e.z, gente[e.k].cor, 3, 5, 0.3); } if (emMim) { barulho("levou"); vibra(18); dano.classList.remove("foi"); void dano.offsetWidth; dano.classList.add("foi"); } }
    else if (e.t === "caiu") {
      cena?.estoura(e.x, e.y, e.z, gente[e.k].cor, 26, 11, 0.6); cena?.estoura(e.x, e.y, e.z, "#ffffff", 14, 8, 0.5); const quem = e.i >= 0 ? gente[e.i].nome : "o cometa";
      if (emMim) { barulho("caiu"); vibra([80, 40, 80]); caiuPor.nome = quem; caiuPor.fora = !!e.fora; }
      else if (meu) { barulho("derrubei"); vibra(40); avisar(`Você derrubou ${gente[e.k].nome}!`, 1500, "bom"); }
      else { barulho("caiu", perto(e.x, e.y, e.z)); if (e.fora && (gente[e.k].id || !jogo)) avisar(`${gente[e.k].nome} saiu do céu!`, 1600); else if (!jogo) avisar(`${quem[0].toUpperCase() + quem.slice(1)} derrubou ${gente[e.k].nome}!`, 1400); }
    } else if (e.t === "sobe") { if (cena) cena.gente[e.i].pop = 1; if (meu) { barulho("sobe"); avisar(`Nova dobradura: ${DOBRAS[e.n].nome}!`, 2200, "bom"); } }
    else if (e.t === "cura") { if (meu) { barulho("cura"); const j = w.j[eu]; cena?.estoura(j.x, j.y, j.z, "#ff6f8d", 10, 6, 0.4); } }
    else if (e.t === "volta") { if (meu) { barulho("volta"); aviso.hidden = true; avisoAte = 0; } }
    else if (e.t === "pipa") { if (meu) avisar("Você virou pipa! Jogue confete para atrapalhar.", 4500, "bom"); }
    else if (e.t === "cometa") { if (meu) { barulho("cometa"); vibra(60); avisar("Ai! Um cometa!", 1000, "ruim"); } }
    else if (e.t === "chegou") { if (meu) { barulho("fim"); avisar(`Você chegou em ${e.l}º!`, 5000, "bom"); } else if (e.l === 1) avisar(`${gente[e.i].nome} chegou! A corrida acaba em 20 segundos.`, 3000); }
    else if (e.t === "vai acabar" && !corrida) { barulho("fim"); const v = lugares(w).indexOf(0); avisar(equipes ? "Acabou!" : v === eu ? "Você é o último no ar!" : `${gente[v].nome} ficou por último no ar!`, 5000, "bom"); }
  }
  const cliente = new Cliente({ cfg, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto });
  const controles = jogo ? new Controles(raiz, tela) : null; cliente.pedir();

  // ---------- modo Fácil, só para mim ----------
  function mostrarFacil() { facil.hidden = dados.facilDeTodos; facil.setAttribute("aria-pressed", String(!!facilAgora)); facil.replaceChildren(h("span", {}, "🐢"), h("small", {}, facilAgora ? "Fácil ligado" : "Fácil")); facil.setAttribute("aria-label", facilAgora ? "Desligar o modo Fácil" : "Ligar o modo Fácil: mira maior e nave mais forte"); }
  function trocarFacil(v = !facilAgora) { facilAgora = v; guarda(v ? "1" : "0"); cliente.apertar(FACIL + (v ? 1 : 0)); mostrarFacil(); if (cliente.passoAgora() > 0) avisar(v ? "Fácil: mira maior e nave mais forte." : "Modo normal.", 1800); }
  if (jogo) { mostrarFacil(); if (!dados.facil && !dados.facilDeTodos && guarda() === "1") trocarFacil(true); fecha.hidden = !dados.chefe; }

  // ---------- painéis ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function painel(w) {
    const p = Math.max(0, w.passo), falta = w.fimEm && corrida ? w.fimEm - p : corrida || !cfg.dura ? -1 : cfg.dura - p, s = Math.max(0, Math.ceil((falta * PASSO) / 1000 - 0.05)), l = lugares(w), noAr = w.j.filter((j) => !j.fora).length; relogio.hidden = falta < 0 && !(cfg.dura && !corrida);
    poe(relogio, falta > 0 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : "Final!"); relogio.classList.toggle("pouco", s <= 20);
    if (corrida) poe(conta1, jogo ? `${l[eu] + 1}º  ⭕ ${Math.min(w.j[eu].na, cfg.arcos)}/${cfg.arcos}` : `⭕ ${Math.max(...w.j.map((j) => j.na))}/${cfg.arcos}`); else if (equipes) conta1.replaceChildren(...[0, 1].map((t) => { const e = h("span", { cor: equipes[t].cor }, `✈️${w.j.filter((j, i) => !j.fora && cfg.lados[i] === t).length}`); return e; })); else poe(conta1, `✈️ ${noAr}`);
    if (!finalDito && cfg.dura && !corrida && p >= cfg.dura && !w.fimEm) { finalDito = true; avisar(uma ? "Final! Já vai acabar." : "Final! Quem cair agora não volta.", 3000, "ruim"); barulho("vai"); }
    if (jogo) {
      const j = w.j[eu], D = DOBRAS[j.n]; poe(vidas, "❤️".repeat(j.vidas) + "🤍".repeat(Math.max(0, (cfg.vidas ?? VIDAS) - j.vidas))); poe(nomeD, j.vivo === 2 ? "Pipa" : D.nome); cheio.style.width = `${j.vivo === 2 ? 100 : (j.hp / D.hp) * 100}%`; barra.classList.toggle("fraca", j.vivo === 1 && j.hp < D.hp * 0.35);
      controles.bt.style.setProperty("--p", String(Math.round(j.gas * 100))); controles.bt.classList.toggle("pronta", j.gas > 0.18 && j.vivo === 1); raiz.classList.toggle("morto", j.vivo === 0);
      if (j.vivo === 0) { const t = Math.max(1, Math.ceil((j.volta - w.passo) / SEG)); avisar(caiuPor.fora ? `Foi ${caiuPor.nome}! ${uma ? "Você está fora." : "Suas vidas acabaram."}` : `Foi ${caiuPor.nome}! Volta em ${t}`, 700, "ruim"); }
      if (j.s > 0.35 && performance.now() - bordaEm > 9000 && j.vivo === 1) { bordaEm = performance.now(); avisar("O céu acaba aqui: o vento traz você de volta.", 1800); }
      if (!controles.usou && w.passo > 45 && !dica.dataset.foi) dica.hidden = false; else if (controles.usou && !dica.dataset.foi) { dica.hidden = true; dica.dataset.foi = "1"; }
      if (j.corre && !correu) barulho("corre"); correu = j.corre;
    }
    const ordem = [...gente.keys()].sort((a, b) => l[a] - l[b] || a - b), mostra = jogo ? (corrida ? ordem.slice(0, 3) : ordem.filter((i) => w.j[i].der > 0).sort((a, b) => w.j[b].der - w.j[a].der || a - b).slice(0, 3)) : ordem, ch = JSON.stringify(mostra.map((i) => [i, w.j[i].der, w.j[i].vidas, w.j[i].fora, corrida && w.j[i].na]));
    if (ch !== ladoEra) { ladoEra = ch; lado.style.setProperty("--n", mostra.length); lado.replaceChildren(...mostra.map((i) => { const j = w.j[i]; return h("li", { class: (i === eu ? "minha " : "") + (j.fora ? "saiu" : ""), cor: gente[i].cor }, !jogo && carinha(gente[i].boneco), h("span", {}, gente[i].nome), h("b", {}, corrida ? `${j.na}` : jogo ? `💥${j.der}` : j.fora ? "fora" : "❤️".repeat(j.vidas))); })); }
  }
  /** A seta: o rival mais perto (ou o próximo arco). Fora da tela, fica na beirada; dentro, em cima dele. */
  function apontar(w) {
    const j = w.j[eu], me = cliente.pos[eu]; if (!cena || w.passo < 1 || j.vivo === 0 || w.fimEm && !corrida) { seta.hidden = mira.hidden = true; return; }
    if (j.alvo >= 0 && w.j[j.alvo].vivo === 1) { const a = cliente.pos[j.alvo], t = cena.tela(a.x, a.y, a.z), o = w.j[j.alvo]; mira.hidden = !t.frente; if (t.frente) { const g = Math.max(34, Math.min(110, (cena.alto * 1.7) / t.d)); mira.style.transform = `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px)`; mira.style.setProperty("--g", g.toFixed(0) + "px"); vidaDele.style.width = `${(o.hp / DOBRAS[o.n].hp) * 100}%`; mira.classList.toggle("fogo", j.rec > w.passo); } } else mira.hidden = true;
    let alvo = null, nome = "", cor = "#ffd23d"; if (corrida) { if (!j.chegou) { alvo = w.M.arcos[j.na % POR_VOLTA]; nome = "arco"; } }
    else { let m = 1e9; for (const [i, o] of w.j.entries()) { if (i === eu || o.vivo !== 1 || amigo(i)) continue; const d = Math.hypot(o.x - me.x, o.y - me.y, o.z - me.z); if (d < m) { m = d; alvo = cliente.pos[i]; nome = gente[i].nome; cor = gente[i].cor; } } }
    if (!alvo || !corrida && j.alvo >= 0) { seta.hidden = true; return; }
    const t = cena.tela(alvo.x, alvo.y, alvo.z), W = cena.larg, H = cena.alto, bx = W / 2 - 46, by = H / 2 - (W < H ? 175 : 78), dentro = t.frente && Math.abs(t.x - W / 2) < bx && Math.abs(t.y - H / 2) < by; let x, y, ang;
    if (dentro) { x = t.x; y = t.y - Math.max(26, (cena.alto * 0.9) / t.d); ang = 90; } else { const k = Math.min(bx / (Math.abs(t.dx) || 1e-6), by / (Math.abs(t.dy) || 1e-6)); x = W / 2 + t.dx * k; y = H / 2 + t.dy * k; ang = (Math.atan2(t.dy, t.dx) * 180) / Math.PI; }
    seta.hidden = false; seta.style.setProperty("--cor", cor); seta.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; seta.firstChild.style.transform = `rotate(${ang.toFixed(0)}deg)`; seta.classList.toggle("dentro", dentro); poe(seta.lastChild, corrida ? "" : nome);
  }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 75) return; const m = [...quadros].sort((a, b) => a - b)[37]; quadros = []; if (m > 23 && document.visibilityState === "visible" && cena?.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (!cena || document.hidden) return; const t0 = performance.now();
    if (controles && cliente.passoAgora() > -5 && cliente.livre()) cliente.apertar(controles.ler()); cliente.quadro(dt); const t = cliente.tempo, falta = Math.ceil((-t * PASSO) / 1000), c = falta > 0 ? String(falta) : t < 24 ? "Já!" : ""; if (c !== contaEra) { contaEra = c; poe(conta, c); conta.hidden = !c; inicio.hidden = !(falta > 0); raiz.dataset.fase = falta > 0 ? "contagem" : "corrida"; if (c && falta <= 3) barulho(c === "Já!" ? "vai" : "conta"); }
    cena.quadro({ w: cliente.visto, pos: cliente.pos, fracao: cliente.fracao, dt: dt / 1000, tempo: em / 1000, eu }); if (jogo) apontar(cliente.visto); if (em - paineis > 100) { paineis = em; painel(cliente.visto); }
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } quadrosMs.push(performance.now() - t0); if (quadrosMs.length > 120) quadrosMs.shift(); if (dt < 240) nitidez(dt);
  }
  const chegou = ({ detail }) => cliente.chegou(detail);
  addEventListener("bp-vivo", chegou); if (jogo) document.documentElement.classList.add("nvp-cheia"); requestAnimationFrame(quadro);
  // Para as provas medirem de fora (testes e ferramentas): nada aqui muda o jogo.
  raiz.prova = () => { const w = cliente.visto, j = w.j[eu]; return { fase: dados.fase, eu, passo: cliente.certo?.passo, visto: w.passo, agora: cliente.tempo, pos: cliente.pos.map((p) => [p.x, p.y, p.z]), eu1: j ? { ...j } : null, noAr: w.j.filter((q) => !q.fora).length, corrige: cliente.corrige, diferentes: cliente.diferentes, nivel: cena?.nivel, chamadas: cena?.chamadas, triangulos: cena?.r.info.render.triangles, ms: quadrosMs.reduce((a, b) => a + b, 0) / (quadrosMs.length || 1) }; };
  raiz.mundo = () => cliente.visto;
  return {
    atualizar(d) { dados = d; cliente.t0 = d.t0; if (jogo) fecha.hidden = !d.chefe; if (fecha.hidden) menu.hidden = true; },
    desmontar() { vivo = false; removeEventListener("bp-vivo", chegou); tela.removeEventListener("webglcontextlost", perdeu); vigia.disconnect(); controles?.soltar(); cena?.soltar(); calar(); document.documentElement.classList.remove("nvp-cheia"); },
  };
}
