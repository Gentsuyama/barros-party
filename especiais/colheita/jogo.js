// A partida na tela: o aparelho é o jogo inteiro (tela cheia, seguindo o próprio trator); a TV, se houver, só assiste à fazenda toda.
import { Cena, NIVEIS } from "./cena.js?v=02de06fb7f";
import { Cliente } from "./cliente.js?v=02de06fb7f";
import { Controles } from "./controles.js?v=02de06fb7f";
import { FAZENDAS, PLANTAS } from "./fazendas.js?v=02de06fb7f";
import { aberto, CAPAC, CAPAC_FACIL, criar, DOBRO, MAX, noFim, PASSO, PEDIDO, pedido, PODERES, pontosDe, premio, SEG, U, vale } from "./motor.js?v=02de06fb7f";
import { barulho, calar } from "./som.js?v=02de06fb7f";
import { Color } from "../ultimo/massa.js?v=02de06fb7f";
import { boneco as carinha, corDe, h } from "../../comum/h.js?v=02de06fb7f";

const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo
const GAVETA = "bp-colheita-facil", LOGO = { apito: "🚂 O trem vem aí! Saia do trilho.", chuva: "🌧️ Choveu! A roça vai crescer.", dobro: "🔔 Fim de feira: a entrega vale o DOBRO!" };

export function abrir(el, dados, api) {
  const eu = dados.eu, jogo = eu >= 0, { gente } = dados, F = FAZENDAS[dados.cfg.fazenda], lados = dados.cfg.lados, cores = gente.map((g, i) => (dados.times ? dados.times[lados[i]].cor : corDe(g.boneco)));
  const tela = h("canvas", { class: "col-tela", "aria-label": jogo ? "A fazenda. Arraste o dedo para guiar o trator." : "A fazenda inteira" });
  const relogio = h("b", { class: "col-tempo" }), pts = h("b", { class: "col-pts" }), lugar = h("b", { class: "col-lugar" }), alto = h("div", { class: "col-alto" }, relogio, pts, lugar);
  const pEmoji = h("i"), pNome = h("b"), pBarra = h("s"), pDepois = h("small"), ped = h("div", { class: "col-pedido", role: "status" }, pEmoji, h("div", {}, h("span", {}, "A feira quer"), pNome, h("u", {}, pBarra)), h("em", {}, "vale 3"), pDepois);
  const fQtd = h("b"), fVale = h("span"), fBarra = h("s"), fTraco = h("u", {}, fBarra, ...[5, 10, 15].map((k) => h("i", { style: `left:${(k / MAX) * 100}%` }))), fDica = h("small"), fila = h("div", { class: "col-fila" }, h("div", {}, fQtd, fVale), fTraco, fDica);
  const nomes = h("div", { class: "col-nomes", "aria-hidden": "true" }), etiquetas = gente.map((g, i) => { const n = h("b"), e = h("div", { cor: cores[i], class: i === eu ? "eu" : "" }, h("span", {}, i === eu ? "" : g.nome), n); e.n = n; nomes.append(e); return e; });
  const setaCel = h("div", { class: "col-seta", hidden: true }, h("i"), h("span", {}, "🏠")), setaPed = h("div", { class: "col-seta pedida", hidden: true }, h("i"), h("span")), aviso = h("div", { class: "col-aviso", role: "status", hidden: true }), conta = h("div", { class: "col-conta", hidden: true }), lado = h("ol", { class: "col-lado" }), painel = h("section", { class: "col-pronto col-rola", hidden: true }), problema = h("div", { class: "col-sem3d", role: "alert", hidden: true }), chuva = h("div", { class: "col-chuva", hidden: true });
  const fecha = h("button", { type: "button", class: "col-acaba", "aria-label": "Acabar", hidden: true, onclick: () => { menu.hidden = !menu.hidden; } }, "🏁"), menu = h("div", { class: "col-menu", role: "group", hidden: true }, h("b", {}, "Acabar agora?"), h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar("acabar"); } }, "Acabar e ver os pontos"), h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando"));
  const raiz = h("div", { class: "col " + (jogo ? "col-jogo" : "col-tv") + (F.noite ? " col-escuro" : ""), cor: jogo ? cores[eu] : null }, tela, chuva, nomes, setaCel, setaPed, alto, ped, jogo && fila, !jogo && lado, aviso, conta, painel, problema, jogo && fecha, jogo && menu);
  el.append(raiz);
  let cliente = null, cena = null, controles = null, vivo = true, ultimo = 0, quadros = [], amostra = null, avisoAte = 0, contaEra = null, ladoEra = "", paineis = 0, quadrosMs = [], achou = null, procurou = 0, chuvaAte = 0;

  // ---------- 3D ----------
  function ligar3d() {
    try { cena = new Cena(tela, { palco: !jogo, nivel: nivelBom }); } catch (e) { console.warn("colheita: sem 3D", String(e?.message ?? e)); problema.replaceChildren(h("b", {}, "Este aparelho não abriu o 3D"), h("span", {}, "Feche outras abas ou jogos e tente de novo. Se não der, entre na sala por outro navegador."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); problema.hidden = false; return; }
    cena.times = dados.times?.map((t) => new Color(t.cor)); cena.turma(gente.map((g, i) => ({ boneco: g.boneco, cor: cores[i] })));
  }
  const perdeu = (ev) => { ev.preventDefault(); if (!vivo) return; problema.replaceChildren(h("b", {}, "O desenho parou"), h("span", {}, "O aparelho precisou da memória. O jogo continua na sala."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Voltar ao jogo")); problema.hidden = false; };
  tela.addEventListener("webglcontextlost", perdeu); ligar3d();
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena?.medir(r.width, r.height); }); vigia.observe(tela);

  // ---------- o que acontece vira som, tremida e aviso ----------
  const avisar = (texto, ms = 1700, classe = "") => { aviso.textContent = texto; aviso.className = "col-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const perto = (i) => { if (!jogo) return 0.35; const a = cliente.pos[eu], b = cliente.pos[i]; return Math.max(0, 1 - Math.hypot(a.x - b.x, a.z - b.z) / 14) * 0.5; };
  const sobe = (i, texto, classe = "") => { if (!cena) return; const p = cliente.pos[i], [x, y] = cena.naTela(p.x, 1.6, p.z); if (x < 0 || y < 0 || x > cena.larg || y > cena.alto) return; const e = h("div", { class: "col-sobe " + classe, cor: cores[i] }, texto); e.style.left = Math.max(50, Math.min(cena.larg - 50, x)) + "px"; e.style.top = Math.max(90, y) + "px"; nomes.append(e); setTimeout(() => e.remove(), 1300); };
  function entrega(e, w) {
    cena?.descarrega(e, w.M); const meu = e.i === eu && jogo; barulho("entrega", meu ? 1 : perto(e.i), e.n); sobe(e.i, `+${e.pts}`, meu || !jogo ? "grande" : "");
    if (meu) { vibra([20, 30, 40]); const p = premio(e.n); if (p) avisar(`Fila de ${e.n}! Prêmio de +${p}`, 1500, "bom"); }
  }
  /** O que é só meu aparece na hora, sem esperar a sala. */
  function aoVisto(e, w) {
    if (e.i !== eu || !jogo) return; const p = cliente.pos[eu];
    if (e.t === "corta") { barulho("corta", 0.9); cena?.estoura(p.x + Math.sin(p.a) * 1.3, 0.4, p.z + Math.cos(p.a) * 1.3, VERDE, e.q, 2.4); } else if (e.t === "engata") { barulho("engata", 1, e.n); vibra(8); if (e.n === MAX) avisar("Fila cheia! Corra ao celeiro.", 2000, "bom"); } else if (e.t === "entrega") entrega(e, w); else if (e.t === "poder") { barulho("poder"); avisar(`${PODERES[e.k].emoji} ${PODERES[e.k].nome}!`, 1500, "bom"); }
  }
  const VERDE = new Color("#7ccb4a"), PALHA = new Color("#ffe08a");
  function aoCerto(e, w) {
    const meu = e.i === eu && jogo;
    if (e.t === "pedido") { barulho("pedido", 0.8); ped.classList.remove("novo"); void ped.offsetWidth; ped.classList.add("novo"); return; }
    if (LOGO[e.t]) { barulho(e.t, 0.9); avisar(LOGO[e.t], 2600, e.t === "apito" ? "ruim" : "bom"); if (e.t === "chuva") { chuva.hidden = false; chuvaAte = performance.now() + 4500; } return; }
    if (e.t === "entrega") { if (!meu) entrega(e, w); }
    else if (e.t === "cortou") {
      const p = cliente.pos[e.i]; cena?.estoura(p.x, 0.6, p.z, PALHA, 14, 4, 1.4); if (meu) { barulho("cortou"); vibra([15, 25, 15]); avisar(`✂️ Você soltou ${e.q} de ${gente[e.j].nome}. Pegue!`, 1900, "bom"); } else if (e.j === eu && jogo) { barulho("perdeu"); vibra([80, 40, 80]); avisar(`${gente[e.i].nome} cortou a sua fila: caíram ${e.q}!`, 2000, "ruim"); } else { barulho("cortou", perto(e.i)); if (!jogo) sobe(e.i, `✂️ ${e.q}`); }
    } else if (e.t === "perdeu") { if (meu) { barulho("perdeu"); vibra([80, 40, 80]); avisar(`A sua fila era maior: caíram ${e.q}!`, 2100, "ruim"); } else barulho("bum", perto(e.i)); }
    else if (e.t === "trem") { cena?.estoura(cliente.pos[e.i].x, 0.8, cliente.pos[e.i].z, PALHA, 16, 5, 1.5); if (meu) { barulho("perdeu"); vibra([90, 50, 90]); avisar(e.q ? `O trem levou a ponta: caíram ${e.q}!` : "Opa, o trem!", 2000, "ruim"); } }
    else if (e.t === "bum" || e.t === "quica") { barulho("bum", meu || (e.j === eu && jogo) ? 0.9 : perto(e.i)); if (meu) vibra(25); if (meu && e.t === "quica") avisar("Filas iguais ou protegidas: ninguém perde.", 1300); }
  }

  // ---------- as fases ----------
  function arrumar() {
    const anda = dados.fase === "contagem" || dados.fase === "corrida";
    if (anda && !cliente) {
      cliente = new Cliente({ cfg: dados.cfg, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto }); amostra = null; cliente.pedir(); if (jogo) controles = new Controles(raiz, tela, (c) => { if (cliente.passoAgora() > -4) cliente.virar(c); else espera = c; }); if (cliente.passoAgora() < 0) avisar(`${F.emoji} ${F.regra}`, Math.max(1500, dados.t0 - api.agora() + 1200), "regra");
    } else if (cliente && anda) cliente.t0 = dados.t0;
    if (dados.fase === "pronto") { amostra ??= criar(dados.cfg); mostrarPronto(); } else painel.hidden = true; raiz.dataset.fase = dados.fase; fecha.hidden = !dados.chefe || dados.fase !== "corrida"; if (fecha.hidden) menu.hidden = true;
  }
  let espera = null, prontoEra = "";
  const trocaFacil = () => { try { localStorage.setItem(GAVETA, dados.facil ? "0" : "1"); } catch { /* navegação privada */ } api.enviar("facil", !dados.facil); };
  function mostrarPronto() {
    painel.hidden = false; const ok = jogo && dados.prontos[eu], falta = dados.prontos.filter((p) => !p).length, chave = JSON.stringify([ok, falta, dados.facil]); if (chave === prontoEra) return; prontoEra = chave;
    painel.replaceChildren(h("div", { class: "col-cartao" }, h("i", { "aria-hidden": "true" }, F.emoji), h("div", {}, h("b", {}, F.nome), h("span", {}, F.regra), h("small", {}, F.plantas.map((p) => PLANTAS[p].emoji).join(" ")))),
      h("div", { class: "col-regras" }, ...[["🌽", "Passe por cima para colher"], ["🏠", "Encoste no celeiro: pontos"], ["✂️", "Fila menor corta a maior"]].map(([i, t]) => h("div", {}, h("i", { "aria-hidden": "true" }, i), h("span", {}, t)))),
      jogo ? h("div", { class: "col-pe" }, !dados.facilDeTodos && h("button", { type: "button", class: "bt col-facil", "aria-pressed": String(dados.facil), onclick: trocaFacil }, dados.facil ? "🐢 Fácil para mim: ligado" : "🐢 Fácil para mim: desligado"), h("button", { type: "button", class: "bt forte col-vai", disabled: ok, onclick: () => api.enviar("pronto") }, ok ? (falta ? `Esperando ${falta}` : "Vamos!") : "Pronto!")) : h("p", {}, falta ? `Falta ${falta} ${falta === 1 ? "pessoa tocar" : "pessoas tocarem"} em Pronto` : "Vamos!"));
  }
  if (jogo && !dados.facil && !dados.facilDeTodos && dados.fase === "pronto") try { if (localStorage.getItem(GAVETA) === "1") api.enviar("facil", true); } catch { /* navegação privada */ }

  // ---------- cada quadro ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; }, some = (e, v) => { if (e.hidden !== v) e.hidden = v; };
  function pintar(w, em) {
    const c = dados.cfg, P = PLANTAS[w.M.F.plantas[pedido(w)]], D = PLANTAS[w.M.F.plantas[pedido(w, 1)]], resta = c.dura ? Math.max(0, Math.ceil((c.dura - w.passo) / SEG)) : 0, k = pontosDe(w);
    poe(relogio, c.dura ? `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, "0")}` : `Meta ${c.meta}`); relogio.classList.toggle("corre", !!c.dura && resta <= DOBRO / SEG); poe(pEmoji, P.emoji); poe(pNome, P.nome); poe(pDepois, "depois " + D.emoji); pBarra.style.width = 100 - ((w.passo % PEDIDO) / PEDIDO) * 100 + "%"; ped.classList.toggle("dobro", noFim(w));
    if (jogo) {
      const p = w.p[eu], l = dados.times ? null : 1 + k.filter((v) => v > p.pt).length; poe(pts, `⭐ ${p.pt}`); poe(lugar, dados.times ? `${k[lados[eu]]} x ${k[1 - lados[eu]]}` : `${l}º`);
      const v = p.n ? vale(w, p) : 0, prox = Math.min(MAX, (Math.floor(p.n / 5) + 1) * 5), cheio = p.ac.reduce((a, b) => a + b, 0) / (p.fa ? CAPAC_FACIL : CAPAC); poe(fQtd, `🚜 ${p.n}`); poe(fVale, v ? `vale ${v}` : "vazia"); fBarra.style.width = Math.min(100, ((p.n + (p.n < MAX ? cheio : 0)) / MAX) * 100) + "%"; poe(fDica, p.n >= MAX ? "Cheia! Vá ao celeiro." : `Com ${prox}: prêmio +${premio(prox)}`); fila.classList.toggle("boa", p.n >= 5); fila.classList.toggle("cheia", p.n >= MAX);
      if (em - procurou > 350) { procurou = em; const q = cliente.pos[eu], pd = pedido(w), un = Math.floor(w.passo / 10), n = w.M.n; let m = 1e9; achou = null; for (let i = 0; i < w.g.length; i++) if (w.M.pl[i] === pd && w.g[i] <= un) { const x = (i % n) + 0.5, z = Math.floor(i / n) + 0.5, d = (x - q.x) ** 2 + (z - q.z) ** 2; if (d < m) { m = d; achou = [x, z]; } } poe(setaPed.lastChild, P.emoji); }
    } else {
      const ch = JSON.stringify([w.p.map((p) => [p.pt, p.n])]); if (ch !== ladoEra) { ladoEra = ch; const ordem = gente.map((_, i) => i).sort((a, b) => w.p[b].pt - w.p[a].pt || a - b); lado.replaceChildren(...(dados.times ? dados.times.map((t, i) => h("li", { class: "time", cor: t.cor }, h("span", {}, t.nome), h("b", {}, String(k[i])))) : []), ...ordem.map((i) => h("li", { cor: cores[i] }, carinha(gente[i].boneco), h("span", {}, gente[i].nome), h("small", {}, w.p[i].n ? `🚜${w.p[i].n}` : ""), h("b", {}, String(w.p[i].pt))))); lado.style.setProperty("--n", gente.length + (dados.times ? 2 : 0)); }
    }
  }
  function etiquetar(w) {
    const meu = jogo ? w.p[eu] : null; for (const [i, e] of etiquetas.entries()) { const p = cliente.pos[i], [x, y] = cena.naTela(p.x, 1.75, p.z), fora = x < -40 || y < 40 || x > cena.larg + 40 || y > cena.alto + 20; some(e, fora || (i === eu && !p.n)); if (fora) continue; e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`; const rival = jogo && lados[i] !== lados[eu]; poe(e.n, p.n ? String(p.n) : ""); e.classList.toggle("corta", rival && p.n > meu.n); e.classList.toggle("perigo", rival && p.n < meu.n); }
    if (!jogo) return; let bom = null, m = 1e9; const q = cliente.pos[eu]; for (const [i, c] of w.M.cel.entries()) if (aberto(w, i, lados[eu])) { const d = (c.x - q.x) ** 2 + (c.z - q.z) ** 2; if (d < m) { m = d; bom = [c.x, c.z]; } } apontar(setaCel, bom, meu.n > 0, 0); apontar(setaPed, achou, meu.n < MAX, 1);
  }
  function apontar(e, alvo, quer, desce) { // na beira da tela, na direção de quem está fora dela
    if (!alvo || !quer) return some(e, true); const [x, y] = cena.naTela(alvo[0], 0.5, alvo[1]), L = cena.larg, A = cena.alto, topo = L > A ? 74 : 150, base = L > A ? 40 : 120; if (x > 10 && y > topo - 30 && x < L - 10 && y < A - base + 40) return some(e, true); some(e, false); const p = cliente.pos[eu], [cx, cy] = cena.naTela(p.x, 0.5, p.z), a = Math.atan2(alvo[1] - p.z, alvo[0] - p.x), dx = Math.cos(a), dy = Math.sin(a), k = Math.min(dx > 0 ? (L - 34 - cx) / dx : dx < 0 ? (34 - cx) / dx : 1e9, dy > 0 ? (A - base - cy) / dy : dy < 0 ? (topo - cy) / dy : 1e9);
    e.style.transform = `translate(${(cx + dx * k).toFixed(0)}px, ${(cy + dy * k + (desce && !setaCel.hidden && Math.abs(cx + dx * k - (setaCel.px ?? -99)) < 50 && Math.abs(cy + dy * k - setaCel.py) < 50 ? 54 : 0)).toFixed(0)}px)`; if (!desce) { e.px = cx + dx * k; e.py = cy + dy * k; } e.firstChild.style.transform = `rotate(${a}rad)`;
  }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 75) return; const m = [...quadros].sort((a, b) => a - b)[37]; quadros = []; if (m > 23 && document.visibilityState === "visible" && cena?.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (!cena || document.hidden) return; const t0 = performance.now();
    if (cliente) {
      controles?.olharControle(); if (espera !== null && cliente.passoAgora() > -4) { cliente.virar(espera); espera = null; } cliente.quadro(dt); const t = cliente.tempo, falta = Math.ceil((-t * PASSO) / 1000), c = falta > 0 ? (falta <= 3 ? String(falta) : "") : t < 16 ? "Já!" : ""; if (c !== contaEra) { contaEra = c; poe(conta, c); conta.hidden = !c; if (c) barulho(c === "Já!" ? "vai" : "conta"); }
      cena.fr = cliente.fracao; cena.quadro({ w: cliente.visto, pos: cliente.pos, dt: dt / 1000, tempo: em / 1000, eu }); etiquetar(cliente.visto); if (em - paineis > 100) { paineis = em; pintar(cliente.visto, em); }
    } else if (amostra && (em - paineis > (NIVEIS[cena.nivel].leve ? 60 : 0))) { paineis = em; cena.quadro({ w: amostra, pos: amostra.p.map((p) => ({ x: p.x / U, z: p.z / U, a: Math.PI - (p.d * Math.PI) / 32, n: 0, cx: [], cz: [] })), dt: dt / 1000, tempo: em / 1000, eu }); }
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } if (chuvaAte && em > chuvaAte) { chuva.hidden = true; chuvaAte = 0; } quadrosMs.push(performance.now() - t0); if (quadrosMs.length > 120) quadrosMs.shift(); if (dt < 240) nitidez(dt);
  }
  const chegou = ({ detail }) => cliente?.chegou(detail);
  addEventListener("bp-vivo", chegou); if (jogo) document.documentElement.classList.add("col-cheia"); arrumar(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora (testes e ferramentas): nada aqui muda o jogo.
  raiz.prova = () => ({ fase: dados.fase, fazenda: dados.cfg.fazenda, eu, passo: cliente?.certo?.passo, agora: cliente?.tempo, pos: cliente?.pos.map((p) => [p.x, p.z]), n: cliente?.visto.p.map((p) => p.n), pt: cliente?.certo?.p.map((p) => p.pt), corrige: cliente?.corrige, diferentes: cliente?.diferentes, nivel: cena?.nivel, chamadas: cena?.r.info.render.calls, triangulos: cena?.r.info.render.triangles, geos: cena?.r.info.memory.geometries, ms: quadrosMs.reduce((a, b) => a + b, 0) / (quadrosMs.length || 1) });
  raiz.mundo = () => cliente?.visto;
  return {
    atualizar(d) { const era = dados; dados = d; if (era.fase !== d.fase || era.t0 !== d.t0) arrumar(); else if (d.fase === "pronto") mostrarPronto(); fecha.hidden = !d.chefe || d.fase !== "corrida"; },
    desmontar() { vivo = false; removeEventListener("bp-vivo", chegou); tela.removeEventListener("webglcontextlost", perdeu); vigia.disconnect(); controles?.soltar(); cena?.soltar(); calar(); document.documentElement.classList.remove("col-cheia"); },
  };
}
