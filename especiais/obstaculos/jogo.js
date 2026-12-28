// A tela da corrida: junta o mundo (mundo.js), a cena (cena.js, gente.js), os controles e o que aparece por cima.
import { Vector3 } from "../../comum/tres/three.min.js";
import { boneco as carinha, corDe, h } from "../../comum/h.js";
import { Cena, CORES4, FIGURAS } from "./cena.js";
import { Controles, temToque } from "./controles.js";
import { Gente } from "./gente.js";
import { CHEGOU, corpoNovo, FORA, memoriaEm, mundoNovo, progresso, TIQUE } from "./motor.js";
import { Mundo } from "./mundo.js";
import { objetivoDe, PERCURSOS, TIPOS } from "./percursos.js";
import { montar as montarPista } from "./pista.js";
import { pistaDe } from "./regras.js";
import { TEMAS } from "./temas.js";
import { toca } from "./sons.js";
import { mini } from "./mini.js";

const SINAIS = ["👋", "😂", "😱", "💪", "👏", "❤️"], TROTES = [["🧼", "Sabão"], ["💨", "Vento"], ["🎈", "Balão"]], NOMECOR = ["VERMELHO", "AZUL", "AMARELO", "VERDE", "ROXO"];
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const giraPara = (a, b, k) => { let d = b - a; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return a + d * k; };
const cheios = (l) => l.filter((q) => q !== null && q !== undefined), poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };

export function abrir(raiz, d0, api) {
  let dados = d0, eu = dados.eu, vivo = true, aberto = null, M = null, gente = null, P = null, def = null, ultimo = 0, nivel = 0, quadros = [], yaw = 0, cam = null, painelEm = 0, alvo = eu, somS = 0, avisoAte = 0, sinalAte = {}, acena = {}, trote = 0, medo = 0; const joga = eu >= 0, corTimes = dados.times.map((t) => t.cor), acabou = () => dados.fase === "fim";
  const tela = h("canvas", { class: "obs-tela", "aria-label": "A pista" }), cena = new Cena(tela, { leve: false }); // se o WebGL não abrir, o erro sobe e quem chamou avisa
  const lugar = h("b", { class: "obs-lugar" }), relogio = h("b", { class: "obs-relogio" }), meta = h("span", { class: "obs-meta" }), linha = h("div", { class: "obs-linha", "aria-hidden": "true" }), aviso = h("div", { class: "obs-aviso", role: "status", hidden: true }), chama = h("div", { class: "obs-chama", hidden: true }), nomes = h("div", { class: "obs-nomes", "aria-hidden": "true" }), painel = h("div", { class: "obs-painel", hidden: true }), equipes = h("div", { class: "obs-equipes", hidden: true });
  const quem = h("b"), troca = (v) => { const l = assistiveis(); if (!l.length) return; alvo = l[(l.indexOf(alvo) + v + l.length) % l.length]; atualizaAssiste(); }, bts = TROTES.map(([e, n], i) => h("button", { type: "button", class: "obs-trote", onclick: () => { if (performance.now() < trote || !M()?.c[alvo]) return; if (M().c[alvo].st >= FORA) { avisar("Espere voltar para a pista!", 1200); return; } trote = performance.now() + 7200; api.enviar("trote", [i, alvo]); toca("pulo", 0.6); } }, h("span", {}, e), h("small", {}, n)));
  const assiste = h("div", { class: "obs-assiste", hidden: true }, h("div", { class: "obs-quem" }, h("button", { type: "button", "aria-label": "Anterior", onclick: () => troca(-1) }, "◀"), quem, h("button", { type: "button", "aria-label": "Próximo", onclick: () => troca(1) }, "▶")), h("div", { class: "obs-trotes" }, bts));
  const roda = h("div", { class: "obs-roda", hidden: true }, SINAIS.map((s, i) => h("button", { type: "button", onclick: () => { roda.hidden = true; api.enviar("sinal", i); } }, s))), btSinal = h("button", { type: "button", class: "obs-sinal", "aria-label": "Mandar um sinal", onclick: () => { roda.hidden = !roda.hidden; } }, "😀");
  const perg = h("div", { class: "obs-perg", role: "group", hidden: true }, h("b", {}, "Acabar este percurso agora?"), h("div", {}, h("button", { type: "button", class: "bt forte", onclick: () => { perg.hidden = true; api.enviar("seguir"); } }, "Sim, acabar"), h("button", { type: "button", class: "bt", onclick: () => { perg.hidden = true; } }, "Não"))), acaba = h("button", { type: "button", class: "obs-acaba", "aria-label": "Acabar este percurso", hidden: true, onclick: () => { perg.hidden = !perg.hidden; } }, "🏁");
  raiz.replaceChildren(tela, nomes, h("div", { class: "obs-topo" }, h("div", { class: "obs-placa" }, lugar, relogio), meta), linha, equipes, chama, aviso);
  const mundo = new Mundo(api, eu, dados.gente.length), ctl = joga ? new Controles(raiz, tela) : null; if (joga) raiz.append(btSinal, roda, assiste, acaba, perg); raiz.append(painel); ctl?.mostrar(false); gente = new Gente(cena, dados.gente);
  const lideres = joga ? null : h("ol", { class: "obs-lideres" }); if (lideres) raiz.append(lideres);
  let ultCmd = 0, ultPasso = -9; const correndo = () => dados.fase === "corre" || (dados.fase === "largada" && api.agora() >= dados.t0);
  const possoJogar = () => joga && M() && M().c[eu]?.st < CHEGOU && correndo(); M = () => mundo.visto;
  mundo.mandar = (p) => { if (!possoJogar() || !ctl.ligado) return ultCmd; const q = ctl.ler(yaw); if (q !== ultCmd && (q >> 6 !== ultCmd >> 6 || p - ultPasso >= 2)) { ultCmd = q; ultPasso = p; api.enviar("c", [p, q]); } return ultCmd; };

  // ---------- recados na tela ----------
  const avisar = (t, ms = 1600, classe = "") => { aviso.textContent = t; aviso.className = "obs-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const nome = (i) => dados.gente[i]?.nome ?? "", perto = (i) => { const p = mundo.pos[i]; return p && cam ? 1 / (1 + Math.hypot(p.x - cam.x, p.z - cam.z) / 7) : 0; };
  const corI = (i) => corDe(dados.gente[i].boneco);
  function aconteceu(e) {
    const [k, i] = e, p = mundo.pos[i], v = i === eu ? 1 : perto(i) * 0.7, meu = i === eu;
    if (k === "t") { toca("bate", v); if (p) gente.solta(p.x, p.y + 0.7, p.z, corI(i), 8, 4); if (meu) { vibra(60); medo = 1; } }
    else if (k === "p") toca("pulo", v * 0.55); else if (k === "d") toca("mergulho", v * 0.7); else if (k === "c") { toca("pousa", v); if (p) gente.solta(p.x, p.y + 0.1, p.z, "#ffffff", 4, 2, 0.09); }
    else if (k === "m") { toca("mola", v); if (meu) vibra(15); } else if (k === "l") { toca("canhao", v); if (p) gente.solta(p.x, p.y, p.z, "#ffffff", 12, 4, 0.16); if (meu) vibra([30, 20, 60]); } else if (k === "n") { toca("pino", v); (cena.bateu ??= {})[e[2]] = performance.now(); }
    else if (k === "k") { if (meu) { toca("cai"); vibra([40, 40, 80]); } else toca("cai", v * 0.4); } else if (k === "q") { toca("porta", v); if (p) gente.solta(p.x, p.y + 1, p.z, "#fff0d8", 7, 3); } else if (k === "f") { toca("trava", v); if (meu) { avisar("Essa não abre!", 900, "ruim"); vibra(40); } }
    else if (k === "x") { toca("trava", v); } else if (k === "o") toca("passo", v * 0.8); else if (k === "v") { if (meu) { toca("passo"); if (dados.facil[eu]) avisar("Se cair, você volta daqui", 1100); } }
    else if (k === "z") { if (meu) { api.som("certo"); vibra([30, 40, 30, 40, 90]); avisar(`🏁 Você chegou em ${e[2]}º!`, 3000, "bom"); if (p) for (let q = 0; q < 4; q++) gente.solta(p.x, p.y + 1.4, p.z, CORES4[q], 8, 5, 0.13); } else if (!joga) avisar(`🏁 ${nome(i)} chegou em ${e[2]}º!`, 1500); }
    else if (k === "y") { if (meu) { api.som("errado"); avisar("Você caiu! Agora dá para atrapalhar.", 2800, "ruim"); } else if (!joga || M()?.c.filter((c) => c.st < FORA).length < 6) avisar(`${nome(i)} caiu!`, 1100); }
    else if (k === "u") { toca("moeda", v); if (p) gente.solta(p.x, p.y + 1, p.z, "#ffd23d", 6, 3); if (meu) vibra(12); } else if (k === "G") { api.som("tambor"); const t = i; avisar(`${dados.times[t].nome}: ponto!`, 1500, "bom"); }
    else if (k === "r") { if (i === eu) { avisar("O rabo é seu! Fuja!", 1500, "bom"); vibra(40); toca("chama"); } else if (e[2] === eu) { avisar(`${nome(i)} pegou o rabo!`, 1500, "ruim"); vibra(60); toca("trava"); } }
    else if (k === "h") { toca("chama"); vibra(25); } else if (k === "R") { if (e.slice(1).includes(eu)) toca("pinga", 1); } else if (k === "s") { toca("agarra", v); if (e[2] === eu) vibra(20); } else if (k === "i" && meu) toca("pinga", 0.5);
    else if (k === "w") { sinalAte[i] = [SINAIS[e[2]], performance.now() + 2200]; acena[i] = performance.now() + 1500; toca("pinga", 0.8); }
  }

  // ---------- quem eu acompanho ----------
  const assistiveis = () => { const m = M(); if (!m) return []; const v = m.c.map((c, i) => i).filter((i) => i !== eu && m.c[i].st < CHEGOU); return v.sort((a, b) => !!dados.gente[b].id - !!dados.gente[a].id || a - b); };
  function atualizaAssiste() { const m = M(); if (!m) return; if (alvo === eu && joga && m.c[eu].st < CHEGOU) return; const l = assistiveis(); if (!l.includes(alvo) && l.length) alvo = l[0]; poe(quem, l.length ? nome(alvo) : "Ninguém na pista"); }
  let trocaTv = 0; function diretor(t) { const m = M(); if (!m || t < trocaTv) return; const l = assistiveis(); if (!l.length) return; const g = l.filter((i) => dados.gente[i].id), q = g.length ? g : l; trocaTv = t + 7000; alvo = q[(q.indexOf(alvo) + 1) % q.length]; }

  // ---------- a câmera ----------
  const FOCO = new Vector3(), OLHO = new Vector3(), VER = new Vector3(); let raioPodio = 0;
  function aFrente(c) { const R = P.rota, s = (R[c.ri]?.s ?? 0) + 8; let i = c.ri; while (i < R.length - 1 && R[i + 1].s < s) i++; const a = R[i], b = R[Math.min(R.length - 1, i + 1)], f = b.s > a.s ? Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s))) : 0; return [a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f]; }
  function camera(dt, t) {
    const pe = cena.h > cena.w, falta = (dados.t0 - api.agora()) / 1000, m = M(); let voo = false;
    if (acabou()) { const g = Math.sin(t / 2600) * 0.35, D = pe ? 11 : 9; OLHO.set(Math.sin(g) * D, 4.2, Math.cos(g) * D); VER.set(0, 1.1, 0); FOCO.set(0, 0, 0); cena.cam.position.copy(OLHO); cena.cam.lookAt(VER); return FOCO; }
    if (dados.fase === "largada" && falta > 3.2) { voo = true; const f = Math.max(0, Math.min(1, (falta - 3.2) / 6.6)); if (P.arena) { const g = f * 2.6, D = P.arena.r * 1.9 + 5; OLHO.set(Math.sin(g) * D, D * 0.7, Math.cos(g) * D); VER.set(0, 0, 0); } else { const R = P.rota, s = P.comprimento * f * 0.97; let i = 0; while (i < R.length - 2 && R[i + 1].s < s) i++; const a = R[i], b = R[i + 1], k = (s - a.s) / (b.s - a.s || 1), x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k, g = Math.atan2(b.x - a.x, -(b.z - a.z)); yaw = giraPara(yaw, g, Math.min(1, dt * 2.5)); OLHO.set(x - Math.sin(yaw) * 12, y + 9.5, z + Math.cos(yaw) * 12); VER.set(x, y, z); } }
    else {
      const i = alvo >= 0 ? alvo : 0, p = mundo.pos[i] ?? { x: 0, y: 0, z: 0 }, c = m?.c[i]; if (!cam || Math.hypot(cam.x - p.x, cam.z - p.z) > 14) { cam = { x: p.x, y: Math.max(p.y, solo - 2), z: p.z }; } const k = Math.min(1, dt * 11); cam.x += (p.x - cam.x) * k; cam.z += (p.z - cam.z) * k; if (c && c.ch < 3) solo = p.y; if (c?.st !== FORA) cam.y += (Math.max(p.y, solo - 2) - cam.y) * Math.min(1, dt * (c?.ch < 2 ? 6 : 2.4));
      if (ctl && performance.now() - (ctl.mexeu ?? 0) > 1800) ctl.giro *= Math.exp(-dt * 2.2); const g = ctl?.giro ?? 0;
      if (P.arena) { const A = P.arena, lado = A.gol && dados.tm?.[i] === 1 ? Math.PI : 0; yaw = lado + g; const D = joga ? Math.max(pe ? 12.5 : 11, P.mem ? A.r * (pe ? 2.3 : 1.6) : 0) : Math.min(24, A.r * 1.9 + 3), q = !joga ? 0.25 : P.mem ? 0.35 : 0.88; OLHO.set(cam.x * q - Math.sin(yaw) * D, cam.y + D * (pe ? 0.95 : 0.8), cam.z * q + Math.cos(yaw) * D); VER.set(cam.x * q, cam.y + 0.3, cam.z * q); }
      else { if (c) { const [x, z] = aFrente(c); if (Math.hypot(x - cam.x, z - cam.z) > 1) giroBase = giraPara(giroBase, Math.atan2(x - cam.x, -(z - cam.z)), Math.min(1, dt * 2.3)); } yaw = giroBase + g; const D = joga ? (pe ? 9 : 7.6) : 11, H = joga ? (pe ? 6.6 : 4.9) : 7; OLHO.set(cam.x - Math.sin(yaw) * D, cam.y + H, cam.z + Math.cos(yaw) * D); VER.set(cam.x + Math.sin(yaw) * 2.4, cam.y + 0.9, cam.z - Math.cos(yaw) * 2.4); }
    }
    if (medo > 0) { medo -= dt * 3; OLHO.x += Math.sin(t * 0.09) * medo * 0.16; OLHO.y += Math.cos(t * 0.11) * medo * 0.12; } const k = voo || !camAntes ? 1 : Math.min(1, dt * 9); cena.cam.position.lerp(OLHO, voo ? Math.min(1, dt * 6) : k); if (!camAntes) cena.cam.position.copy(OLHO); camAntes = true; cena.cam.lookAt(VER); return FOCO.set(VER.x, VER.y, VER.z);
  }
  let giroBase = 0, camAntes = false, solo = 0;

  // ---------- por cima da pista ----------
  function classifica() { const m = M(), x = mundo.certo?.x ?? {}; if (!m) return []; const l = [...(dados.correm ?? dados.vivos)]; if (def.regra === "chegar") { const ch = x.chegou ?? [], v = (i) => { const q = ch.indexOf(i); return q >= 0 ? 1e6 - q : progresso(P, m.c[i]); }; return l.sort((a, b) => v(b) - v(a)); } if (def.regra === "ficar") { const f = x.fora ?? [], v = (i) => { const q = f.indexOf(i); return q < 0 ? 1e6 : q; }; return l.sort((a, b) => v(b) - v(a) || a - b); } return l.sort((a, b) => (x.pts?.[b] ?? 0) - (x.pts?.[a] ?? 0) || a - b); }
  function topo(t) {
    const m = M(), x = mundo.certo?.x ?? {}, passo = Math.max(0, m?.p ?? 0), falta = Math.ceil((dados.t0 - api.agora()) / 1000); if (!def || !P) return; if (!aviso.hidden && t > avisoAte) aviso.hidden = true;
    const s = dados.dura ? Math.max(0, Math.ceil((dados.dura - passo) / 30)) : null, corre = dados.fase === "corre" || falta <= 0; poe(relogio, !corre ? "" : s === null ? "" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`); relogio.classList.toggle("acabando", corre && s !== null && s <= 10); if (corre && s !== null && s <= 5 && s > 0 && s !== somS && dados.fase === "corre") { api.som("tique"); somS = s; }
    if (dados.fase === "largada" && falta > 0 && falta <= 3) { if (somS !== 100 + falta) { somS = 100 + falta; toca("conta"); } avisar(String(falta), 400, "conta"); } else if (dados.fase !== "placar" && falta <= 0 && falta > -1 && somS !== 100) { somS = 100; toca("vai"); avisar("Já!", 700, "conta"); }
    const ord = classifica(), eq = x.gols, meu = joga ? ord.indexOf(eu) : -1; if (dados.fase === "largada" && falta > 0) poe(lugar, ""); else if (def.regra === "chegar") poe(lugar, meu >= 0 ? `${meu + 1}º` : "👀"); else if (def.regra === "ficar") poe(lugar, `🧍 ${m ? (dados.correm ?? []).filter((i) => m.c[i].st < CHEGOU).length : 0}`); else poe(lugar, meu >= 0 ? `⭐ ${x.pts?.[eu] ?? 0}` : "👀");
    const passa = dados.cota && def.tipo !== "final" ? (def.regra === "chegar" ? `Passam ${dados.cota}. Chegaram ${x.chegou?.length ?? 0}` : def.regra === "ficar" ? `Até sobrarem ${dados.cota}` : `Passam os ${dados.cota} melhores`) : ""; poe(meta, dados.fase === "largada" ? "" : passo < 200 || !passa ? objetivoDe(def) : passa);
    equipes.hidden = !eq || !corre; if (eq) { if (equipes.childElementCount !== 2) equipes.replaceChildren(...dados.times.map((q) => h("b", { cor: q.cor }))); eq.forEach((v, i) => { poe(equipes.children[i], String(v) + (def.regra === "empurra" ? "%" : "")); equipes.children[i].classList.toggle("minha", dados.tm?.[eu] === i); }); }
    if (!P.arena && m) { const l = ord.filter((i) => m.c[i].st <= CHEGOU).slice(0, 24); linha.hidden = false; for (const i of dados.correm ?? []) { let e = bolinhas.get(i); if (!e) { e = h("i", { cor: corI(i), class: i === eu ? "eu" : dados.gente[i].id ? "gente" : "" }); bolinhas.set(i, e); linha.append(e); } const c = m.c[i], q = c.st === CHEGOU ? 1 : Math.min(1, progresso(P, c) / P.meta); e.style.left = `${(q * 100).toFixed(1)}%`; e.hidden = !l.includes(i); } } else linha.hidden = true;
    const espia = joga && m && m.c[eu]?.st >= CHEGOU && corre && dados.fase === "corre"; if (espia !== !assiste.hidden) { assiste.hidden = !espia; ctl?.mostrar(!espia && corre); if (espia) { alvo = -1; atualizaAssiste(); } } if (espia) { atualizaAssiste(); const f = Math.max(0, trote - t); for (const b of bts) { b.disabled = f > 0; b.style.setProperty("--falta", (f / 7200).toFixed(2)); } }
    if (joga && ctl) { const v = corre && !espia && dados.fase === "corre"; if (v !== ctl.ligado) ctl.mostrar(v); if (v && !ctl.andou && passo > 60 && aviso.hidden) avisar(temToque() ? "Arraste o dedo aqui embaixo para correr" : "Setas correm, espaço pula, E mergulha, Q agarra", 900); acaba.hidden = !(dados.chefe && dados.fase === "corre"); btSinal.hidden = dados.fase !== "corre"; if (btSinal.hidden) roda.hidden = true; }
    if (lideres) { const c = ord.slice(0, 8).map((i) => i + ":" + (x.pts?.[i] ?? "")).join(); if (c !== lideres.dataset.c) { lideres.dataset.c = c; lideres.replaceChildren(...ord.slice(0, 8).map((i, q) => h("li", { cor: dados.tm ? corTimes[dados.tm[i]] : corI(i), class: m?.c[i].st === 6 ? "saiu" : "" }, h("i", {}, String(q + 1)), carinha(dados.gente[i].boneco), h("span", {}, nome(i)), ["chegar", "ficar"].includes(def.regra) ? null : h("b", {}, String(x.pts?.[i] ?? 0))))); } }
    chamado(m);
  }
  const bolinhas = new Map(); let chamaEra = "";
  /** A cor, a figura ou a conta que está valendo. */
  function chamado(m) {
    const mem = P.mem; if (!mem || !m || !correndo()) { chama.hidden = true; return; } const e = memoriaEm(mem, mundo.relogio ?? m.p), c = m.cham[e.k]; let t = "", cls = "", q = null; const seg = Math.max(0, Math.ceil((e.dura - e.x) / 30));
    if (e.fase === 0) t = mem.tipo === "cores" || mem.tipo === "figuras" ? (mem.esconde ? `Guarde onde está cada ${mem.tipo === "cores" ? "cor" : "figura"}! ${seg}` : "Prepare-se!") : "Prepare-se!"; else if (e.fase === 1 && c !== undefined) { cls = "agora"; if (mem.tipo === "cores") { t = (mem.nao ? "FUJA DO " : "") + NOMECOR[c]; q = CORES4[c]; } else if (mem.tipo === "figuras") t = FIGURAS[c]; else if (mem.tipo === "soma") { const r = c + 5, a = 1 + ((e.k * 3 + c) % (r - 1)); t = `${a} + ${r - a} = ?`; } else t = FIGURAS[(e.k * 2) % 2 ? 0 : 0].repeat(c + 3); } else if (e.fase === 2 && c !== undefined) t = "Segura firme!"; const chave = t + cls + q; if (chave === chamaEra) return; chamaEra = chave; chama.hidden = !t; chama.className = "obs-chama " + cls + (mem.tipo === "conta" && cls ? " bichos" : ""); chama.textContent = t; chama.style.setProperty("--cor", q ?? "#2b3560"); chama.classList.toggle("cor", !!q);
  }
  const placas = Array.from({ length: 10 }, () => { const e = h("span", { hidden: true }); nomes.append(e); return e; }), N = new Vector3();
  function letreiros() {
    const m = M(), l = []; if (m && !acabou()) for (const [i, c] of m.c.entries()) { if (i === eu || c.st > CHEGOU) continue; const s = sinalAte[i] && sinalAte[i][1] > performance.now() ? sinalAte[i][0] : ""; if (!dados.gente[i].id && !s && i !== alvo) continue; const p = mundo.pos[i], d = Math.hypot(p.x - cena.cam.position.x, p.z - cena.cam.position.z); if (d < 42) l.push([d - (s ? 50 : 0), i, s]); } if (m && joga && sinalAte[eu]?.[1] > performance.now()) l.push([-99, eu, sinalAte[eu][0]]); l.sort((a, b) => a[0] - b[0]);
    for (const [k, e] of placas.entries()) { const q = l[k]; if (!q) { e.hidden = true; continue; } const p = mundo.pos[q[1]]; N.set(p.x, p.y + 1.75, p.z).project(cena.cam); if (N.z > 1 || Math.abs(N.x) > 1.1 || Math.abs(N.y) > 1.1) { e.hidden = true; continue; } e.hidden = false; e.classList.toggle("fala", !!q[2]); poe(e, q[2] || nome(q[1])); e.style.transform = `translate(${(((N.x + 1) / 2) * cena.cw).toFixed(1)}px, ${(((1 - N.y) / 2) * cena.ch).toFixed(1)}px) translate(-50%, -100%)`; }
  }

  // ---------- os quadros de escolha, largada e placar ----------
  const facilBt = () => (joga && !dados.salaFacil ? h("button", { type: "button", class: "obs-facil", "aria-pressed": String(!!dados.facil[eu]), onclick: () => api.enviar("facil", !dados.facil[eu]) }, dados.facil[eu] ? "🐢 Fácil ligado" : "🏃 Ligar o Fácil") : null);
  const prontoBt = (txt) => (joga ? h("button", { type: "button", class: "bt forte obs-pronto", disabled: dados.prontos.includes(api.eu), onclick: () => { api.enviar("pronto"); toca("passo"); } }, dados.prontos.includes(api.eu) ? "Esperando os outros..." : txt) : null);
  const seguirBt = (txt) => (joga && dados.chefe && dados.gente.filter((g) => g.id).length > 1 ? h("button", { type: "button", class: "obs-seguir", onclick: () => api.enviar("seguir") }, txt) : null), estrelas = (d) => "●".repeat(d.dif) + "○".repeat(3 - d.dif);
  const cartao = (id, onclick, extra = null, classe = "") => { const d = PERCURSOS[id - 1]; return h("button", { type: "button", class: "obs-cartao " + classe, onclick, disabled: !onclick }, mini(id), h("span", { class: "obs-tipo" }, `${TIPOS[d.tipo][1]} ${TIPOS[d.tipo][0]}`), h("b", {}, d.nome), h("small", {}, `${TEMAS[d.tema].nome} · ${["", "Tranquilo", "Médio", "Difícil"][d.dif]}`), extra); };
  let filtro = null, chavePainel = "", rolagem = 0;
  function pintarPainel() {
    const f = dados.fase, chave = JSON.stringify([f, dados.rodada, dados.votos, dados.prontos, joga && dados.facil[eu], dados.chefe, filtro, dados.vivos.length]); if (chave === chavePainel) return; const eraLista = painel.querySelector(".obs-cem"); if (eraLista) rolagem = eraLista.scrollTop; chavePainel = chave; const troca = painel.dataset.fase !== f + dados.rodada; painel.dataset.fase = f + dados.rodada; painel.className = "obs-painel p-" + f + (troca ? " entra" : ""); painel.hidden = !["escolha", "largada", "placar"].includes(f); if (painel.hidden) return;
    const conta = h("div", { class: "obs-rodada" }, dados.rodada === dados.rodadas - 1 ? "👑 A grande final" : `Percurso ${dados.rodada + 1} de ${dados.rodadas}`);
    if (f === "escolha") {
      if (!dados.lista) { const meu = dados.votos[api.eu]; painel.replaceChildren(conta, h("h2", {}, "Qual vamos correr?"), h("div", { class: "obs-tres" }, dados.opcoes.map((id) => { const n = Object.values(dados.votos).filter((v) => v === id).length; return cartao(id, joga ? () => { api.enviar("vota", id); toca("passo"); } : null, n ? h("em", {}, "🗳️ " + n) : null, meu === id ? "meu" : ""); })), h("div", { class: "obs-pe" }, seguirBt("Fechar a votação"))); return; }
      if (!dados.chefe) { painel.replaceChildren(conta, h("h2", {}, "O anfitrião está escolhendo o percurso"), h("div", { class: "obs-pe" }, facilBt())); return; }
      const F = filtro ?? dados.tipo ?? "todos", l = PERCURSOS.filter((d) => F === "todos" || d.tipo === F); painel.replaceChildren(conta, h("h2", {}, "Escolha o percurso"), h("div", { class: "obs-filtros" }, ["todos", ...Object.keys(TIPOS)].map((k) => h("button", { type: "button", "aria-pressed": String(k === F), onclick: () => { filtro = k; rolagem = 0; pintarPainel(); } }, k === "todos" ? "Todos" : `${TIPOS[k][1]} ${TIPOS[k][0]}`))), h("div", { class: "obs-cem" }, l.map((d) => cartao(d.id, () => { api.enviar("escolhe", d.id); toca("passo"); }, dados.usados.includes(d.id) ? h("em", {}, "✔ Já foi") : null))), h("div", { class: "obs-pe" }, seguirBt("🎲 Sortear") ?? h("button", { type: "button", class: "obs-seguir", onclick: () => api.enviar("seguir") }, "🎲 Sortear"))); painel.querySelector(".obs-cem").scrollTop = rolagem; return;
    }
    if (f === "largada") { painel.replaceChildren(...cheios([conta, h("h2", {}, def.nome), h("p", { class: "obs-obj" }, `${TIPOS[def.tipo][1]} ${objetivoDe(def)}`), h("p", { class: "obs-info" }, `${TEMAS[def.tema].nome}  ${estrelas(def)}${dados.cota && def.tipo !== "final" ? `  ·  Passam ${dados.cota} de ${dados.correm.length}` : ""}`), dados.tm && joga && dados.tm[eu] !== undefined ? h("p", { class: "obs-time", cor: corTimes[dados.tm[eu]] }, `Você é do ${dados.times[dados.tm[eu]].nome}`) : null, h("div", { class: "obs-pe" }, dados.vivos.includes(eu) ? facilBt() : null, prontoBt("Pronto!"), seguirBt("Já!"))])); return; }
    const u = dados.ult, passei = u.passou.includes(eu), corri = u.ordem.includes(eu), eli = dados.modo === "elimina", ult = dados.rodada === dados.rodadas - 1, titulo = !joga ? "Como ficou" : !corri ? "Como ficou" : eli ? (ult ? (passei ? "A coroa é sua!" : `Você ficou em ${u.ordem.indexOf(eu) + 1}º`) : passei ? (u.raspando === eu ? "Ufa, passou raspando!" : "Você passou!") : "Você saiu, mas pode atrapalhar!") : `${u.ordem.indexOf(eu) + 1}º lugar, +${u.ganhou[eu]}`;
    painel.replaceChildren(...cheios([conta, h("h2", { class: corri && eli ? (passei ? "bom" : "ruim") : "" }, titulo), u.equipe ? h("div", { class: "obs-placar2" }, dados.times.map((t, i) => h("b", { cor: t.cor }, `${t.nome}: ${u.equipe[i]}`))) : null, h("ol", { class: "obs-ordem" + (u.ordem.length > 12 ? " muitos" : "") }, u.ordem.map((i, q) => h("li", { class: (i === eu ? "eu " : "") + (eli && !u.passou.includes(i) ? "saiu" : ""), cor: dados.lados ? corTimes[dados.lados[i]] : corI(i) }, h("i", {}, String(q + 1)), carinha(dados.gente[i].boneco), h("span", {}, nome(i)), h("b", {}, eli ? (u.passou.includes(i) ? "✔" : "saiu") : `+${u.ganhou[i]}`)))), h("div", { class: "obs-pe" }, facilBt(), prontoBt(ult ? "Ver o pódio" : "Pronto!"), seguirBt("Seguir"))]));
  }

  // ---------- entrar num percurso ----------
  function entrar() {
    def = PERCURSOS[dados.id - 1]; mundo.certo = mundo.visto = null; mundo.t0 = dados.t0; mundo.times = dados.tm; mundo.relogio = null; mundo.escorrega = 0; mundo.feito = 0; mundo.hist.fill(0); mundo.eventos = []; ultCmd = 0; ultPasso = -9; cam = null; solo = 0; camAntes = false; giroBase = 0; alvo = eu; trote = 0; somS = 0; chamaEra = ""; bolinhas.clear(); linha.replaceChildren(); cena.bateu = {}; sinalAte = {}; trocaTv = 0;
    if (ctl) ctl.giro = 0; if (dados.foto) mundo.chegou(dados.foto, dados.id, dados.rodada); else mundo.pedir(); P = pistaDe(dados.id); vestir();
  }
  function vestir() { cena.abrir(P, def.tema, corTimes); gente.entrar(eu, dados.tm, corTimes); if (joga && !(dados.correm ?? []).includes(eu)) alvo = -1; }
  /** O pódio do fim. */
  function podio() { def = { id: 999, nome: "Pódio", tema: "circo", tipo: "final", regra: "podio", arena: { piso: ["monte", { n: 3, r: 4.6, alt: 0.62 }], mais: [] } }; P = montarPista(def); cena.abrir(P, "circo", corTimes); gente.entrar(-1, dados.lados, corTimes); const m = mundoNovo(P), L = [[0, 1.24, 0], [-3.1, 0.62, 0.5], [3.1, 0.62, 0.5]]; m.c = dados.gente.map(() => ({ ...corpoNovo(0, -50, 0, 0), st: 6 })); dados.fim.ordem.slice(0, 11).forEach((i, q) => { const l = L[q] ?? [((q - 3) % 4) * 1.5 - 2.2 + (q > 6 ? 0.7 : 0), 0, 3 + (q > 6 ? 1 : 0)]; Object.assign(m.c[i], corpoNovo(...l, Math.PI)); mundo.pos[i] = { x: l[0], y: l[1], z: l[2] }; }); mundo.visto = m; mundo.certo = null; }

  function quadro(t) {
    if (!vivo) return; requestAnimationFrame(quadro); const ms = Math.min(250, t - ultimo), dt = ms / 1000; ultimo = t; if (document.hidden) return; if (!P) { if (dados.id && mundo.visto && !acabou()) { P = mundo.visto.pista; vestir(); } else { if (dados.id && !acabou()) mundo.pedir(); return; } }
    if (!acabou()) { mundo.quadro(ms, correndo() && dados.fase !== "placar" && dados.fase !== "escolha"); for (const e of mundo.eventos.splice(0)) aconteceu(e); if (!joga) diretor(t); }
    const m = M(); if (!m) return; const tp = acabou() ? t / TIQUE : Math.max(0, dados.fase === "corre" || dados.fase === "largada" ? mundo.relogio ?? 0 : m.p); const f = camera(dt, t); if (gente.molhou) { const [x, z] = gente.molhou; gente.molhou = null; toca("agua", cam ? 1 / (1 + Math.hypot(x - cam.x, z - cam.z) / 6) : 0.4); } cena.pecas(acabou() ? 0 : tp, m, dt); gente.mostra(m, mundo.pos, acabou() ? tp : tp, dt, { alvo: !assiste.hidden && joga ? alvo : -1, acena, podio: acabou() }); if (acabou() && Math.random() < dt * 5) gente.solta((Math.random() - 0.5) * 6, 5, (Math.random() - 0.5) * 4, CORES4[(Math.random() * 5) | 0], 6, 2, 0.12);
    cena.quadro(f, dt); letreiros(); if (t - painelEm > 180 && !acabou()) { painelEm = t; topo(t); } nitidez(ms);
  }
  // Aparelho que não dá conta: menos pontos, depois sem sombra, depois sem enfeites.
  const PONTOS = [2, 1.5, 1.2, 0.95, 0.72], medir = () => { const r = raiz.getBoundingClientRect(); if (r.width < 2) return; cena.cw = r.width; cena.ch = r.height; cena.tamanho(r.width, r.height, Math.min(devicePixelRatio || 1, PONTOS[nivel])); };
  function baixar(n) { nivel = n; medir(); if (n >= 2) cena.sol.castShadow = false; for (const e of cena.enf ?? []) e.visible = n < 4; if (cena.poeira) cena.poeira.visible = n < 3; raiz.dataset.nivel = n; }
  function nitidez(ms) { if (document.visibilityState !== "visible") return; quadros.push(ms); if (quadros.length < 50) return; const q = quadros.sort((a, b) => a - b)[25]; quadros = []; if (q > 24 && nivel < PONTOS.length - 1 && !raiz.dataset.fixo) baixar(nivel + (q > 48 && nivel < 3 ? 2 : 1)); }
  const vigia = new ResizeObserver(medir); vigia.observe(raiz);
  const recado = ({ detail: v }) => { if (!acabou() && dados.id) mundo.chegou(v, dados.id, dados.rodada); }; addEventListener("bp-vivo", recado);
  const chaveDe = (d) => (d.id ? `${d.rodada}:${d.id}` : null);
  function atualizar(d) {
    const era = dados.fase; dados = d; if (joga) raiz.classList.toggle("acabou", acabou()); if (acabou()) { if (aberto !== "fim") { aberto = "fim"; ctl?.mostrar(false); painel.hidden = true; for (const e of [chama, aviso, equipes, linha, assiste, btSinal, roda, acaba, perg]) e.hidden = true; podio(); medir(); } return; }
    const k = chaveDe(d); if (k && k !== aberto) { aberto = k; entrar(); } if (d.t0) mundo.t0 = d.t0; if (era !== d.fase && d.fase === "placar") { ctl?.mostrar(false); chama.hidden = true; assiste.hidden = true; const c = d.ult.passou.includes(eu); api.som(!joga || c ? "certo" : "tambor"); } pintarPainel(); topo(performance.now());
  }
  medir(); if (matchMedia("(pointer: coarse)").matches && (navigator.hardwareConcurrency ?? 8) <= 4) baixar(1); atualizar(dados); requestAnimationFrame(quadro);
  raiz.prova = () => { const m = M(), c = m?.c[eu]; return { fase: dados.fase, id: dados.id, passo: mundo.certo?.p, visto: m?.p, eu, pior: mundo.pior, c: c && { x: c.x, y: c.y, z: c.z, st: c.st, ch: c.ch, ri: c.ri, cp: c.cp, vx: c.vx, vz: c.vz }, prog: c && P && !P.arena ? progresso(P, c) : 0, meta: P?.meta, info: { ...cena.r.info.render }, mem: { ...cena.r.info.memory }, nivel, yaw, atraso: mundo.atraso, corpos: m?.c.map((q) => [q.x, q.y, q.z, q.st]) }; }; raiz.dentro = { mundo, cena, ctl, baixar, get M() { return M(); }, get P() { return P; } };
  return { atualizar, desmontar() { vivo = false; removeEventListener("bp-vivo", recado); vigia.disconnect(); ctl?.desmontar(); cena.fechar(); } };
}
