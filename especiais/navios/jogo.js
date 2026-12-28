// A partida na tela. No aparelho de quem joga, a câmera segue o próprio navio; a TV, se houver, só assiste à banheira inteira.
import { Cena } from "./cena.js?v=4dcc2e86f7";
import { Cliente } from "./cliente.js?v=4dcc2e86f7";
import { FACIL, GRADE, JOGA, MELHORA, PASSO, SEG } from "./conta.js?v=4dcc2e86f7";
import { Controles } from "./controles.js?v=4dcc2e86f7";
import { MARES } from "./mares.js?v=4dcc2e86f7";
import { ABRIGO, canhoes, fechou, FROTAS, LIMITES, lugarDoBau, naMira, NIVEL, noPorto, pendentes, POLVO, RECARGA, somas, vento } from "./motor.js?v=4dcc2e86f7";
import { barulho, calar } from "./som.js?v=4dcc2e86f7";
import { boneco as carinha, corDe, h } from "../../comum/h.js?v=4dcc2e86f7";

const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const MELHORIAS = [["⛵", "Velas", "mais rápido"], ["💣", "Canhões", "mais espuma"], ["🛡️", "Casco", "aguenta mais"]], GAVETA = "bp-navios-facil";
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo

/** Com um dedo já navegando, o segundo não gera `click`: por isso o botão ouve o dedo descendo. O `click` fica para o teclado. */
const aoTocar = (f) => ({ onpointerdown: (ev) => { ev.preventDefault(); f(); }, onclick: (ev) => { if (!ev.detail) f(); } });

export function abrir(raiz, dados, api) {
  const { eu, cfg, gente } = dados, jogo = eu >= 0, mar = MARES[cfg.mar], cores = gente.map((g, i) => (dados.equipes ? dados.equipes[cfg.lados[i]].cor : corDe(g.boneco)));
  const tela = h("canvas", { class: "nav-tela", "aria-label": jogo ? "O mar. Arraste o dedo para navegar." : "A banheira inteira" }), porao = h("b", { class: "nav-porao" }, "0"), cofre = h("b", { class: "nav-cofre" }, "0"), relogio = h("b", { class: "nav-relogio" }), lugar = h("b", { class: "nav-lugar" });
  const alto = h("div", { class: "nav-alto" }, jogo && h("span", { class: "nav-ficha nav-carga", title: "No porão" }, "💰 ", porao), jogo && h("span", { class: "nav-ficha", title: "Guardado no porto" }, "⚓ ", cofre), h("span", { class: "nav-ficha" }, relogio)), abaixo = h("div", { class: "nav-abaixo" }, lugar);
  const mini = h("canvas", { class: "nav-mini", width: 192, height: 120, "aria-hidden": "true" }), sopro = h("div", { class: "nav-vento", "aria-label": "Vento" }, h("i", {}, "➤"), h("small", {}, "vento")), aviso = h("div", { class: "nav-aviso", role: "status", hidden: true }), conta = h("div", { class: "nav-conta", hidden: true }), seta = h("div", { class: "nav-seta", hidden: true }, h("i", {}, "➤"), h("span", {}, "⚓")), lista = h("ol", { class: "nav-lista" }), lojinha = h("div", { class: "nav-melhora", role: "group", "aria-label": "Melhore o navio", hidden: true }), fora = h("div", { class: "nav-fora", hidden: true }), forca = h("div", { class: "nav-polvo", hidden: cfg.modo !== POLVO }, h("span", {}, "🐙"), h("i", {}, h("u")), h("b")), problema = h("div", { class: "nav-problema", role: "alert", hidden: true });
  const facil = h("button", { type: "button", class: "nav-redondo", ...aoTocar(() => { const q = !ehFacil(); guardar(q); cliente.apertar(FACIL + (q ? 1 : 0)); avisar(q ? "🐢 Fácil: o canhão atira sozinho" : "🏃 Normal: você atira", 1800); }) }), acaba = h("button", { type: "button", class: "nav-redondo", "aria-label": "Acabar a partida", hidden: true, ...aoTocar(() => { menu.hidden = !menu.hidden; }) }, "🏁"), bOlho = h("button", { type: "button", class: "nav-redondo", "aria-label": "Ver outro navio", hidden: true, ...aoTocar(() => trocarOlho(1)) }, "👁️"), canto = h("div", { class: "nav-canto" }, facil, bOlho, acaba);
  const menu = h("div", { class: "nav-menu", role: "group", hidden: true }, h("b", {}, "Acabar a partida agora?"), h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar("acabar"); } }, "Sim, acabar"), h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando"));
  if (cfg.modo === POLVO) raiz.classList.add("com-polvo"); raiz.append(tela, alto, abaixo, forca, mini, sopro, lista, seta, aviso, conta, fora, problema, ...(jogo ? [lojinha, canto, menu] : [])); if (jogo) raiz.style.setProperty("--cor", cores[eu]);
  const guardar = (q) => { try { localStorage.setItem(GAVETA, q ? "1" : "0"); } catch { /* navegação privada */ } }, ehFacil = () => !!cliente.visto.j[eu]?.facil;
  let cena = null, controles = null, vivo = true, ultimo = 0, quadros = [], avisoAte = 0, contaEra = null, paineis = 0, lojaEra = "", lojaEm = 0, listaEra = "", mira = null, quadrosMs = [], avisei = 0, primeira = true, olho = -1, fecharam = false;

  // ---------- quem saiu do mata-mata: assiste de outro navio e joga baús ----------
  const mata = cfg.renasce === false, saiu = () => jogo && mata && !!cliente.certo?.j[eu].saiu, vivos = (w) => w.j.flatMap((j, i) => (j.vivo ? [i] : []));
  function trocarOlho(k) { const l = vivos(cliente.certo); if (l.length) olho = l[(l.indexOf(olho) + k + l.length) % l.length]; }
  function assistir() { // a cada quadro, depois que saí
    if (controles) { controles.soltar(); controles = null; raiz.classList.add("nav-saiu"); } const w = cliente.certo; if (olho < 0 || !w.j[olho].vivo) { const por = w.j[olho < 0 ? eu : olho].por, l = vivos(w); olho = w.j[por]?.vivo ? por : l.find((i) => gente[i].id) ?? l[0] ?? (olho < 0 ? eu : olho); }
  }
  tela.addEventListener("pointerdown", (ev) => {
    if (!saiu() || !cena || dados.fase !== "corrida") return; ev.preventDefault(); const w = cliente.certo, r = tela.getBoundingClientRect(), [x, z] = cena.noMar(ev.clientX - r.left, ev.clientY - r.top), a = Math.floor(((x / w.M.W + 1) / 2) * GRADE), b = Math.floor(((z / w.M.H + 1) / 2) * GRADE);
    if (w.passo < w.j[eu].volta || a < 0 || b < 0 || a >= GRADE || b >= GRADE) return; if (!lugarDoBau(w, b * GRADE + a)) return avisar("Aí não cabe. Toque no mar aberto.", 1300); cliente.apertar(JOGA + b * GRADE + a);
  });

  // ---------- 3D ----------
  const parou = (t, s) => { problema.replaceChildren(h("b", {}, t), h("span", {}, s), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); problema.hidden = false; };
  const perdeu = (ev) => { ev.preventDefault(); if (vivo) parou("O desenho parou", "O aparelho precisou da memória. O jogo continua na sala."); }; tela.addEventListener("webglcontextlost", perdeu);
  const avisar = (texto, ms = 1700, classe = "") => { aviso.textContent = texto; aviso.className = "nav-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const cliente = new Cliente({ cfg, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto });
  try { cena = new Cena(tela, { tv: !jogo, nivel: nivelBom }); cena.montar(cliente.visto, gente.map((g, i) => ({ nome: g.nome, boneco: g.boneco, cor: cores[i], time: dados.equipes ? cfg.lados[i] : undefined })), eu, dados.equipes); } catch (e) { console.warn("navios: sem 3D", String(e?.stack ?? e)); cena = null; parou("Este aparelho não abriu o 3D", "Feche outras abas ou jogos e tente de novo. Se não der, entre na sala por outro navegador."); }
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena?.medir(r.width, r.height); }); vigia.observe(tela);

  // ---------- o que acontece vira som, respingo e aviso ----------
  const perto = (x, z) => { if (!jogo) return 0.4; const p = cliente.pos[eu]; return Math.max(0, 1 - Math.hypot(p.x - x, p.z - z) / 17) * 0.7; }, BR = { r: 1, g: 1, b: 1 }, OU = { r: 1, g: 0.6, b: 0.05 }, CEU = { r: 0.65, g: 0.9, b: 1 };
  function voa(texto, x, y, z, classe = "") { if (!cena || raiz.querySelectorAll(".nav-voa").length > 6) return; const [a, b] = cena.naTela(x, y, z), e = h("b", { class: "nav-voa " + classe }, texto); e.style.left = a + "px"; e.style.top = b + "px"; raiz.append(e); setTimeout(() => e.remove(), 950); }
  /** O que é só meu aparece na hora, sem esperar a sala. */
  function aoVisto(e, w) { if (e.i !== eu || !jogo) return; const j = w.j[eu]; if (e.t === "tiro") { barulho("tiro", 1); cena?.tiro(cliente.pos[eu], canhoes(j), true); } if (e.t === "pega") { barulho("pega", 1); cena?.estoura(e.x, 0.6, e.z, OU, 4, 3); voa(e.dobro ? `+${e.v} luz!` : `+${e.v}`, e.x, 1.5, e.z); } }
  function aoCerto(e, w) {
    const j = e.i >= 0 ? w.j[e.i] : null, meu = jogo && e.i === eu, v = j ? perto(j.x, j.z) : perto(e.x ?? 0, e.z ?? 0), nome = (i) => gente[i]?.nome ?? "";
    if (e.t === "tiro") { if (!meu) { barulho("tiro", v * 0.6); cena?.tiro(cliente.pos[e.i], canhoes(j), false); } }
    else if (e.t === "acerto") { cena?.estoura(e.x, 0.8, e.z, BR, 8, 4, 0.26); if (meu) { barulho("ai", 1); vibra(35); if (cena) cena.treme = 0.35; } else barulho("acerto", e.por === eu && jogo ? 1 : v * 0.5); }
    else if (e.t === "afundou") {
      barulho("afundou", meu ? 1 : v + 0.1); cena?.estoura(e.x, 0.6, e.z, BR, 26, 6, 0.34); cena?.estoura(e.x, 0.6, e.z, OU, 8, 5);
      if (meu) { vibra([90, 50, 90]); avisar(e.por >= 0 ? `${nome(e.por)} encheu seu barco de espuma!${mata ? " Você está fora." : ""}` : "O polvo deu um banho em você!", 2400, "ruim"); } else if (jogo && e.por === eu) { vibra([30, 40, 60]); avisar(`Você afundou ${nome(e.i)}! Pegue o tesouro!`, 2000, "bom"); } else if (!jogo || mata) avisar(e.por >= 0 ? `${nome(e.por)} afundou ${nome(e.i)}!` : `O polvo afundou ${nome(e.i)}!`, 2000);
    } else if (e.t === "volta") { if (meu) { barulho("volta", 1); controles?.manda(); } } else if (e.t === "cavou") { cena?.estoura(j.x, 1.2, j.z, OU, meu ? 14 : 5, 5); if (meu) { barulho("cavou", 1); voa(`+${e.v}`, j.x, 2, j.z, "grande"); vibra(20); } }
    else if (e.t === "guarda") { cena?.estoura(j.x, 1, j.z, OU, meu || !jogo ? 18 : 4, 5.5); if (meu) { barulho("guarda", 1); vibra([20, 30, 40]); voa(`+${e.n} guardado!`, j.x, 2.4, j.z, "grande"); } else if (!jogo && e.n >= 25) avisar(`${nome(e.i)} guardou ${e.n} de tesouro!`, 1800, "bom"); }
    else if (e.t === "joga") { barulho("cavou", meu ? 0.8 : v * 0.5); cena?.estoura(e.x, 0.6, e.z, OU, 12, 5); if (meu) vibra(15); }
    else if (e.t === "melhora") { if (meu) { barulho("melhora", 1); cena?.estoura(j.x, 1, j.z, CEU, 14, 5); } } else if (e.t === "gelo") { barulho("gelo", v); cena?.estoura(e.x, 1, e.z, CEU, e.n ? 5 : 18, 5, 0.3); }
    else if (e.t === "ricochete") { barulho("ricochete", v); cena?.estoura(e.x, 1.4, e.z, BR, 3, 3); if (jogo && e.i === eu && performance.now() - avisei > 6000) { avisei = performance.now(); avisar("Primeiro os tentáculos!", 1600); } }
    else if (e.t === "braco" || e.t === "cabeca") { if (cena) cena.susto = 1; cena?.estoura(e.x, 1.6, e.z, BR, 7, 4.5, 0.3); barulho("acerto", jogo && e.i === eu ? 1 : v * 0.5); if (e.t === "braco" && !e.n) barulho("polvo", 0.7); } else if (e.t === "abriu") { avisar("Agora! Espuma na cabeça do polvo!", 2600, "bom"); barulho("polvo", 1); vibra([40, 40, 40]); } else if (e.t === "fechou") { avisar("Os tentáculos voltaram!", 1800, "ruim"); barulho("polvo", 0.8); }
    else if (e.t === "tchum") { barulho("tchum", v + 0.1); cena?.estoura(e.x, 0.3, e.z, CEU, 18, 6, 0.34); } else if (e.t === "fim") api.som("fim", 0.7);
  }

  // ---------- as fases e os painéis ----------
  function arrumar() { raiz.dataset.fase = dados.fase; acaba.hidden = !dados.chefe || dados.fase !== "corrida"; if (acaba.hidden) menu.hidden = true; cliente.t0 = dados.t0; }
  const escolher = (k) => { const j = cliente.visto.j[eu]; if (pendentes(j) > 0 && j.nv[k] < NIVEL) { cliente.apertar(MELHORA + k); avisar(`${MELHORIAS[k][0]} ${MELHORIAS[k][1]}: ${MELHORIAS[k][2]}!`, 1300, "bom"); } };
  if (jogo) controles = new Controles(raiz, tela, { meu: () => (cena ? cena.naTela(cliente.pos[eu].x, 0, cliente.pos[eu].z) : [0, 0]), mudou: (c) => { if (cliente.passoAgora() > 0 && dados.fase === "corrida") cliente.apertar(c); else controles.foi = -1; }, escolher });
  const poe = (e, t) => { if (e.textContent !== String(t)) e.textContent = t; }, ordemDe = (w) => gente.map((_, i) => i).sort((a, b) => w.j[a].saiu || w.j[b].saiu ? (w.j[b].saiu || 1e9) - (w.j[a].saiu || 1e9) : w.j[b].banco - w.j[a].banco || a - b); // no mata-mata, quem flutua vem antes
  function painel(w) {
    const s = cfg.dura ? Math.max(0, Math.ceil(((cfg.dura - Math.max(0, w.passo)) * PASSO) / 1000)) : 0; const hora = `${mata ? "" : "⏱️ "}${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; if (!mata) poe(relogio, cfg.dura ? hora : mata ? "" : cfg.meta ? `🏁 até ${cfg.meta}` : "∞"); if (mata) poe(relogio, `${cfg.dura ? hora + " " : ""}👥 ${vivos(w).length}`);
    if (mata && !fecharam && fechou(w)) { fecharam = true; if (w.fim === 0) avisar("⚓ Os portos fecharam! Não consertam nem protegem.", 3400, "ruim"); } relogio.parentNode.classList.toggle("acabando", !!cfg.dura && s <= 30);
    if (cfg.dura && s === 30 && avisei !== -30 && w.passo > 60) { avisei = -30; avisar(cfg.modo === POLVO ? "Faltam 30 segundos!" : "30 segundos! Guarde o tesouro: no porão, vale metade.", 3200); }
    if (w.p) { forca.querySelector("u").style.width = (w.p.hp * 100) / w.p.max + "%"; poe(forca.lastChild, `🛟 ${w.p.cor}`); forca.classList.toggle("aberta", !!w.p.aberta); }
    const o = ordemDe(w), eq = dados.equipes && somas(w);
    if (jogo) {
      const j = w.j[eu], foi = saiu(); poe(porao, j.carga); poe(cofre, j.banco); const pend = foi ? 0 : j.nv[0] + j.nv[1] + j.nv[2] < NIVEL * 3 ? pendentes(j) : 0, prox = LIMITES[j.nv[0] + j.nv[1] + j.nv[2]];
      const curto = (k) => dados.equipes[k].nome.replace(/^Time /, ""); // em pé, o nome inteiro passaria por cima da lista
      poe(lugar, eq ? `${curto(0)} ${eq[0]} x ${eq[1]} ${curto(1)}` : cfg.modo === POLVO ? (prox && !pend ? `⚓ ${prox} dá melhoria` : "Todos contra o polvo") : foi ? "Fora" : `${mata ? 1 + o.indexOf(eu) : 1 + w.j.filter((q) => q.banco > j.banco).length}º de ${gente.length}`); if (mata && j.vivo && j.abr > ABRIGO && j.abr < ABRIGO + 9 && !fechou(w) && performance.now() - avisei > 1500) { avisei = performance.now(); avisar("O porto só protege 5 segundos. Saia!", 1800, "ruim"); }
      const ch = pend > 0 ? j.nv.join() : ""; if (ch !== lojaEra) { if (!lojaEra) lojaEm = performance.now(); lojaEra = ch; lojinha.hidden = !ch; if (ch) lojinha.replaceChildren(h("b", {}, "Melhore o navio!"), h("div", {}, MELHORIAS.map(([e, n, q], k) => h("button", { type: "button", disabled: j.nv[k] >= NIVEL, "aria-label": `${n}: ${q}`, ...aoTocar(() => { if (performance.now() - lojaEm > 350) escolher(k); }) }, h("span", {}, e), h("b", {}, n), h("small", {}, j.nv[k] >= NIVEL ? "no máximo" : q), h("i", {}, "●".repeat(j.nv[k]) + "○".repeat(NIVEL - j.nv[k])))))); }
      const espera = Math.max(0, (j.rec - w.passo) / RECARGA); if (controles) { controles.bFogo.style.setProperty("--r", (1 - espera) * 360 + "deg"); controles.bFogo.classList.toggle("pronta", espera === 0); controles.bFogo.classList.toggle("mira", !!mira && espera === 0); controles.bFogo.classList.toggle("noporto", noPorto(w, eu) >= 0); }
      fora.hidden = j.vivo === 1 || w.fim > 0; if (!fora.hidden) { const s = Math.max(0, Math.ceil((j.volta - w.passo) / SEG)); poe(fora, mata ? (s ? `Você está fora. Próximo baú em ${s}` : "Você está fora. Toque no mar para jogar um baú!") : `🛟 Volta em ${Math.max(1, s)}`); } facil.hidden = foi; bOlho.hidden = !foi || vivos(w).length < 2; facil.textContent = j.facil ? "🐢" : "🏃"; facil.setAttribute("aria-label", j.facil ? "Fácil ligado. Mudar para Normal" : "Normal. Mudar para Fácil"); facil.classList.toggle("sim", !!j.facil);
      if (primeira && j.carga >= 5 && !j.banco) { primeira = false; avisar("Siga a âncora até o porto!", 2600, "bom"); }
    }
    const ate = jogo ? 3 : 16, ch2 = o.slice(0, ate).map((i) => i + ":" + w.j[i].banco + ":" + w.j[i].saiu + ":" + (jogo ? 0 : w.j[i].carga)).join() + (eq ?? ""); if (ch2 !== listaEra) { listaEra = ch2; lista.style.setProperty("--n", gente.length + (eq ? 2 : 0)); lista.replaceChildren(...(eq && !jogo ? dados.equipes.map((t, i) => h("li", { class: "time", cor: t.cor }, h("span", {}, t.nome), h("b", {}, String(eq[i])))) : []), ...o.slice(0, ate).map((i) => h("li", { class: i === eu ? "minha" : "", cor: cores[i] }, carinha(gente[i].boneco), h("span", {}, gente[i].nome), !jogo && w.j[i].carga > 0 && h("small", {}, `💰${w.j[i].carga}`), h("b", {}, w.j[i].saiu ? "fora" : String(w.j[i].banco))))); }
    desenharMini(w); const v = vento(w); sopro.firstChild.style.transform = `rotate(${Math.atan2(v[1], v[0])}rad)`;
  }
  function desenharMini(w) {
    if (!jogo) return; const x = mini.getContext("2d"), M = w.M, L = mini.width, A = mini.height, e = Math.min(L / (2 * M.W), A / (2 * M.H)) * 0.96, X = (a) => L / 2 + a * e, Y = (b) => A / 2 + b * e, p = (a, b, r, c) => { x.beginPath(); x.arc(X(a), Y(b), r, 0, 7); x.fillStyle = c; x.fill(); }; x.clearRect(0, 0, L, A); x.fillStyle = "#1a6f99cc"; x.beginPath(); x.roundRect(X(-M.W), Y(-M.H), 2 * M.W * e, 2 * M.H * e, 18); x.fill();
    M.ilhas.forEach((o, k) => p(o.x, o.z, o.r * e, w.il[k] <= w.passo ? "#ffd23d" : "#cbb88a")); for (const o of M.portos) { p(o.x, o.z, 9, o.lado >= 0 ? dados.equipes[o.lado].cor : "#ff5a5a"); x.font = "13px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("⚓", X(o.x), Y(o.z) + 1); } if (w.p) p(0, 0, 11, "#b25cff");
    for (const [i, j] of w.j.entries()) if (j.vivo && i !== eu) p(j.x, j.z, 3.5 + Math.min(4, j.carga / 10), cores[i]); const j = w.j[eu]; if (j.vivo) { p(j.x, j.z, 8, "#1a1433"); p(j.x, j.z, 6, "#ffffff"); }
  }
  function apontar(w) { // a seta para o porto, na beira da tela, quando há o que guardar
    const j = w.j[eu]; let o = null, d = 1e9; if (j.vivo && j.carga >= 5) for (const q of w.M.portos) if (q.lado < 0 || q.lado === cfg.lados[eu]) { const r = Math.hypot(q.x - j.x, q.z - j.z); if (r < d) { d = r; o = q; } } if (!o || d < 11) return void (seta.hidden = true);
    const p = cliente.pos[eu], a = Math.atan2((o.z - p.z) * 0.85, o.x - p.x), [mx, my] = cena.naTela(p.x, 0, p.z), r = Math.min(cena.larg * 0.36, cena.alto * 0.33); seta.hidden = false; seta.style.left = Math.max(30, Math.min(cena.larg - 30, mx + Math.cos(a) * r)) + "px"; seta.style.top = Math.max(30, Math.min(cena.alto - 30, my + Math.sin(a) * r)) + "px"; seta.firstChild.style.transform = `rotate(${a}rad) translateX(1.45rem)`;
  }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 75) return; const m = [...quadros].sort((a, b) => a - b)[37]; quadros = []; if (m > 23 && document.visibilityState === "visible" && cena?.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (!cena || document.hidden) return; const foi = saiu(); if (foi) assistir(); const t0 = performance.now(); controles?.quadro(); cliente.quadro(dt); const w = cliente.visto, t = cliente.tempo;
    const falta = Math.ceil((-t * PASSO) / 1000), c = falta > 0 ? (falta <= 3 ? String(falta) : "") : t < 24 ? "Já!" : ""; if (c !== contaEra) { contaEra = c; poe(conta, c); conta.hidden = !c; if (c) barulho(c === "Já!" ? "vai" : "conta"); }
    if (em - paineis > 100) { paineis = em; mira = jogo && w.j[eu].vivo && noPorto(w, eu) < 0 ? naMira(w, eu, 0.2) : null; painel(w); } cena.quadro({ w, pos: cliente.pos, frac: cliente.fracao, dt: dt / 1000, tempo: em / 1000, mira, olho: foi ? olho : undefined }); if (jogo) apontar(w);
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } quadrosMs.push(performance.now() - t0); if (quadrosMs.length > 120) quadrosMs.shift(); if (dt < 240) nitidez(dt);
  }
  const chegou = ({ detail }) => cliente.chegou(detail); addEventListener("bp-vivo", chegou); arrumar(); cliente.pedir();
  if (dados.fase === "contagem") avisar(cfg.modo === POLVO ? "🐙 Todos juntos! Acerte os tentáculos, depois a cabeça." : `${mar.emoji} ${mar.nome}: ${mar.regra}${mata ? " 💥 Mata-mata: quem afunda sai!" : ""}`, Math.max(2500, dados.t0 - api.agora() + 1200), "regra");
  if (jogo && !cfg.facil[eu]) try { if (localStorage.getItem(GAVETA) === "1") cliente.apertar(FACIL + 1); } catch { /* navegação privada */ }
  requestAnimationFrame(quadro);
  // Para as provas medirem de fora (testes e ferramentas): nada aqui muda o jogo.
  raiz.prova = () => { const w = cliente.visto, i = cena?.r.info; return { fase: dados.fase, serie: cfg.semente, mar: cfg.mar, modo: cfg.modo, eu, passo: cliente.certo?.passo ?? -1, agora: cliente.tempo, pos: cliente.pos.map((p) => [p.x, p.z]), meu: jogo ? { ...w.j[eu], c: cliente.c } : null, olho, pend: jogo ? pendentes(w.j[eu]) : 0, corrige: cliente.corrige, diferentes: cliente.diferentes, nivel: cena?.nivel, chamadas: i?.render.calls, triangulos: i?.render.triangles, geos: i?.memory.geometries, texs: i?.memory.textures, ms: quadrosMs.reduce((a, b) => a + b, 0) / (quadrosMs.length || 1) }; };
  raiz.mundo = () => cliente.visto;
  return { atualizar(d) { dados = d; arrumar(); }, desmontar() { vivo = false; removeEventListener("bp-vivo", chegou); tela.removeEventListener("webglcontextlost", perdeu); vigia.disconnect(); controles?.soltar(); cena?.soltar(); calar(); } };
}
