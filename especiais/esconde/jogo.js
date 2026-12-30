// A partida na tela de cada um: junta o que chega da sala, os controles, o desenho em 3D, os sons e o painel. Na TV e para quem só assiste, segue quem procura.
import { boneco as carinha, corDe, h } from "../../comum/h.js?v=33adc944dd";
import { seguidor } from "../../comum/seguir.js?v=33adc944dd";
import { Cena, retrato } from "./cena.js?v=33adc944dd";
import { Cliente } from "./cliente.js?v=33adc944dd";
import { NOMES, TAM, COISAS } from "./coisas.js?v=33adc944dd";
import { ajustes, Controles, guardar } from "./controles.js?v=33adc944dd";
import { LUGARES } from "./lugares.js?v=33adc944dd";
import { AJUDANTE, COISA, ESCONDER, FANTASMA, FOLEGO, OLHO, PROCURA, PROCURAR, REVELAR } from "./mundo.js?v=33adc944dd";
import { abrirSom, fecharSom, NOMES_SOM, SOM } from "./som.js?v=33adc944dd";

const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; }, some = (e, v) => { if (e.hidden !== !!v) e.hidden = !!v; };
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const volta = (a) => Math.atan2(Math.sin(a), Math.cos(a)), tempoDe = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`, rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const nomeCoisa = (t) => COISAS[NOMES[t]][0].toLowerCase(), CALOR = [["🥶", "Frio"], ["🙂", "Morno"], ["😮", "Quente"], ["🔥", "Pelando!"]], FAIXA = ["bem perto", "perto", "um pouco longe", "longe"];

export function abrir(raiz, dados, api) {
  const { gente, eu } = dados, joga = eu >= 0, agora = () => performance.now(), nome = (i) => gente[i]?.nome ?? "", cor = (i) => (dados.times ? dados.times[gente[i].lado].cor : corDe(gente[i].boneco)), L = LUGARES[dados.lugar];
  const bt = (classe, rotulo, f, ...filhos) => h("button", { type: "button", class: classe, "aria-label": rotulo, onclick: f }, filhos), chip = (i) => h("b", { cor: cor(i) }, nome(i));
  const P = {
    tela: h("canvas", { class: "vc-tela", "aria-label": joga ? "O jogo" : "A partida" }), mira: h("div", { class: "vc-mira" }), perto: h("div", { class: "vc-perto" }), rumos: h("div", { class: "vc-rumos" }), topo: h("div", { class: "vc-topo" }), relogio: h("strong"), parte: h("span"), alto: h("div", { class: "vc-alto" }), aviso: h("div", { class: "vc-aviso", role: "status", hidden: true }), lista: h("ul", { class: "vc-lista" }),
    folego: h("div", { class: "vc-folego", "aria-label": "Fôlego" }, h("span", {}, "💨"), h("i", {}, h("b"))), dica: h("div", { class: "vc-dica", hidden: true }), botoes: h("div", { class: "vc-botoes" }), olhos: h("div", { class: "vc-olhos", hidden: true }), menu: h("div", { class: "vc-folha vc-rola", hidden: true }), placar: h("div", { class: "vc-folha vc-rola", hidden: true }), nomes: h("div", { class: "vc-nomes" }), segue: h("div", { class: "vc-segue", hidden: true }),
    prende: h("button", { type: "button", class: "vc-prende", hidden: true }, "Clique para jogar"), perdeu: h("div", { class: "vc-erro", hidden: true, role: "alert" }, h("b", {}, "O desenho parou."), h("p", {}, "O aparelho ficou sem memória para o 3D. Ele tenta voltar sozinho.")),
  };
  raiz.replaceChildren(P.tela); const cliente = new Cliente({ eu, enviar: (v) => api.enviar("e", v), aoTiro: meuTiro });
  const cena = new Cena(P.tela, { nivel: innerWidth * innerHeight * (devicePixelRatio || 1) ** 2 > 3.5e6 ? 1 : 0, cores: gente.map((_, i) => cor(i)), aoPerder: () => some(P.perdeu, false), aoVoltar: () => { some(P.perdeu, true); if (cliente.P) cena.montar(cliente.P); } });
  let vivo = true, era = agora(), ultimo = 0, pediu = 0, avisoAte = 0, painelEm = 0, fase = -1, papel = -1, rodada = 0, ctl = null, soltar = [], nasceu = 0, mudou = 0, volteio = 0, revela = null, bolinhas = 0, coisaEra = -1, segue = null, meuLado = "", calorAte = 0, ultTique = 0, pp = 0; const rotulos = new Map();

  // ---------- montar o painel ----------
  P.topo.append(P.relogio, P.parte); raiz.append(P.perto, P.nomes, P.mira, P.rumos, P.topo, P.lista, P.aviso, P.dica, P.segue, P.olhos);
  const B = {}; const BOTOES = [["atira", "🎯", "Atirar"], ["vira", "✨", "Virar"], ["pula", "⤴️", "Pular"], ["trava", "📌", "Travar"], ["gira", "🔄", "Girar"], ["isca", "🎭", "Isca"], ["pronto", "👍", "Pronto"], ["provoca", "🎵", "Barulho"], ["fareja", "👃", "Farejar"], ["assombra", "👻", "Barulho falso"], ["volta", "◀", "Anterior"], ["passa", "▶", "Próximo"]];
  const TECLA = { vira: "E", trava: "F", gira: "R", isca: "Q", pronto: "Enter", provoca: "C", fareja: "F", assombra: "C", pula: "Espaço", volta: "Z", passa: "X" };
  if (joga) {
    P.alto.append(bt("vc-ico", "Placar", () => folha("placar"), "📋"), bt("vc-ico", "Ajustes", () => folha("menu"), "⚙️")); ctl = new Controles(raiz, P.tela, { usar, preso: (v) => some(P.prende, v || ctl?.usou !== "rato" || temFolha() || papel === FANTASMA || cego()) });
    for (const [k, e, n] of BOTOES) { const conta = h("sup"), figura = h("span", { class: "fig" }, e), rot = h("small", {}, n), b = h("button", { type: "button", class: "vc-bt vc-bt-" + k, "aria-label": n, hidden: true }, figura, rot, TECLA[k] ? h("kbd", {}, TECLA[k]) : "", conta); B[k] = { b, conta, figura, rot, e }; P.botoes.append(b); ctl.botao(b, k); }
    raiz.append(P.folego, P.botoes, P.alto, P.prende, P.menu, P.placar); P.prende.onclick = () => ctl.prender(); if (ajustes.facil) api.enviar("facil", true); raiz.style.setProperty("--bt", ajustes.tam);
  } else raiz.append(P.placar);
  raiz.append(P.perdeu); const ouve = (o, t, f) => { o.addEventListener(t, f); soltar.push(() => o.removeEventListener(t, f)); }; ouve(window, "pointerdown", abrirSom); ouve(window, "keydown", abrirSom); ouve(window, "bp-vivo", chegou); abrirSom();
  const vigia = new ResizeObserver(() => { const r = raiz.getBoundingClientRect(); if (r.width > 1) { cena.tamanho(r.width, r.height); raiz.classList.toggle("em-pe", r.height > r.width); } }); vigia.observe(raiz); soltar.push(() => vigia.disconnect());
  const cego = () => cliente.R.w?.f === ESCONDER && papel !== COISA, temFolha = () => !P.menu.hidden || !P.placar.hidden;
  function folha(q) { const ja = !P[q].hidden; for (const f of ["menu", "placar"]) some(P[f], true); if (!ja) { some(P[q], false); q === "menu" ? pintarMenu() : pintarPlacar(); if (document.pointerLockElement) document.exitPointerLock(); } if (ctl) ctl.parado = !P.menu.hidden; }
  function pintarPlacar() { const w = cliente.R.w; if (!w || P.placar.hidden) return; const ordem = gente.map((_, i) => i).sort((a, b) => w.s[b] - w.s[a]); P.placar.replaceChildren(h("header", {}, h("b", {}, w.nr > 1 ? `🏆 Partida ${w.r} de ${w.nr}` : "Quem está onde"), joga ? bt("vc-x", "Fechar", () => folha("placar"), "✕") : ""), h("ul", {}, ordem.map((i) => h("li", { class: i === eu ? "eu" : "", cor: cor(i) }, carinha(gente[i].boneco), h("span", {}, nome(i), gente[i].id ? "" : " 🤖"), h("em", {}, w.f > PROCURAR ? "" : ["🪑", "🔎", "🔎", "👻"][w.p[i]]), h("b", {}, w.s[i]))))); }
  function pintarMenu() {
    const barra = (rotulo, k, min, max, f) => h("label", {}, h("span", {}, rotulo), h("input", { type: "range", min, max, step: .05, value: ajustes[k], oninput: (e) => { ajustes[k] = +e.target.value; guardar(); f?.(); } }));
    P.menu.replaceChildren(h("header", {}, h("b", {}, "Ajustes"), bt("vc-x", "Fechar", () => folha("menu"), "✕")),
      bt("vc-chave" + (ajustes.facil || dados.facil ? " ligado" : ""), "Modo fácil", () => { if (dados.facil) return; ajustes.facil = !ajustes.facil; guardar(); api.enviar("facil", ajustes.facil); pintarMenu(); }, h("b", {}, `🧸 Modo Fácil: ${ajustes.facil || dados.facil ? "ligado" : "desligado"}`), h("small", {}, dados.facil ? "A sala ligou para todos." : "Mira maior, mais fôlego e dicas mais claras.")),
      barra("Velocidade do olhar", "sens", .4, 2.4), barra("Velocidade do mouse", "rato", .3, 2.5), barra("Tamanho dos botões", "tam", .8, 1.3, () => raiz.style.setProperty("--bt", ajustes.tam)),
      h("p", { class: "vc-teclas" }, "Teclado: W A S D anda, Espaço pula, clique atira ou vira coisa, R gira, F trava ou fareja, Q larga a isca, C faz barulho, Enter fica pronto."),
      ...(dados.chefe ? [bt("bt", "Pular esta parte", () => { api.enviar("seguir"); folha("menu"); }, "⏭️ Pular esta parte"), bt("bt perigo", "Acabar a partida", (e) => { const b = e.currentTarget; if (b.dataset.certeza) api.enviar("acabar"); else { b.dataset.certeza = 1; b.textContent = "Toque de novo para acabar"; } }, "🏁 Acabar a partida")] : []));
  }

  // ---------- os botões ----------
  function usar(q) {
    const w = cliente.R.w, j = cliente.j; if (q === "menu" || q === "placar") return folha(q); if (q === "fecha") { for (const f of ["menu", "placar"]) some(P[f], true); ctl.parado = false; return; } if (!w || !j || ctl.parado) return;
    if (q === "clique") { if (j.p === COISA && w.f <= PROCURAR && !j.tr) usar("vira"); return; } if (q === "clique2") { if (j.p === COISA) usar("trava"); return; } if (q === "f") q = j.p === COISA ? "trava" : "fareja"; if (q === "provoca" && j.p === FANTASMA) q = "assombra";
    if (q === "vira" && j.p === COISA) { const o = cliente.perto(ctl.yaw); if (j.tro < 1) return nao("Acabaram as trocas."); if (!o) return nao("Chegue perto de uma coisa."); mudou = agora(); return api.enviar("vira", o.id); }
    if (q === "trava" && j.p === COISA && w.f <= PROCURAR) { api.enviar("trava", !j.tr); SOM.trava(); vibra(15); return; } if (q === "gira" && j.p === COISA && w.f <= PROCURAR) { api.enviar("gira", 1); SOM.tique(); return; }
    if (q === "pronto" && j.p === COISA && w.f === ESCONDER) { api.enviar("pronto", !j.ok); SOM.aviso(!j.ok); return; } if (q === "isca" && j.p === COISA && w.f === ESCONDER) { if (!j.isc) return nao("Você já usou a isca."); api.enviar("isca"); return; }
    if (q === "provoca" && j.p === COISA && w.f === PROCURAR) return j.pro > 0 ? nao("Espere um pouco.") : api.enviar("provoca"); if (q === "fareja" && (j.p === PROCURA || j.p === AJUDANTE) && w.f === PROCURAR) return j.rad > 0 ? nao(`O farejador volta em ${Math.ceil(j.rad / 20)} segundos.`) : api.enviar("fareja");
    if (q === "assombra" && j.p === FANTASMA && w.f === PROCURAR) return j.pro > 0 ? nao("Espere um pouco.") : api.enviar("assombra"); if ((q === "volta" || q === "passa") && j.p === FANTASMA) api.enviar("olha", q === "volta" ? -1 : 1);
  }
  function nao(t) { avisar(t, 1400); SOM.nao(); }
  function avisar(t, ms = 2000, classe = "") { poe(P.aviso, t); P.aviso.className = "vc-aviso " + classe; some(P.aviso, false); avisoAte = agora() + ms; }
  function meuTiro(j, c) { const m = cliente.mira(j.x, j.y + OLHO, j.z, c.yaw, c.pit), s = Math.sin(c.yaw), k = Math.cos(c.yaw); cena.coice = 1; SOM.tiro(); vibra(12); cena.atirar([j.x + k * .2 - s * .45, j.y + OLHO - .18, j.z - s * .2 - k * .45], [m.x, m.y, m.z], m.e, rgb(cor(eu)), !m.o); }
  function rumo(setor, conteudo, classe, ms) { const e = h("div", { class: "vc-rumo " + classe }, h("i", {}, "▲"), h("span", {}, conteudo)); e.vira = Math.atan2(-Math.cos((setor * Math.PI) / 8), -Math.sin((setor * Math.PI) / 8)); P.rumos.append(e); while (P.rumos.children.length > 4) P.rumos.firstChild.remove(); setTimeout(() => e.remove(), ms); return e; }

  // ---------- o que chega ----------
  const pedir = () => { if (agora() - pediu > 900) { pediu = agora(); api.enviar("vivo"); } };
  function chegou({ detail: m }) { if (!vivo || !m || typeof m.k !== "number") return; if (!cliente.R.k && !m.f) return pedir(); let v; try { v = cliente.chega(m, agora()); } catch (e) { console.error(e); return pedir(); } if (!v) return pedir(); ultimo = agora(); if (cliente.trocou) { cliente.trocou = false; cena.montar(cliente.P); } if (m.r) comecarRevelar(); for (const a of v) acontece(a); }
  const onde = () => { if (!joga || papel === FANTASMA) { const g = cliente.outros.get(cliente.R.olha)?.at(-1); return g ? { ...g, y: g.y } : null; } return cliente.meu(); }, yawAtual = () => (joga && papel !== FANTASMA ? ctl.yaw : (segue?.yaw ?? 0));
  function acontece(a) {
    const [t] = a, o = onde();
    if (t === "t") { const [, i, x, y, z, e, q] = a, ate = [x / 100, y / 100, z / 100]; const longe = o ? Math.hypot(o.x - ate[0], o.z - ate[2]) : 9; if (i !== eu) { const g = cliente.outros.get(i)?.at(-1), de = g ? [g.x - Math.sin(g.yaw) * .6, g.y + .8, g.z - Math.cos(g.yaw) * .6] : [ate[0], ate[1] + .4, ate[2]]; cena.atirar(de, ate, e, rgb(cor(i)), q < 2); SOM.tiro(g && o ? Math.hypot(o.x - g.x, o.z - g.z) : 9); } else if (q === 1) cena.mancha(...ate, e, rgb(cor(i))); setTimeout(() => SOM.plaft(longe), 110); if (i === eu && q === 1) { P.folego.classList.remove("treme"); void P.folego.offsetWidth; P.folego.classList.add("treme"); } }
    else if (t === "a") { const [, quem, por, coisa] = a, li = h("li", { class: quem === eu || por === eu ? "eu" : "" }, chip(por), " achou ", chip(quem), h("i", { class: "vc-mini" }, retrato(cena, coisa, 0))); P.lista.append(li); while (P.lista.children.length > 3) P.lista.firstChild.remove(); setTimeout(() => li.remove(), 6000);
      if (quem === eu) { avisar(`${nome(por)} achou você! ${dados.ajuda ? "Agora você ajuda a procurar." : "Agora faça barulhos falsos."}`, 4000, "ruim"); SOM.achado(); vibra([60, 40, 60]); } else if (por === eu) { avisar(`Achou ${nome(quem)}! Era ${nomeCoisa(coisa)}.`, 3000, "bom"); SOM.achou(); vibra([30, 30, 60]); } else SOM.achou(); const g = cliente.outros.get(por)?.at(-1); void g; }
    else if (t === "i") { if (a[2]) avisar(`${nome(a[1])} caiu na sua isca!`, 2600, "bom"); else if (a[1] === eu) avisar("Puf! Era só uma isca.", 2200, "ruim"); SOM.puf(); }
    else if (t === "r") { const [e, n] = CALOR[a[1]]; calorAte = agora() + 3500; if (a[2] >= 0) rumo(a[2] * 2, `${e} ${n}`, "calor", 3500); avisar(`${e} ${n}`, 2600, a[1] > 1 ? "quente" : ""); SOM.fareja(a[1]); vibra(a[1] * 20); }
    else if (t === "d") { if (a[1]) avisar("🧸 Tem gente escondida nesta sala.", 3200); }
    else if (t === "v") { nasceu = agora(); SOM.vira(); vibra(20); if (o) cena.puf(o.x, o.y + .3, o.z, [255, 240, 200], 12); }
    else if (t === "s") { const [, lado, faixa, som] = a; if (lado < 0) { SOM.graca(som, 0, 0); avisar(`Você fez barulho: ${NOMES_SOM[som]}!`, 1700); return; } const e = rumo(lado, `🎵 ${FAIXA[faixa]}`, "som f" + faixa, 3000), g = volta(e.vira - yawAtual()); SOM.graca(som, Math.max(-.9, Math.min(.9, -Math.sin(g))), faixa); }
  }

  // ---------- mudou a fase ou o papel ----------
  function virouFase(w) {
    const novoP = joga ? w.p[eu] : -1; if (w.f === fase && novoP === papel && w.r === rodada) return; const antes = fase; if (w.f !== REVELAR) { revela = null; limparNomes(); } fase = w.f; const eraP = papel; papel = novoP; rodada = w.r;
    if (joga && (antes !== w.f || eraP !== novoP)) { const j = cliente.j; if (j && w.f === ESCONDER) { ctl.yaw = Math.atan2(j.x - cliente.P.W / 2, j.z - cliente.P.D / 2); ctl.pit = novoP === COISA ? -.3 : -.05; } if (novoP !== COISA && eraP === COISA) ctl.pit = 0; ctl.cima = novoP === COISA ? .35 : 1.2; }
    raiz.dataset.papel = ["coisa", "procura", "procura", "fantasma"][papel] ?? "tv"; raiz.dataset.fase = fase; some(P.olhos, !(joga && cego())); if (joga && cego()) pintarOlhos(w);
    if (antes !== w.f || eraP === -1) { if (w.f === ESCONDER) avisar(joga ? (papel === COISA ? `${L.emoji} ${L.nome}: vire uma coisa e se esconda!` : "Você procura!") : `${L.emoji} ${L.nome}: a turma está se escondendo`, 3500, "bom"); else if (w.f === PROCURAR) { avisar(joga ? (papel === COISA ? "Começou a busca. Fique quieto!" : "Já! Ache quem virou coisa.") : "Começou a busca!", 2600, "bom"); SOM.aviso(); vibra(40); } else if (w.f === REVELAR) SOM.achou(); }
    if (joga) some(P.prende, ctl.usou !== "rato" || document.pointerLockElement === P.tela || cego() || papel === FANTASMA || fase > PROCURAR);
  }
  /** Quem procura espera de olhos fechados, com uma massinha para amassar. */
  function pintarOlhos(w) { const bola = h("button", { type: "button", class: "vc-massa", "aria-label": "Amassar a massinha", onclick: () => { bolinhas++; bola.style.setProperty("--a", 1 + Math.random() * .5); bola.style.setProperty("--b", .7 + Math.random() * .4); bola.style.setProperty("--g", Math.random() * 40 - 20 + "deg"); poe(bola.nextSibling, `${bolinhas} ${bolinhas === 1 ? "amassada" : "amassadas"}`); SOM.plaft(); vibra(10); } }, h("i"), h("i")); bola.style.setProperty("--cor", cor(eu)); P.olhos.replaceChildren(h("b", {}, "Olhos fechados!"), h("p", {}, `A turma está se escondendo. Lugar: ${L.nome}.`), bola, h("small", {}, bolinhas ? `${bolinhas} amassadas` : "Amasse massinha enquanto espera"), h("div", { class: "vc-prontos" })); void w; }
  function comecarRevelar() { const r = cliente.R.r, vivos = r.filter((o) => o.quem >= 0); revela = { t: agora(), coisas: r.map((o, i) => ({ ...o, id: "f" + i, festa: o.quem >= 0 })), vivos }; limparNomes(); const n = vivos.length, total = cliente.R.w.p.filter((p) => p !== PROCURA).length; avisar(n ? `${n} de ${total} ${n === 1 ? "escapou" : "escaparam"}!` : "Todos foram achados!", 5000, "bom"); for (const o of vivos) rotular("e" + o.quem, h("span", {}, chip(o.quem), h("small", {}, nomeCoisa(o.t)))); }
  function rotular(k, e) { let r = rotulos.get(k); if (!r) { r = h("div", { class: "vc-nome" }, e); rotulos.set(k, r); P.nomes.append(r); } return r; }
  function limparNomes() { for (const r of rotulos.values()) r.remove(); rotulos.clear(); }
  function porNome(k, x, y, z, e) { const r = rotular(k, e), p = cena.naTela(x, y, z); r.vi = pp; some(r, !p); if (p) r.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; }

  // ---------- cada quadro ----------
  function quadro() {
    if (!vivo) return; requestAnimationFrame(quadro); const t = agora(), dt = Math.min(500, t - era); era = t; pp++; if (t - ultimo > 1500) pedir(); const { R } = cliente, w = R.w; if (!w || !cliente.P) return; virouFase(w);
    if (joga) { ctl.controle(dt); cliente.andar(dt, t, () => ctl.ler()); } if (t > avisoAte) some(P.aviso, true);
    const v = { gente: [], coisas: R.o.values(), alvo: null, eu: null, arma: null, cam: null }, m = joga ? cliente.meu() : null, todos = cliente.gente(t); let meu = m;
    if (w.f >= REVELAR && revela) { const s = (t - revela.t) / 1000, { vivos, coisas } = revela, cada = Math.min(1.7, 6 / Math.max(1, vivos.length)), k = Math.floor(s / cada); v.coisas = coisas; const W = cliente.P.W, D = cliente.P.D; if (k < vivos.length) { const o = vivos[k], a = s * .5 + k * 2.1, h1 = TAM[o.t][1], p = cliente.olhar(a, -.42, { x: o.x, y: o.y, z: o.z, t: o.t }); v.cam = [...p, a, -.42]; void h1; } else { v.alto = true; const a = s * .12, g = Math.max(W, D) * (raiz.clientHeight > raiz.clientWidth ? 1.05 : .62); v.cam = [W / 2 + Math.sin(a) * g * .55, g * 1.05, D / 2 + Math.cos(a) * g * .55 + 1, a, -1.05]; } v.setas = v.alto ? vivos.map((o) => ({ x: o.x, y: o.y + TAM[o.t][1], z: o.z })) : []; }
    else if (joga && papel === COISA && m) {
      const p = cliente.olhar(ctl.yaw, ctl.pit, m), anda = Math.hypot(m.vx, m.vz) > .5; v.cam = [...p, ctl.yaw, ctl.pit]; v.eu = { ...m, anda, nasce: Math.min(1, (t - nasceu) / 300) }; v.gente = todos; if (!m.tr && m.tro > 0 && w.f <= PROCURAR) v.alvo = cliente.perto(ctl.yaw); if (m.tr && Math.hypot(p[0] - m.x, p[2] - m.z) < .5) v.eu = null;
    } else if (joga && papel !== FANTASMA && m && !cego()) { const anda = Math.min(1, Math.hypot(m.vx, m.vz) / 4); volteio += dt * .011 * anda; v.cam = [m.x, m.y + OLHO + Math.sin(volteio) * .03 * anda, m.z, ctl.yaw, ctl.pit]; v.arma = { anda, cansado: m.sem > 0 }; v.gente = todos; if (anda > .4 && Math.floor(volteio / 3.14) !== ultTique) { ultTique = Math.floor(volteio / 3.14); SOM.passo(); } }
    else { const g = todos.find((q) => q.i === R.olha); if (g && !cego() && w.f === PROCURAR) { segue = segue && segue.i === g.i ? { ...g, yaw: segue.yaw + volta(g.yaw - segue.yaw) * (1 - Math.exp(-dt / 90)), pit: segue.pit + (g.pit - segue.pit) * (1 - Math.exp(-dt / 90)) } : { ...g }; v.cam = [g.x, g.y + OLHO, g.z, segue.yaw, segue.pit]; v.arma = { anda: Math.min(1, g.v / 4), cansado: g.sem }; v.gente = todos.filter((q) => q.i !== g.i); } else { const a = t * .00006, W = cliente.P.W, D = cliente.P.D, g2 = Math.max(W, D) * (raiz.clientHeight > raiz.clientWidth ? 1.05 : .62); v.alto = true; v.cam = [W / 2 + Math.sin(a) * g2 * .55, g2 * 1.05, D / 2 + Math.cos(a) * g2 * .55 + 1, a, -1.05]; } if (!joga) some(P.mira, !v.arma); meu = null; }
    if (!(joga && cego())) cena.desenhar(v, dt); if (revela && v.alto) for (const o of revela.vivos) porNome("e" + o.quem, o.x, o.y + TAM[o.t][1] + .9, o.z, null); else if (revela) { const o = revela.vivos[Math.floor((t - revela.t) / 1000 / Math.min(1.7, 6 / Math.max(1, revela.vivos.length)))]; if (o) porNome("e" + o.quem, o.x, o.y + TAM[o.t][1] + .35, o.z, null); }
    if (!revela) for (const g of v.gente) if (Math.hypot(g.x - v.cam[0], g.z - v.cam[2]) < 12) porNome("g" + g.i, g.x, g.y + 1.85, g.z, chip(g.i)); for (const r of rotulos.values()) if (r.vi !== pp) some(r, true);
    const y = yawAtual(); for (const e of P.rumos.children) e.style.setProperty("--g", -volta(e.vira - y) + "rad"); if (t - painelEm > 100) { painelEm = t; painel(w, meu ?? m, v, t); }
  }
  // Na TV, quem escolhe é a sala: ela só manda o que essa pessoa vê, e só deixa seguir quem procura. Quem se esconde continua em segredo.
  const seg = joga ? null : seguidor({ tela: P.tela, dentro: raiz, gente, podem: () => { const w = cliente.R.w; return w?.f === PROCURAR ? w.p.flatMap((p, i) => (p === PROCURA || p === AJUDANTE ? [i] : [])) : []; }, ponto: (i) => { const g = cliente.outros.get(i)?.at(-1); return g && i !== cliente.R.olha ? cena.naTela(g.x, g.y + 1, g.z) : null; }, aoMudar: (i) => api.enviar("segue", i) });
  function painel(w, j, v, t) {
    seg?.pintar(cliente.R.olha);
    const s = cliente.resta(t), falta = w.n; poe(P.relogio, w.f > PROCURAR ? "🎉" : w.ate ? tempoDe(Math.ceil(s)) : "∞"); P.relogio.classList.toggle("acabando", w.ate > 0 && s < 10 && w.f <= PROCURAR); poe(P.parte, w.f === ESCONDER ? `Esconder · ${w.ok} de ${w.n} prontos` : w.f === PROCURAR ? `${falta} ${falta === 1 ? "escondido" : "escondidos"}` : w.nr > 1 ? `Partida ${w.r} de ${w.nr}` : "Fim da busca");
    if (w.ate && w.f <= PROCURAR && s < 5 && s > 0 && Math.ceil(s) !== meuLado) { meuLado = Math.ceil(s); SOM.tique(); }
    const olha = !joga || papel === FANTASMA; some(P.segue, !(joga && olha && w.f === PROCURAR && cliente.R.olha >= 0)); if (!P.segue.hidden && P.segue.dataset.i !== String(cliente.R.olha)) { P.segue.dataset.i = cliente.R.olha; P.segue.replaceChildren("👀 ", chip(cliente.R.olha), " procura"); }
    pintarPlacarSeAberto(); if (!joga || !j) return; const pr = P.olhos.querySelector(".vc-prontos"); if (pr && !P.olhos.hidden) poe(pr, `${w.ate ? `Faltam ${Math.ceil(s)} segundos. ` : ""}${w.ok} de ${w.n} prontos.`);
    const coisa = j.p === COISA, proc = j.p === PROCURA || j.p === AJUDANTE, esc = w.f === ESCONDER, busca = w.f === PROCURAR, ve = { atira: proc && busca, vira: coisa && (esc || busca), pula: (coisa && (esc || busca)) || (proc && busca), trava: coisa && (esc || busca), gira: coisa && (esc || busca), isca: coisa && esc, pronto: coisa && esc, provoca: coisa && busca, fareja: proc && busca, assombra: j.p === FANTASMA && busca, volta: j.p === FANTASMA && busca, passa: j.p === FANTASMA && busca };
    for (const k in B) some(B[k].b, !ve[k]); some(P.mira, !(proc && busca)); some(P.folego, !(proc && busca)); if (proc) { P.folego.querySelector("b").style.transform = `scaleX(${Math.max(0, j.fol / FOLEGO)})`; P.folego.classList.toggle("pouco", j.fol <= 2); P.folego.classList.toggle("sem", j.sem > 0); }
    const espera = (k, tk) => { const n = Math.ceil(tk / 20); poe(B[k].conta, n > 0 ? String(n) : ""); B[k].b.classList.toggle("espera", n > 0); }; espera("fareja", j.rad); espera("provoca", j.pro); espera("assombra", j.pro); P.perto.dataset.v = busca && coisa ? j.perto : 0;
    let dica = ""; if (coisa) { const a = v.alvo; poe(B.vira.conta, String(j.tro)); B.vira.b.classList.toggle("espera", !a || j.tro < 1 || !!j.tr); const ch = a ? a.t * 6 + a.tom : -1; if (ch !== coisaEra) { coisaEra = ch; B.vira.figura.replaceChildren(a ? copia(retrato(cena, a.t, a.tom)) : "✨"); poe(B.vira.rot, a ? "Virar" : "Chegue perto"); }
      poe(B.trava.figura, j.tr ? "🔓" : "📌"); poe(B.trava.rot, j.tr ? "Soltar" : "Travar"); B.trava.b.classList.toggle("ligado", !!j.tr); B.pronto.b.classList.toggle("ligado", !!j.ok); poe(B.pronto.rot, j.ok ? "Esperar" : "Pronto"); poe(B.isca.conta, String(j.isc)); B.isca.b.classList.toggle("espera", !j.isc);
      dica = j.ok && esc ? "Você está pronto. Esperando os outros." : esc && j.fac && !j.tr ? (j.tro > 4 ? "🧸 Chegue perto de uma coisa e toque em Virar." : "🧸 Vá para um canto e toque em Pronto.") : busca && j.perto > 2 ? "Tem alguém bem perto. Não se mexa!" : busca && j.fac && !j.tr ? "🧸 Toque em Travar para não se mexer." : ""; }
    else if (proc && busca) dica = j.sem > 0 ? `Sem fôlego! Volta em ${Math.ceil(j.sem / 20)}.` : j.fac && t > calorAte && j.rad <= 0 ? "🧸 Toque em Farejar para saber se está perto." : "";
    else if (j.p === FANTASMA && busca) dica = "Faça barulhos falsos perto de quem procura."; some(P.dica, !dica); poe(P.dica, dica);
  }
  const copia = (c) => { const n = h("canvas", { width: c.width, height: c.height }); n.getContext("2d").drawImage(c, 0, 0); return n; }; let placarS = ""; function pintarPlacarSeAberto() { const w = cliente.R.w, s = JSON.stringify([w.s, w.p, w.f]); if (!P.placar.hidden && s !== placarS) { placarS = s; pintarPlacar(); } }
  raiz.prova = { cliente, cena, ctl, P }; pedir(); requestAnimationFrame(quadro); void mudou;
  return { atualizar(d) { dados = d; }, desmontar() { vivo = false; seg?.fechar(); for (const f of soltar) f(); ctl?.soltar(); cena.soltar(); fecharSom(); raiz.replaceChildren(); delete raiz.prova; } };
}
