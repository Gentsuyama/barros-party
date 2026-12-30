// A tela da Frota de Sucata: o aparelho é o jogo inteiro (tela cheia, seguindo o próprio navio); a TV, se houver, só assiste ao mar todo.
import { boneco as carinha, corDe, h } from "../../comum/h.js?v=33adc944dd";
import { Cena, COR_NIVEL } from "./cena.js?v=33adc944dd";
import { Cliente } from "./cliente.js?v=33adc944dd";
import { casaDoPonto, ESCOLHE, FACIL, JOGA, PASSO, SEG } from "./conta.js?v=33adc944dd";
import { Controles } from "./controles.js?v=33adc944dd";
import { BALEIA, BARCO, BASE, COMBOIO, custo, maior, mata, PECAS, PIRATA } from "./motor.js?v=33adc944dd";
import { barulho, calar } from "./som.js?v=33adc944dd";

const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo
const GAVETA = "bp-sucata-facil", ACONTECE = ["🐋 A baleia passa soltando caixotes. Siga!", "⛵ Comboio! Afunde os barcos e pegue a carga.", "🐙 O polvo acordou! Fuja dos círculos vermelhos."];

export function abrir(raiz, dados, api) {
  const eu = dados.eu, jogo = eu >= 0, { gente } = dados, cores = gente.map((g, i) => (dados.times ? dados.times[dados.cfg.lados[i]].cor : corDe(g.boneco)));
  const tela = h("canvas", { class: "suc-tela", "aria-label": jogo ? "O mar. Arraste o dedo para virar o navio." : "O mar inteiro" }), relogio = h("b", { class: "suc-tempo" }), tam = h("b", { class: "suc-tam", "aria-label": "Tamanho do navio" }), junta = h("span", { class: "suc-junta", "aria-label": "Caixotes para a próxima peça" }), vida = h("i"), lider = h("span", { class: "suc-lider" });
  const alto = h("div", { class: "suc-alto" }, h("div", {}, relogio, jogo && tam), jogo && h("div", {}, junta), jogo && h("div", { class: "suc-vida", "aria-label": "Vida da jangada" }, vida), h("div", {}, lider));
  const mapa = h("canvas", { class: "suc-mapa", width: 168, height: 168, "aria-hidden": "true" }), aviso = h("div", { class: "suc-aviso", role: "status", hidden: true }), conta = h("div", { class: "suc-conta", hidden: true }), lado = h("ol", { class: "suc-lado" }), cartas = h("div", { class: "suc-cartas", role: "group", "aria-label": "Escolha uma peça", hidden: true }), problema = h("div", { class: "suc-sem3d", role: "alert", hidden: true });
  const facil = h("button", { type: "button", class: "bt", onclick: () => { const v = !euFacil(); try { localStorage.setItem(GAVETA, v ? "1" : "0"); } catch { /* navegação privada */ } cliente.evento(FACIL + (v ? 1 : 0)); menu.hidden = true; } }), acaba = h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar("acabar"); } }, "🏁 Acabar a partida");
  const menu = h("div", { class: "suc-menu", role: "group", hidden: true }, facil, acaba, h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando")), opcoes = h("button", { type: "button", class: "suc-op", "aria-label": "Opções", onclick: () => { menu.hidden = !menu.hidden; facil.textContent = euFacil() ? "🐢 Fácil para mim: ligado" : "🐢 Fácil para mim: desligado"; acaba.hidden = !dados.chefe || dados.fase !== "corrida"; } }, "⚙️");
  raiz.append(...[tela, alto, mapa, lado, conta, aviso, cartas, problema, jogo && opcoes, jogo && menu].filter(Boolean)); if (jogo) raiz.style.setProperty("--cor", cores[eu]);
  let cena = null, controles = null, vivo = true, ultimo = 0, quadros = [], avisoAte = 0, contaEra = null, ladoEra = "", cartasEra = "", painelEm = 0, mapaEm = 0, quadrosMs = [], fimDito = false; const euFacil = () => !!cliente.visto.j[eu]?.fac;
  const ultima = mata(dados), saiu = () => (jogo && cliente.certo?.j[eu].saiu) || 0; // no mata-mata, quem saiu vê o mar inteiro e joga caixotes nele
  function jogarCaixote(ev) { const w = cliente.certo; if (!saiu() || !cena || dados.fase !== "corrida" || w.passo < Math.max(w.j[eu].nas, cliente.visto.j[eu].nas)) return; const r = tela.getBoundingClientRect(), q = cena.mar(ev.clientX - r.left, ev.clientY - r.top), k = q ? casaDoPonto(q[0], q[1], w.P.R) : -1; if (k >= 0) cliente.evento(JOGA + k); }
  if (jogo && ultima) tela.addEventListener("pointerdown", jogarCaixote);

  // ---------- 3D ----------
  const semTela = (t, d, b) => { problema.replaceChildren(h("b", {}, t), h("span", {}, d), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, b)); problema.hidden = false; };
  try { cena = new Cena(tela, { palco: !jogo, nivel: nivelBom }); cena.turma(gente.map((g, i) => ({ cor: cores[i], nome: g.id && i !== eu ? g.nome : null }))); } catch (e) { console.warn("sucata: sem 3D", String(e?.message ?? e)); semTela("Este aparelho não abriu o 3D", "Feche outras abas ou jogos e tente de novo. Se não der, entre na sala por outro navegador.", "Tentar de novo"); }
  const perdeu = (ev) => { ev.preventDefault(); if (vivo) semTela("O desenho parou", "O aparelho precisou da memória. O jogo continua na sala.", "Voltar ao jogo"); }; tela.addEventListener("webglcontextlost", perdeu);
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena?.medir(r.width, r.height); }); vigia.observe(tela);

  // ---------- o que acontece vira som, tremida e aviso ----------
  const avisar = (texto, ms = 1700, classe = "", peso = 1) => { if (performance.now() < avisoAte && peso < (avisar.peso ?? 0)) return; avisar.peso = peso; aviso.textContent = texto; aviso.className = "suc-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const perto = (x, z) => { if (!jogo) return 0.35; const p = cliente.pos[eu]; return Math.max(0, 1 - Math.hypot(p.x - x, p.z - z) / 16) * 0.7; }, nomeDe = (i, w) => (i < 0 ? "O polvo" : i < gente.length ? gente[i].nome : w.j[i].t === PIRATA ? "O pirata" : "O barco");
  function aoCerto(e, w) {
    const meu = jogo && e.i === eu, j = e.i >= 0 ? w.j[e.i] : null, x = e.x ?? j?.x ?? 0, z = e.z ?? j?.z ?? 0, v = meu ? 1 : perto(x, z), c = j && (e.i < gente.length ? cores[e.i] : "#6b3fa0"), minha = jogo && e.por === eu;
    if (e.t === "tiro") { const b = w.b.findLast((q) => q.i === e.i && q.n === w.passo - 0); const o = b ?? null; if (o) { const l = Math.hypot(o.vx, o.vz) || 1; cena?.atirou(e.i, e.k, o.vx / l, o.vz / l, e.x, e.z); } barulho("tiro", v * (meu ? 0.55 : 0.45)); }
    else if (e.t === "splash") { cena?.onda(x, z, 0.9); cena?.estoura(x, 0, z, "#e9fbff", 3, 2.6); barulho("splash", v * 0.5); }
    else if (e.t === "bate") { cena?.estoura(x, 0.8, z, "#ffd98a", 5, 3); if (cena) cena.doNavio(e.i).bate = 1; barulho("bate", meu ? 0.9 : v * 0.7); if (meu) { vibra(25); if (cena) cena.tremor = Math.max(cena.tremor, 0.5); } }
    else if (e.t === "tromba") { if (e.n) { cena?.estoura(x, 0.6, z, "#ffffff", 8, 4); barulho("tromba", Math.max(v, e.a === eu && jogo ? 1 : 0)); } else barulho("tromba", v * 0.35); cena?.onda(x, z, 1.6); }
    else if (e.t === "arranca") { cena?.estoura(x, 0.9, z, COR_NIVEL[e.n], 7, 4, 1.4); cena?.estoura(x, 0.3, z, "#e9fbff", 6, 3); cena?.onda(x, z, 2); barulho("arranca", meu ? 1 : minha ? 0.8 : v * 0.7); if (meu) { vibra([50, 30, 60]); if (cena) cena.tremor = 1; avisar(`Arrancaram: ${PECAS[e.p].nome}! Pegue de volta.`, 1900, "ruim", 3); } else if (minha) { vibra(30); avisar(`Você arrancou ${PECAS[e.p].nome}!`, 1300, "bom", 2); } }
    else if (e.t === "afunda") { cena?.estoura(x, 0.5, z, c, 16, 5, 1.6); cena?.estoura(x, 0.2, z, "#e9fbff", 14, 4, 1.4); cena?.onda(x, z, 4); barulho("afunda", meu ? 1 : Math.max(v, minha ? 0.8 : 0)); if (meu) { vibra([90, 50, 90]); avisar(ultima ? (e.por >= 0 ? `${nomeDe(e.por, w)} afundou você! Você está fora.` : "Glub! Você está fora.") : "Glub! Você volta já, com 2 peças novas.", 2800, "ruim", 5); } else if (minha) avisar(`Você afundou ${j.t === PIRATA ? "um pirata" : j.t === BARCO ? "um barco" : gente[e.i].nome}!`, 1800, "bom", 4); else if ((!jogo || ultima) && e.i < gente.length) avisar(e.por >= 0 ? `${nomeDe(e.por, w)} afundou ${gente[e.i].nome}!` : `${gente[e.i].nome} afundou!`, 1800); }
    else if (e.t === "encolhe") { barulho("acontece"); avisar("🌀 O mar está encolhendo! Venha para o meio.", 3200, "nota", 4); }
    else if (e.t === "presente") { cena?.onda(x, z, 2.2); cena?.estoura(x, 0.6, z, c, 8, 4); if (meu) { barulho("caixote", 1); vibra(12); } }
    else if (e.t === "volta") { barulho("volta", meu ? 1 : 0); cena?.onda(x, z, 2.4); } else if (e.t === "monta") { barulho("monta", meu ? 1 : v * 0.2); if (meu) { vibra(20); avisar(e.k < 0 ? "Navio consertado!" : e.n > 1 ? `${PECAS[e.p].nome} nível ${e.n}!` : `${PECAS[e.p].nome} no navio!`, 1300, "bom", 2); } }
    else if (e.t === "caixote") { barulho("caixote", meu ? 1 : 0); if (meu) vibra(12); cena?.onda(x, z, 1.4); } else if (e.t === "pesca") { barulho("pesca", meu ? 1 : 0); if (meu) avisar(e.n ? `Pegou: ${PECAS[e.p].nome}!` : "Peça repetida: vale um caixote.", 1200, "bom", 2); } else if (e.t === "peixe") { barulho("peixe", meu ? 0.6 : 0); cena?.estoura(x, 1, z, "#6fe3a0", 4, 2, 1, 3); }
    else if (e.t === "pirata") { if (jogo ? e.a === eu : true) { barulho("pirata"); avisar(jogo ? "🏴‍☠️ Os piratas vieram atrás de você!" : `🏴‍☠️ Os piratas foram atrás de ${gente[e.a].nome}!`, 2600, "ruim", 4); } } else if (e.t === "acontece") { barulho("acontece"); avisar(ACONTECE[e.q], 3600, "nota", 4); }
    else if (e.t === "tapa") { barulho("tapa", 0.2 + v); cena?.onda(x, z, 3); cena?.estoura(x, 0.2, z, "#e9fbff", 14, 5, 1.3); } else if (e.t === "esguicho") { barulho("esguicho", 0.2 + v); cena?.estoura(x, 1.6, z, "#e9fbff", 16, 5, 1.3); } else if (e.t === "noPolvo") cena?.estoura(x, 1.2, z, "#d59bf5", 5, 3); else if (e.t === "polvofoi") { cena?.onda(x, z, 4); cena?.estoura(x, 0.6, z, "#b065e0", 14, 5, 1.4); if (e.g) avisar("O polvo fugiu e largou 4 caixotes dourados!", 2600, "bom", 4); }
  }
  const cliente = new Cliente({ cfg: dados.cfg, r: dados.r, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto }); cliente.pedir();
  const escolher = (k) => { const j = cliente.visto.j[eu], t = j?.op[k]; if (t !== undefined && dados.fase === "corrida") cliente.evento(ESCOLHE + t); };
  if (jogo) { let era = 0; controles = new Controles(raiz, tela, (c) => { if (dados.fase !== "fim" && !saiu()) { cliente.apertar(c); if ((c & 32) !== era) { era = c & 32; barulho(era ? "ancora" : "vira", 0.7); } } }, escolher); try { if (localStorage.getItem(GAVETA) === "1" && !dados.cfg.facil[eu]) cliente.evento(FACIL + 1); } catch { /* navegação privada */ } }

  // ---------- os números em volta ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; }, nivelDepois = (j, t, q) => { let m = 9; for (let k = 0; k < 9; k++) if (j.pt[k] === t && j.pn[k] < 3) m = Math.min(m, j.pn[k]); return m > 3 ? [q ? 2 : 1, 0] : [Math.min(3, m + (q ? 2 : 1)), m]; };
  function painel(w) {
    const { n, dura, lados, meta } = w.cfg, falta = dura ? Math.max(0, Math.ceil((dura - Math.max(0, cliente.tempo ?? 0)) / SEG * (PASSO * SEG / 1000))) : 0, m = maior(w); poe(relogio, (dura ? `⏱ ${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, "0")}` : ultima ? "" : `🎯 até ${meta}`) + (ultima ? `${dura ? "  " : ""}👥 ${w.j.slice(0, n).filter((j) => !j.saiu).length}` : ""));
    const tim = dados.times ? [0, 1].map((t) => w.j.slice(0, n).reduce((s, j, i) => s + (lados[i] === t ? j.tam : 0), 0)) : null;
    if (saiu()) { raiz.classList.add("suc-fora"); poe(tam, "Fora"); poe(lider, tim ? dados.times.map((t, i) => `${t.nome.replace("Time ", "")} ${tim[i]}`).join(" x ") : m >= 0 ? `👑 ${gente[m].nome} ${w.j[m].tam}` : ""); cartas.hidden = true; if (aviso.hidden && dados.fase === "corrida") { const q = Math.ceil((w.j[eu].nas - w.passo) / SEG); avisar(q > 0 ? `Você está fora. Próximo caixote em ${q}` : "Você está fora. Toque no mar para jogar um caixote!", 300, "", 0); } return; } relogio.classList.toggle("alerta", !!dura && falta <= 30 && dados.fase === "corrida"); if (dura && falta === 30 && !fimDito && dados.fase === "corrida") { fimDito = true; avisar("Últimos 30 segundos!", 2200, "nota", 5); }
    if (jogo) {
      const j = w.j[eu], lugar = 1 + w.j.slice(0, n).filter((o) => o.tam > j.tam).length; poe(tam, tim ? `🚢 ${j.tam}` : `🚢 ${j.tam} · ${lugar}º`); poe(lider, tim ? dados.times.map((t, i) => `${t.nome.replace("Time ", "")} ${tim[i]}`).join(" x ") : m === eu ? "👑 Você é o maior!" : m >= 0 ? `👑 ${gente[m].nome} ${w.j[m].tam}` : "");
      const q = custo(j), ch = `${j.ju}/${q}`; if (junta.dataset.v !== ch) { junta.dataset.v = ch; junta.replaceChildren(...Array.from({ length: q }, (_, i) => h("i", { class: i < j.ju ? "tem" : "" }, "📦"))); } vida.style.width = `${Math.max(0, (100 * j.vi) / BASE)}%`; vida.parentNode.classList.toggle("alerta", j.vi < BASE * 0.4); mostrarCartas(j, w);
    } else {
      poe(lider, tim ? dados.times.map((t, i) => `${t.nome} ${tim[i]}`).join("  x  ") : ""); const ch = w.j.slice(0, n).map((j) => j.tam + "." + j.v).join(); if (ch !== ladoEra) { ladoEra = ch; const o = gente.map((_, i) => i).sort((a, b) => w.j[b].tam - w.j[a].tam || (w.j[b].saiu || (ultima ? 1e7 : 0)) - (w.j[a].saiu || (ultima ? 1e7 : 0)) || a - b); lado.style.setProperty("--n", n); lado.replaceChildren(...o.map((i) => h("li", { cor: cores[i], class: w.j[i].v ? "" : "saiu" }, carinha(gente[i].boneco), h("span", {}, gente[i].nome), h("b", {}, w.j[i].saiu ? "fora" : String(w.j[i].tam))))); }
    }
  }
  function mostrarCartas(j, w) {
    const ch = j.v && dados.fase === "corrida" ? j.op.join() + "|" + j.pe.join() + "|" + j.cx : ""; if (ch !== cartasEra) { cartasEra = ch; cartas.hidden = !j.op.length || !ch; const q = j.pe[0]; if (!cartas.hidden) cartas.replaceChildren(...j.op.map((t, k) => { const [n, era] = nivelDepois(j, t, q), b = h("button", { type: "button", class: "suc-carta", "aria-label": `${PECAS[t].nome}, ${era ? "nível " + n : "peça nova"}: ${PECAS[t].faz}` }, h("i", { "aria-hidden": "true" }, PECAS[t].emoji), h("b", {}, PECAS[t].nome), h("em", {}, era ? `Nível ${n}` : n > 1 ? `Nova, nível ${n}` : "Nova"), h("small", {}, PECAS[t].faz), h("kbd", {}, String(k + 1))); b.style.setProperty("--n", COR_NIVEL[n]); b.addEventListener("pointerdown", (ev) => { ev.preventDefault(); ev.stopPropagation(); escolher(j.op.indexOf(t)); }); b.addEventListener("click", (ev) => { if (ev.detail === 0) escolher(k); }); return b; }), h("div", { class: "suc-falta" }, h("i")), ...(j.pe.length > 1 ? [h("span", { class: "suc-mais" }, `+${j.pe.length - 1}`)] : [])); }
    if (!cartas.hidden) { const b = cartas.querySelector(".suc-falta i"); if (b) b.style.width = `${Math.max(0, Math.min(100, ((j.oa - w.passo) * 100) / (10 * SEG)))}%`; }
  }
  /** O mar inteiro em pequeno: eu, o maior, os piratas, o acontecimento e os caixotes dourados. */
  function desenharMapa(w) {
    const x = mapa.getContext("2d"), k = 78 / (w.P.R + 1.6), p = (o, r, c) => { x.beginPath(); x.arc(84 + o.x * k, 84 + o.z * k, r, 0, 7); x.fillStyle = c; x.fill(); }; x.clearRect(0, 0, 168, 168); x.beginPath(); x.arc(84, 84, 80, 0, 7); x.fillStyle = "#0b3f66d0"; x.fill(); x.lineWidth = 4; x.strokeStyle = "#ffffffb0"; x.stroke();
    for (const [a, b, r] of w.P.pedras) p({ x: a, z: b }, r * k, "#8d86a0"); for (const c of w.x) if (c.em <= w.passo) p(c, c.q ? 5 : 3, c.q ? "#ffe45c" : "#e0a35e"); if (w.ac) p(w.ac, 11, w.ac.t === BALEIA ? "#8ec6ff" : w.ac.t === COMBOIO ? "#ffd23d" : "#c07bf0"); const m = maior(w, 3);
    w.j.forEach((j, i) => { if (!j.v || i === eu) return; if (i >= gente.length) return p(j, 6, j.t === PIRATA ? "#ff5a4f" : "#ffd23d"); p(j, i === m ? 8 : 5, cores[i]); if (i === m) { x.lineWidth = 3; x.strokeStyle = "#ffd23d"; x.stroke(); } }); const j = w.j[eu]; if (j.v) { x.save(); x.translate(84 + j.x * k, 84 + j.z * k); x.rotate(Math.atan2(j.fz, j.fx)); x.beginPath(); x.moveTo(14, 0); x.lineTo(-9, 9); x.lineTo(-9, -9); x.closePath(); x.fillStyle = "#fff"; x.fill(); x.lineWidth = 3; x.strokeStyle = "#12304f"; x.stroke(); x.restore(); }
  }

  // ---------- cada quadro ----------
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 75) return; const m = [...quadros].sort((a, b) => a - b)[37]; quadros = []; if (m > 23 && document.visibilityState === "visible" && cena?.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (!cena || document.hidden) return; const t0 = performance.now(); controles?.olharControle(); cliente.quadro(dt);
    const t = cliente.tempo, falta = Math.ceil((-t * PASSO) / 1000), c = falta > 0 ? (falta <= 3 ? String(falta) : "") : t < 24 ? "Já!" : ""; if (c !== contaEra) { contaEra = c; poe(conta, c); conta.hidden = !c; if (c) barulho(c === "Já!" ? "vai" : "conta"); }
    const longe = saiu() && cliente.certo.passo > saiu() + 30; if (longe) cena.palco = true; // um instante para ver o navio afundar, e a câmera sobe
    cena.quadro({ w: cliente.visto, pos: cliente.pos, frac: cliente.fracao, dt: dt / 1000, tempo: em / 1000, eu: longe ? -1 : eu }); if (em - painelEm > 90) { painelEm = em; painel(cliente.visto); } if (jogo && !saiu() && em - mapaEm > 180) { mapaEm = em; desenharMapa(cliente.visto); }
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } quadrosMs.push(performance.now() - t0); if (quadrosMs.length > 120) quadrosMs.shift(); if (dt < 240) nitidez(dt);
  }
  const chegou = ({ detail }) => cliente.chegou(detail); addEventListener("bp-vivo", chegou); requestAnimationFrame(quadro); if (jogo) avisar("Escolha a sua primeira peça!", Math.max(1500, dados.t0 - api.agora() + 2500), "nota", 2);
  // Para as provas medirem de fora (testes e ferramentas): nada aqui muda o jogo.
  raiz.prova = () => { const w = cliente.visto, j = w.j[eu]; return { saiu: saiu(), nas: w.j[eu]?.nas, extras: cliente.certo?.x.filter((c) => c.ate).length, raio: w.P.R, vivos: w.j.slice(0, gente.length).filter((q) => q.v).length, fase: dados.fase, r: dados.r, eu, passo: cliente.certo?.passo, visto: w.passo, agora: cliente.tempo, pos: jogo ? [cliente.pos[eu].x, cliente.pos[eu].z] : null, rumo: j && [j.fx, j.fz], tam: w.j.slice(0, gente.length).map((q) => q.tam), v: j?.v, op: j?.op, cx: j?.cx, cai: j?.cai, per: j?.per, arr: j?.arr, fac: j?.fac, corrige: cliente.corrige, diferentes: cliente.diferentes, nivel: cena?.nivel, chamadas: cena?.r.info.render.calls, triangulos: cena?.r.info.render.triangles, geos: cena?.r.info.memory.geometries, ms: quadrosMs.reduce((a, b) => a + b, 0) / (quadrosMs.length || 1), ac: w.ac?.t }; };
  raiz.mundo = () => cliente.visto;
  return {
    atualizar(d) { dados = d; cliente.t0 = d.t0; },
    desmontar() { vivo = false; removeEventListener("bp-vivo", chegou); tela.removeEventListener("webglcontextlost", perdeu); tela.removeEventListener("pointerdown", jogarCaixote); vigia.disconnect(); controles?.soltar(); cena?.soltar(); calar(); },
  };
}
