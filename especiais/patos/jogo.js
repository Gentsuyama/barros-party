// O aparelho é o jogo inteiro (tela cheia, seguindo a própria pata); a TV, se houver, só assiste ao lago todo.
import { boneco as carinha, corDe, h } from "../../comum/h.js?v=f77ef1637f";
import { Cena, F } from "./cena.js?v=f77ef1637f";
import { Cliente } from "./cliente.js?v=f77ef1637f";
import { PASSO, SEG } from "./conta.js?v=f77ef1637f";
import { Controles } from "./controles.js?v=f77ef1637f";
import { CLIMAS, LAGOS } from "./lagos.js?v=f77ef1637f";
import { BONUS, casa, GAIVOTA, SOLTO } from "./motor.js?v=f77ef1637f";
import { barulho, calar, chover } from "./som.js?v=f77ef1637f";

const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } }, GAVETA = "bp-patos-facil";
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo
const patinhos = (n) => `${n} ${n === 1 ? "patinho" : "patinhos"}`, BR = { r: 0.85, g: 0.96, b: 1 }, OURO = { r: 1, g: 0.75, b: 0.1 };

export function abrir(raiz, dados, api) {
  const eu = dados.eu, jogo = eu >= 0, { gente, cfg } = dados, junto = cfg.modo === 1, cores = gente.map((g) => corDe(g.boneco)), L = LAGOS[cfg.lago], nome = (i) => gente[i].nome;
  const tela = h("canvas", { class: "pat-tela", "aria-label": jogo ? "O lago. Arraste o dedo para nadar e toque para fazer Quá." : "O lago inteiro" }), nNinho = h("b"), nFila = h("b"), nTempo = h("b"), pNinho = h("span", { class: "pat-p pat-meu" }, h("i", {}, "🥚"), nNinho), pFila = h("span", { class: "pat-p" }, h("i", {}, "🐥"), nFila), pTempo = h("span", { class: "pat-p" }, h("i", {}, "⏱️"), nTempo), alto = h("div", { class: "pat-alto" }, pNinho, jogo && pFila, pTempo);
  const barra = h("i"), meta = h("div", { class: "pat-meta", hidden: !cfg.meta || !junto }, barra), lista = h("ol", { class: "pat-lista", hidden: junto && jogo }), aviso = h("div", { class: "pat-aviso", role: "status", hidden: true }), conta = h("div", { class: "pat-conta", hidden: true }), seta = h("div", { class: "pat-seta", hidden: true, "aria-hidden": "true" }, h("i"), h("span", {}, "🥚")), problema = h("div", { class: "pat-aviso-grande", role: "alert", hidden: true }), festa = h("section", { class: "pat-festa", hidden: true });
  const abreMenu = h("button", { type: "button", class: "pat-mais", "aria-label": "Opções", onclick: () => { pintarMenu(); menu.hidden = !menu.hidden; } }, "⚙️"), menu = h("div", { class: "pat-menu", role: "group", hidden: true });
  raiz.style.setProperty("--cor", jogo ? cores[eu] : "#ffd23d"); raiz.append(tela, alto, meta, lista, seta, aviso, conta, festa, ...(jogo ? [abreMenu, menu] : []), problema);
  let vivo = true, cena = null, controles = null, ultimo = 0, quadros = [], quadrosMs = [], avisoAte = 0, contaEra = null, paineis = 0, listaEra = "", juntei = 0, levei = 0, dica = 0, chiou = 0, facil = false, comecou = 0;

  // ---------- o que acontece vira som, bolinha e aviso ----------
  const avisar = (texto, ms = 1700, classe = "") => { if (avisoAte > performance.now() && aviso.classList.contains("bom") && classe === "") return; aviso.textContent = texto; aviso.className = "pat-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const perto = (x, z) => { if (!jogo) return 0.45; const p = cliente.pos[eu]; return Math.max(0, 1 - Math.hypot(p.x - x, p.z - z) / 12) * 0.6; }, ja = new Map(), repetido = (k) => { const t = performance.now(); if (t - (ja.get(k) ?? -1e9) < 700) return true; ja.set(k, t); if (ja.size > 200) ja.clear(); return false; };
  const meus = new Set(["junta", "qua", "ninho"]); // estes eu vejo na hora; o resto só quando a sala confirma
  function mostra(e, w) {
    const meu = e.i === eu && jogo, v = meu ? 1 : e.x !== undefined ? perto(e.x, e.z) : perto(w.m[e.i].x, w.m[e.i].z), g = cena?.g[e.i];
    if (e.t === "junta") { barulho("junta", v, e.n); if (cena && !cena.longe?.(e.x, e.z)) { cena.espirra(e.x, e.z, BR, 5, 1.8); if (meu || !jogo) cena.solta(F.coracao, e.x, 0.9, e.z, 0.42, 0.7); } if (meu) { juntei++; vibra(12); if (juntei === 1) avisar("Piu! Ele entrou na sua fila.", 1500, "bom"); if (w.p[e.k]?.o) avisar("Patinho dourado! Ele vale 3.", 2000, "bom"); } }
    else if (e.t === "ninho") { barulho("ninho", v, e.n); cena?.salta(junto ? 0 : e.i, e.x, e.z, e.vale > 1); if (meu) { levei++; if (e.n >= 5 && e.n % 5 === 0) avisar(`${e.n} de uma vez!`, 1300, "bom"); } }
    else if (e.t === "qua") { barulho("qua", meu ? 1 : v * 0.6); if (g) g.qua = performance.now() / 1000; const o = w.m[e.i]; cena?.solta(F.nota, o.x + 0.6, 1.5, o.z, 0.6, 0.8); if (cena) cena.aneis.push({ x: o.x, z: o.z, t: 0 }); if (meu) vibra(15); }
  }
  const aoVisto = (e, w) => { if (jogo && e.i === eu && meus.has(e.t) && !repetido(e.t + (e.k ?? "") + (e.t === "ninho" ? e.n : ""))) mostra(e, w); };
  function aoCerto(e, w) {
    if (meus.has(e.t)) { if (!(jogo && e.i === eu)) mostra(e, w); return; } const meu = e.i === eu && jogo, v = meu ? 1 : e.x !== undefined ? perto(e.x, e.z) : 0.4;
    if (e.t === "cresce") { if (junto || meu) { barulho("cresce"); avisar(`${junto ? "O ninho" : "Seu ninho"} cresceu! ${BONUS[e.v - 1]}`, 2800, "bom"); vibra([20, 40, 20]); } const [x, z] = casa(w, e.i); cena?.espirra(x, z, OURO, 24, 4.5, 1.6, 0.6); }
    else if (e.t === "susto") { barulho("susto", meu ? 1 : v); cena?.espirra(e.x, e.z, BR, 14, 3.6, 1.3); if (meu) { vibra([50, 40, 50]); avisar(`${e.n === 1 ? "Um patinho se assustou" : `${patinhos(e.n)} se assustaram`}. Junte de novo!`, 2200, "ruim"); } else if (!jogo && e.n > 2) avisar(`Susto! ${patinhos(e.n)} de ${nome(e.i)} se soltaram.`, 1800); }
    else if (e.t === "olho") { barulho("olho", meu ? 1 : v); if (meu) avisar("O jacaré abriu o olho! Saia de perto.", 1600, "ruim"); } else if (e.t === "bocejo") barulho("bocejo", meu ? 1 : v);
    else if (e.t === "sombra") { barulho("sombra", meu ? 1 : v); if (meu) { avisar("Gaivota! Faça Quá para espantar.", 1900, "ruim"); controles?.bQua.classList.add("chama"); setTimeout(() => controles?.bQua.classList.remove("chama"), 2200); } }
    else if (e.t === "desceu") { barulho("desceu", v + 0.1); cena?.espirra(e.x, e.z, BR, 14, 3.4, 1.2); for (const [k, q] of w.h.entries()) if (q.t === GAIVOTA && cena) cena.gh[k].foi = performance.now() / 1000; } else if (e.t === "espantou") { barulho("espantou", meu ? 1 : v); if (meu) avisar("A gaivota foi embora!", 1500, "bom"); }
    else if (e.t === "rodou") { barulho("rodou", meu ? 1 : v); cena?.espirra(e.x, e.z, BR, 12, 3.5, 1.2); if (meu) vibra(60); } else if (e.t === "gira") barulho("gira", v); else if (e.t === "onda") { barulho("onda", jogo ? 0.6 : 0.4); if (jogo) avisar("Lá vem onda do chafariz!", 1200); } else if (e.t === "nasceu") { barulho("nasceu", v * 0.8); if (cena && !cena.longe?.(e.x, e.z)) cena.espirra(e.x, e.z, { r: 1, g: 0.95, b: 0.8 }, 6, 2); }
  }
  const cliente = new Cliente({ cfg, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto });

  // ---------- 3D ----------
  function erro(titulo, texto, botao) { problema.replaceChildren(h("b", {}, titulo), h("span", {}, texto), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, botao)); problema.hidden = false; }
  try { cena = new Cena(tela, { palco: !jogo, nivel: nivelBom, w: cliente.visto, eu, cores, nomes: gente.map((g, i) => (g.id && i !== eu ? g.nome : null)) }); } catch (e) { console.warn("patos: sem 3D", String(e?.message ?? e)); erro("Este aparelho não abriu o 3D", "Feche outras abas ou jogos e tente de novo. Se não der, entre na sala por outro navegador.", "Tentar de novo"); }
  const perdeu = (ev) => { ev.preventDefault(); if (vivo) erro("O desenho parou", "O aparelho precisou da memória. O jogo continua na sala.", "Voltar ao jogo"); }; tela.addEventListener("webglcontextlost", perdeu);
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena?.medir(r.width, r.height); }); vigia.observe(tela);
  if (jogo) controles = new Controles(raiz, tela, (c) => { if (dados.fase === "corrida" || (dados.fase === "contagem" && cliente.passoAgora() > -6)) cliente.apertar(c); });

  // ---------- opções ----------
  function pintarMenu() {
    const b = (t, f, forte) => h("button", { type: "button", class: "bt" + (forte ? " forte" : ""), onclick: () => { menu.hidden = true; f?.(); } }, t);
    menu.replaceChildren(h("b", {}, `${L.emoji} ${L.nome}`), h("span", {}, `${CLIMAS[cfg.clima].emoji} ${CLIMAS[cfg.clima].nota}`), b(facil ? "🐢 Fácil para mim: ligado" : "🐢 Fácil para mim: desligado", () => porFacil(!facil)), h("small", {}, "No Fácil os patinhos chegam mais perto, o susto é menor e a pata nada sozinha se o dedo parar."), dados.chefe && dados.fase === "corrida" && b("🏁 Acabar o jogo agora", () => api.enviar("acabar")), b("Voltar ao lago", null, true));
  }
  const porFacil = (v) => { facil = v; try { localStorage.setItem(GAVETA, v ? "1" : "0"); } catch { /* navegação privada */ } api.enviar("facil", v); avisar(v ? "Fácil ligado. Boa nadada!" : "Fácil desligado.", 1500, "bom"); };
  if (jogo) { facil = !!cfg.facil[eu]; try { if (!facil && dados.fase === "contagem" && localStorage.getItem(GAVETA) === "1") { facil = true; api.enviar("facil", true); } } catch { /* navegação privada */ } }

  // ---------- cada quadro ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function painel(w) {
    const t = cliente.tempo ?? 0, falta = cfg.dura ? Math.max(0, Math.ceil((cfg.dura - Math.max(0, t)) / SEG)) : null; poe(nNinho, junto ? (cfg.meta ? `${w.tot}/${cfg.meta}` : String(w.tot)) : jogo ? String(w.m[eu].ni) + (cfg.meta ? `/${cfg.meta}` : "") : String(w.tot)); if (jogo) { poe(nFila, String(w.m[eu].li.length)); controles?.bQua.classList.toggle("espera", w.passo < w.m[eu].qu); facil = !!(cliente.certo ?? w).m[eu].fa || (facil && t < 60); }
    pTempo.hidden = falta === null; if (falta !== null) { poe(nTempo, `${Math.floor(falta / 60)}:${String(falta % 60).padStart(2, "0")}`); pTempo.classList.toggle("pouco", falta <= 20); if (falta <= 5 && falta > 0 && dados.fase === "corrida" && chiou !== falta) { chiou = falta; barulho("conta", 0.6); } if (falta === 30 && dica !== 30 && dados.fase === "corrida") { dica = 30; if (jogo) avisar("Faltam 30 segundos. Leve a fila para o ninho!", 2600); } }
    if (cfg.meta && junto) barra.style.width = Math.min(100, (w.tot / cfg.meta) * 100) + "%";
    if (!junto || !jogo) { const ordem = gente.map((_, i) => i).sort((a, b) => (junto ? w.m[b].en - w.m[a].en : w.m[b].ni - w.m[a].ni) || a - b), so = jogo ? [...new Set([...ordem.slice(0, 3), eu])] : ordem, ch = JSON.stringify(so.map((i) => [i, junto ? w.m[i].en : w.m[i].ni, w.m[i].li.length])); if (ch !== listaEra) { listaEra = ch; lista.replaceChildren(...so.map((i) => h("li", { class: i === eu ? "minha" : "", cor: cores[i] }, h("i", {}, `${ordem.indexOf(i) + 1}º`), carinha(gente[i].boneco), h("span", {}, nome(i)), h("b", {}, String(junto ? w.m[i].en : w.m[i].ni)), !jogo && h("small", {}, w.m[i].li.length ? `🐥${w.m[i].li.length}` : "")))); lista.style.setProperty("--n", so.length); } }
    if (jogo && dados.fase === "corrida" && t > 60) { // as dicas de quem está começando: só enquanto faz falta
      if (!juntei && dica < 1) { dica = 1; avisar("Arraste o dedo e chegue perto de um patinho.", 4000); } else if (!levei && w.m[eu].li.length >= 3 && dica < 2) { dica = 2; avisar("Agora siga a seta até o seu ninho.", 4500, "bom"); }
    }
    chover(cfg.clima === 2 && dados.fase !== "fim"); if (jogo && Math.random() < 0.05) { const p = cliente.pos[eu]; if (w.p.some((q) => q.e === SOLTO && Math.hypot(q.x - p.x, q.z - p.z) < 7)) barulho("chama", 0.8); else if (cfg.clima === 1) barulho("grilo"); }
  }
  /** A seta que mostra o ninho quando ele está fora da tela. */
  function apontar(w) {
    if (!jogo || !cena || dados.fase !== "corrida") { seta.hidden = true; return; } const [x, z] = casa(w, eu), [a, b] = cena.naTela(x, z), W = cena.larg, H = cena.alto, m = 46; if (a > 10 && a < W - 10 && b > 10 && b < H - 10) { seta.hidden = true; return; }
    const p = cliente.pos[eu], g = Math.atan2(z - p.z, x - p.x), c = Math.cos(g), s = Math.sin(g), cy = H * 0.5, rx = W / 2 - m, ry = Math.min(H / 2 - 64, H * 0.29), k = Math.min(rx / Math.max(0.001, Math.abs(c)), ry / Math.max(0.001, Math.abs(s))); seta.hidden = false; seta.style.transform = `translate(${W / 2 + c * k}px, ${cy + s * k}px)`; seta.firstChild.style.transform = `rotate(${g}rad) translateX(2rem)`; seta.classList.toggle("cheia", w.m[eu].li.length >= 4);
  }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 75) return; const m = [...quadros].sort((a, b) => a - b)[37]; quadros = []; if (m > 23 && document.visibilityState === "visible" && cena?.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (!cena || document.hidden) return; const i0 = performance.now();
    controles?.olharControle(); cliente.quadro(dt); const t = cliente.tempo, falta = Math.ceil((-t * PASSO) / 1000), c = dados.fase !== "festa" && falta > 0 && falta <= 3 ? String(falta) : dados.fase !== "festa" && falta <= 0 && t < 24 ? "Já!" : ""; if (c !== contaEra) { contaEra = c; poe(conta, c); conta.hidden = !c; if (c) barulho(c === "Já!" ? "vai" : "conta"); }
    const w = cliente.visto; for (let k = cena.aneis.length - 1; k >= 0; k--) { const q = cena.aneis[k]; q.t += dt / 700; if (q.t >= 1) cena.aneis.splice(k, 1); }
    cena.quadro({ w, pos: cliente.pos, dt: dt / 1000, tempo: em / 1000, festa: dados.fase === "festa" ? dados.fim.ordem[0] : null, ordem: dados.fim?.ordem }); apontar(w); if (em - paineis > 100) { paineis = em; painel(w); }
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } quadrosMs.push(performance.now() - i0); if (quadrosMs.length > 120) quadrosMs.shift(); if (dt < 240 && ++comecou > 40) nitidez(dt);
  }
  function arrumar() {
    raiz.dataset.fase = dados.fase; cliente.t0 = dados.t0; if (dados.fase !== "corrida" && dados.fase !== "contagem") menu.hidden = true;
    if (dados.fase === "festa") { cliente.parar(); aviso.hidden = true; avisoAte = 0; barulho("festa"); vibra([40, 40, 40, 40, 120]); const o = dados.fim.ordem; festa.hidden = false; festa.replaceChildren(h("h2", {}, dados.fim.texto), junto ? h("p", {}, dados.fim.ganhou ? "A turma toda ajudou. 💛" : "Foi por pouco! 💛") : h("p", {}, `A festa é no ninho de ${nome(o[0])}.`)); }
  }
  const chegou = ({ detail }) => cliente.chegou(detail); addEventListener("bp-vivo", chegou); arrumar(); cliente.pedir(); if (dados.fase === "contagem") avisar(`${L.emoji} ${L.nome}. ${L.regra}`, Math.max(1500, dados.t0 - api.agora() + 1200), "regra"); requestAnimationFrame(quadro);
  // Para as provas medirem de fora: nada aqui muda o jogo.
  raiz.prova = () => { const w = cliente.visto; return { fase: dados.fase, eu, lago: cfg.lago, clima: cfg.clima, passo: cliente.certo?.passo ?? -1, agora: cliente.tempo, pos: w.m.map((_, i) => [cliente.pos[i].x, cliente.pos[i].z]), ni: w.m.map((o) => o.ni), fila: w.m.map((o) => o.li.length), pe: w.m.map((o) => o.pe), tot: w.tot, facil: w.m.map((o) => o.fa), corrige: cliente.corrige, diferentes: cliente.diferentes, nivel: cena?.nivel, dist: cena?.dist, chamadas: cena?.r.info.render.calls, triangulos: cena?.r.info.render.triangles, geos: cena?.r.info.memory.geometries, ms: quadrosMs.reduce((a, b) => a + b, 0) / (quadrosMs.length || 1) }; };
  raiz.mundo = () => cliente.visto;
  return {
    atualizar(d) { const era = dados; dados = d; if (era.fase !== d.fase || era.t0 !== d.t0) arrumar(); },
    desmontar() { vivo = false; removeEventListener("bp-vivo", chegou); tela.removeEventListener("webglcontextlost", perdeu); vigia.disconnect(); controles?.soltar(); cena?.soltar(); calar(); },
  };
}
