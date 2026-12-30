// A partida na tela: junta o cliente, o dedo, a cena e os barulhos.
import { boneco as carinha, corDe, h } from "../../comum/h.js?v=54c78d4f9d";
import { seguidor } from "../../comum/seguir.js?v=54c78d4f9d";
import { Cena, F, mapinha } from "./cena.js?v=54c78d4f9d";
import { Cliente } from "./cliente.js?v=54c78d4f9d";
import { CASAS, JOGA, PASSO, SEG } from "./conta.js?v=54c78d4f9d";
import { Controles } from "./controles.js?v=54c78d4f9d";
import { CHEFAO, criar, FORCA, GRANDE, mata, teto, valeDobro, vidaDoChefe } from "./motor.js?v=54c78d4f9d";
import { barulho, calar } from "./som.js?v=54c78d4f9d";
import { GELECAO, TIPOS } from "./tipos.js?v=54c78d4f9d";
const GUARDA = "bp-turma-facil", vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo

export function jogar(raiz, dados, api) {
  const eu = dados.eu, joga = eu >= 0, { gente } = dados, { giga, modo } = dados.cfg, cores = gente.map((g, i) => (i === giga ? "#7d22d6" : dados.times ? dados.times[dados.cfg.lados[i]].cor : corDe(g.boneco)));
  const tela = h("canvas", { class: "tm-tela", "aria-label": joga ? "A cidade. Arraste o dedo para levar a turma." : "A cidade" }), meu = h("b", { class: "tm-meu" }), relogio = h("b", { class: "tm-tempo" }), lista = h("ol", { class: "tm-lista" }), quantos = h("div", { class: "tm-quantos" }), forca = h("div", { class: "tm-forca", hidden: true }, h("i"), h("b")), aviso = h("div", { class: "tm-aviso", role: "status", hidden: true }), conta = h("div", { class: "tm-conta", hidden: true }), painel = h("section", { class: "tm-pronto tm-rola", hidden: true }), lado = Math.round((joga ? 92 : 190) * Math.min(2, devicePixelRatio || 1)), mapa = h("canvas", { class: "tm-mapa", width: lado, height: lado, "aria-hidden": "true" }), base = {};
  const bFacil = h("button", { type: "button", class: "tm-redondo", onclick: () => trocarFacil(!facil) }, "🐢"), bFim = h("button", { type: "button", class: "tm-redondo", "aria-label": "Acabar", hidden: true, onclick: () => { menu.hidden = !menu.hidden; } }, "🏁"), menu = h("div", { class: "tm-caixa", role: "group", hidden: true }, h("b", {}, "Acabar o jogo agora?"), h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar("acabar"); } }, "Acabar"), h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando"));
  raiz.append(...[tela, h("div", { class: "tm-alto" }, h("div", { class: "tm-linha" }, meu, relogio), lista), h("div", { class: "tm-canto" }, mapa, joga && h("div", { class: "tm-linha tm-mexe" }, bFacil, bFim)), forca, joga && quantos, aviso, conta, painel, menu].filter(Boolean)); if (joga) raiz.style.setProperty("--cor", cores[eu]);
  let cliente = null, controles = null, vivo = true, ultimo = 0, quadros = [], ms = [], avisoAte = 0, contaEra = null, painelEm = 0, facil = joga && dados.cfg.facil[eu], listaEra = "", prontoEra = "", quantosEra = "", cena; const amostra = criar(dados.cfg), viTipo = new Set(), pos0 = new Map();
  cena = new Cena(tela, { palco: !joga, nivel: nivelBom, tema: dados.tema, w: amostra, eu, cores, nomes: gente.map((g) => g.nome) });
  const seg = joga ? null : seguidor({ tela, dentro: raiz, gente, cores, podem: () => (cliente?.certo && dados.fase === "corrida" ? cliente.certo.j.flatMap((j, i) => (j.vivo && i !== dados.cfg.giga ? [i] : [])) : []), ponto: (i) => { const g = cliente.guia[i]; return g ? cena.naTela(g.x, g.y) : null; } }); if (seg) cena.fixo = seg.alvo;
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena.medir(r.width, r.height); }); vigia.observe(tela); { const r = tela.getBoundingClientRect(); cena.medir(Math.max(2, r.width), Math.max(2, r.height)); }

  const ultima = mata(dados), saiu = () => (joga && cliente?.certo?.j[eu].saiu) || 0; // no mata-mata, quem saiu acompanha quem ficou e joga bônus na rua
  function jogarBonus(ev) { const w = cliente?.certo; if (!saiu() || cena.eu >= 0 || dados.fase !== "corrida" || w.passo < Math.max(w.j[eu].volta, cliente.visto.j[eu].volta)) return; const r = tela.getBoundingClientRect(), q = cena.daTela(ev.clientX - r.left, ev.clientY - r.top); if (!q || q[0] < 0 || q[1] < 0 || q[0] >= w.L || q[1] >= w.L) return; cliente.evento(JOGA + Math.floor((q[1] / w.L) * CASAS) * CASAS + Math.floor((q[0] / w.L) * CASAS)); }
  if (joga && ultima) tela.addEventListener("pointerdown", jogarBonus);

  // ---------- o que acontece vira som, mancha e aviso ----------
  const avisar = (t, dura = 1500, classe = "") => { aviso.textContent = t; aviso.className = "tm-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + dura; };
  const perto = (x, y) => { const a = cliente?.guia[cena.foco]; return a ? Math.max(0, 1 - Math.hypot(a.x - x, a.y - y) / 620) * (joga ? 0.7 : 0.4) : 0; }, c3 = (i) => cena.cores[i];
  function aoVisto(e) { // o que se vê na hora
    if (e.t === "lance") { cena.marca(e.id, { lance: 0 }); barulho("lance", e.i === eu ? 0.6 : perto(e.x, e.y) * 0.5); }
    else if (e.t === "poc") { const v = perto(e.x, e.y); if (v > 0) { cena.espirra(e.x, e.y, c3(e.o), 3 + (e.r > 9 ? 4 : 0), 2.2, 0.9); cena.mancha(e.x, e.y, e.o, 0.55 + e.r * 0.06 + Math.random() * 0.4); barulho("poc", v); } }
    else if (e.t === "muro") barulho("muro", perto(e.x, e.y)); else if (e.t === "caixa") { cena.espirra(e.x, e.y, MADEIRA, 12, 3.4, 1.7); barulho("caixa", perto(e.x, e.y)); }
    else if (e.t === "golpe" || e.t === "filhos") barulho("golpe", 0.3 + perto(e.x, e.y)); else if (e.t === "salto") barulho("salto", 0.5); else if (e.t === "ploft") { cena.treme = 0.9; cena.espirra(e.x, e.y, c3(giga), 26, 5, 2); for (let k = 0; k < 5; k++) cena.mancha(e.x + (Math.random() - 0.5) * 180, e.y + (Math.random() - 0.5) * 180, giga, 2.2); barulho("ploft", 0.8); }
  }
  function aoCerto(e, w) {
    const minha = joga && e.i === eu;
    if (e.t === "suja") { cena.sujar(e.id, e.por); if (minha) { barulho("ai", 0.6); if (e.l) { vibra(14); cena.treme = Math.min(0.7, cena.treme + 0.25); } } }
    else if (e.t === "entrou") { cena.marca(e.id, { entra: 0, sujo: [] }); if (minha) { barulho("entrou"); vibra(12); cena.solta(F.coracao, e.x, e.y, 0.5); if (!viTipo.has(e.k)) { viTipo.add(e.k); avisar(`${TIPOS[e.k].emoji} ${TIPOS[e.k].nome}: ${TIPOS[e.k].frase}`, 2300, "bom"); } else if (e.n === GRANDE && modo !== CHEFAO) avisar("Turma grande: anda devagar e aparece no mapa!", 2300, "regra"); else if (e.n === teto(w)) avisar("Turma cheia! Vá grudar os rivais.", 2000, "bom"); } }
    else if (e.t === "grudou") { cena.espirra(e.x, e.y, c3(e.por) ?? c3(e.i), 10, 3, 1.4); cena.mancha(e.x, e.y, e.por, 1.7); if (minha) { barulho("grudou", 0.9); vibra(30); } else if (e.por === eu && joga) { barulho("grudou", 0.8); cena.solta(F.estrela, e.x, e.y, 0.6); } else barulho("grudou", perto(e.x, e.y) * 0.6); }
    else if (e.t === "caiu") { if (minha) { barulho("ploft"); vibra([80, 40, 80]); const f = ultima ? "Você está fora." : "Já já você volta."; avisar(e.por >= 0 ? `${gente[e.por].nome} grudou sua turma! ${f}` : `Sua turma grudou! ${f}`, 2500, "ruim"); } else if (e.por === eu && joga) { barulho("venceu"); vibra(40); avisar(`Você venceu a turma de ${gente[e.i].nome}!`, 1900, "bom"); } else if ((!joga || ultima) && e.por >= 0) avisar(`${gente[e.por].nome} venceu a turma de ${gente[e.i].nome}!`, 1800); }
    else if (e.t === "presente") { cena.espirra(e.x, e.y, c3(e.i), 10, 3, 1.4); if (minha) { barulho("bonus"); vibra(12); } }
    else if (e.t === "volta") { if (minha) { barulho("volta"); avisar("De volta! Junte ajudantes.", 1300); cena.pulou = true; } } else if (e.t === "bonus") { if (minha) { barulho("bonus"); vibra(20); avisar(e.k === FORCA ? "🔥 Geleca forte!" : "⚡ Corre-corre!", 1400, "bom"); } } else if (e.t === "cura") { if (minha) barulho("cura", 0.6); if (perto(e.x, e.y) > 0) cena.solta(F.coracao, e.x, e.y, 0.36, 0.7); }
    else if (e.t === "dobro") { barulho("dobro"); avisar("Últimos 30 segundos: tudo vale o dobro!", 2600, "regra"); } else if (e.t === "bravo") avisar("O Gelecão ficou bravo!", 1800, "ruim");
  }
  function trocarFacil(v) { facil = v; try { localStorage.setItem(GUARDA, v ? "1" : "0"); } catch { /* navegação privada */ } api.enviar("facil", v); if (dados.fase !== "pronto") avisar(v ? "🐢 Fácil: sua turma aguenta mais" : "Fácil desligado", 1700); pintarFacil(); mostrarPronto(); }
  function pintarFacil() { bFacil.setAttribute("aria-pressed", String(!!facil)); bFacil.setAttribute("aria-label", facil ? "Fácil ligado" : "Fácil desligado"); }

  // ---------- as fases ----------
  function mostrarPronto() {
    painel.hidden = dados.fase !== "pronto"; if (painel.hidden) return; const pronto = joga && dados.prontos[eu], falta = dados.prontos.filter((p) => !p).length, chave = JSON.stringify([dados.prontos, facil, dados.chefe]); if (chave === prontoEra) return; prontoEra = chave; const m = dados.modo, passo = (i, t) => h("div", {}, h("i", {}, i), h("b", {}, t));
    painel.replaceChildren(h("div", { class: "tm-folha" }, h("h2", {}, `${m.emoji} ${m.nome}`), h("p", {}, m.nota),
      joga ? h("div", { class: "tm-dicas" }, passo("👆", "O dedo leva a turma"), passo("➕", "Passe perto: ele entra"), passo("🧱", "Muro protege")) : h("div", { class: "tm-bichos" }, gente.map((g, i) => (g.id ? h("span", { class: dados.prontos[i] ? "ok" : "" }, carinha(g.boneco), h("small", {}, dados.prontos[i] ? "Pronto" : "...")) : null))),
      joga && h("button", { type: "button", class: "bt tm-facil", "aria-pressed": String(!!facil), onclick: () => trocarFacil(!facil) }, facil ? "🐢 Fácil: ligado" : "🐢 Fácil: desligado"), joga && h("button", { type: "button", class: "bt forte tm-vai", disabled: pronto, onclick: () => api.enviar("pronto") }, pronto ? (falta ? `Esperando ${falta}` : "Vamos!") : "Pronto!"), joga && dados.chefe && pronto && falta > 0 && h("button", { type: "button", class: "bt", onclick: () => api.enviar("seguir") }, "Começar já ▶"), !joga && h("p", {}, falta ? `Falta ${falta} ${falta === 1 ? "pessoa tocar" : "pessoas tocarem"} em Pronto` : "Vamos!")));
  }
  function arrumar() {
    const corre = dados.fase === "contagem" || dados.fase === "corrida"; if (corre && (!cliente || cliente.serie !== dados.serie)) {
      cliente = new Cliente({ cfg: dados.cfg, serie: dados.serie, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto }); cliente.pedir(); cena.pulou = true;
      if (joga && !controles) controles = new Controles(raiz, tela, () => { const r = tela.getBoundingClientRect(), g = cliente.guia[eu], [x, y] = cena.naTela(g.x, g.y); return [r.left + x, r.top + y]; });
      if (joga && dados.fase === "contagem") avisar(modo === CHEFAO ? "Junte ajudantes e derreta o Gelecão!" : "Junte ajudantes e grude os rivais!", Math.max(1500, dados.t0 - api.agora() + 800), "regra");
    } else if (cliente && corre) cliente.t0 = dados.t0;
    raiz.dataset.fase = dados.fase; bFim.hidden = !dados.chefe || dados.fase !== "corrida"; if (bFim.hidden) menu.hidden = true; pintarFacil(); mostrarPronto();
  }
  if (joga && !facil && dados.fase === "pronto") try { if (localStorage.getItem(GUARDA) === "1") trocarFacil(true); } catch { /* navegação privada */ }

  // ---------- cada quadro ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function placas(w) {
    const p = w.passo, falta = Math.max(0, Math.ceil((dados.cfg.dura - p) / SEG)); const vivos = ultima ? `👥 ${w.j.filter((j) => !j.saiu).length}` : ""; poe(relogio, dados.semTempo ? (modo === CHEFAO ? "" : ultima ? vivos : `🏁 ${dados.meta}`) : `${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, "0")}${valeDobro(w) ? " ×2" : ""}${ultima ? "  " + vivos : ""}`); relogio.hidden = !relogio.textContent; relogio.classList.toggle("acaba", valeDobro(w));
    const ordem = gente.map((_, i) => i).filter((i) => i !== giga).sort((a, b) => (ultima ? (w.j[b].saiu || 1e7) - (w.j[a].saiu || 1e7) : 0) || w.j[b].pts - w.j[a].pts || a - b), fora = saiu(), cora = `❤️ ${Math.max(0, w.cora)}`; poe(meu, modo === CHEFAO ? cora : fora ? "Fora" : joga ? (dados.times ? `${w.j[eu].pts} pontos` : `${ordem.indexOf(eu) + 1}º · ${w.j[eu].pts}`) : dados.modo.nome);
    const linhas = dados.times ? [0, 1].map((t) => [dados.times[t].nome, w.pontos[t], dados.times[t].cor, 0]) : modo === CHEFAO && joga ? [] : (joga ? ordem.slice(0, 3) : ordem.slice(0, 8)).map((i) => [gente[i].nome, w.j[i].saiu ? "fora" : w.j[i].pts, cores[i], i === eu, i]), ch = JSON.stringify(linhas); if (ch !== listaEra) { listaEra = ch; lista.replaceChildren(...linhas.map(([n, v, c, e, i]) => h("li", { ...(joga || i === undefined ? {} : { "data-seguir": i }), cor: c, class: e ? "minha" : "" }, h("span", {}, n), h("b", {}, String(v))))); }
    if (joga) { const t = [0, 0, 0, 0, 0]; for (const u of w.u) if (u.o === eu && !u.e) t[u.k]++; raiz.classList.toggle("tm-fora", !!fora); const falta2 = Math.ceil((w.j[eu].volta - p) / SEG), d = fora ? `Você está fora|${falta2 > 0 ? `Próximo bônus em ${falta2}` : "Toque na rua para jogar um bônus!"}` : w.j[eu].vivo ? `${w.j[eu].n}/${teto(w)}|` + t.map((n, k) => (n ? `${TIPOS[k].emoji}${n}` : "")).filter(Boolean).join(" ") : `Volta em ${Math.max(1, Math.ceil((w.j[eu].volta - p) / SEG))}|`; if (d !== quantosEra) { quantosEra = d; const [a, b] = d.split("|"); quantos.replaceChildren(h("b", {}, w.j[eu].vivo ? "Turma " + a : a), h("span", {}, b)); } }
    forca.hidden = giga < 0; if (giga >= 0) { const g = w.u.find((u) => u.k === GELECAO), f = g ? g.hp / vidaDoChefe(w.cfg) : 0; forca.firstChild.style.width = Math.max(0, f * 100) + "%"; poe(forca.lastChild, `👾 Gelecão ${Math.max(g ? 1 : 0, Math.ceil(f * 100))}%`); } mapinha(mapa, w, { eu: cena.eu, cores, grande: GRANDE, base });
  }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 80) return; const m = [...quadros].sort((a, b) => a - b)[40]; quadros = []; if (m > [24, 30, 40, 99, 999][cena.nivel] && document.visibilityState === "visible" && cena.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (document.hidden) return; const t0 = performance.now();
    if (cliente) {
      if (controles) { const c = controles.codigo(); if (!saiu() && (dados.fase === "corrida" || cliente.passoAgora() > -3)) cliente.apertar(c); } cliente.quadro(dt); const t = cliente.tempo, falta = Math.ceil((-t * PASSO) / 1000), q = falta > 0 ? (falta <= 3 ? String(falta) : "") : t < 16 ? "Já!" : ""; if (q !== contaEra) { contaEra = q; poe(conta, q); conta.hidden = !q; if (q) barulho(q === "Já!" ? "vai" : "conta"); }
      if (cena.eu >= 0 && saiu() && cliente.certo.passo > saiu() + 24) { cena.eu = -1; cena.palco = true; if (dados.times) cena.lado = dados.cfg.lados[eu]; } // um instante para ver a turma grudar, e a câmera vai para quem ficou
      cena.quadro({ w: cliente.visto, pos: cliente.pos, guia: cliente.guia, frac: cliente.fracao, dt: dt / 1000, tempo: em / 1000 }); if (em - painelEm > 120) { painelEm = em; seg?.pintar(cena.foco); placas(cliente.certo ?? cliente.visto); }
    } else cena.quadro({ w: amostra, pos: pos0, guia: amostra.j, frac: 1, dt: dt / 1000, tempo: em / 1000 });
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } ms.push(performance.now() - t0); if (ms.length > 120) ms.shift(); if (dt < 240) nitidez(dt);
  }
  const chegou = ({ detail }) => { cliente?.chegou(detail); }; addEventListener("bp-vivo", chegou); arrumar(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora: nada aqui muda o jogo.
  raiz.prova = () => { const c = cliente?.certo, j = c?.j[eu]; return { saiu: saiu(), volta: j?.volta, bonus: c?.q.length, vivos: c?.j.filter((q) => q.vivo).length, fase: dados.fase, serie: dados.serie, eu, passo: c?.passo, x: cliente?.guia[eu]?.x, y: cliente?.guia[eu]?.y, n: j?.n, pts: j?.pts, vivo: j?.vivo, caiu: j?.caiu, grudou: j?.grudou, topo: j?.topo, facil, corrige: cliente?.corrige, diferentes: cliente?.diferentes, nivel: cena.nivel, maior: cena.maior, tri: cena.r.info.render.triangles, geo: cena.r.info.memory.geometries, ms: ms.reduce((a, b) => a + b, 0) / (ms.length || 1), gente: c?.u.length }; };
  raiz.mundo = () => cliente?.visto; raiz.cena = cena;
  return { atualizar(d) { const era = dados; dados = d; if (era.fase !== d.fase || era.t0 !== d.t0 || era.serie !== d.serie) arrumar(); else mostrarPronto(); bFim.hidden = !d.chefe || d.fase !== "corrida"; }, desmontar() { vivo = false; seg?.fechar(); removeEventListener("bp-vivo", chegou); vigia.disconnect(); tela.removeEventListener("pointerdown", jogarBonus); controles?.soltar(); cena.soltar(); calar(); } };
}
const MADEIRA = { r: 0.66, g: 0.36, b: 0.12 };
