// A partida na tela de cada um: junta o que chega da sala, os controles, o desenho em 3D, os sons e o painel. Na TV, só assiste.
import { boneco as carinha, corDe, h } from "../../comum/h.js?v=2917761bb5";
import { seguidor } from "../../comum/seguir.js?v=2917761bb5";
import { ARMAS, ATIRA, DIZ, espalha, EXPLOSIVA, FACA, GRANADA, LOJA, MAX_GRANADAS, melhorSlot, MIRA, naMao, nomeItem, PISTOLA, precoDe, PRINCIPAL, tem, U } from "./armas.js?v=2917761bb5";
import { Cena } from "./cena.js?v=2917761bb5";
import { Cliente, MS_FOTO } from "./cliente.js?v=2917761bb5";
import { ajustes, Controles, guardar } from "./controles.js?v=2917761bb5";
import { olhoDe } from "./fisica.js?v=2917761bb5";
import { C, MAPAS } from "./mapas.js?v=2917761bb5";
import { corridaDe, EV, REVELA, TREGUA, T_BOMBA, T_DESARMA, T_PLANTA, TIQUE } from "./mundo.js?v=2917761bb5";
import { planta } from "../esquadrao.js?v=2917761bb5";
import { abrirSom, fecharSom, ouvirDe, SOM } from "./som.js?v=2917761bb5";

const SINAIS = ["Vamos!", "Preciso de ajuda!", "Vou para A", "Vou para B", "Rival à vista!", "Cuidado!", "Boa!", "Obrigado!", "Olhem aqui"];
const PAPEL = ["Ataca", "Defende"], CORES_MIRA = ["#ffffff", "#7dff9a", "#ffe14a", "#ff6ad5", "#4ad9ff"], MOTIVO = ["", "O tempo acabou", "A bomba estourou", "Bomba desarmada"];
const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; }, some = (e, v) => { if (e.hidden !== v) e.hidden = v; };
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const volta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const relogioDe = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function abrir(raiz, dados, api) {
  const { gente } = dados, eu = dados.eu, jogo = eu >= 0, times = dados.times ? gente.map((g) => g.time) : null, bomba = dados.modo === 0, unica = bomba && dados.partidas === 1, corrida = dados.modo === 3, treino = dados.modo === 4;
  const corTime = (i) => (dados.times ? dados.times[gente[i].time].cor : corDe(gente[i].boneco)), time = jogo ? gente[eu].time : 0;
  const bt = (classe, nome, f, ...filhos) => h("button", { type: "button", class: classe, "aria-label": nome, onclick: f }, filhos);
  // ---------- as peças do painel ----------
  const P = {
    tela: h("canvas", { class: "esq-tela", "aria-label": jogo ? "O jogo, em primeira pessoa" : "A partida" }), mira: h("div", { class: "esq-mira" }, h("i"), h("i"), h("i"), h("i"), h("b")), acerto: h("div", { class: "esq-acerto" }), luneta: h("div", { class: "esq-luneta", hidden: true }), branco: h("div", { class: "esq-branco" }), dor: h("div", { class: "esq-dor" }), rumos: h("div", { class: "esq-rumos" }),
    pontos: h("div", { class: "esq-pontos" }), pa: h("b"), pb: h("b"), relogio: h("strong"), vivosA: h("span"), vivosB: h("span"), rodada: h("small"), mini: h("canvas", { class: "esq-mini", width: 160, height: 160 }), lista: h("ul", { class: "esq-lista" }), aviso: h("div", { class: "esq-aviso", role: "status", hidden: true }), dica: h("div", { class: "esq-dica", hidden: true }),
    vida: h("div", { class: "esq-vida" }), hp: h("b"), col: h("span"), din: h("button", { type: "button", class: "esq-din" }), barra: h("div", { class: "esq-barra" }), balas: h("div", { class: "esq-balas" }), carga: h("div", { class: "esq-carga", hidden: true }, h("span"), h("i")), loja: h("div", { class: "esq-folha esq-loja", hidden: true }), placar: h("div", { class: "esq-folha esq-placar", hidden: true }), menu: h("div", { class: "esq-folha esq-menu esq-rola", hidden: true }), sinais: h("div", { class: "esq-folha esq-sinais", hidden: true }), assiste: h("div", { class: "esq-assiste", hidden: true }), alto: h("div", { class: "esq-alto" }), prender: h("button", { type: "button", class: "esq-prender", hidden: true }, "Clique para jogar"), perdeu: h("div", { class: "esq-erro", role: "alert", hidden: true }, h("b", {}, "O desenho parou."), h("p", {}, "O aparelho ficou sem memória para o 3D. Estou tentando de novo.")), edita: h("div", { class: "esq-edita", hidden: true }),
  };
  raiz.classList.toggle("uma-vida", !!dados.mata); raiz.replaceChildren(P.tela); const semMapa = planta(dados.mapa, 5), mapaL = MAPAS[dados.mapa].chao[0].length * C, mapaF = MAPAS[dados.mapa].chao.length * C;
  const cliente = new Cliente({ mapa: dados.mapa, times, sozinho: !jogo, enviar: (t) => api.enviar("e", t), aoTiro: (r, j) => meuTiro(r, j) }); cliente.semFim = treino || corrida;
  const cena = new Cena(P.tela, cliente.mapa, gente.map((g, i) => ({ nome: g.nome, cor: corTime(i), propria: corDe(g.boneco) })), { nivel: innerWidth * (devicePixelRatio || 1) > 2600 ? 1 : 0, aoPerder: () => some(P.perdeu, false), aoVoltar: () => some(P.perdeu, true) });
  if (jogo) cena.corDaMao(corDe(gente[eu].boneco), corTime(eu));
  let vivo = true, era = performance.now(), ultimo = 0, pediu = 0, painelEm = 0, avisoAte = 0, cegoAte = 0, cegoIni = 0, dorAte = 0, coisas = [], marcas = [], ctl = null, fase = null, soltar = [], vistoVivo = true, assisto = false, torceu = -1e9, camTv = { x: 20, y: 12, z: 20, yaw: 0, pit: -0.5, alvo: -1, em: 0 }, l = [], abre = 0, lojaAba = 1, contas = { quadros: 0, desde: performance.now(), pior: [], vi: 0, valeu: 0, piorC: 0 }, eraMao = -1, eraRec = 0, passada = 0, alvoAuto = 0, bipe = 0;
  const nome = (i) => gente[i]?.nome ?? "", amigo = (i) => i === eu || (times && times[i] === time), agora = () => performance.now();

  // ---------- montar ----------
  P.pontos.append(h("div", {}, P.pa, P.vivosA), h("div", { class: "esq-meio" }, P.relogio, P.rodada), h("div", {}, P.pb, P.vivosB)); if (dados.times) { P.pa.style.background = dados.times[0].cor; P.pb.style.background = dados.times[1].cor; } else P.pontos.classList.add("solo");
  if (jogo) {
    P.vida.append(h("span", {}, "❤️ ", P.hp), P.col); P.carga.hidden = true;
    P.alto.append(bt("esq-ico", "Ajustes", () => folha("menu"), "⚙️"), bt("esq-ico", "Placar", () => folha("placar"), "📋"), ...(times ? [bt("esq-ico", "Sinais para o time", () => folha("sinais"), "📣")] : []));
    P.din.onclick = () => folha("loja"); if (corrida) P.din.hidden = true;
    raiz.append(P.dor, P.luneta, P.mira, P.acerto, P.rumos, P.branco, P.pontos, P.mini, P.lista, P.alto, P.aviso, P.dica, P.vida, P.din, P.barra, P.balas, P.carga, P.assiste, P.loja, P.placar, P.sinais, P.menu, P.edita, P.prender, P.perdeu);
    ctl = new Controles(raiz, P.tela, { loja: () => folha("loja"), placar: (v) => some(P.placar, !v) || pintarPlacar(), sinais: () => times && !fora() && folha("sinais"), menu: () => folha("menu"), slot, granada: proximaGranada, vizinho: vizinha, ultima: () => { const j = cliente.j; if (j) ctl.troca = (tem(j, j.ant) ? j.ant : melhorSlot(j)) + 1; }, marcar, painel: teclaNoPainel, controle: controleNoPainel, preso: (v) => { if (v) fecharFolhas(); some(P.prender, v || ctl.usou !== "rato" || ctl.toque); } });
    raiz.insertBefore(ctl.caixa, P.loja); raiz.insertBefore(ctl.pau, P.loja); P.prender.onclick = () => { ctl.usou = "rato"; ctl.prender(); }; some(P.prender, ctl.toque); P.lista.classList.add("curta");
  } else raiz.append(P.pontos, P.mini, P.lista, P.aviso, P.placar, P.dica, P.perdeu);
  const ouve = (o, t, f) => { o.addEventListener(t, f); soltar.push(() => o.removeEventListener(t, f)); }; ouve(window, "pointerdown", abrirSom); ouve(window, "keydown", abrirSom); abrirSom();
  const vigia = new ResizeObserver(() => medir()); vigia.observe(raiz); soltar.push(() => vigia.disconnect());
  function medir() { const r = raiz.getBoundingClientRect(); if (r.width > 1) { cena.tamanho(r.width, r.height); raiz.classList.toggle("em-pe", r.height > r.width); ctl?.arrumar(); } }

  // ---------- folhas (só abrem quando a pessoa pede) ----------
  const FOLHAS = ["loja", "placar", "sinais", "menu"];
  function fecharFolhas() { for (const f of FOLHAS) some(P[f], true); if (ctl) ctl.parado = false; raiz.classList.remove("com-folha"); }
  function folha(q) { const ja = !P[q].hidden; fecharFolhas(); if (ja) { ctl.prender(); return; } some(P[q], false); raiz.classList.add("com-folha"); if (q === "loja") { const j = cliente.j, da = (g) => g.itens.some((it) => (dados.livre || (j && j.din >= precoDe(it))) && !(j && jaTem(j, it))); if (!da(LOJA[lojaAba])) { const k = LOJA.findIndex(da); if (k >= 0) lojaAba = k; } pintarLoja(); } if (q === "placar") pintarPlacar(); if (q === "sinais") pintarSinais(); if (q === "menu") { pintarMenu(); } ctl.parado = q === "menu"; if (document.pointerLockElement) document.exitPointerLock(); }
  function teclaNoPainel(k) {
    if (!P.sinais.hidden && /^Digit[1-9]$/.test(k)) { P.sinais.querySelectorAll("[data-n]")[+k[5] - 1]?.click(); return true; }
    if (!P.loja.hidden) { if (/^Digit[1-9]$/.test(k)) { const n = +k[5] - 1; if (P.loja.dataset.nivel === "itens") { P.loja.querySelectorAll(".esq-item")[n]?.click(); P.loja.dataset.nivel = ""; } else { P.loja.querySelectorAll(".esq-aba")[n]?.click(); P.loja.dataset.nivel = "itens"; } return true; } if (k === "KeyF") { rapido(); return true; } }
    if (k === "Escape" && FOLHAS.some((f) => !P[f].hidden)) { fecharFolhas(); return true; } if (k === "Enter" || k === "Space") { if (assumir(true)) return true; } return false;
  }
  let foco = 0; function controleNoPainel(novo) { const f = FOLHAS.find((q) => q !== "placar" && !P[q].hidden); if (!f) { if (novo(0) && assumir(true)) return true; return false; } const bs = [...P[f].querySelectorAll("button:not(:disabled), input")]; if (novo(13) || novo(15)) foco++; if (novo(12) || novo(14)) foco--; foco = (foco + bs.length) % Math.max(1, bs.length); bs[foco]?.focus(); if (novo(0)) bs[foco]?.click(); if (novo(1) || novo(9)) fecharFolhas(); return true; }
  // ---- loja ----
  const retratos = new Map(); const retrato = (id) => { if (!retratos.has(id)) retratos.set(id, cena.retrato(id)); const c = h("canvas", { width: 176, height: 88, class: "esq-retrato" }); c.getContext("2d").drawImage(retratos.get(id), 0, 0); return c; };
  const figura = (it) => (it < 30 ? retrato(it) : h("span", { class: "esq-emoji" }, { 30: "🦺", 31: "⛑️", 32: "🧰" }[it]));
  const jaTem = (j, it) => (it === 30 ? j.col >= 100 : it === 31 ? j.col >= 100 && !!j.cap : it === 32 ? !!j.kit : it >= EXPLOSIVA ? j.gra[it - EXPLOSIVA] >= MAX_GRANADAS[it - EXPLOSIVA] : j.prim === it || j.pist === it);
  let pedidos = [], ultimaCompra = [];
  const naHora = () => { const r = cliente.estado.r, j = cliente.j; return !!j?.vivo && j.b === eu && r[0] < 2 && (!bomba || r[0] === 0 || (unica ? cliente.mapa.nasce[r[5] === time ? 0 : 1].some((p) => Math.abs(p[0] - j.x) < 6 && Math.abs(p[2] - j.z) < 6) : cliente.tk(agora()) < r[6] + 800)); };
  const compra = (it) => { if (!naHora() && bomba) { const k = pedidos.indexOf(it); if (k >= 0) pedidos.splice(k, 1); else if (pedidos.length < 7) pedidos.push(it); } else ultimaCompra = [...ultimaCompra.filter((x) => x !== it), it].slice(-8); api.enviar("compra", it); setTimeout(() => !P.loja.hidden && pintarLoja(), 160); };
  /** Um toque: colete, a melhor arma que o dinheiro paga e granadas. */
  function rapido() { const j = cliente.j; if (!j) return; let d = dados.livre ? 99999 : j.din; const pega = (it) => { const p = precoDe(it); if (d >= p && !jaTem(j, it)) { d -= p; compra(it); return true; } }; const ataca = cliente.estado.r?.[5] === time; if (!j.prim) { for (const it of [ataca ? 11 : 10, 9, 6, 5, 4]) if (d >= precoDe(it) + (it > 8 ? 650 : 0) && pega(it)) break; } if (!pega(31)) pega(30); if (bomba && !ataca && d >= 700) pega(32); for (const it of [15, 16, 17]) if (d >= 600) pega(it); setTimeout(() => ctl.prender(), 0); fecharFolhas(); }
  function pintarLoja() {
    const j = cliente.j; if (!j) return; const hora = naHora(), ataca = cliente.estado.r?.[5] === time, livre = dados.livre, aba = LOJA[lojaAba];
    P.loja.replaceChildren(h("header", {}, h("b", {}, livre ? "🛒 Escolha à vontade" : `💰 ${j.din}`), h("small", {}, hora ? "" : unica ? "Guardado para quando você voltar" : bomba ? "Guardado para a próxima partida" : "Escolha para já"), bt("esq-rapido", "Comprar rápido", rapido, "⚡ Rápido"), ...(ultimaCompra.length && hora ? [bt("esq-rapido", "Comprar a mesma lista", () => { for (const it of ultimaCompra) if (!jaTem(j, it)) compra(it); fecharFolhas(); ctl.prender(); }, "🔁 De novo")] : []), bt("esq-x", "Fechar", () => folha("loja"), "×")),
      h("nav", {}, LOJA.map((g, i) => bt("esq-aba" + (i === lojaAba ? " ligado" : ""), g.nome, () => { lojaAba = i; pintarLoja(); }, g.emoji, h("span", {}, g.nome)))),
      h("div", { class: "esq-itens esq-rola" }, aba.itens.map((it) => { const p = it === 31 && j.col >= 100 ? 350 : precoDe(it), ja = jaTem(j, it), nao = it === 32 && (!bomba || ataca), marcado = pedidos.includes(it), b = bt("esq-item" + (marcado ? " marcado" : ja ? " tenho" : ""), nomeItem(it), () => compra(it), figura(it), h("b", {}, nomeItem(it)), h("small", {}, DIZ[it]), h("i", {}, ja ? "É seu" : marcado ? "Guardado" : livre ? "Pegar" : String(p))); b.disabled = nao || (hora && (ja || (!livre && j.din < p))); return b; })));
  }
  // ---- sinais ----
  function pintarSinais() { P.sinais.replaceChildren(...SINAIS.map((s, i) => { const b = bt("", s, () => { if (i === 8) marcar(); else api.enviar("sinal", i); folha("sinais"); }, s); b.dataset.n = i; return b; })); }
  function marcar() { const o = olho(); if (!o || !times || fora()) return; const m = cliente.mira(o.x, o.y, o.z, o.yaw, o.pit, l); api.enviar("sinal", [8, Math.round(m.x * 100), Math.round(m.y * 100), Math.round(m.z * 100)]); }
  // ---- placar ----
  function pintarPlacar() {
    const p = cliente.estado.p; if (!p.length || P.placar.hidden) return; const linha = (i) => { const q = p[i]; return h("li", { ...(jogo ? {} : { "data-seguir": i }), class: (i === eu ? "eu" : "") + (q[4] ? "" : " fora"), cor: corTime(i) }, carinha(gente[i].boneco), h("span", {}, nome(i), gente[i].id ? (q[5] ? " 🐣" : "") : " 🤖", q[8] ? " 💤" : ""), h("i", {}, corrida ? `arma ${q[3] + 1}` : q[7] >= 0 && bomba && !dados.livre ? `💰${q[7]}` : ""), h("b", {}, q[0]), h("b", {}, q[2]), h("b", {}, q[1])); }, ordem = [...p.keys()].sort((a, b) => (corrida ? p[b][3] - p[a][3] : 0) || (dados.mata ? p[b][4] - p[a][4] : 0) || p[b][0] - p[a][0] || p[a][1] - p[b][1]), cab = () => h("li", { class: "cab" }, h("span", {}, ""), h("b", {}, "Elim."), h("b", {}, "Ajuda"), h("b", {}, "Saiu"));
    P.placar.replaceChildren(jogo ? bt("esq-x", "Fechar", () => folha("placar"), "×") : "", ...(dados.times ? [0, 1].map((t) => h("section", {}, h("h3", { cor: dados.times[t].cor }, dados.times[t].nome, bomba ? h("small", {}, PAPEL[cliente.estado.r?.[5] === t ? 0 : 1]) : ""), h("ul", {}, cab(), ordem.filter((i) => gente[i].time === t).map(linha)))) : [h("section", {}, h("ul", {}, cab(), ordem.map(linha)))]));
  }
  // ---- ajustes ----
  function pintarMenu() {
    const barra = (rotulo, k, min, max) => h("label", {}, h("span", {}, rotulo), h("input", { type: "range", min, max, step: 0.05, value: ajustes[k], oninput: (e) => { ajustes[k] = +e.target.value; guardar(); ctl.arrumar(); mira(); } })), chave = (rotulo, k, nota, f) => { const b = bt("esq-chave" + (ajustes[k] ? " ligado" : ""), rotulo, async () => { ajustes[k] = !ajustes[k]; if (f && (await f(ajustes[k])) === false) ajustes[k] = false; guardar(); pintarMenu(); }, h("span", {}, h("b", {}, rotulo), h("small", {}, nota)), h("i", {}, ajustes[k] ? "Sim" : "Não")); return b; };
    P.menu.replaceChildren(h("header", {}, h("b", {}, "⚙️ Ajustes"), bt("esq-x", "Fechar", () => folha("menu"), "×")),
      chave("🐣 Modo Fácil", "facil", "A mira ajuda mais e você perde menos vida.", (v) => { api.enviar("facil", v); }),
      chave("🎯 Tiro automático", "auto", "Atira sozinho quando a mira encosta no rival."),
      h("div", { class: "esq-escolhe" }, h("span", {}, "Ajuda da mira"), ["Sem", "Pouca", "Boa", "Muita"].map((t, i) => bt(ajustes.ajuda === i ? "ligado" : "", t, () => { ajustes.ajuda = i; guardar(); pintarMenu(); }, t))),
      barra("Velocidade do olhar", "sens", 0.3, 2.5), barra("Velocidade do mouse", "rato", 0.2, 3),
      ...(ctl.toque ? [chave("📱 Mirar girando o celular", "giro", "Ajuste fino, junto com o dedo.", async (v) => { if (v && !(await ctl.ligarGiro())) { avisar("O aparelho não deixou usar o giro.", 2500); return false; } }), barra("Tamanho dos botões", "tam", 0.7, 1.5), bt("bt", "Mudar botões", () => { fecharFolhas(); editar(true); }, "✋ Mudar botões de lugar")] : []),
      h("div", { class: "esq-escolhe" }, h("span", {}, "Desenho da mira"), ["+", "•", "+•", "○"].map((t, i) => bt(ajustes.mira === i ? "ligado" : "", "Mira " + (i + 1), () => { ajustes.mira = i; guardar(); mira(); pintarMenu(); }, t))),
      h("div", { class: "esq-escolhe" }, h("span", {}, "Cor da mira"), CORES_MIRA.map((c, i) => h("button", { type: "button", class: "esq-cor" + (ajustes.corMira === i ? " ligado" : ""), cor: c, "aria-label": "Cor " + (i + 1), onclick: () => { ajustes.corMira = i; guardar(); mira(); pintarMenu(); } }))), barra("Tamanho da mira", "tamMira", 0.5, 2),
      ctl.toque ? "" : h("p", { class: "esq-teclas" }, "W A S D anda · Shift anda sem barulho · C agacha · Espaço pula · R recarrega · E usa, planta e desarma · B loja · F na loja compra rápido · 1 a 5 e roda do mouse trocam · Q volta à arma de antes · G larga · Z sinais · X marca o lugar · Tab placar"),
      ...(dados.chefe ? [bt("bt perigo", "Acabar a partida", (e) => { const b = e.currentTarget; if (b.dataset.certeza) api.enviar("acabar"); else { b.dataset.certeza = 1; b.textContent = "Toque de novo para acabar"; } }, "🏁 Acabar a partida")] : []));
  }
  function editar(v) { ctl.editar(v); ctl.parado = v; some(P.edita, !v); if (v) P.edita.replaceChildren(h("b", {}, "Arraste os botões"), bt("bt mini", "Menor", () => ctl.aumentar(1 / 1.12), "−"), bt("bt mini", "Maior", () => ctl.aumentar(1.12), "+"), bt("bt mini", "Como era", () => { ajustes.botoes = {}; ctl.arrumar(); }, "Como era"), bt("bt mini forte", "Pronto", () => editar(false), "Pronto")); }
  function mira() { const s = P.mira.style; P.mira.dataset.tipo = ajustes.mira; s.setProperty("--cor", CORES_MIRA[ajustes.corMira]); s.setProperty("--t", ajustes.tamMira); }
  if (jogo) { mira(); if (ajustes.facil) api.enviar("facil", true); }

  // ---------- trocar de arma ----------
  function slot(n) { if (n === 4) return proximaGranada(); ctl.troca = n === 5 ? 8 : n; }
  function proximaGranada() { const j = cliente.j; if (!j) return; for (let k = 1; k <= 4; k++) { const s = GRANADA + (((j.mao >= GRANADA && j.mao < 7 ? j.mao - GRANADA : -1) + k + 4) % 4); if (j.gra[s - GRANADA] > 0) { ctl.troca = s + 1; return; } } }
  function vizinha(p) { const j = cliente.j; if (!j) return; const o = [PRINCIPAL, PISTOLA, FACA].filter((s) => tem(j, s)), k = o.indexOf(j.mao); ctl.troca = o[(k < 0 ? 0 : k + p + o.length) % o.length] + 1; }
  function assumir(so) { const i = cliente.olha; if (!bomba || unica || cliente.j?.vivo || i < 0 || gente[i].id || cliente.estado.p[i]?.[6] >= 0 || cliente.estado.r?.[0] !== 1) return false; if (so) api.enviar("assume"); return true; }

  // ---------- o que chega ----------
  const cm = (v, i) => [v[i] / 100, v[i + 1] / 100, v[i + 2] / 100];
  function chegou({ detail: m }) { if (!vivo || typeof m?.e !== "string") return; ultimo = agora(); if (jogo && m.tv && !assisto) soAssistir(); let v; try { v = cliente.recebe(m, ultimo); } catch (e) { console.error(e); return; } for (const a of v) coisas.push({ k: m.k, a }); if (coisas.length > 300) coisas.splice(0, 100); }
  /** Saí de vez no cada um por si: a tela vira a da TV, com 6 segundos de atraso. */
  function soAssistir() { assisto = true; coisas = coisas.filter((q) => JA.has(q.a[0])); some(P.mira, true); some(P.luneta, true); P.branco.style.opacity = P.dor.style.opacity = 0; P.rumos.replaceChildren(); }
  const pedir = () => { if (agora() - pediu > 900) { pediu = agora(); api.enviar("vivo"); } };
  /** Aviso que mostra alguém espera a hora em que esse alguém aparece; o que é meu acontece já. */
  const JA = new Set([EV.levou, EV.acertou, EV.cego, EV.sinal, EV.grana, EV.rodada, EV.pegou, EV.sobe, EV.saiu, EV.bomba]);
  function acontece(a) {
    const [t] = a, eJ = cliente.eu(), aqui = eJ ?? cena.cam.position;
    if (t === EV.tiro) { const [, i, arma, ...f] = a; const p = l.find((q) => q.i === i); if (!p) return; const de = cena.bocaDe(i); cena.anotaTiro(i, arma); cena.luzir(...de, "#ffd76a", 0.75, 60); SOM.tiro(arma, [p.x, p.z]); for (let k = 0; k < f.length; k += 4) { const q = cm(f, k); cena.risca(de, q); batida(q, f[k + 3], de); } }
    else if (t === EV.som) { SOM.tiro(a[1], [a[2], a[3]]); if (a.length > 4) batida(cm(a, 4), a[7], [a[2], 1.4, a[3]]); }
    else if (t === EV.levou) { dorAte = agora() + 260; SOM.levou(); vibra(a[1] > 40 ? [50, 30, 50] : 30); const r = h("i"); r.dataset.x = a[2] / 10; r.dataset.z = a[3] / 10; P.rumos.append(r); while (P.rumos.children.length > 4) P.rumos.firstChild.remove(); setTimeout(() => r.remove(), 1400); }
    else if (t === EV.acertou) { contas.valeu++; P.acerto.className = "esq-acerto"; void P.acerto.offsetWidth; P.acerto.className = "esq-acerto vai" + (a[3] ? " saiu" : a[2] ? " cabeca" : ""); SOM.acerto(a[2], a[3]); if (a[3]) vibra(25); }
    else if (t === EV.saiu) { const [, q, v, arma, cab] = a, li = h("li", { class: q === eu || v === eu ? "eu" : "" }, q >= 0 && q !== v ? h("b", { cor: corTime(q) }, nome(q)) : "", arma === 19 ? h("span", {}, "💥") : ARMAS[arma] ? retrato(arma) : "", cab ? h("span", { class: "cab" }, "🎯") : "", h("b", { cor: corTime(v) }, nome(v))); P.lista.append(li); while (P.lista.children.length > (jogo ? 4 : 6)) P.lista.firstChild.remove(); setTimeout(() => li.remove(), 6000); if (v === eu) { fecharFolhas(); avisar((q >= 0 && q !== eu ? `${nome(q)} desmanchou você com ${ARMAS[arma]?.nome ?? "a bomba"}` : "Você se desmanchou!") + (dados.mata ? ". Você está fora." : ""), dados.mata ? 3500 : 2600, "ruim"); } else if (q === eu) avisar(`Você desmanchou ${nome(v)}!`, 1300, "bom"); }
    else if (t === EV.some) { const p = cm(a, 2); cena.desmancha(...p, corTime(a[1]), corDe(gente[a[1]].boneco)); SOM.ploc([p[0], p[2]]); if (!jogo) camTv.em = Math.min(camTv.em, agora() + 900); }
    else if (t === EV.passo) SOM.passo([a[1], a[2]]);
    else if (t === EV.estouro) { const p = cm(a, 2); cena.estoura(a[1], ...p); SOM.estouro(a[1], [p[0], p[2]]); }
    else if (t === EV.cego) { cegoIni = agora(); cegoAte = agora() + a[1]; }
    else if (t === EV.golpe) { const p = l.find((q) => q.i === a[1]); if (p) { SOM.golpe([p.x, p.z]); cena.anotaTiro(a[1], 0); } }
    else if (t === EV.bomba) avisoBomba(a);
    else if (t === EV.sinal) { const [, i, s, ...p] = a; const li = h("li", { class: "sinal" }, h("b", { cor: corTime(i) }, nome(i) + ": "), SINAIS[s]); P.lista.append(li); setTimeout(() => li.remove(), 4500); api.som("tique"); if (p.length) marcas.push({ p: [p[0] / 100, p[1] / 100 + 0.3, p[2] / 100], ate: agora() + 5000, cor: corTime(i), el: marcaDe(i) }); }
    else if (t === EV.grana) { if (a[1] >= 300) { const e = h("span", { class: "esq-mais" }, "+" + a[1]); P.din.append(e); setTimeout(() => e.remove(), 1600); SOM.moeda(); } }
    else if (t === EV.pegou) { SOM.troca(); if (!P.loja.hidden) pintarLoja(); }
    else if (t === EV.sobe) avisar(`${ARMAS[a[1]].nome}! Arma ${a[2] + 1} de ${corridaDe({ dur: dados.dur }).length}`, 1500, "bom");
    else if (t === EV.rodada) rodada(a); void aqui;
  }
  function batida(q, eixo, de) { const d = [q[0] - de[0], q[1] - de[1], q[2] - de[2]]; if (eixo < 3) cena.marca(...q, eixo, ...d); else if (eixo === 3) cena.espalha(...q, "#ffb3c8", 6, 2, 0.045, 500); }
  function marcaDe(i) { const e = h("div", { class: "esq-marca", cor: corTime(i) }, "👀"); raiz.append(e); return e; }
  function rodada([, q, venceu, motivo]) {
    const r = cliente.estado.r; if (q === 0) { pedidos = []; marcas.forEach((m) => m.el.remove()); marcas = []; const at = r[5]; if (jogo) avisar(unica ? `Você ${at === time ? "ataca. Plante em A ou B" : "defende A e B"}` : r[2] === Math.floor(dados.partidas / 2) + 1 ? `Troca de lado! Agora você ${at === time ? "ataca" : "defende"}` : `Partida ${r[2]}: você ${at === time ? "ataca. Plante em A ou B" : "defende A e B"}`, 3500); else if (!unica) avisar(`Partida ${r[2]}`, 2500); SOM.avisa(true); }
    else if (q === 1) { const bom = jogo ? venceu === time : true; avisar(`${jogo ? (bom ? "Sua equipe venceu!" : "A outra equipe venceu.") : dados.times[venceu].nome + " venceu!"} ${MOTIVO[motivo] ?? ""}`, 4500, jogo ? (bom ? "bom" : "ruim") : "bom"); SOM.avisa(bom); }
    else if (q === 2) avisar("Fim da partida!", 5000, "bom"); else if (q === 3) avisar(bomba ? "Valendo!" : "Já!", 1100, "bom");
  }
  function avisoBomba([, q, x]) { if (q === 1) avisar("A bomba caiu! Alguém pega.", 2200, "ruim"); else if (q === 3) { avisar(`💣 Bomba plantada em ${x === 2 ? "B" : "A"}! ${jogo ? (cliente.estado.r[5] === time ? "Proteja." : "Desarme!") : ""}`, 3500, "ruim"); SOM.avisa(false); } else if (q === 4 && jogo) avisar("Alguém está desarmando!", 1500); else if (q === 7) { avisar("Bomba desarmada! Tem outra na base de quem ataca.", 3200, "bom"); SOM.avisa(true); } else if (q === 6) avisar("A bomba está com a sua equipe.", 1500); else if (q === 2) SOM.bipe(null, true); }
  function avisar(t, ms = 1800, classe = "") { poe(P.aviso, t); P.aviso.className = "esq-aviso " + classe; some(P.aviso, false); avisoAte = agora() + ms; }

  // ---------- o meu tiro, desenhado na hora ----------
  function meuTiro(r, j) {
    const o = cliente.eu(), oy = o.y + o.olho; if (r.seco) return SOM.seco(); if (r.golpe) { cena.golpeou(); SOM.golpe(null); return; } if (r.joga) { cena.golpeou(); SOM.golpe(null); return; } if (!r.tiros) return;
    cena.atirou(r.arma); SOM.tiro(r.arma); const c = Math.cos(ctl.yaw), s = Math.sin(ctl.yaw), de = [o.x + c * 0.14 - s * 0.5, oy - 0.1, o.z - s * 0.14 - c * 0.5];
    for (const [yaw, pit] of r.tiros) { const m = cliente.mira(o.x, oy, o.z, yaw, pit, l.filter((p) => cliente.rival(p.i)), ARMAS[r.arma].longe); if (m.quem >= 0) contas.vi++; cena.risca(de, [m.x, m.y, m.z]); batida([m.x, m.y, m.z], m.eixo, de); } void j;
  }

  // ---------- ajuda da mira e tiro automático ----------
  function ajudar(dt, o, j) {
    const dedo = ctl.usou !== "rato", forca = dedo ? Math.min(3, ajustes.ajuda + (ajustes.facil ? 1 : 0)) : ajustes.facil ? 1 : 0; ctl.freio = 1; const a = ARMAS[naMao(j)], rivais = l.filter((p) => cliente.rival(p.i)), auto = ajustes.auto && dedo; if ((!forca && !auto) || a.classe === "granada" || a.classe === "bomba") return 0;
    const yaw = ctl.yaw + j.ry / 1e4, pit = ctl.pit + j.rp / 1e4; let melhor = null, nota = [0, 0.09, 0.14, 0.22][forca] * (j.lun ? 0.4 : 1) + 0.001;
    for (const p of rivais) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d > (a.classe === "faca" ? 4 : 55)) continue; const y = p.y + (p.ag ? 0.7 : 1.15), dy = volta(Math.atan2(-dx, -dz) - yaw), dp = Math.atan2(y - o.y - o.olho, d) - pit, q = Math.max(0, Math.hypot(dy, dp * 0.8) - 0.25 / d); if (q < nota && cliente.T.livre(o.x, o.y + o.olho, o.z, p.x, y, p.z)) { nota = q; melhor = { dy, dp, d }; } }
    if (melhor && forca) { ctl.freio = 1 - forca * 0.16; const mexe = agora() - (ctl.moveu ?? 0) < 220 || ctl.anda || j.ps < 40; if (mexe) { const k = Math.min(1, (dt / 1000) * [0, 1.4, 3, 5.5][forca]); ctl.girar(melhor.dy * k, melhor.dp * k * 0.7); } }
    if (!auto) return 0; const m = cliente.mira(o.x, o.y + o.olho, o.z, yaw, pit, rivais, a.classe === "faca" ? 1.7 : a.classe === "escopeta" ? 14 : 70); if (m.quem < 0 || (a.zoom && !j.lun && m.d > 9)) return 0; if (a.auto) return ATIRA; alvoAuto++; return alvoAuto % 6 < 3 ? ATIRA : 0;
  }
  /** De onde se vê agora: o meu boneco, ou o companheiro que estou assistindo. */
  function olho() { const j = cliente.j; if (j?.vivo) { const o = cliente.eu(); return { x: o.x, y: o.y + o.olho, z: o.z, yaw: ctl.yaw + j.ry / 1e4, pit: Math.max(-1.55, Math.min(1.55, ctl.pit + j.rp / 1e4)) }; } const p = l.find((q) => q.i === cliente.olha); return p ? { x: p.x, y: olhoDe(p), z: p.z, yaw: p.yaw, pit: p.pit, de: p } : null; }

  // ---------- cada quadro ----------
  let ultOlho = null;
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(200, Math.max(0.1, em - era)); era = em; contas.quadros++; contas.pior.push(dt); if (contas.pior.length > 600) contas.pior.shift();
    if (em - ultimo > 1500) pedir(); if (!cliente.fotos.length) return; const t0 = performance.now(), j = cliente.j, visto = cliente.vendo(em); l = cliente.outros(em);
    while (coisas.length && (JA.has(coisas[0].a[0]) || coisas[0].k <= visto + 0.5)) acontece(coisas.shift().a); // em ordem; o que é de agora não fica preso atrás
    for (let i = 0; i < coisas.length; i++) if (JA.has(coisas[i].a[0])) acontece(coisas.splice(i--, 1)[0].a);
    if (jogo && !assisto) {
      ctl.controle(dt); const o0 = cliente.eu(); let forca = 0; if (j?.vivo) { if (!vistoVivo || cliente.corpoEra !== j.b || cliente.rodadaEra !== cliente.estado.r?.[2]) nasci(j); forca = ajudar(dt, o0, j); } vistoVivo = !!j?.vivo; ctl.zoom = j?.lun ? ARMAS[naMao(j)].zoom?.[j.lun - 1] / 64 : 1; cliente.andar(dt, em, () => ctl.ler(forca));
      const o = olho() ?? ultOlho ?? { x: mapaL / 2, y: 14, z: mapaF / 2, yaw: 0, pit: -0.8 }; ultOlho = { ...o, de: null }; abre = o.y; const lun = j?.vivo ? j.lun : o.de?.lun ? 1 : 0, arma = j?.vivo ? naMao(j) : o.de?.a ?? 1, z = lun ? ARMAS[arma].zoom?.[lun - 1] ?? 0 : 0; cena.olhar(o.x, o.y, o.z, o.yaw, o.pit, z, dt); ouvirDe(o.x, o.z, o.yaw);
      const mostra = l.filter((p) => p.i !== o.de?.i); for (const p of mostra) { p.nome = times && amigo(p.i); } cena.povoar(mostra, dt, false);
      const v = j?.vivo ? Math.hypot(j.vx, j.vz) : 0, A = ARMAS[arma]; if (j?.vivo && j.ch && v > 3.1) { passada += v * dt / 1000; if (passada > 2.1) { passada = 0; SOM.passo(null, true); } } if (j?.vivo) { if (eraMao !== arma && eraMao >= 0) SOM.troca(); eraMao = arma; if (!!j.rec !== !!eraRec) SOM.recarrega(arma, j.rec ? 0 : 1); eraRec = j.rec; }
      cena.mao({ arma, rec: j?.vivo ? (j.rec && A.recU ? j.rec / A.recU : 0) : o.de?.rec ? 0.5 : 0, anda: j?.vivo && j.ch ? Math.min(1, v / 5) : 0, ar: j?.vivo && !j.ch, lun, yaw: o.yaw, pit: o.pit }, dt); some(P.luneta, !z); const larg = j?.vivo ? espalha(j, A, v, j.ch) : 0.01; P.mira.style.setProperty("--abre", Math.min(70, (larg / Math.tan((cena.cam.fov * Math.PI) / 360)) * (cena.a / 2)).toFixed(1) + "px"); some(P.mira, !!z || !j?.vivo || !!A.zoom);
      for (const r of P.rumos.children) r.style.transform = `rotate(${(-volta(Math.atan2(-(r.dataset.x - o.x), -(r.dataset.z - o.z)) - o.yaw) * 180) / Math.PI}deg)`;
      P.branco.style.opacity = em < cegoAte ? Math.min(1, (cegoAte - em) / Math.min(1300, cegoAte - cegoIni)) : 0; P.dor.style.opacity = em < dorAte ? (dorAte - em) / 260 : j?.vivo && j.hp < 25 ? 0.35 : 0;
      for (const m of [...marcas]) { if (em > m.ate) { m.el.remove(); marcas.splice(marcas.indexOf(m), 1); continue; } const v3 = cena.naTela(...m.p); some(m.el, !v3); if (v3) m.el.style.transform = `translate(${v3[0]}px,${v3[1]}px)`; }
    } else { assistir(dt, em); cena.povoar(l, dt, true); }
    const e = cliente.estado, tk = cliente.tk(em); cena.coisas({ armas: e.c, granadas: e.g, nuvens: e.f, bomba: e.b, tk }, em); cena.faiscas(dt); cena.desenhar(jogo && !assisto && !!(j?.vivo || olhoDeOutro())); cena.medir(dt, em); contas.piorC = Math.max(contas.piorC, cena.chamadas);
    if (e.b?.[0] === 2 && em > bipe) { const s = (e.b[4] - tk) * TIQUE; bipe = em + Math.max(110, Math.min(1000, s / 30)); if (s > 0) SOM.bipe([e.b[1] / 100, e.b[3] / 100], s < 8000); }
    if (em - painelEm > 90) { painelEm = em; painel(em, tk); } contas.cpu = (contas.cpu ?? 0) * 0.95 + (performance.now() - t0) * 0.05;
  }
  const olhoDeOutro = () => cliente.olha >= 0 && l.some((q) => q.i === cliente.olha);
  /** Para onde olhar ao nascer: o lado mais aberto, de preferência o do meio do mapa. */
  function saidaLivre(j) { const meio = Math.atan2(j.x - mapaL / 2, j.z - mapaF / 2); let melhor = -1, qual = meio; for (let i = 0; i < 24; i++) { const y = meio + (i * Math.PI) / 12, v = Math.min(18, cliente.T.raio(j.x, j.y + 1.2, j.z, -Math.sin(y), 0, -Math.cos(y), 18)) + 6 * Math.cos(y - meio); if (v > melhor) { melhor = v; qual = y; } } return qual; }
  /** Nasci, assumi um robô, ou começou outra rodada: a mira aponta para o meio do mapa (quem manda é o aparelho). */
  function nasci(j) { const p = l.find((q) => q.i === j.b); cliente.corpoEra = j.b; cliente.rodadaEra = cliente.estado.r?.[2]; ctl.yaw = p ? p.yaw : saidaLivre(j); ctl.pit = 0; eraMao = -1; if (unica) pedidos = []; }

  // ---------- a TV: segue quem está na ação, com 6 segundos de atraso ----------
  const seg = jogo ? null : seguidor({ tela: P.tela, dentro: raiz, gente, cores: gente.map((_, i) => corTime(i)), podem: () => l.map((p) => p.i).sort((a, b) => a - b), ponto: (i) => { const p = l.find((q) => q.i === i); return p ? cena.naTela(p.x, p.y + 1.1, p.z) : null; }, aoMudar: () => { camTv.em = 0; } });
  /** Quem a câmera pode escolher sozinha: só gente de verdade. Sem ninguém, a TV mostra o mapa do alto; quem saiu e assiste no celular vê um robô. */
  const escolhiveis = () => { const g = l.filter((p) => gente[p.i].id); return g.length || !jogo ? g : l; };
  function assistir(dt, em) {
    const c = camTv, tem = l.find((p) => p.i === c.alvo), fixo = seg?.alvo() ?? -1; if (fixo >= 0) { c.alvo = fixo; c.em = 0; } else if (!tem || em > c.em) { const nota = (p) => { let v = Math.random() * 3 + (cena.anda[p.i].coice > 0.1 ? 8 : 0) + (p.usa ? 9 : 0) + (p.bomba ? 2 : 0) + (gente[p.i].id ? 2 : 0) + (p.i === c.alvo ? -3 : 0); for (const q of l) if (q !== p && gente[q.i].time !== gente[p.i].time) v += Math.max(0, 5 - Math.hypot(q.x - p.x, q.z - p.z) / 5); return v; }; const m = escolhiveis().map((p) => [nota(p), p.i]).sort((a, b) => b[0] - a[0])[0]; c.alvo = m ? m[1] : -1; c.em = em + (m ? 6500 : 600); }
    const p = l.find((q) => q.i === c.alvo); seg?.pintar(p ? c.alvo : -1); let x, y, z, yaw, pit;
    if (p) { yaw = p.yaw; pit = -0.2; const s = Math.sin(yaw), k = Math.cos(yaw), ox = p.x + k * 0.55, oy = p.y + 1.95, oz = p.z - s * 0.55, d = Math.max(0.5, cliente.T.raio(ox, oy, oz, s * 0.96, 0.27, k * 0.96, 3.4) - 0.3); x = ox + s * 0.96 * d; y = oy + 0.27 * d; z = oz + k * 0.96 * d; }
    else { const a = em / 14000; x = mapaL / 2 + Math.cos(a) * mapaL * 0.42; z = mapaF / 2 + Math.sin(a) * mapaF * 0.42; y = 17; yaw = Math.atan2(x - mapaL / 2, z - mapaF / 2); pit = -0.62; }
    const f = Math.hypot(x - c.x, z - c.z) > 9 ? 1 : 1 - Math.exp(-dt / 160); c.x += (x - c.x) * f; c.y += (y - c.y) * f; c.z += (z - c.z) * f; c.yaw += volta(yaw - c.yaw) * f; c.pit += (pit - c.pit) * f; cena.olhar(c.x, c.y, c.z, c.yaw, c.pit, 0, dt); ouvirDe(c.x, c.z, c.yaw);
    if (!jogo) poe(P.dica, espera(cliente.tk(em)) || (p ? "" : bomba && em % 24_000 < 7000 ? "Quem está jogando não aparece aqui. Quando alguém sai, a TV mostra como foi." : "")); if (!jogo) some(P.dica, !P.dica.textContent);
  }

  // ---------- uma vida só ----------
  const fora = () => !!dados.mata && !!cliente.estado.p.length && !cliente.estado.p[eu]?.[4];
  /** O começo em que ninguém se machuca. */
  function espera(tk) { const r = cliente.estado.r; if (!dados.mata || !r || r[0] > 1) return ""; const s = r[0] === 1 ? Math.ceil(((r[6] - tk) * TIQUE) / 1000) + TREGUA : TREGUA; return s > 0 ? `🕊️ Trégua: espalhem-se! Vale em ${s}` : ""; }
  /** Assistir ao seguinte: em equipe, a sala escolhe entre os companheiros; no cada um por si, a imagem já vem atrasada e a escolha é daqui. */
  function seguir(p) { if (!assisto) return api.enviar("olha", p); const o = l.map((q) => q.i).filter((i) => i !== eu).sort((a, b) => a - b), k = o.indexOf(camTv.alvo); if (!o.length) return; camTv.alvo = o[(k + p + o.length) % o.length]; camTv.em = agora() + 20_000; }
  function torcer() { if (agora() - torceu < 8000) return; torceu = agora(); api.enviar("torce"); }
  function painelFora() {
    const i = assisto ? camTv.alvo : cliente.olha, falta = Math.max(0, Math.ceil((torceu + 8000 - agora()) / 1000)), chave = JSON.stringify(["fora", i, falta]); if (P.assiste.dataset.q === chave) return; P.assiste.dataset.q = chave;
    const t = bt("bt mini forte", "Torcer", torcer, falta ? `👏 em ${falta}` : "👏 Torcer"); t.disabled = falta > 0;
    P.assiste.replaceChildren(h("strong", {}, "Você está fora"), h("span", {}, i >= 0 ? "Assista e torça: " : "Sua equipe saiu inteira.", i >= 0 ? h("b", { cor: corTime(i) }, nome(i)) : ""), h("div", {}, bt("bt mini", "Anterior", () => seguir(-1), "◀"), t, bt("bt mini", "Próximo", () => seguir(1), "▶")));
  }

  // ---------- o painel: 11 vezes por segundo, e só mexe no que mudou ----------
  let barraEra = "", fezLoja = null, apareceu = false;
  function painel(em, tk) {
    const e = cliente.estado, r = e.r, j = cliente.j, p = e.p; if (!r) return; if (em > avisoAte) some(P.aviso, true);
    const falta = r[1] ? Math.max(0, Math.ceil(((r[1] - tk) * TIQUE) / 1000)) : null; poe(P.relogio, e.b?.[0] === 2 && bomba ? "💣 " + Math.max(0, Math.ceil(((e.b[4] - tk) * TIQUE) / 1000)) : (falta === null ? "sem tempo" : relogioDe(falta)) + (dados.mata ? ` 👥 ${p.filter((q) => q[4]).length}` : ""));
    if (dados.mata && !apareceu && r[0] === 1 && tk > r[6] + (REVELA * 1000) / TIQUE) { apareceu = true; if (tk < r[6] + ((REVELA + 4) * 1000) / TIQUE) avisar("Agora todos aparecem no mapa!", 3000, "ruim"); } P.relogio.classList.toggle("acabando", falta !== null && falta <= 10 && r[0] === 1);
    if (dados.times) { const el = [r[3], r[4]]; if (unica || dados.mata) { el.fill(0); p.forEach((q, i) => { el[gente[i].time] += dados.mata ? q[4] : q[0]; }); } poe(P.pa, String(el[0])); poe(P.pb, String(el[1])); if (bomba) { const v = [0, 0]; p.forEach((q, i) => { if (q[4]) v[gente[i].time]++; }); poe(P.vivosA, "●".repeat(v[0])); poe(P.vivosB, "●".repeat(v[1])); poe(P.rodada, [unica ? "" : `Partida ${r[2]} de ${dados.partidas}`, jogo ? PAPEL[r[5] === time ? 0 : 1] : unica ? "eliminações" : ""].filter(Boolean).join(" · ")); } else poe(P.rodada, dados.mata ? "de pé" : "eliminações"); }
    else if (p.length) { const o = [...p.keys()].sort((a, b) => (corrida ? p[b][3] - p[a][3] : 0) || (dados.mata ? p[b][4] - p[a][4] : 0) || p[b][0] - p[a][0]), q = jogo ? eu : o[0]; poe(P.rodada, treino ? `${p[q][0]} acertos` : `${fora() && jogo ? "Fora" : jogo ? o.indexOf(eu) + 1 + "º lugar" : "Na frente: " + nome(o[0])} · ${corrida ? `arma ${p[q][3] + 1} de ${corridaDe({ dur: dados.dur }).length}` : p[q][0] + " eliminações"}`); }
    if (!P.placar.hidden) { if (((em / 500) | 0) !== P.placar.q) { P.placar.q = (em / 500) | 0; pintarPlacar(); } } minimapa(em); if (!jogo) return tvPainel(r);
    const vive = !!j?.vivo; raiz.classList.toggle("fora", !vive); some(P.vida, !vive); some(P.balas, !vive); some(P.barra, !vive); if (!corrida) { const texto = dados.livre ? "🛒 Armas" : `💰 ${j?.din ?? 0}`; if (P.din.firstChild?.nodeType === 3) { if (P.din.firstChild.data !== texto) P.din.firstChild.data = texto; } else P.din.prepend(document.createTextNode(texto)); P.din.classList.toggle("hora", naHora() && bomba); }
    if (naHora() !== fezLoja) { fezLoja = naHora(); if (!P.loja.hidden) pintarLoja(); }
    if (vive) {
      const a = ARMAS[naMao(j)]; poe(P.hp, String(j.hp)); P.vida.classList.toggle("pouca", j.hp <= 30); poe(P.col, j.col ? `${j.cap ? "⛑️" : "🦺"} ${j.col}` : ""); poe(P.balas, a.pente ? `${j.pe[j.mao]} / ${cliente.semFim ? "∞" : j.re[j.mao]}` : a.nome); P.balas.classList.toggle("pouca", !!a.pente && j.pe[j.mao] <= a.pente * 0.25);
      const chave = JSON.stringify([j.prim, j.pist, j.gra, j.bomba, j.mao, j.kit]); if (chave !== barraEra) { barraEra = chave; const s = []; for (const [k, id] of [[0, j.prim], [1, j.pist], [2, 0]]) if (tem(j, k)) s.push([k, retrato(id), ARMAS[id].nome]); j.gra.forEach((n, k) => n && s.push([GRANADA + k, h("span", {}, retrato(15 + k), n > 1 ? h("sup", {}, n) : ""), ARMAS[15 + k].nome])); if (j.bomba) s.push([7, retrato(19), "Bomba"]); P.barra.replaceChildren(...s.map(([k, f, n]) => bt("esq-slot" + (k === j.mao ? " ligado" : "") + (k > 2 ? " mini" : ""), n, () => { ctl.troca = k + 1; }, f))); }
      const B = e.b, naZona = cliente.mapa.zona(j.x, j.z), planta = bomba && j.bomba && naZona && r[0] === 1, perto = bomba && B?.[0] === 2 && r[5] !== time && Math.hypot(j.x - B[1] / 100, j.z - B[3] / 100) < 1.7, chao = !planta && !perto ? e.c.find((q) => Math.hypot(j.x - q[2] / 100, j.z - q[4] / 100) < 1.5) : null, faz = planta ? "Plantar" : perto ? "Desarmar" : chao ? `Pegar ${ARMAS[chao[1]].nome}` : "";
      const b = ctl.bt.usa; if (!ctl.editando) { b.classList.toggle("some", !faz); ctl.bt.mira.classList.toggle("some", !a.zoom); ctl.bt.granada.classList.toggle("some", !j.gra.some(Boolean)); ctl.bt.recarrega.classList.toggle("some", !a.pente || j.pe[j.mao] >= a.pente); } if (b.lastChild.nodeName !== "SMALL") b.append(h("small")); poe(b.lastChild, faz.split(" ")[0]); poe(P.dica, faz && !j.usa ? (ctl.usou === "rato" ? `Segure E: ${faz}` : planta || perto ? `Segure ✋ para ${faz.toLowerCase()}` : faz) : r[0] === 0 && bomba ? "Hora de comprar: toque no dinheiro" + (ctl.usou === "rato" ? " ou aperte B" : "") : espera(tk) || (dados.mata && j.hp < 50 && !apareceu ? "Fuja da briga para recuperar a vida" : "")); some(P.dica, !P.dica.textContent);
      const total = (r[5] === time ? T_PLANTA : j.kit ? T_DESARMA / 2 : T_DESARMA) * U; some(P.carga, !j.usa && !j.rec); if (j.usa || j.rec) { const f = j.usa ? j.usa / total : 1 - j.rec / a.recU; P.carga.lastChild.style.transform = `scaleX(${Math.min(1, f).toFixed(3)})`; poe(P.carga.firstChild, j.usa ? (r[5] === time ? "Plantando" : "Desarmando") : "Recarregando"); }
      some(P.assiste, true);
    } else {
      some(P.carga, true); some(P.dica, true);
      if (fora()) { if (!raiz.classList.contains("de-vez")) { raiz.classList.add("de-vez"); if (document.pointerLockElement) document.exitPointerLock(); } some(P.prender, true); some(P.assiste, false); return painelFora(); }
      const i = cliente.olha, chave = JSON.stringify([i, assumir(false), bomba]); some(P.assiste, false);
      if (P.assiste.dataset.q !== chave) { P.assiste.dataset.q = chave; P.assiste.replaceChildren(...(bomba ? (i >= 0 ? [h("span", {}, unica ? "Você já volta. Enquanto isso, veja " : "Você assiste ", h("b", { cor: corTime(i) }, nome(i))), h("div", {}, bt("bt mini", "Anterior", () => api.enviar("olha", -1), "◀"), ...(assumir(false) ? [bt("bt mini forte", "Jogar com ele", () => assumir(true), "🤖 Jogar com ele")] : []), bt("bt mini", "Próximo", () => api.enviar("olha", 1), "▶"), bt("bt mini", "Marcar lugar para o time", marcar, "👀 Marcar"))] : [h("span", {}, unica ? "Você volta em instantes." : "Sua equipe saiu inteira. Já vem outra partida.")]) : [h("span", {}, "Você volta em instantes. Troque de arma se quiser.")])); }
    }
  }
  function tvPainel(r) { void r; if (((era / 700) | 0) !== P.placar.q) { P.placar.q = (era / 700) | 0; some(P.placar, false); pintarPlacar(); } }
  function minimapa(em) {
    const x = P.mini.getContext("2d"), o = jogo && !assisto ? olho() ?? ultOlho : null, T = 160, z = jogo && !assisto ? 2.6 : T / Math.max(mapaL, mapaF), cx = o ? o.x : mapaL / 2, cz = o ? o.z : mapaF / 2; if (jogo && !assisto && !o) return; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "#1a2347"; x.fillRect(0, 0, T, T); x.translate(T / 2, T / 2); if (o) x.rotate(o.yaw); x.scale(z, z); x.translate(-cx, -cz); x.imageSmoothingEnabled = false; x.drawImage(semMapa, 0, 0, mapaL, mapaF);
    const letra = (t, p, cor) => { x.save(); x.translate(p[0], p[2]); if (o) x.rotate(-o.yaw); x.fillStyle = cor; x.font = `900 ${17 / z}px Baloo, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, 0, 0); x.restore(); }; if (bomba) { letra("A", cliente.mapa.centro[0], "#fff"); letra("B", cliente.mapa.centro[1], "#fff"); }
    const ponto = (px, pz, cor, r, yaw) => { x.fillStyle = "#0b1330"; x.beginPath(); x.arc(px, pz, (r + 2) / z, 0, 7); x.fill(); x.fillStyle = cor; x.beginPath(); x.arc(px, pz, r / z, 0, 7); x.fill(); if (yaw !== undefined) { x.beginPath(); x.moveTo(px - Math.sin(yaw) * (r + 6) / z, pz - Math.cos(yaw) * (r + 6) / z); x.lineTo(px - Math.sin(yaw + 0.9) * r / z, pz - Math.cos(yaw + 0.9) * r / z); x.lineTo(px - Math.sin(yaw - 0.9) * r / z, pz - Math.cos(yaw - 0.9) * r / z); x.fill(); } };
    for (const q of cliente.estado.f) { x.fillStyle = q[1] ? "#ff8a3caa" : "#e9eef6aa"; x.beginPath(); x.arc(q[2] / 100, q[4] / 100, 3, 0, 7); x.fill(); }
    if (jogo && !assisto) { for (const p of l) if (amigo(p.i) && p.i !== cliente.olha) ponto(p.x, p.z, corTime(p.i), 5, p.yaw); for (const [, mx, mz] of cliente.estado.m) ponto(mx, mz, "#ff4a5e", 5); } else for (const p of l) ponto(p.x, p.z, corTime(p.i), 5, p.yaw);
    const B = cliente.estado.b; if (B && B[0] >= 1 && B[0] < 4 && (em / 300 | 0) % 2) ponto(B[1] / 100, B[3] / 100, "#ff8fcf", 6); if (o) ponto(o.x, o.z, "#ffffff", 5, o.yaw);
  }

  dispatchEvent(new Event("bp-esq")); addEventListener("bp-vivo", chegou); medir(); pedir(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora: nada aqui muda o jogo.
  raiz.prova = () => ({ eu, time, mapa: dados.mapa, modo: dados.modo, vi: contas.vi, valeu: contas.valeu, piorC: contas.piorC, j: cliente.j, olha: cliente.olha, fase: cliente.estado.r, l: l.map((p) => ({ i: p.i, x: p.x, y: p.y, z: p.z, ag: p.ag, amigo: amigo(p.i) })), yaw: ctl?.yaw, pit: ctl?.pit, nivel: cena.nivel, chamadas: cena.chamadas, tris: cena.tris, cpu: contas.cpu, atraso: cliente.atraso, corr: cliente.correcoes, maior: cliente.corrigiu, b: cliente.estado.b, p: cliente.estado.p, memoria: { ...cena.r.info.memory }, pend: cliente.pend.length, k: cliente.k });
  raiz.mexe = { compra, cliente, cena, ctl, dados }; void MS_FOTO; void MIRA; void abre;
  return {
    atualizar(d) { dados = d; if (!P.menu.hidden) pintarMenu(); },
    desmontar() { vivo = false; seg?.fechar(); removeEventListener("bp-vivo", chegou); for (const f of soltar) f(); ctl?.soltar(); fecharSom(); for (const m of marcas) m.el.remove(); cena.soltar(); raiz.prova = raiz.mexe = null; document.documentElement.classList.remove("esq-cheia"); },
  };
}
