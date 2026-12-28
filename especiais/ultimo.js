// Último de Pé na tela: o aparelho é o jogo inteiro (tela cheia, seguindo o próprio boneco); a TV, se houver, só assiste à arena toda.
import { ARENAS, NOMES_TEMAS } from "./ultimo/arenas.js?v=76cacd76d3";
import { Cena, NIVEIS, pintarSimbolo } from "./ultimo/cena.js?v=76cacd76d3";
import { Cliente } from "./ultimo/cliente.js?v=76cacd76d3";
import { PASSO } from "./ultimo/conta.js?v=76cacd76d3";
import { Controles } from "./ultimo/controles.js?v=76cacd76d3";
import { criar, lugares, noJogo } from "./ultimo/motor.js?v=76cacd76d3";
import { barulho, calar } from "./ultimo/som.js?v=76cacd76d3";
import { TEMAS } from "./ultimo/temas.js?v=76cacd76d3";
import { boneco as carinha, corDe, h } from "../comum/h.js?v=76cacd76d3";

export const css = true;
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const PODER = ["⬆️ Pulo alto!", "🦶 Pé firme!", "🎈 Balão: salva uma queda!", "⚡ Mais rápido!"], EMOJI = ["🍰", "🍰", "🍮", "🧊", "🌬️", "🍧", "🏝️", "🌊", "🏖️", "⚖️", "🎠", "🧹", "🔣", "🎳", "🧠", "🎈", "☁️", "🏛️", "🌙", "☄️", "🚦", "➡️", "🚪", "🔢"];
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo
const GAVETA = "bp-ultimo-facil";

export function montar(el, dados, api) {
  const unica = dados.total === 1, eu = dados.eu, jogo = eu >= 0, { gente } = dados, cores = gente.map((g, i) => (dados.equipes ? dados.equipes[dados.lados[i]].cor : corDe(g.boneco)));
  const tela = h("canvas", { class: "ult-tela", "aria-label": jogo ? "A arena. Arraste o dedo para andar." : "A arena inteira" });
  const rodada = h("b", { class: "ult-rodada" }), dePe = h("b", { class: "ult-depe" }), alto = h("div", { class: "ult-alto" }, rodada, dePe), sinal = h("canvas", { width: 80, height: 80 }), placaV = h("span"), placaT = h("b"), placa = h("div", { class: "ult-placa", role: "status", hidden: true }, sinal, placaV, placaT);
  const aviso = h("div", { class: "ult-aviso", role: "status", hidden: true }), conta = h("div", { class: "ult-conta", hidden: true }), lado = h("ol", { class: "ult-lado" }), pausa = h("section", { class: "ult-pausa ult-rola", hidden: true }), problema = h("div", { class: "ult-sem3d", role: "alert", hidden: true });
  const fecha = h("button", { type: "button", class: "ult-acaba", "aria-label": "Acabar", hidden: true, onclick: () => { menu.hidden = !menu.hidden; } }, "🏁");
  const menu = h("div", { class: "ult-menu", role: "group", hidden: true }, h("b", {}, "Acabar agora?"), ...(unica ? [["Acabar a partida", "acabar"]] : [["Só esta partida", "acabarRodada"], ["O campeonato inteiro", "acabar"]]).map(([t, a]) => h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar(a); } }, t)), h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando"));
  const raiz = h("div", { class: "ult " + (jogo ? "ult-jogo" : "ult-tv"), cor: jogo ? cores[eu] : null }, tela, alto, placa, lado, aviso, conta, pausa, problema, jogo && fecha, jogo && menu);
  el.append(raiz);
  let cliente = null, cena = null, controles = null, vivo = true, ultimo = 0, quadros = [], amostra = null, avisoAte = 0, contaEra = null, ladoEra = "", placaEra = "", paineis = 0, girou = 0, quadrosMs = [];

  // ---------- 3D ----------
  function ligar3d() {
    try { cena = new Cena(tela, { palco: !jogo, nivel: nivelBom }); } catch (e) { console.warn("ultimo: sem 3D", String(e?.message ?? e)); problema.replaceChildren(h("b", {}, "Este aparelho não abriu o 3D"), h("span", {}, "Feche outras abas ou jogos e tente de novo. Se não der, entre na sala por outro navegador."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); problema.hidden = false; return; }
    cena.turma(gente.map((g, i) => ({ boneco: g.boneco, cor: cores[i], nome: g.id && i !== eu ? g.nome : null })));
  }
  const perdeu = (ev) => { ev.preventDefault(); if (!vivo) return; problema.replaceChildren(h("b", {}, "O desenho parou"), h("span", {}, "O aparelho precisou da memória. O jogo continua na sala."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Voltar ao jogo")); problema.hidden = false; };
  tela.addEventListener("webglcontextlost", perdeu); ligar3d();
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena?.medir(r.width, r.height); }); vigia.observe(tela);

  // ---------- o que acontece vira som, tremida e aviso ----------
  const avisar = (texto, ms = 1700, classe = "") => { aviso.textContent = texto; aviso.className = "ult-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const perto = (x, z) => { if (!jogo) return 0.5; const p = cliente.pos[eu]; return Math.max(0, 1 - Math.hypot(p.x - x, p.z - z) / 11) * 0.7; };
  function aoVisto(e, w) { if (e.i !== eu || !jogo) return; const j = w.j[eu]; if (["pulo", "quica", "agarra", "subiu", "empurra", "pousa"].includes(e.t)) barulho(e.t); if (e.t === "empurra") cena && (cena.gente[eu].soco = 1); if (e.t === "agarra") { vibra(20); avisar("Segurou! Pule para subir", 1400, "bom"); } if (e.t === "pousa") cena?.estoura(j.x, j.y, j.z, BR, 5, 1.6, 0.6); }
  const BR = { r: 1, g: 1, b: 1 };
  function aoCerto(e, w) {
    const j = e.i >= 0 ? w.j[e.i] : null, meu = e.i === eu && jogo, v = j ? perto(j.x, j.z) : 0.5, g = cena?.gente[e.i];
    if (e.t === "foi") { const x = w.P.x[e.k], z = w.P.z[e.k]; barulho("foi", perto(x, z)); return; }
    if (e.t === "racha") return barulho("racha", meu ? 0.9 : v * 0.6); if (e.t === "apito") { barulho("apito"); return; } if (e.t === "tchum") { barulho("tchum", 0.3 + perto(e.x, e.z)); cena?.estoura(e.x, 0.3, e.z, { r: 1, g: 0.75, b: 0.85 }, 10, 4); return; }
    if (e.t === "bate") { barulho("bate", meu ? 1 : v); cena?.estoura(j.x, j.y + 0.6, j.z, { r: 1, g: 0.85, b: 0.2 }, 6, 3, 0.7); if (meu) { vibra(40); if (e.por >= 0 && e.por !== eu) avisar(`${gente[e.por].nome} empurrou você!`, 1100, "ruim"); } }
    else if (e.t === "caiu") {
      barulho("caiu", meu ? 1 : 0.5); if (g) cena.estoura(e.x, e.y + 1, e.z, g.cor, 12, 4); if (meu) { vibra([90, 50, 90]); const r = unica && !dados.familia ? j.vidas : 0; avisar(dados.familia ? "Opa! Já já você volta." : r ? (r === 1 ? "Opa! Última vida!" : `Opa! Restam ${r} vidas.`) : dados.mata ? "Você está fora! Virou nuvem: ajude ou atrapalhe." : "Você virou nuvem! Ajude ou atrapalhe.", 2200, "ruim"); controles && trocarBotoes(!dados.familia && !r); }
      else if (e.por === eu && jogo) avisar(`Você derrubou ${gente[e.i].nome}!`, 1500, "bom"); else if (!jogo) avisar(e.por >= 0 ? `${gente[e.por].nome} derrubou ${gente[e.i].nome}!` : `${gente[e.i].nome} caiu!`, 1600);
    } else if (e.t === "salvo") { if (meu) avisar(e.balao ? "O balão salvou você!" : "Essa não valeu! Tente de novo.", 1800, "bom"); }
    else if (e.t === "volta") { barulho("volta", meu ? 1 : 0.2); if (meu) trocarBotoes(false); } else if (e.t === "poder") { barulho("poder", meu ? 1 : v * 0.5); if (meu) avisar(PODER[e.p], 1500, "bom"); } else if (e.t === "gelatina") { barulho("gelatina", meu ? 1 : v); if (meu) avisar(e.n > 1 ? "Boing! Mais 2 e você afunda." : "Boing! Mais 1 e você afunda.", 1500, "ruim"); }
    else if (e.t === "ponte" || e.t === "sopro") { barulho(e.t, meu ? 1 : 0.4); if (e.t === "sopro") cena?.estoura(j.x, w.P.alto + 2, j.z, BR, 14, 4, 1); }
    else if (e.t === "empurra" && !meu) { if (g) g.soco = 1; } else if (["pulo", "quica"].includes(e.t) && !meu) barulho(e.t, v * 0.25);
    if (e.t === "subita") { barulho("apito"); vibra([60, 40, 60]); avisar("Agora quem cai não volta!", 3000, "ruim"); }
    if (e.t === "venceu") { const l = lugares(w), q = w.j.flatMap((o, i) => (noJogo(o) && !l[i] ? [i] : [])); api.som("fim", 0.7); if (q.length) avisar(q.includes(eu) ? "Você é o último de pé!" : dados.equipes ? `${dados.equipes[dados.lados[q[0]]].nome} ficou de pé!` : `${gente[q[0]].nome} ficou de pé!`, 2600, "bom"); for (const i of q) cena?.estoura(w.j[i].x, w.j[i].y + 1.2, w.j[i].z, { r: 1, g: 0.8, b: 0.1 }, 30, 6, 1.2); if (q.includes(eu)) vibra([40, 40, 40, 40, 120]); }
  }
  function trocarBotoes(nuvem) { if (!controles) return; raiz.classList.toggle("nuvem", nuvem); const p = controles.bPula, m = controles.bEmp; p.firstChild.textContent = nuvem ? "🌈" : "⬆️"; p.lastChild.textContent = nuvem ? "Ponte" : "Pular"; m.firstChild.textContent = nuvem ? "💨" : "✋"; m.lastChild.textContent = nuvem ? "Sopro" : "Empurrar"; p.setAttribute("aria-label", nuvem ? "Fazer uma ponte de nuvem" : "Pular"); m.setAttribute("aria-label", nuvem ? "Soprar quem está embaixo" : "Empurrar"); }

  // ---------- as fases ----------
  function arrumar() {
    const correndo = dados.fase === "contagem" || dados.fase === "corrida", mudou = cliente?.r !== dados.r || !cliente;
    if (correndo && mudou) {
      cliente = new Cliente({ cfg: dados.cfg, r: dados.r, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto }); amostra = null; contaEra = null; aviso.hidden = true; avisoAte = 0; cliente.pedir(); trocarBotoes(false);
      if (jogo && !controles) controles = new Controles(raiz, tela, (c) => { if (cliente && (dados.fase === "contagem" || dados.fase === "corrida")) cliente.apertar(dados.fase === "contagem" && cliente.passoAgora() < -5 ? c & 0 : c); });
      cena?.arena(cliente.visto); const A = ARENAS[dados.arena]; avisar(A.regra, Math.max(1500, dados.t0 - api.agora() + 1500), "regra");
    } else if (cliente && correndo) cliente.t0 = dados.t0;
    if (dados.fase === "pausa") { if (controles) { controles.soltar(); controles = null; } cliente = null; aviso.hidden = true; mostrarPausa(); } else pausa.hidden = true;
    raiz.dataset.fase = dados.fase; fecha.hidden = !dados.chefe || dados.fase !== "corrida"; if (fecha.hidden) menu.hidden = true; rodada.textContent = unica ? "" : `${dados.r} de ${dados.total}`; rodada.hidden = unica && (!jogo || dados.familia); ladoEra = ""; placa.hidden = true; placaEra = "";
  }
  const cartao = (a, extra = {}) => { const A = ARENAS[a], t = TEMAS[A.tema]; const e = h(extra.onclick ? "button" : "div", { class: "ult-cartao " + (extra.class ?? ""), type: extra.onclick ? "button" : undefined, onclick: extra.onclick, "aria-pressed": extra.onclick ? String(!!extra.marcada) : undefined }, h("i", { "aria-hidden": "true" }, EMOJI[a]), h("div", {}, h("small", {}, NOMES_TEMAS[A.tema]), h("b", {}, A.nome), h("span", {}, A.regra)), extra.votos ? h("em", {}, String(extra.votos)) : null); e.style.setProperty("--a", t.ceu[0]); e.style.setProperty("--b", t.mar[0]); return e; };
  let pausaEra = "";
  function mostrarPausa() {
    pausa.hidden = false; const id = jogo ? gente[eu].id : null, pronto = jogo && dados.prontos.includes(id), chave = JSON.stringify([dados.r, dados.votos, dados.prontos, dados.facil, dados.chefe, dados.arena]); if (chave === pausaEra) return; pausaEra = chave;
    if (!amostra || amostra.cfg.arena !== dados.arena) amostra = criar({ arena: dados.arena, semente: 7 + dados.r, n: gente.length, lados: dados.lados, gente: gente.map(() => true), facil: gente.map(() => false), familia: false, poderes: false, calmo: false, lugar: gente.map((_, i) => i) });
    const partes = [], u = dados.ult;
    if (u) {
      const ordem = gente.map((_, i) => i).sort((a, b) => (dados.equipes ? 0 : dados.pontos[b] - dados.pontos[a]) || u.lugar[a] - u.lugar[b]), mostra = jogo ? [...new Set([...ordem.slice(0, 4), ...(ordem.indexOf(eu) > 3 ? [eu] : [])])] : ordem;
      partes.push(h("div", { class: "ult-placar" }, h("h2", {}, u.texto), dados.equipes ? h("div", { class: "ult-times" }, dados.equipes.map((t, i) => h("b", { cor: t.cor }, `${t.nome} ${dados.times[i]}`))) : h("ol", { class: mostra.length > 8 ? "muitos" : "" }, mostra.map((i) => h("li", { class: i === eu ? "minha" : "", cor: cores[i] }, h("i", {}, `${1 + gente.filter((_, q) => dados.pontos[q] > dados.pontos[i]).length}º`), carinha(gente[i].boneco), h("span", {}, gente[i].nome), h("small", {}, dados.ganhou[i] ? `+${dados.ganhou[i]}` : ""), h("b", {}, String(dados.pontos[i])))))));
    }
    const conta = (a) => Object.values(dados.votos).filter((v) => v === a).length, meu = dados.votos[id]; let corpo;
    if (dados.modo === "voto" && jogo) corpo = [h("h3", {}, "Vote na arena"), h("div", { class: "ult-opcoes" }, dados.opcoes.map((a) => cartao(a, { onclick: () => api.enviar("voto", a), marcada: meu === a, class: meu === a ? "marcada" : "", votos: conta(a) })))];
    else if (dados.modo === "voto") corpo = [h("h3", {}, "Votem na arena"), h("div", { class: "ult-opcoes" }, dados.opcoes.map((a) => cartao(a, { votos: conta(a) })))];
    else if (dados.modo === "dono" && dados.chefe) corpo = [h("h3", {}, "Escolha a arena"), h("div", { class: "ult-grade ult-rola" }, ARENAS.map((A, a) => { const b = h("button", { type: "button", class: (dados.vistas.includes(a) ? "ja " : "") + (dados.arena === a ? "marcada" : ""), onclick: () => api.enviar("voto", a) }, h("i", { "aria-hidden": "true" }, EMOJI[a]), h("span", {}, A.nome)); b.style.setProperty("--a", TEMAS[A.tema].ceu[0]); return b; }))];
    else if (dados.modo === "dono") corpo = [h("h3", {}, "O anfitrião está escolhendo a arena"), cartao(dados.arena)];
    else corpo = [h("h3", {}, unica ? (dados.familia ? "Todos voltam. Caia menos e vença!" : dados.mata ? "Uma vida só: caiu, saiu. O último de pé vence!" : `${ARENAS[dados.arena].vidas ?? 3} vidas para cada um. O último de pé vence!`) : `Partida ${dados.r} de ${dados.total}`), cartao(dados.arena), h("p", { class: "ult-dica" }, "💡 " + ARENAS[dados.arena].dica)];
    const falta = gente.filter((g) => g.id && !dados.prontos.includes(g.id)).length;
    const facil = jogo && !dados.facilDeTodos && h("button", { type: "button", class: "bt ult-facil", "aria-pressed": String(dados.facil), onclick: () => { try { localStorage.setItem(GAVETA, dados.facil ? "0" : "1"); } catch { /* navegação privada */ } api.enviar("facil", !dados.facil); } }, dados.facil ? "🐢 Fácil para mim: ligado" : "🐢 Fácil para mim: desligado");
    partes.push(h("div", { class: "ult-proxima" }, ...corpo));
    if (jogo) partes.push(h("div", { class: "ult-pe" }, facil, dados.modo !== "sorteio" ? null : h("button", { type: "button", class: "bt forte ult-pronto", disabled: pronto, onclick: () => api.enviar("pronto") }, pronto ? (falta ? `Esperando ${falta}` : "Vamos!") : "Pronto!"), dados.chefe && (pronto || dados.modo !== "sorteio") && falta > 0 && h("button", { type: "button", class: "bt" + (dados.modo === "sorteio" ? "" : " forte"), onclick: () => api.enviar("seguir") }, "Começar já ▶"))); else partes.push(h("p", { class: "ult-dica" }, falta ? `Falta ${falta} ${falta === 1 ? "pessoa tocar" : "pessoas tocarem"} no aparelho` : "Vamos!"));
    pausa.replaceChildren(...partes.flat());
  }
  if (jogo && !dados.facil && !dados.facilDeTodos) try { if (localStorage.getItem(GAVETA) === "1") api.enviar("facil", true); } catch { /* navegação privada */ }

  // ---------- cada quadro ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function painel(w) {
    const fam = dados.familia, dentro = w.j.filter((j) => j.vivo !== 0).length; if (unica && jogo && !fam) { const v = w.j[eu].vidas; poe(rodada, v && w.j[eu].vivo ? "❤️ " + v : "☁️"); rodada.setAttribute("aria-label", `${v} ${v === 1 ? "vida" : "vidas"}`); } poe(dePe, fam ? (jogo ? `Quedas: ${w.j[eu].quedas}` : "Família") : `${dentro} ${unica ? "no jogo" : "de pé"}`);
    const s = cliente.tempo > 0 && !w.fimEm ? ARENAS[dados.arena].placa?.(w) : null, chave = s ? JSON.stringify(s) : w.passo > w.ap0 && !w.fimEm ? "aperto" : ""; if (chave !== placaEra) {
      placaEra = chave; const q = s ?? (chave ? { v: "O chão está acabando!", alerta: true } : null); placa.hidden = !q; if (q) {
        poe(placaV, q.v ?? ""); poe(placaT, q.tempo ? String(q.tempo) : ""); placa.classList.toggle("alerta", !!q.alerta); const x = sinal.getContext("2d"); x.clearRect(0, 0, 80, 80); sinal.hidden = q.s === undefined && !q.seta; if (q.s !== undefined) pintarSimbolo(x, q.s, 40, 74, q.s === 5 ? "#ff4b4b" : "#ffd23d"); if (q.seta) { x.save(); x.translate(40, 40); x.rotate(Math.atan2(q.seta[1], q.seta[0])); x.beginPath(); for (const [a, b] of [[-32, -10], [2, -10], [2, -28], [36, 0], [2, 28], [2, 10], [-32, 10]]) x.lineTo(a, b); x.closePath(); x.fillStyle = "#ffd23d"; x.lineWidth = 6; x.strokeStyle = "#2a1f4a"; x.stroke(); x.fill(); x.restore(); } if (q.tempo && q.tempo <= 3) barulho("conta", 0.5);
      }
    }
    if (!jogo) { const ch = JSON.stringify([w.j.map((j) => [j.vivo, j.quedas, j.vidas]), dados.r]); if (ch !== ladoEra) { ladoEra = ch; const ordem = gente.map((_, i) => i).sort((a, b) => (fam ? w.j[a].quedas - w.j[b].quedas : (w.j[b].vivo ? 1e6 + w.j[b].vidas : w.j[b].saiu) - (w.j[a].vivo ? 1e6 + w.j[a].vidas : w.j[a].saiu)) || dados.pontos[b] - dados.pontos[a]); lado.replaceChildren(...ordem.map((i) => h("li", { class: w.j[i].vivo === 0 ? "saiu" : "", cor: cores[i] }, carinha(gente[i].boneco), h("span", {}, gente[i].nome), h("b", {}, fam ? (w.j[i].quedas ? `caiu ${w.j[i].quedas}` : "") : w.j[i].vivo === 0 ? "☁️" : unica ? "❤️" + w.j[i].vidas : "")))); lado.style.setProperty("--n", gente.length); } }
  }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 75) return; const m = [...quadros].sort((a, b) => a - b)[37]; quadros = []; if (m > 23 && document.visibilityState === "visible" && cena?.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (!cena || document.hidden) return; const t0 = performance.now();
    if (cliente) {
      controles?.olharControle(); cliente.quadro(dt); const t = cliente.tempo, falta = Math.ceil((-t * PASSO) / 1000), c = falta > 0 ? (falta <= 3 ? String(falta) : "") : t < 24 ? "Já!" : ""; if (c !== contaEra) { contaEra = c; poe(conta, c); conta.hidden = !c; if (c) barulho(c === "Já!" ? "vai" : "conta"); }
      cena.quadro({ w: cliente.visto, certo: cliente.certo, pos: cliente.pos, frac: cliente.fracao, dt: dt / 1000, tempo: em / 1000, eu }); if (em - paineis > 100) { paineis = em; painel(cliente.visto); }
    } else if (amostra && em - girou > (NIVEIS[cena.nivel].volta ? 0 : 60)) { girou = em; cena.quadro({ w: amostra, certo: null, pos: amostra.j, frac: 1, dt: dt / 1000, tempo: em / 1000, eu: -1, mostrando: true }); }
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } quadrosMs.push(performance.now() - t0); if (quadrosMs.length > 120) quadrosMs.shift(); if (dt < 240) nitidez(dt);
  }
  const chegou = ({ detail }) => { if (cliente) cliente.chegou(detail); };
  addEventListener("bp-vivo", chegou); if (jogo) document.documentElement.classList.add("ult-cheia"); arrumar(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora (testes e ferramentas): nada aqui muda o jogo.
  raiz.prova = () => ({ fase: dados.fase, r: dados.r, arena: dados.arena, eu, passo: cliente?.certo?.passo, visto: cliente?.visto.passo, agora: cliente?.tempo, pos: cliente?.pos.map((p) => [p.x, p.y, p.z]), vivos: cliente?.visto.j.map((j) => j.vivo), vidas: cliente?.visto.j.map((j) => j.vidas), k: jogo ? cliente?.visto.j[eu].k : null, quedas: cliente?.visto.j.map((j) => j.quedas), corrige: cliente?.corrige, diferentes: cliente?.diferentes, nivel: cena?.nivel, chamadas: cena?.r.info.render.calls, triangulos: cena?.r.info.render.triangles, geos: cena?.r.info.memory.geometries, ms: quadrosMs.reduce((a, b) => a + b, 0) / (quadrosMs.length || 1) });
  raiz.mundo = () => cliente?.visto;
  return {
    atualizar(d) { const era = dados; dados = d; if (era.fase !== d.fase || era.r !== d.r || era.t0 !== d.t0) arrumar(); else if (d.fase === "pausa") mostrarPausa(); fecha.hidden = !d.chefe || d.fase !== "corrida"; },
    desmontar() { vivo = false; removeEventListener("bp-vivo", chegou); tela.removeEventListener("webglcontextlost", perdeu); vigia.disconnect(); controles?.soltar(); cena?.soltar(); calar(); document.documentElement.classList.remove("ult-cheia"); },
  };
}
