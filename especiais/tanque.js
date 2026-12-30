// Tanques de Massinha na tela: o aparelho é o jogo inteiro, seguindo o próprio tanque; a TV, se houver, só assiste.
import { boneco as carinha, corDe, h } from "../comum/h.js?v=4ee0696329";
import { seguidor } from "../comum/seguir.js?v=4ee0696329";
import { trazer } from "../comum/trazer.js?v=4ee0696329";
export const css = true;
const GUARDA = "bp-tanque-facil", vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo

export function montar(el, dados, api) {
  let peca = null, morto = false; const caixa = h("div", { class: "tq " + (dados.eu >= 0 ? "tq-jogo" : "tq-tv") }, h("p", { class: "tq-carrega" }, "Amassando a massinha...")); el.append(caixa); if (dados.eu >= 0) document.documentElement.classList.add("tq-cheia");
  (async () => {
    let m; try { m = await trazer(async () => { const [cena, cliente, conta, controles, motor, som, canhoes] = await Promise.all(["cena", "cliente", "conta", "controles", "motor", "som", "canhoes"].map((n) => PARTES[n]())); return { ...cena, ...cliente, ...conta, ...controles, ...motor, ...som, ...canhoes }; }); } catch (e) { console.error(e); return caixa.replaceChildren(h("div", { class: "tq-caixa" }, h("b", {}, "Não consegui abrir o jogo."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo"))); }
    if (!morto) { caixa.replaceChildren(); peca = jogar(caixa, dados, api, m); }
  })();
  return { atualizar(d) { dados = d; peca?.atualizar(d); }, desmontar() { morto = true; peca?.desmontar(); document.documentElement.classList.remove("tq-cheia"); } };
}
const PARTES = { cena: () => import("./tanque/cena.js?v=4ee0696329"), cliente: () => import("./tanque/cliente.js?v=4ee0696329"), conta: () => import("./tanque/conta.js?v=4ee0696329"), controles: () => import("./tanque/controles.js?v=4ee0696329"), motor: () => import("./tanque/motor.js?v=4ee0696329"), som: () => import("./tanque/som.js?v=4ee0696329"), canhoes: () => import("./tanque/canhoes.js?v=4ee0696329") };

function jogar(raiz, dados, api, { Cena, Cliente, Controles, criar, barulho, calar, CANHOES, filhos, opcoes, XP, MAX, PASSO, SEG, GRADE, MEIO, CHEFAO, vidaCheia, lugarDoBloco }) {
  const eu = dados.eu, jogo = eu >= 0, { gente } = dados, giga = dados.cfg.giga, modo = dados.cfg.modo, cores = gente.map((g, i) => (i === giga ? "#b04fe0" : dados.times ? dados.times[dados.cfg.lados[i]].cor : corDe(g.boneco)));
  const tela = h("canvas", { class: "tq-tela", "aria-label": jogo ? "A arena. Um dedo anda, o outro mira e atira." : "A arena" }), meu = h("b", { class: "tq-meu" }), relogio = h("b", { class: "tq-tempo" }), lista = h("ol", { class: "tq-lista" }), nivel = h("div", { class: "tq-nivel" }, h("i"), h("b")), forca = h("div", { class: "tq-forca", hidden: true }, h("i"), h("b")), aviso = h("div", { class: "tq-aviso", role: "status", hidden: true }), conta = h("div", { class: "tq-conta", hidden: true }), cartas = h("div", { class: "tq-cartas", role: "group", "aria-label": "Escolha um canhão", hidden: true }), painel = h("section", { class: "tq-pronto tq-rola", hidden: true });
  const bFacil = h("button", { type: "button", class: "tq-redondo", onclick: () => trocarFacil(!facil) }, "🐢"), bFim = h("button", { type: "button", class: "tq-redondo", "aria-label": "Acabar", hidden: true, onclick: () => { menu.hidden = !menu.hidden; } }, "🏁"), menu = h("div", { class: "tq-caixa", role: "group", hidden: true }, h("b", {}, "Acabar o jogo agora?"), h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar("acabar"); } }, "Acabar"), h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando"));
  const mata = dados.cfg.renasce === false, fora = h("div", { class: "tq-fora", role: "status", hidden: true }, h("b", {}, "Você está fora"), h("span")), bOlho = h("button", { type: "button", class: "tq-redondo", "aria-label": "Ver outro tanque", hidden: true, onclick: () => trocarOlho(1) }, "👁️");
  raiz.append(...[tela, h("div", { class: "tq-alto" }, h("div", { class: "tq-linha" }, meu, relogio), lista, jogo && h("div", { class: "tq-linha tq-mexe" }, bFacil, bOlho, bFim)), h("div", { class: "tq-topo" }, forca, jogo && nivel, cartas), aviso, conta, jogo && mata && fora, painel, menu].filter(Boolean)); if (jogo) raiz.style.setProperty("--cor", cores[eu]);
  let cliente = null, controles = null, vivo = true, ultimo = 0, quadros = [], ms = [], avisoAte = 0, contaEra = null, painelEm = 0, cartasEra = "", escondeAte = 0, facil = jogo && dados.cfg.facil[eu], amostra = criar(dados.cfg), listaEra = "", prontoEra = "", maiorColas = 0, olho = -1;
  const cena = new Cena(tela, { palco: !jogo, nivel: nivelBom, tema: dados.tema, cores, nomes: gente.map((g) => g.nome), gente: gente.map((g) => !!g.id) }); cena.corTime = dados.times?.map((t) => t.cor);
  const seg = jogo ? null : seguidor({ tela, dentro: raiz, gente, cores, podem: () => (cliente?.certo && dados.fase === "corrida" ? cliente.certo.j.flatMap((j, i) => (j.saiu || i === dados.cfg.giga ? [] : [i])) : []), ponto: (i) => { const p = cliente.pos[i], k = tela.clientWidth / tela.width; return cena.cam && p ? [cena.sx(p.x) * k, cena.sy(p.y) * k] : null; } });
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena.medir(r.width, r.height); }); vigia.observe(tela); { const r = tela.getBoundingClientRect(); cena.medir(Math.max(2, r.width), Math.max(2, r.height)); }

  // ---------- quem saiu do mata-mata: assiste de outro tanque e joga blocos ----------
  const saiu = () => jogo && mata && !!cliente?.certo?.j[eu].saiu, vivos = (w) => w.j.flatMap((j, i) => (j.vivo ? [i] : []));
  function trocarOlho(k) { const l = vivos(cliente.certo); if (l.length) olho = l[(l.indexOf(olho) + k + l.length) % l.length]; }
  function assistir() { // a cada quadro, depois que saí
    if (controles) { controles.soltar(); controles = null; } const w = cliente.certo; if (olho < 0 || !w.j[olho].vivo) { const por = w.j[olho < 0 ? eu : olho].por, l = vivos(w); olho = w.j[por]?.vivo ? por : l.find((i) => gente[i].id) ?? l[0] ?? (olho < 0 ? eu : olho); }
  }
  tela.addEventListener("pointerdown", (ev) => {
    if (!saiu() || dados.fase !== "corrida" || !cena.cam) return; ev.preventDefault(); const w = cliente.certo, r = tela.getBoundingClientRect(), [x, y] = cena.ponto(ev.clientX - r.left, ev.clientY - r.top), a = Math.floor((x * GRADE) / w.L), b = Math.floor((y * GRADE) / w.L);
    if (w.passo < w.j[eu].volta || a < 0 || b < 0 || a >= GRADE || b >= GRADE) return; if (!lugarDoBloco(w, b * GRADE + a)) return avisar("Aí não cabe. Toque num lugar vazio.", 1300); cliente.jogar(b * GRADE + a);
  });

  // ---------- o que acontece vira som, mancha e aviso ----------
  const avisar = (t, dura = 1500, classe = "") => { aviso.textContent = t; aviso.className = "tq-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + dura; };
  const perto = (x, y) => (cena.cam ? Math.max(0, 1 - Math.hypot(cena.cam.x - x, cena.cam.y - y) / 750) * (jogo ? 0.6 : 0.35) : 0);
  function aoVisto(e, w) { // o que se vê na hora
    if (e.t === "tiro") { cena.coice[e.i] = 1; barulho("tiro", e.i === eu ? 0.6 : perto(w.j[e.i].x, w.j[e.i].y) * 0.4); }
    else if (e.t === "poc") { const v = perto(e.x, e.y); if (v > 0) { cena.espirrar(e.x, e.y, cores[e.o], e.fim ? 2 : 4, 120); if (!e.fim || e.r > 12) cena.manchar(e.x, e.y, cores[e.o], Math.min(1.1, e.r / 24)); if (!e.fim) barulho("poc", v); } } else if (e.t === "quica") barulho("quica", perto(e.x, e.y));
  }
  function aoCerto(e, w) {
    const j = e.i >= 0 ? w.j[e.i] : null, minha = jogo && e.i === eu;
    if (e.t === "dano") { cena.pulo[e.i] = 1; if (cena.sujos[e.i].length < 5) cena.sujar(e.i, cores[e.por]); if (minha) { barulho("ai", 0.8); vibra(18); cena.treme = Math.min(1, cena.treme + 0.35); } else if (e.por === eu) barulho("acerta", 0.7); }
    else if (e.t === "bloco") { const v = perto(e.x, e.y); cena.espirrar(e.x, e.y, ["#ffc93d", "#ff7d6b", "#8a7bff"][e.k], 5 + e.k * 5, 170); if (v > 0) cena.manchar(e.x, e.y, ["#ffc93d", "#ff7d6b", "#8a7bff"][e.k], 0.5 + e.k * 0.35); barulho("bloco", minha ? 0.8 : v * 0.4); }
    else if (e.t === "caiu") { cena.espirrar(e.x, e.y, cores[e.i], e.i === giga ? 60 : 18, 330); for (let k = 0; k < (e.i === giga ? 9 : 3); k++) cena.manchar(e.x + (k % 3) * 34 - 34, e.y + Math.floor(k / 3) * 34, cores[e.i], 1.6); cena.sujos[e.i] = []; barulho("ploft", minha || e.por === eu ? 1 : perto(e.x, e.y)); if (minha) { vibra([80, 40, 80]); const fim = mata ? "Você está fora." : "Já já você volta."; avisar(`${e.por >= 0 ? `${gente[e.por].nome} amassou você!` : "Ploft!"} ${fim}`, mata ? 2600 : 1900, "ruim"); } else if (e.por === eu && jogo) { vibra(30); avisar(`Você derreteu ${gente[e.i].nome}!`, 1400, "bom"); } else if ((!jogo || mata) && e.por >= 0) avisar(`${gente[e.por].nome} derreteu ${gente[e.i].nome}!`, 1500); }
    else if (e.t === "joga") { cena.espirrar(e.x, e.y, "#8a7bff", 12, 190); barulho("ploft", minha ? 0.7 : perto(e.x, e.y) * 0.5); if (minha) vibra(15); }
    else if (e.t === "volta") { cena.sujos[e.i] = []; if (minha) barulho("volta"); } else if (e.t === "nivel") { if (minha) { barulho("nivel"); if (cena.nivel < 3) cena.espirrar(j.x, j.y, "#fff2a8", 8, 150); } } else if (e.t === "canhao") { cena.pulo[e.i] = 1; if (minha) { barulho("canhao"); escondeAte = 0; avisar(`${CANHOES[e.c].nome}! ${CANHOES[e.c].frase}`, 1900, "bom"); } }
    else if (e.t === "tromba") { cena.pulo[e.i] = cena.pulo[e.k] = 0.7; barulho("tromba", e.i === eu || e.k === eu ? 0.8 : perto(j.x, j.y)); } else if (e.t === "dono") { barulho("dono", minha ? 1 : 0.4); avisar(minha ? "O meio é seu! Segure o lugar." : `${gente[e.i].nome} é dono do meio!`, 1500, minha ? "bom" : ""); } else if (e.t === "golpe") barulho("golpe", 0.25 + perto(j.x, j.y)); else if (e.t === "bravo") avisar("O Bolotão ficou bravo!", 1800, "ruim");
  }
  function trocarFacil(v) { facil = v; try { localStorage.setItem(GUARDA, v ? "1" : "0"); } catch { /* navegação privada */ } api.enviar("facil", v); if (dados.fase !== "pronto") avisar(v ? "🐢 Fácil: o tanque atira sozinho" : "Normal: a mira é sua", 1700); pintarFacil(); mostrarPronto(); }
  function pintarFacil() { if (!jogo) return; if (controles) controles.facil = facil; bFacil.setAttribute("aria-pressed", String(!!facil)); bFacil.setAttribute("aria-label", facil ? "Fácil ligado" : "Fácil desligado"); }

  // ---------- as fases ----------
  function mostrarPronto() {
    painel.hidden = dados.fase !== "pronto"; if (painel.hidden) return; const pronto = jogo && dados.prontos[eu], falta = dados.prontos.filter((p) => !p).length, chave = JSON.stringify([dados.prontos, facil, dados.chefe]); if (chave === prontoEra) return; prontoEra = chave;
    const m = dados.modo, bichos = gente.map((g, i) => (g.id ? h("span", { class: dados.prontos[i] ? "ok" : "" }, carinha(g.boneco), h("small", {}, dados.prontos[i] ? "Pronto" : "...")) : null));
    painel.replaceChildren(h("div", { class: "tq-folha" }, h("h2", {}, `${m.emoji} ${m.nome}`), h("p", {}, m.nota),
      jogo ? h("div", { class: "tq-dedos" + (facil ? " um" : "") }, h("div", {}, h("i", {}, "👆"), h("b", {}, facil ? "O dedo anda" : "Um dedo anda")), h("div", {}, h("i", {}, facil ? "🐢" : "👆"), h("b", {}, facil ? "O tanque atira sozinho" : "O outro mira e atira"))) : h("div", { class: "tq-bichos" }, bichos),
      jogo && h("button", { type: "button", class: "bt tq-facil", "aria-pressed": String(!!facil), onclick: () => trocarFacil(!facil) }, facil ? "🐢 Fácil: ligado" : "🐢 Fácil: desligado"), jogo && h("button", { type: "button", class: "bt forte tq-vai", disabled: pronto, onclick: () => api.enviar("pronto") }, pronto ? (falta ? `Esperando ${falta}` : "Vamos!") : "Pronto!"), jogo && dados.chefe && pronto && falta > 0 && h("button", { type: "button", class: "bt", onclick: () => api.enviar("seguir") }, "Começar já ▶"), !jogo && h("p", {}, falta ? `Falta ${falta} ${falta === 1 ? "pessoa tocar" : "pessoas tocarem"} em Pronto` : "Vamos!")));
  }
  function arrumar() {
    const corre = dados.fase === "contagem" || dados.fase === "corrida"; if (corre && (!cliente || cliente.serie !== dados.serie)) {
      cliente = new Cliente({ cfg: dados.cfg, semTempo: dados.semTempo, serie: dados.serie, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto }); amostra = null; cliente.pedir();
      if (jogo && !controles && !saiu()) controles = new Controles(raiz, tela, () => { const r = tela.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      if (jogo && dados.fase === "contagem") avisar(dados.modo.nota, Math.max(1500, dados.t0 - api.agora() + 800), "regra");
    } else if (cliente && corre) cliente.t0 = dados.t0;
    raiz.dataset.fase = dados.fase; bFim.hidden = !dados.chefe || dados.fase !== "corrida"; if (bFim.hidden) menu.hidden = true; pintarFacil(); mostrarPronto();
  }
  if (jogo && !facil && dados.fase === "pronto") try { if (localStorage.getItem(GUARDA) === "1") trocarFacil(true); } catch { /* navegação privada */ }
  const teclado = (ev) => { const k = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[ev.code]; if (k !== undefined && !cartas.hidden) cartas.children[k]?.click(); };
  if (jogo) addEventListener("keydown", teclado);

  // ---------- cada quadro ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; }, nota = (w, i) => (modo === MEIO ? Math.floor(w.j[i].meio / SEG) : w.j[i].pts), un = modo === MEIO ? " s" : "";
  function placas(w) {
    const p = w.passo, falta = Math.max(0, Math.ceil((dados.cfg.dura - p) / SEG)); const hora = dados.semTempo ? (modo === CHEFAO || mata ? "" : `🏁 ${dados.meta}${un}`) : `${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, "0")}`; poe(relogio, mata ? `${hora} 👥 ${vivos(w).length}`.trim() : hora); relogio.hidden = !relogio.textContent; relogio.classList.toggle("acaba", !dados.semTempo && falta <= 15 && p > 0);
    const ordem = gente.map((_, i) => i).filter((i) => i !== giga).sort((a, b) => w.j[a].saiu && w.j[b].saiu ? w.j[b].saiu - w.j[a].saiu : w.j[a].saiu || w.j[b].saiu ? w.j[a].saiu - w.j[b].saiu : nota(w, b) - nota(w, a) || a - b), foi = saiu(); // no mata-mata, quem está de pé vem antes
    if (jogo) { const j = w.j[eu]; poe(meu, modo === CHEFAO ? `❤️ ${Math.max(0, w.cora)}` : foi ? "Fora" : `${ordem.indexOf(eu) + 1}º · ${nota(w, eu)}${un}`); const f = j.nv >= MAX ? 1 : (j.xp - XP[j.nv]) / (XP[j.nv + 1] - XP[j.nv]); nivel.firstChild.style.width = Math.round(Math.max(0, Math.min(1, f)) * 100) + "%"; poe(nivel.lastChild, `Nível ${j.nv} · ${CANHOES[j.cl].nome}`); mostrarCartas(j); nivel.hidden = foi; bFacil.hidden = foi; bOlho.hidden = !foi || vivos(w).length < 2; fora.hidden = !foi; if (foi) { const s = Math.ceil((j.volta - p) / SEG); poe(fora.lastChild, s > 0 ? `Próximo bloco em ${s}` : "Toque na arena para jogar um bloco!"); } } else { poe(meu, modo === CHEFAO ? `❤️ ${Math.max(0, w.cora)}` : dados.modo.nome); }
    const linhas = dados.times ? [0, 1].map((t) => [dados.times[t].nome, w.pontos[t], dados.times[t].cor, 0]) : modo === CHEFAO && jogo ? [] : (jogo ? ordem.slice(0, 3) : ordem.slice(0, 10)).map((i) => [gente[i].nome, w.j[i].saiu ? "fora" : nota(w, i) + un, cores[i], i === eu, w.j[i].nv, i]), ch = JSON.stringify(linhas); if (ch !== listaEra) { listaEra = ch; lista.replaceChildren(...linhas.map(([n, v, c, e, nv, i]) => h("li", { ...(jogo || i === undefined ? {} : { "data-seguir": i }), cor: c, class: e ? "minha" : "" }, h("span", {}, n), !jogo && nv ? h("small", {}, `nível ${nv}`) : null, h("b", {}, String(v))))); }
    forca.hidden = giga < 0; if (giga >= 0) { const f = w.j[giga].hp / vidaCheia(w, giga); forca.firstChild.style.width = Math.max(0, f * 100) + "%"; poe(forca.lastChild, `👾 Bolotão ${Math.max(w.j[giga].vivo ? 1 : 0, Math.ceil(f * 100))}%`); }
  }
  /** O toque vale já no encostar: com o outro dedo andando, o navegador não manda `click`. */
  function mostrarCartas(j) {
    const ops = j.vivo && performance.now() > escondeAte ? opcoes(j) : [], ch = ops.join(); if (ch === cartasEra) return; cartasEra = ch; cartas.hidden = !ops.length; if (!ops.length) return;
    const surgiu = performance.now(); cartas.replaceChildren(...ops.map((k, n) => { const c = h("canvas"), pega = () => { if (cartas.hidden) return; escondeAte = performance.now() + 1500; cartas.hidden = true; cartasEra = "-"; cliente.escolher(n); }, b = h("button", { type: "button", class: "tq-carta", "aria-label": `${CANHOES[k].nome}. ${CANHOES[k].frase}`, onclick: pega, onpointerdown: (ev) => { ev.preventDefault(); if (performance.now() - surgiu > 250) pega(); } }, c, h("b", {}, CANHOES[k].nome), h("small", {}, CANHOES[k].frase)); cena.retrato(c, k, cores[eu]); return b; }));
  }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 80) return; const m = [...quadros].sort((a, b) => a - b)[40]; quadros = []; if (m > [24, 30, 40, 99][cena.nivel] && document.visibilityState === "visible" && cena.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (document.hidden) return; const t0 = performance.now();
    if (cliente) {
      const foi = saiu(); if (foi) assistir(); if (controles) { const c = controles.codigo(); if (dados.fase === "corrida" || cliente.passoAgora() > -3) cliente.apertar(c); } cliente.quadro(dt); const t = cliente.tempo, falta = Math.ceil((-t * PASSO) / 1000), q = falta > 0 ? (falta <= 3 ? String(falta) : "") : t < 16 ? "Já!" : ""; if (q !== contaEra) { contaEra = q; poe(conta, q); conta.hidden = !q; if (q) barulho(q === "Já!" ? "vai" : "conta"); }
      cena.quadro({ w: cliente.visto, certo: cliente.certo, pos: cliente.pos, frac: cliente.fracao, dt: dt / 1000, tempo: em / 1000, eu, facil, olho: foi ? olho : seg && seg.alvo() >= 0 ? seg.alvo() : undefined }); if (em - painelEm > 120) { painelEm = em; seg?.pintar(); placas(cliente.certo ?? cliente.visto); }
    } else if (amostra) { cena.quadro({ w: amostra, certo: null, pos: amostra.j, frac: 1, dt: dt / 1000, tempo: em / 1000, eu }); }
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } maiorColas = Math.max(maiorColas, cena.colas); ms.push(performance.now() - t0); if (ms.length > 120) ms.shift(); if (dt < 240) nitidez(dt);
  }
  const chegou = ({ detail }) => { cliente?.chegou(detail); }; addEventListener("bp-vivo", chegou); arrumar(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora: nada aqui muda o jogo.
  raiz.prova = () => { const w = cliente?.visto, c = cliente?.certo; return { fase: dados.fase, serie: dados.serie, eu, passo: c?.passo, agora: cliente?.tempo, x: cliente?.pos[eu]?.x, y: cliente?.pos[eu]?.y, z: cena.zoom, nv: c?.j[eu]?.nv, cl: c?.j[eu]?.cl, pts: c?.j[eu]?.pts, vivo: c?.j[eu]?.vivo, saiu: c?.j[eu]?.saiu, olho, caiu: c?.j[eu]?.caiu, abates: c?.j[eu]?.abates, cartas: !cartas.hidden, facil, corrige: cliente?.corrige, diferentes: cliente?.diferentes, nivel: cena.nivel, colas: cena.colas, maiorColas, ms: ms.reduce((a, b) => a + b, 0) / (ms.length || 1), tiros: w?.b.length, blocos: w?.t.length }; };
  raiz.mundo = () => cliente?.visto; raiz.cliente = () => cliente; void filhos;
  return { atualizar(d) { const era = dados; dados = d; if (era.fase !== d.fase || era.t0 !== d.t0 || era.serie !== d.serie) arrumar(); else mostrarPronto(); bFim.hidden = !d.chefe || d.fase !== "corrida"; }, desmontar() { vivo = false; seg?.fechar(); removeEventListener("bp-vivo", chegou); removeEventListener("keydown", teclado); vigia.disconnect(); controles?.soltar(); cena.soltar(); calar(); } };
}
