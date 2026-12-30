// Guerra de Piões na tela: o aparelho é o jogo inteiro (tela cheia, seguindo o próprio pião); a TV, se houver, só assiste à arena toda.
import { ARENAS } from "./piao/arenas.js?v=4ee0696329";
import { Cena } from "./piao/cena.js?v=4ee0696329";
import { Cliente } from "./piao/cliente.js?v=4ee0696329";
import { Controles } from "./piao/controles.js?v=4ee0696329";
import { AQUECE, AVISO, criar, devolve, FAMILIA_LONGA, FORCAS, GIRANDO, GUDE, juntar, lugares, VOLTAS } from "./piao/motor.js?v=4ee0696329";
import { barras, BARRAS, PIOES } from "./piao/pioes.js?v=4ee0696329";
import { barulho, calar } from "./piao/som.js?v=4ee0696329";
import { PASSO } from "./ultimo/conta.js?v=4ee0696329";
import { boneco as carinha, corDe, h } from "../comum/h.js?v=4ee0696329";

export const css = true;
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo
const G_FACIL = "bp-piao-facil", G_PIAO = "bp-piao-escolha", le = (k) => { try { return localStorage.getItem(k); } catch { return null; } }, guarda = (k, v) => { try { localStorage.setItem(k, v); } catch { /* navegação privada */ } };

export function montar(el, dados, api) {
  const unica = dados.total === 1, eu = dados.eu, noJogo = (j) => j.vivo === GIRANDO || devolve(j), jogo = eu >= 0, { gente } = dados, cores = gente.map((g) => corDe(g.boneco));
  const tela = h("canvas", { class: "pia-tela", "aria-label": jogo ? "A arena. Arraste o dedo e solte para jogar o seu pião." : "A arena inteira" });
  const rodada = h("b", { class: "pia-rodada" }), quantos = h("b"), derrubou = h("b", { hidden: true }), alto = h("div", { class: "pia-alto" }, rodada, quantos, jogo && derrubou), placa = h("div", { class: "pia-placa", role: "status", hidden: true }, "⚠️ A borda vai cair!");
  const giroV = h("i"), giroT = h("span", {}, "Giro"), giro = h("div", { class: "pia-giro", hidden: true }, giroT, h("div", {}, giroV)), dedo = h("div", { class: "pia-ensina", hidden: true, "aria-hidden": "true" }, h("i", {}, "👆"), h("b", {}, "Arraste e solte!"));
  const aviso = h("div", { class: "pia-aviso", role: "status", hidden: true }), conta = h("div", { class: "pia-conta", hidden: true }), lado = h("ol", { class: "pia-lado" }), pausa = h("section", { class: "pia-pausa pia-rola", hidden: true }), problema = h("div", { class: "pia-sem3d", role: "alert", hidden: true });
  const fecha = h("button", { type: "button", class: "pia-acaba", "aria-label": "Acabar", hidden: true, onclick: () => { menu.hidden = !menu.hidden; } }, "🏁");
  const menu = h("div", { class: "pia-menu", role: "group", hidden: true }, h("b", {}, "Acabar agora?"), ...(unica ? [["Acabar a partida", "acabar"]] : [["Só esta partida", "acabarRodada"], ["O campeonato inteiro", "acabar"]]).map(([t, a]) => h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar(a); } }, t)), h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando"));
  const raiz = h("div", { class: "pia " + (jogo ? "pia-jogo" : "pia-tv"), cor: jogo ? cores[eu] : null }, tela, alto, placa, lado, jogo && giro, jogo && dedo, aviso, conta, pausa, problema, jogo && fecha, jogo && menu);
  el.append(raiz);
  let cliente = null, cena = null, controles = null, vivo = true, ultimo = 0, quadros = [], amostra = null, avisoAte = 0, contaEra = null, ladoEra = "", paineis = 0, quadrosMs = [], jogou = 0, fracoEm = 0, retratos = null;

  // ---------- 3D ----------
  function ligar3d() {
    try { cena = new Cena(tela, { palco: !jogo, nivel: nivelBom }); } catch (e) { console.warn("piao: sem 3D", String(e?.message ?? e)); problema.replaceChildren(h("b", {}, "Este aparelho não abriu o 3D"), h("span", {}, "Feche outras abas ou jogos e tente de novo. Se não der, entre na sala por outro navegador."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); problema.hidden = false; return; }
    cena.turma(gente.map((g, i) => ({ cor: cores[i], nome: g.id && i !== eu ? g.nome : null })));
  }
  const perdeu = (ev) => { ev.preventDefault(); if (!vivo) return; problema.replaceChildren(h("b", {}, "O desenho parou"), h("span", {}, "O aparelho precisou da memória. O jogo continua na sala."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Voltar ao jogo")); problema.hidden = false; };
  tela.addEventListener("webglcontextlost", perdeu); ligar3d();
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena?.medir(r.width, r.height); }); vigia.observe(tela);

  // ---------- o que acontece vira som, tremida e aviso ----------
  const avisar = (texto, ms = 1600, classe = "") => { aviso.textContent = texto; aviso.className = "pia-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const perto = (x, z) => { if (!jogo) return 0.45; const p = cliente.pos[eu]; return Math.max(0, 1 - Math.hypot(p.x - x, p.z - z) / 13) * 0.55; };
  /** O que se sente na hora: a pancada, a mola, o impulso. */
  function aoVisto(e, w) {
    if (e.t === "bate") { const comigo = jogo && (e.i === eu || e.por === eu), f = Math.min(1, Math.max(0, (e.f - 2) / 12)); barulho("bate", comigo ? 0.45 + f * 0.55 : perto(e.x, e.z) * (0.4 + f), f); cena?.pancada(e, w, f, comigo); if (comigo && f > 0.12) vibra(Math.round(10 + f * 45)); }
    else if (e.t === "mola") { const meu = e.i === eu; barulho("mola", meu ? 1 : perto(e.x, e.z)); if (cena) { cena.molas[e.m] = 1; cena.estoura(e.x, e.z, { r: 1, g: 0.35, b: 0.6 }, 8, 5); if (meu) cena.treme = Math.max(cena.treme, 0.08); } if (meu) vibra(20); }
    else if (e.t === "vai") { const j = w.j[e.i]; if (e.i === eu) barulho("vai", 1, e.f); if (cena) cena.estoura(j.x, j.z, { r: 1, g: 1, b: 1 }, 3 + Math.round(e.f * 4), 2.5, 0.8, -j.vx * 0.25, -j.vz * 0.25, 0.1); }
  }
  function aoCerto(e, w) {
    const meu = jogo && e.i === eu, j = e.i >= 0 ? w.j[e.i] : null, v = j ? perto(j.x, j.z) : 0.5;
    if (e.t === "fieira") { barulho("fieira", meu ? 1 : v * 0.4); cena?.estoura(e.x, e.z, { r: 1, g: 0.85, b: 0.3 }, 10, 4); cena?.onda(e.x, e.z, 2.6, { r: 1, g: 0.9, b: 0.4 }, 0.35); }
    else if (e.t === "cresceu") { barulho("cresceu", meu ? 1 : v * 0.4); cena?.onda(j.x, j.z, 4.5, cena.gente[e.i].cor, 0.5); if (meu) vibra([30, 30, 60]); }
    else if (e.t === "caiu" || e.t === "parou") {
      barulho(e.t, meu ? 1 : 0.45); cena?.estoura(e.x, e.z, cena.gente[e.i].cor, 14, 5, 1.2); const como = e.t === "caiu" ? "caiu" : "parou de girar", fica = dados.familia || j.sal || j.vidas > 0;
      if (meu) { vibra([80, 40, 80]); avisar(fica ? (e.t === "caiu" ? "Opa! " : "Acabou o giro! ") + (unica && !dados.familia && !dados.mata && !j.sal ? (j.vidas === 1 ? "Última vida!" : `Restam ${j.vidas} vidas.`) : dados.mata && w.passo <= AQUECE ? "É aquecimento: você já volta." : "Já já você volta.") : (e.por >= 0 ? `${gente[e.por].nome} tirou você!` : e.t === "caiu" ? "Você caiu!" : "Acabou o seu giro!") + (dados.mata ? " Você está fora." : ""), 1700, "ruim"); }
      else if (e.por === eu && jogo) avisar(w.j[eu].vivo === GUDE ? `A bolinha derrubou ${gente[e.i].nome}!` : `${gente[e.i].nome} ${como}! ${e.vida ? "Mais uma vida!" : "Você cresceu!"}`, 1600, "bom"); else if (!jogo) avisar(e.por >= 0 ? `${gente[e.por].nome} derrubou ${gente[e.i].nome}!` : `${gente[e.i].nome} ${como}!`, 1500);
    } else if (e.t === "gude") { if (meu) avisar("Agora você é bolinha de gude. Empurre os outros!", 2600); }
    else if (e.t === "volta") { barulho("volta", meu ? 1 : 0.2); if (meu && e.salvo) avisar("Essa não valeu! Tente de novo.", 1800, "bom"); }
    else if (e.t === "valendo") { barulho("vai"); vibra([40, 40, 40]); avisar("Agora valendo! Quem cair sai.", 2600, "bom"); }
    else if (e.t === "subita") { vibra([60, 40, 60]); avisar("Morte súbita: agora quem sai não volta!", 2800, "ruim"); }
    else if (e.t === "anel") { barulho("anel", 0.8); if (cena) cena.treme = Math.max(cena.treme, 0.06); }
    else if (e.t === "venceu") { const l = lugares(w), q = w.j.flatMap((o, i) => (noJogo(o) && !l[i] ? [i] : [])); api.som("fim", 0.7); if (q.length) avisar(q.includes(eu) ? "Você venceu!" : `${gente[q[0]].nome} venceu!`, 2400, "bom"); for (const i of q) { cena?.estoura(w.j[i].x, w.j[i].z, { r: 1, g: 0.8, b: 0.1 }, 34, 7, 1.4); cena?.onda(w.j[i].x, w.j[i].z, 7, cena.gente[i].cor, 0.8); } if (q.includes(eu)) vibra([40, 40, 40, 40, 120]); }
  }

  // ---------- as fases ----------
  function arrumar() {
    const correndo = dados.fase === "contagem" || dados.fase === "corrida", mudou = cliente?.r !== dados.r || !cliente;
    if (correndo && mudou) {
      cliente = new Cliente({ cfg: dados.cfg, r: dados.r, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto }); amostra = null; contaEra = null; aviso.hidden = true; avisoAte = 0; cliente.pedir();
      if (jogo && !controles) controles = new Controles(raiz, tela, (a, f) => { if (!cliente || dados.fase !== "corrida" || cliente.passoAgora() < 0) return; jogou++; cliente.lancar(juntar(((Math.round((a * VOLTAS) / (Math.PI * 2)) % VOLTAS) + VOLTAS) % VOLTAS, 1 + Math.round(f * (FORCAS - 2)))); });
      cena?.arena(cliente.visto); avisar(ARENAS[dados.arena].regra, Math.max(1500, dados.t0 - api.agora() + 1200), "regra");
    } else if (cliente && correndo) cliente.t0 = dados.t0;
    if (dados.fase === "pausa") { if (controles) { controles.soltar(); controles = null; } cliente = null; aviso.hidden = true; mostrarPausa(); } else pausa.hidden = true;
    raiz.dataset.fase = dados.fase; fecha.hidden = !dados.chefe || dados.fase !== "corrida"; if (fecha.hidden) menu.hidden = true; rodada.textContent = unica ? "" : `${dados.r} de ${dados.total}`; rodada.hidden = unica && !jogo && !dados.familia; ladoEra = ""; placa.hidden = true; if (!correndo) giro.hidden = dedo.hidden = true;
  }
  const cartao = () => { const A = ARENAS[dados.arena], e = h("div", { class: "pia-cartao" }, h("i", { "aria-hidden": "true" }, A.emoji), h("div", {}, h("small", {}, unica ? (dados.familia ? "Dois minutos: derrube mais e caia menos" : dados.mata ? "Uma vida só: caiu, saiu. O último girando vence!" : "Sete vidas. Derrubou alguém? Ganha uma de volta!") : `Partida ${dados.r} de ${dados.total}`), h("b", {}, A.nome), h("span", {}, A.regra))); e.style.setProperty("--a", A.ceu[0]); e.style.setProperty("--b", A.lado); return e; };
  function pegarRetratos() { // um retrato 3D de cada pião, na cor da pessoa
    if (!retratos) retratos = PIOES.map((p, k) => { const c = h("canvas", { width: 112, height: 112, "aria-hidden": "true" }); try { cena.retrato(k, cores[Math.max(0, eu)], c); return c; } catch { return h("i", {}, p.emoji); } }); return retratos;
  }
  let pausaEra = "";
  function mostrarPausa() {
    pausa.hidden = false; const id = jogo ? gente[eu].id : null, pronto = jogo && dados.prontos.includes(id), meu = jogo ? dados.pioes[eu] : -1, chave = JSON.stringify([dados.r, dados.prontos, dados.facil, dados.chefe, dados.arena, meu]); if (chave === pausaEra) return; pausaEra = chave;
    if (!amostra || amostra.cfg.arena !== dados.arena) amostra = criar({ arena: dados.arena, semente: 7 + dados.r, n: gente.length, pioes: dados.pioes, gente: gente.map(() => true), facil: gente.map(() => false), familia: false, calmo: false, lugar: gente.map((_, i) => i) });
    const partes = [], u = dados.ult, foco = pausa.contains(document.activeElement) ? document.activeElement.dataset.f : null;
    if (u) {
      const ordem = gente.map((_, i) => i).sort((a, b) => dados.pontos[b] - dados.pontos[a] || u.lugar[a] - u.lugar[b]), mostra = jogo ? [...new Set([...ordem.slice(0, 4), ...(ordem.indexOf(eu) > 3 ? [eu] : [])])] : ordem;
      partes.push(h("div", { class: "pia-placar" }, h("h2", {}, u.texto), h("ol", { class: mostra.length > 8 ? "muitos" : "" }, mostra.map((i) => h("li", { class: i === eu ? "minha" : "", cor: cores[i] }, h("i", {}, `${1 + gente.filter((_, q) => dados.pontos[q] > dados.pontos[i]).length}º`), carinha(gente[i].boneco), h("span", {}, gente[i].nome), h("small", {}, dados.ganhou[i] ? `+${dados.ganhou[i]}` : ""), h("b", {}, String(dados.pontos[i])))))));
    }
    const falta = gente.filter((g) => g.id && !dados.prontos.includes(g.id)).length, prox = h("div", { class: "pia-proxima" }, cartao(), !jogo && h("p", { class: "pia-dica" }, "💡 " + ARENAS[dados.arena].dica));
    if (jogo) {
      const P = PIOES[meu], b = barras(meu), rs = pegarRetratos();
      prox.append(h("div", { class: "pia-grade", role: "group", "aria-label": "Escolha o seu pião" }, PIOES.map((p, k) => h("button", { type: "button", "data-f": "p" + k, "aria-label": p.nome, "aria-pressed": String(k === meu), onclick: () => { guarda(G_PIAO, String(k)); api.enviar("piao", k); } }, rs[k]))),
        h("div", { class: "pia-ficha" }, h("div", {}, h("b", {}, P.nome), h("span", {}, P.frase)), h("dl", {}, BARRAS.map((n, k) => h("div", {}, h("dt", {}, n), h("dd", { "aria-label": `${b[k]} de 5` }, Array.from({ length: 5 }, (_, q) => h("i", { class: q < b[k] ? "sim" : "" }))))))));
      const facil = !dados.facilDeTodos && h("button", { type: "button", "data-f": "facil", class: "bt pia-facil", "aria-pressed": String(dados.facil), onclick: () => { guarda(G_FACIL, dados.facil ? "0" : "1"); api.enviar("facil", !dados.facil); } }, dados.facil ? "🐢 Fácil para mim: ligado" : "🐢 Fácil para mim: desligado");
      partes.push(prox, h("div", { class: "pia-pe" }, facil, h("button", { type: "button", "data-f": "pronto", class: "bt forte pia-pronto", disabled: pronto, onclick: () => api.enviar("pronto") }, pronto ? (falta ? `Esperando ${falta}` : "Vamos!") : "Pronto!"), dados.chefe && pronto && falta > 0 && h("button", { type: "button", class: "bt", onclick: () => api.enviar("seguir") }, "Começar já ▶")));
    } else partes.push(prox, h("p", { class: "pia-dica" }, falta ? `Falta ${falta} ${falta === 1 ? "pessoa tocar" : "pessoas tocarem"} em Pronto` : "Vamos!"));
    pausa.replaceChildren(...partes); if (foco) pausa.querySelector(`[data-f="${foco}"]`)?.focus({ preventScroll: true });
  }
  if (jogo && dados.fase === "pausa" && !dados.ult) { if (!dados.facil && !dados.facilDeTodos && le(G_FACIL) === "1") api.enviar("facil", true); const k = le(G_PIAO); if (k !== null && PIOES[k] && Number(k) !== dados.pioes[eu]) api.enviar("piao", Number(k)); }

  // ---------- cada quadro ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function painel(w, em) {
    const n = w.j.filter(noJogo).length; if (unica) { const r = Math.max(0, Math.ceil((FAMILIA_LONGA - Math.max(0, w.passo)) / 30)), v = jogo ? w.j[eu].vidas : 0; if (dados.familia) poe(rodada, `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`); else if (jogo) { poe(rodada, v ? `❤️ ${v}` : "⚪"); rodada.setAttribute("aria-label", `${v} ${v === 1 ? "vida" : "vidas"}`); } } poe(quantos, dados.familia ? "Família" : `🌀 ${n}`); quantos.setAttribute("aria-label", `${n} girando`); const falta = w.q.length && w.an < 4 ? w.q[w.an + 1] - w.passo : 1e9, cai = falta <= AVISO && falta > 0 && !w.fimEm; if (cai && placa.hidden) barulho("alerta", 0.8); const morno = dados.mata && w.passo < AQUECE && !w.fimEm; placa.hidden = !cai && !morno; placa.classList.toggle("morno", morno); poe(placa, morno ? "Aquecimento: ninguém sai ainda" : "⚠️ A borda vai cair!");
    if (jogo) {
      const j = w.j[eu], gira = j.vivo === GIRANDO && cliente.tempo > 0; giro.hidden = !gira; if (gira) { giroV.style.transform = `scaleX(${Math.max(0, j.g / 100)})`; const fraco = j.g < 28; giro.classList.toggle("fraco", fraco); poe(giroT, fraco ? "Pegue uma cordinha!" : "Giro"); if (fraco && !w.fimEm && em - fracoEm > 900) { fracoEm = em; barulho("fraco", 0.6); } }
      derrubou.hidden = !j.der; poe(derrubou, `💥 ${j.der}`); dedo.hidden = !(jogou < 1 && cliente.tempo > 0 && j.vivo === GIRANDO && !controles?.dedo && !w.fimEm);
    } else { const ch = JSON.stringify([w.j.map((j) => [j.vivo, j.der, j.vidas, Math.round(j.g / 4)]), dados.r]); if (ch !== ladoEra) { ladoEra = ch; const fam = dados.familia, ordem = gente.map((_, i) => i).sort((a, b) => (fam ? w.j[b].der - w.j[b].quedas - w.j[a].der + w.j[a].quedas : (noJogo(w.j[b]) ? 1e6 + w.j[b].vidas : w.j[b].saiu) - (noJogo(w.j[a]) ? 1e6 + w.j[a].vidas : w.j[a].saiu)) || a - b); lado.replaceChildren(...ordem.map((i) => { const j = w.j[i], e = h("li", { class: noJogo(j) ? "" : "saiu", cor: cores[i] }, carinha(gente[i].boneco), h("span", {}, gente[i].nome), h("b", {}, (unica && !fam && j.vidas ? `❤️${j.vidas} ` : "") + (j.der ? `💥${j.der}` : ""))); e.style.setProperty("--g", j.vivo === GIRANDO ? j.g / 100 : 0); return e; })); lado.style.setProperty("--n", gente.length); } }
  }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 75) return; const m = [...quadros].sort((a, b) => a - b)[37]; quadros = []; if (m > 23 && document.visibilityState === "visible" && cena?.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (!cena || document.hidden) return; const t0 = performance.now();
    if (cliente) {
      controles?.olharControle(); cliente.quadro(dt); const t = cliente.tempo, falta = Math.ceil((-t * PASSO) / 1000), c = falta > 0 ? (falta <= 3 ? String(falta) : "") : t < 24 ? "Já!" : ""; if (c !== contaEra) { contaEra = c; poe(conta, c); conta.hidden = !c; if (c) barulho(c === "Já!" ? "ja" : "conta"); }
      cena.quadro({ w: cliente.visto, pos: cliente.pos, frac: cliente.fracao, dt: dt / 1000, tempo: em / 1000, eu, mira: controles?.mira() ?? null }); if (em - paineis > 90) { paineis = em; painel(cliente.visto, em); }
    } else if (amostra) cena.quadro({ w: amostra, pos: amostra.j, frac: 1, dt: dt / 1000, tempo: em / 1000, eu: -1, mostrando: true });
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } quadrosMs.push(performance.now() - t0); if (quadrosMs.length > 120) quadrosMs.shift(); if (dt < 240) nitidez(dt);
  }
  const chegou = ({ detail }) => { if (cliente) cliente.chegou(detail); };
  addEventListener("bp-vivo", chegou); if (jogo) document.documentElement.classList.add("pia-cheia"); arrumar(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora (testes e ferramentas): nada aqui muda o jogo.
  raiz.prova = () => ({ fase: dados.fase, r: dados.r, arena: dados.arena, eu, passo: cliente?.certo?.passo, visto: cliente?.visto.passo, agora: cliente?.tempo, pos: cliente?.pos.map((p) => [p.x, p.y, p.z]), vivos: cliente?.visto.j.map((j) => j.vivo), vidas: cliente?.visto.j.map((j) => j.vidas), giro: jogo ? cliente?.visto.j[eu].g : null, corrige: cliente?.corrige, diferentes: cliente?.diferentes, jogou, nivel: cena?.nivel, chamadas: cena?.r.info.render.calls, triangulos: cena?.r.info.render.triangles, geos: cena?.r.info.memory.geometries, ms: quadrosMs.reduce((a, b) => a + b, 0) / (quadrosMs.length || 1) });
  raiz.mundo = () => cliente?.visto;
  return {
    atualizar(d) { const era = dados; dados = d; if (era.fase !== d.fase || era.r !== d.r || era.t0 !== d.t0) arrumar(); else if (d.fase === "pausa") mostrarPausa(); fecha.hidden = !d.chefe || d.fase !== "corrida"; },
    desmontar() { vivo = false; removeEventListener("bp-vivo", chegou); tela.removeEventListener("webglcontextlost", perdeu); vigia.disconnect(); controles?.soltar(); cena?.soltar(); calar(); document.documentElement.classList.remove("pia-cheia"); },
  };
}
