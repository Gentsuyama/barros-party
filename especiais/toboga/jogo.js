// Toboágua Maluco na tela: o aparelho é o jogo inteiro (tela cheia, atrás do próprio boneco); a TV, se houver, só assiste a quem está na frente.
import { Cena, NIVEIS } from "./cena.js?v=54c78d4f9d";
import { Cliente } from "./cliente.js?v=54c78d4f9d";
import { Controles } from "./controles.js?v=54c78d4f9d";
import { TEMAS } from "./enfeites.js?v=54c78d4f9d";
import { AGUA, AR, CHEGOU, criar, faltaFechar, feito, janelas, lugares, naJanela, PASSO, seg } from "./motor.js?v=54c78d4f9d";
import { NOMES_TEMAS, PERCURSOS } from "./percursos.js?v=54c78d4f9d";
import { barulho, calar, correnteza } from "./som.js?v=54c78d4f9d";
import { boneco as carinha, corDe, h } from "../../comum/h.js?v=54c78d4f9d";
import { projetar, seguidor } from "../../comum/seguir.js?v=54c78d4f9d";

const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const EMOJI = ["🐍", "🐌", "🌊", "🌀"], CARA = ["🏝️", "🍭", "🐧", "🪐"], GAVETA = "bp-toboga-facil", cem = (t) => t.toFixed(1).replace(".", ",");
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo

export function montar(el, dados, api) {
  const eu = dados.eu, jogo = eu >= 0, unica = dados.total === 1, { gente } = dados, cores = gente.map((g) => corDe(g.boneco));
  const tela = h("canvas", { class: "tob-tela", "aria-label": jogo ? "O toboágua. Arraste o dedo para os lados." : "A corrida no toboágua" });
  const lugarE = h("b", { class: "tob-lugar" }), relogio = h("b", { class: "tob-relogio" }), alto = h("div", { class: "tob-alto" }, lugarE, relogio), trilho = h("div", { class: "tob-trilho", "aria-hidden": "true" }), pontos = gente.map((g, i) => { const e = h("i", { class: i === eu ? "eu" : "", cor: cores[i] }); trilho.append(e); return e; });
  const placa = h("div", { class: "tob-placa", role: "status", hidden: true }), aviso = h("div", { class: "tob-aviso", role: "status", hidden: true }), conta = h("div", { class: "tob-conta", hidden: true }), lado = h("ol", { class: "tob-lado" }), pausa = h("section", { class: "tob-pausa tob-rola", hidden: true }), problema = h("div", { class: "tob-sem3d", role: "alert", hidden: true });
  const fecha = h("button", { type: "button", class: "tob-acaba", "aria-label": "Acabar", hidden: true, onclick: () => { menu.hidden = !menu.hidden; } }, "🏁");
  const menu = h("div", { class: "tob-menu", role: "group", hidden: true }, h("b", {}, "Acabar agora?"), ...(unica ? [["Sim, acabar", "acabar"]] : [["Só esta partida", "acabarRodada"], ["O campeonato inteiro", "acabar"]]).map(([t, a]) => h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar(a); } }, t)), h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando"));
  const raiz = h("div", { class: "tob " + (jogo ? "tob-jogo" : "tob-tv"), cor: jogo ? cores[eu] : null }, tela, alto, trilho, placa, lado, aviso, conta, pausa, problema, jogo && fecha, jogo && menu);
  el.append(raiz);
  let cliente = null, cena = null, controles = null, vivo = true, ultimo = 0, quadros = [], amostra = null, avisoAte = 0, contaEra = null, ladoEra = "", placaEra = "", paineis = 0, girou = 0, quadrosMs = [], saltou = false;

  // ---------- 3D ----------
  function ligar3d() {
    try { cena = new Cena(tela, { palco: !jogo, nivel: nivelBom }); } catch (e) { console.warn("toboga: sem 3D", String(e?.message ?? e)); problema.replaceChildren(h("b", {}, "Este aparelho não abriu o 3D"), h("span", {}, "Feche outras abas ou jogos e tente de novo. Se não der, entre na sala por outro navegador."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); problema.hidden = false; return; }
    cena.turma(gente.map((g, i) => ({ boneco: g.boneco, cor: cores[i], nome: g.id && i !== eu ? g.nome : null })));
  }
  const perdeu = (ev) => { ev.preventDefault(); if (!vivo) return; problema.replaceChildren(h("b", {}, "O desenho parou"), h("span", {}, "O aparelho precisou da memória. O jogo continua na sala."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Voltar ao jogo")); problema.hidden = false; };
  tela.addEventListener("webglcontextlost", perdeu); ligar3d();
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena?.medir(r.width, r.height); }); vigia.observe(tela);

  // ---------- o que acontece vira som, tremida e aviso ----------
  const avisar = (texto, ms = 1600, classe = "") => { aviso.textContent = texto; aviso.className = "tob-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const BR = { r: 0.85, g: 0.97, b: 1 }, OURO = { r: 1, g: 0.8, b: 0.1 };
  const perto = (i) => { const a = cliente.pos[jogo ? eu : cena?.segue ?? 0], b = cliente.pos[i]; return a && b ? Math.max(0, 1 - Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) / 26) * 0.6 : 0.3; };
  /** O meu boneco, na hora do dedo. */
  function aoVisto(e) { if (e.i !== eu || !jogo) return; const p = cliente.pos[eu]; if (["pulou", "mola", "acelera", "boing", "jato"].includes(e.t)) barulho(e.t); if (e.t === "pulou" || e.t === "mola") { vibra(25); if (!saltou) { saltou = true; avisar("Leve o alvo até o toboágua!", 1500); } } if (e.t === "boing") { vibra(35); cena?.estoura(p.x, p.y + 0.5, p.z, BR, 10, 4); } if (e.t === "pousa") { barulho("pousa"); vibra(20); cena?.estoura(p.x, p.y + 0.3, p.z, BR, 16, 4.5, 1.2); } }
  /** O que a sala confirmou. */
  function aoCerto(e, w) {
    if (e.t === "acabou" || !cena) return; const meu = e.i === eu && jogo, p = cliente.pos[e.i], v = perto(e.i);
    if (e.t === "errou") { barulho("errou", meu ? 1 : v); cena.estoura(e.x, e.y + 1, e.z, BR, 22, 6, 1.4); if (meu) { vibra([70, 40, 70]); avisar("Tchibum! Já já você volta.", 1500, "ruim"); } else if (e.por === eu && jogo) avisar(`Você derrubou ${gente[e.i].nome}!`, 1500, "bom"); }
    else if (e.t === "volta") { if (meu) barulho("volta"); }
    else if (e.t === "atalho") { if (meu) { barulho("atalho"); avisar(e.seg >= 1 ? `Atalho! Ganhou ${cem(e.seg)} segundos` : "Que voo!", 1700, "bom"); cena.estoura(p.x, p.y + 1, p.z, OURO, 24, 5, 1.2); } else if (!jogo && e.i === cena.segue) avisar(`${gente[e.i].nome} pegou um atalho!`, 1500, "bom"); }
    else if (e.t === "bate") { barulho("bate", meu || e.por === eu ? 1 : v); cena.estoura(p.x, p.y + 0.6, p.z, OURO, 7, 3, 0.8); if (meu) vibra(40); }
    else if (e.t === "expulso") { if (meu) avisar(`${gente[e.por].nome} jogou você para fora! Plane!`, 1600, "ruim"); else if (e.por === eu && jogo) avisar(`Fora, ${gente[e.i].nome}!`, 1200, "bom"); }
    else if (e.t === "cima") { barulho("cima", e.por === eu || meu ? 1 : v); if (e.por === eu && jogo) avisar(`Em cima de ${gente[e.i].nome}! Impulso!`, 1500, "bom"); else if (meu) avisar(`${gente[e.por].nome} pousou em você!`, 1200, "ruim"); }
    else if (e.t === "chegou") { barulho("chegou", meu ? 1 : 0.35); const { pis } = w.P; cena.estoura(pis.x, 1, pis.z, BR, 24, 8, 1.6); if (meu) { const l = lugares(w)[eu] + 1; avisar(l === 1 ? "Você chegou primeiro!" : `Você chegou em ${l}º!`, 2600, "bom"); vibra([40, 40, 120]); if (l === 1) api.som("fim", 0.7); } else if (e.n === 1 || !jogo) avisar(`${gente[e.i].nome} chegou em ${e.n}º!`, 1500); }
    else if (!meu && v > 0.1 && ["pulou", "mola", "pousa"].includes(e.t)) { barulho(e.t, v * 0.5); if (e.t === "pousa") cena.estoura(p.x, p.y + 0.3, p.z, BR, 8, 3.5); }
  }

  // ---------- as fases ----------
  function arrumar() {
    const correndo = dados.fase === "contagem" || dados.fase === "corrida", mudou = cliente?.r !== dados.r || !cliente;
    if (correndo && mudou) {
      cliente = new Cliente({ cfg: dados.cfg, r: dados.r, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto }); amostra = null; contaEra = null; aviso.hidden = true; avisoAte = 0; cliente.pedir(); saltou = false;
      if (jogo && !controles) controles = new Controles(raiz, tela, (c) => { if (cliente && (dados.fase === "contagem" || dados.fase === "corrida")) cliente.apertar(c); });
      cena?.percurso(cliente.visto); avisar(PERCURSOS[dados.percurso].dica, Math.max(1500, dados.t0 - api.agora() + 1200), "regra");
      trilho.querySelectorAll("s").forEach((s) => s.remove()); const P = cliente.visto.P; for (const [a, b] of janelas(P)) { const s = h("s"); s.style.bottom = (1 - b / P.L) * 100 + "%"; s.style.height = ((b - a) / P.L) * 100 + "%"; trilho.prepend(s); }
    } else if (cliente && correndo) cliente.t0 = dados.t0;
    if (dados.fase === "pausa") { if (controles) { controles.soltar(); controles = null; } cliente = null; aviso.hidden = true; correnteza(0, false); mostrarPausa(); } else pausa.hidden = true;
    raiz.dataset.fase = dados.fase; fecha.hidden = !dados.chefe || dados.fase !== "corrida"; if (fecha.hidden) menu.hidden = true; ladoEra = ""; placa.hidden = true; placaEra = "";
  }
  const cartao = (a, extra = {}) => { const A = PERCURSOS[a], t = TEMAS[A.tema]; const e = h(extra.onclick ? "button" : "div", { class: "tob-cartao " + (extra.class ?? ""), type: extra.onclick ? "button" : undefined, onclick: extra.onclick, "aria-pressed": extra.onclick ? String(!!extra.marcada) : undefined }, h("i", { "aria-hidden": "true" }, CARA[A.tema]), h("div", {}, h("small", {}, `${EMOJI[A.jeito]} ${NOMES_TEMAS[A.tema]}`), h("b", {}, A.nome), h("span", {}, A.regra)), extra.votos ? h("em", {}, String(extra.votos)) : null); e.style.setProperty("--a", t.piso[0]); return e; };
  const seg = jogo ? null : seguidor({ tela, dentro: raiz, gente, cores, podem: () => (cliente?.visto && dados.fase === "corrida" ? cliente.visto.j.flatMap((j, i) => (j.m !== CHEGOU ? [i] : [])) : []), ponto: (i) => { const p = cliente.pos[i]; return p && cena ? projetar(cena.cam, tela, p.x, p.y + 0.8, p.z) : null; } }); if (seg && cena) cena.fixo = seg.alvo;
  let pausaEra = "";
  function mostrarPausa() {
    pausa.hidden = false; const id = jogo ? gente[eu].id : null, pronto = jogo && dados.prontos.includes(id), chave = JSON.stringify([dados.r, dados.votos, dados.prontos, dados.facil, dados.chefe, dados.percurso]); if (chave === pausaEra) return; pausaEra = chave;
    if (!amostra || amostra.cfg.percurso !== dados.percurso) amostra = criar({ percurso: dados.percurso, semente: 7, n: gente.length, gente: gente.map(() => true), facil: gente.map(() => false), calmo: false, lugar: gente.map((_, i) => i) });
    const partes = [], u = dados.ult;
    if (u) {
      const ordem = gente.map((_, i) => i).sort((a, b) => u.lugar[a] - u.lugar[b]), mostra = jogo ? [...new Set([...ordem.slice(0, 4), ...(ordem.indexOf(eu) > 3 ? [eu] : [])])] : ordem;
      partes.push(h("div", { class: "tob-placar" }, h("h2", {}, u.texto), h("ol", { class: mostra.length > 8 ? "muitos" : "" }, mostra.map((i) => h("li", { class: i === eu ? "minha" : "", cor: cores[i] }, h("i", {}, `${u.lugar[i] + 1}º`), carinha(gente[i].boneco), h("span", {}, gente[i].nome), h("small", {}, u.tempos[i] ? `${cem(u.tempos[i])} s` : ""), h("small", { class: "mais" }, dados.ganhou[i] ? `+${dados.ganhou[i]}` : ""), h("b", {}, String(dados.pontos[i])))))));
    }
    const conta = (a) => Object.values(dados.votos).filter((v) => v === a).length, meu = dados.votos[id]; let corpo;
    if (dados.modo === "voto" && jogo) corpo = [h("h3", {}, "Vote no toboágua"), h("div", { class: "tob-opcoes" }, dados.opcoes.map((a) => cartao(a, { onclick: () => api.enviar("voto", a), marcada: meu === a, class: meu === a ? "marcada" : "", votos: conta(a) })))];
    else if (dados.modo === "voto") corpo = [h("h3", {}, "Votem no toboágua"), h("div", { class: "tob-opcoes" }, dados.opcoes.map((a) => cartao(a, { votos: conta(a) })))];
    else if (dados.modo === "dono" && dados.chefe) corpo = [h("h3", {}, "Escolha o toboágua"), h("div", { class: "tob-grade tob-rola" }, PERCURSOS.map((A, a) => { if (A.longo !== unica) return ""; const b = h("button", { type: "button", class: (dados.vistas.includes(a) ? "ja " : "") + (dados.percurso === a ? "marcada" : ""), onclick: () => api.enviar("voto", a) }, h("i", { "aria-hidden": "true" }, CARA[A.tema]), h("span", {}, A.nome)); b.style.setProperty("--a", TEMAS[A.tema].piso[0]); return b; }))];
    else if (dados.modo === "dono") corpo = [h("h3", {}, "O anfitrião está escolhendo o toboágua"), cartao(dados.percurso)];
    else corpo = [h("h3", {}, unica ? "Vamos descer!" : `🏆 Partida ${dados.r} de ${dados.total}`), cartao(dados.percurso), h("p", { class: "tob-dica" }, "💡 " + PERCURSOS[dados.percurso].dica)];
    const falta = gente.filter((g) => g.id && !dados.prontos.includes(g.id)).length;
    const facil = jogo && !dados.facilDeTodos && h("button", { type: "button", class: "bt tob-facil", "aria-pressed": String(dados.facil), onclick: () => { try { localStorage.setItem(GAVETA, dados.facil ? "0" : "1"); } catch { /* navegação privada */ } api.enviar("facil", !dados.facil); } }, dados.facil ? "🐢 Fácil para mim: ligado" : "🐢 Fácil para mim: desligado");
    partes.push(h("div", { class: "tob-proxima" }, ...corpo));
    if (jogo) partes.push(h("div", { class: "tob-pe" }, facil, dados.modo !== "sorteio" ? null : h("button", { type: "button", class: "bt forte tob-pronto", disabled: pronto, onclick: () => api.enviar("pronto") }, pronto ? (falta ? `Esperando ${falta}` : "Vamos!") : "Pronto!"), dados.chefe && (pronto || dados.modo !== "sorteio") && falta > 0 && h("button", { type: "button", class: "bt" + (dados.modo === "sorteio" ? "" : " forte"), onclick: () => api.enviar("seguir") }, "Começar já ▶"))); else partes.push(h("p", { class: "tob-dica" }, falta ? `Falta ${falta} ${falta === 1 ? "pessoa tocar" : "pessoas tocarem"} no aparelho` : "Vamos!"));
    pausa.replaceChildren(...partes.flat());
  }
  if (jogo && !dados.facil && !dados.facilDeTodos) try { if (localStorage.getItem(GAVETA) === "1") api.enviar("facil", true); } catch { /* navegação privada */ }

  // ---------- cada quadro ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function painel(w) {
    const l = lugares(w), j = jogo ? w.j[eu] : null, P = w.P; poe(lugarE, jogo ? `${l[eu] + 1}º de ${w.j.length}` : unica ? "Toboágua" : `Partida ${dados.r} de ${dados.total}`); poe(relogio, cem(Math.max(0, (j?.m === CHEGOU ? j.T : w.passo) * PASSO) / 1000)); for (const [i, e] of pontos.entries()) e.style.bottom = (1 - feito(w, w.j[i]) / P.L) * 100 + "%";
    // a placa: o que dá para fazer agora
    const f = faltaFechar(w); let q = ""; if (w.fimEm) q = ""; else if (f !== null && f < seg(20)) q = `⏱ Fecha em ${Math.ceil(f / 30)}`; else if (j?.m === AR) q = cena?.mirou ? "🟢 Vai pousar!" : "🔴 Vai errar: vire!"; else if (j?.m === AGUA && w.passo > 60 && !j.firme) { const s = [1, -1].find((k) => naJanela(P, j.s + 4, k)); if (s) q = s > 0 ? "Pule para a direita ➡️" : "⬅️ Pule para a esquerda"; } else if (j?.m === CHEGOU) q = cena?.segue >= 0 ? `👀 ${gente[cena.segue].nome}` : "";
    if (q !== placaEra) { placaEra = q; placa.hidden = !q; placa.textContent = q; placa.className = "tob-placa " + (q.startsWith("🔴") ? "alerta" : q.includes("Pule") || q.startsWith("🟢") ? "boa" : ""); }
    if (!jogo) { const ordem = gente.map((_, i) => i).sort((a, b) => l[a] - l[b]), ch = ordem.join() + w.j.map((o) => o.m).join(""); if (ch !== ladoEra) { ladoEra = ch; lado.replaceChildren(...ordem.map((i) => h("li", { "data-seguir": i, class: i === cena?.segue ? "na-tela" : "", cor: cores[i] }, h("i", {}, String(l[i] + 1)), carinha(gente[i].boneco), h("span", {}, gente[i].nome), h("b", {}, w.j[i].m === CHEGOU ? "🏁" : w.j[i].m === AR ? "🪂" : "")))); lado.style.setProperty("--n", gente.length); } }
  }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 75) return; const m = [...quadros].sort((a, b) => a - b)[37]; quadros = []; if (m > 23 && document.visibilityState === "visible" && cena?.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (!cena || document.hidden) return; const t0 = performance.now();
    if (cliente) {
      controles?.olhar(); cliente.quadro(dt); const t = cliente.tempo, falta = Math.ceil((-t * PASSO) / 1000), c = falta > 0 ? (falta <= 3 ? String(falta) : "") : t < 24 ? "Já!" : ""; if (c !== contaEra) { contaEra = c; poe(conta, c); conta.hidden = !c; if (c) barulho(c === "Já!" ? "vai" : "conta"); }
      const w = cliente.visto; cena.quadro({ w, pos: cliente.pos, dt: dt / 1000, tempo: em / 1000, eu }); if (em - paineis > 100) { paineis = em; painel(w); seg?.pintar(cena.segue); const o = w.j[jogo ? eu : Math.max(0, cena.segue)]; correnteza(o.m === AGUA && w.passo ? Math.min(1, o.v / 20) : o.m === AR ? 0.6 : 0, o.m === AR); }
    } else if (amostra && em - girou > (cena.nivel < 3 ? 0 : 60)) { cena.quadro({ w: amostra, pos: amostra.j, dt: Math.min(100, em - girou) / 1000, tempo: em / 1000, eu: -1, mostrando: true }); girou = em; }
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } quadrosMs.push(performance.now() - t0); if (quadrosMs.length > 120) quadrosMs.shift(); if (dt < 240) nitidez(dt);
  }
  void NIVEIS;
  const chegou = ({ detail }) => { if (cliente) cliente.chegou(detail); };
  addEventListener("bp-vivo", chegou); if (jogo) document.documentElement.classList.add("tob-cheia"); arrumar(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora: nada aqui muda o jogo.
  raiz.prova = () => { const w = cliente?.visto, j = jogo ? w?.j[eu] : null; return { fase: dados.fase, r: dados.r, percurso: dados.percurso, eu, passo: cliente?.certo?.passo, visto: w?.passo, agora: cliente?.tempo, pos: cliente?.pos.map((p) => [p.x, p.y, p.z]), m: j?.m, s: j?.s, u: j?.u, g: j?.g, lugar: w && jogo ? lugares(w)[eu] : null, T: j?.T, ata: j?.nAta, err: j?.nErr, corrige: cliente?.corrige, diferentes: cliente?.diferentes, nivel: cena?.nivel, chamadas: cena?.r.info.render.calls, triangulos: cena?.r.info.render.triangles, geos: cena?.r.info.memory.geometries, ms: quadrosMs.reduce((a, b) => a + b, 0) / (quadrosMs.length || 1) }; };
  raiz.mundo = () => cliente?.visto;
  return {
    atualizar(d) { const era = dados; dados = d; if (era.fase !== d.fase || era.r !== d.r || era.t0 !== d.t0) arrumar(); else if (d.fase === "pausa") mostrarPausa(); fecha.hidden = !d.chefe || d.fase !== "corrida"; },
    desmontar() { vivo = false; seg?.fechar(); removeEventListener("bp-vivo", chegou); tela.removeEventListener("webglcontextlost", perdeu); vigia.disconnect(); controles?.soltar(); cena?.soltar(); calar(); document.documentElement.classList.remove("tob-cheia"); },
  };
}
