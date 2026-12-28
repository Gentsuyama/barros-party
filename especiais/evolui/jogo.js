// Bicho Cresce na tela: o aparelho é o jogo inteiro (tela cheia, seguindo o próprio bicho); a TV, se houver, só assiste ao mundo todo.
import { DEGRAUS, HABILIDADES, MUNDOS, TOPO } from "./bichos.js?v=4dcc2e86f7";
import { figura, nitidezDasFiguras, limpar } from "./arte.js?v=4dcc2e86f7";
import { alcanceDe, Cena, sinal } from "./cena.js?v=4dcc2e86f7";
import { TINTAS } from "./cenario.js?v=4dcc2e86f7";
import { Cliente } from "./cliente.js?v=4dcc2e86f7";
import { FACIL, GRADE, PASSO, SEG, SOLTA } from "./conta.js?v=4dcc2e86f7";
import { Controles } from "./controles.js?v=4dcc2e86f7";
import { mata as semVolta, nota, PRECISA, RAIOS } from "./motor.js?v=4dcc2e86f7";
import { barulho, calar } from "./som.js?v=4dcc2e86f7";
import { boneco as carinha, corDe, h } from "../../comum/h.js?v=4dcc2e86f7";

const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo
const GAVETA = "bp-evolui-facil", guarda = (v) => { try { if (v === undefined) return localStorage.getItem(GAVETA); localStorage.setItem(GAVETA, v); } catch { /* navegação privada */ } return null; };
const retrato = (mundo, n, classe = "") => { const c = document.createElement("canvas"); c.width = c.height = 96; c.className = "evo-retrato " + classe; c.getContext("2d").drawImage(figura(mundo, n, 0, 128), 0, 0, 96, 96); return c; };
const marca = (t) => { const c = document.createElement("canvas"); c.width = c.height = 56; sinal(c.getContext("2d"), t, 28, t < 0 ? 30 : 28, 20); return c; };

export function jogar(el, dados, api) {
  const eu = dados.eu, jogo = eu >= 0, mata = semVolta(dados.cfg), M = MUNDOS[dados.cfg.mundo], B = M.bichos, gente = dados.gente.map((g) => ({ ...g, cor: corDe(g.boneco) })), pessoas = gente.flatMap((g, i) => (g.id ? [i] : []));
  const tela = h("canvas", { class: "evo-tela", "aria-label": jogo ? "O mundo dos bichos. Arraste o dedo para andar, toque para usar a habilidade." : "O mundo inteiro" });
  const relogio = h("b", { class: "evo-relogio" }), lugar = h("b", { class: "evo-lugar" }), alto = h("div", { class: "evo-alto" }, relogio, jogo && pessoas.length > 1 && lugar);
  const agoraE = h("span", { class: "evo-de" }), depoisE = h("span", { class: "evo-para" }), cheio = h("i"), degrau = h("b"), barra = h("div", { class: "evo-barra" }, agoraE, h("div", { class: "evo-tubo" }, cheio, degrau), depoisE);
  const aviso = h("div", { class: "evo-aviso", role: "status", hidden: true }), conta = h("div", { class: "evo-conta", hidden: true }), lado = h("ol", { class: "evo-lado" }), problema = h("div", { class: "evo-problema", role: "alert", hidden: true });
  const facil = h("button", { type: "button", class: "evo-facil", onclick: () => trocarFacil() }), menu = h("div", { class: "evo-menu", role: "group", hidden: true }, h("b", {}, "Acabar agora?"), h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar("acabar"); } }, "Acabar e ver o resultado"), h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando"));
  const fecha = h("button", { type: "button", class: "evo-acaba", "aria-label": "Acabar", hidden: true, onclick: () => { menu.hidden = !menu.hidden; } }, "🏁");
  const inicio = h("section", { class: "evo-inicio" }, h("h2", {}, `${M.emoji} ${M.nome}`), h("div", { class: "evo-regras" }, h("p", {}, marca(1), "Coma os verdes"), h("p", {}, marca(-1), "Fuja dos vermelhos")), h("div", { class: "evo-escada" }, B.map((_, n) => retrato(dados.cfg.mundo, n))), h("p", { class: "evo-meta" }, mata ? "Quem for comido sai. Vence quem ficar de pé!" : `Vire ${B[TOPO].nome} e vença!`));
  const raiz = h("div", { class: "evo " + (jogo ? "evo-jogo" : "evo-tv"), cor: jogo ? gente[eu].cor : null }, tela, alto, jogo && barra, lado, aviso, conta, inicio, problema, jogo && facil, jogo && fecha, jogo && menu); el.append(raiz);
  let cena = null, vivo = true, ultimo = 0, quadros = [], avisoAte = 0, contaEra = null, ladoEra = "", nEra = -1, paineis = 0, quadrosMs = [], perigoEm = 0, facilAgora = dados.facil, morto = null, segue = -1, foraEm = 0;
  const euSai = () => jogo && !!cliente.certo?.j[eu].saiu; // só vale quando a sala confirma

  try { cena = new Cena(tela, { palco: !jogo, nivel: nivelBom, mundo: dados.cfg.mundo, cfg: dados.cfg, gente }); } catch (e) { console.warn("bicho cresce: sem desenho", String(e?.message ?? e)); problema.replaceChildren(h("b", {}, "Este aparelho não abriu o desenho"), h("span", {}, "Feche outras abas ou jogos e tente de novo."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); problema.hidden = false; }
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena?.medir(r.width, r.height); }); vigia.observe(tela);

  // ---------- o que acontece vira som, tremida e aviso ----------
  const avisar = (texto, ms = 1700, classe = "") => { aviso.textContent = texto; aviso.className = "evo-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const perto = (x, y) => { if (!jogo) return 0.35; const p = cliente.pos[eu]; return Math.max(0, 1 - Math.hypot(p.x - x, p.y - y) / 13) * 0.5; };
  const nomeDe = (i, n = cliente.certo?.j[i].n ?? 0) => gente[i].id ? gente[i].nome : `${B[n].artigo} ${B[n].nome}`;
  function aoVisto(e, w) { // na hora, sem esperar a sala
    if (e.t === "nham") { if (e.i === eu) { barulho("nham"); cena?.estoura(e.x, e.y, TINTAS[dados.cfg.mundo].po, 4, 3, 0.12); if (e.q > 1) cena?.efeito("texto", { x: e.x, y: e.y, i: -1, v: "+" + e.q, cor: "#ffe14a" }, 0.7); } cena && (cena.b[e.i].boca = 1); }
    if (e.t === "hab") { const j = w.j[e.i]; barulho(e.h, e.i === eu ? 1 : perto(j.x, j.y)); if (["choque", "rugido", "lingua", "suga"].includes(e.h)) cena?.efeito(e.h, { i: e.i, r: alcanceDe(w, j) }, e.h === "suga" ? HABILIDADES.suga.dura : e.h === "lingua" ? 0.35 : 0.6); if (e.i === eu) vibra(15); }
  }
  function aoCerto(e, w) {
    const meu = e.i === eu && jogo, j = w.j[e.i];
    if (e.t === "comeu") {
      const levou = e.k === eu && jogo; barulho(levou ? "foi" : "comeu", meu || levou ? 1 : perto(e.x, e.y)); cena?.estoura(e.x, e.y, meu ? "#7dffb0" : "#ffffff", meu ? 16 : 8, 6, 0.2); if (cena) cena.b[e.i].boca = 1.6;
      if (meu) { vibra(35); cena?.efeito("texto", { x: e.x, y: e.y, i: -1, v: "Nhac!", cor: "#7dffb0", g: 26 }, 0.8); if (gente[e.k].id) avisar(`Você comeu ${gente[e.k].nome}!`, 1500, "bom"); }
      else if (levou) { vibra([90, 50, 90]); morto = { por: nomeDe(e.i, j.n), n: w.j[eu].n, desceu: w.j[eu].n < e.n }; if (w.j[eu].saiu) { segue = gente[e.i].id ? e.i : -1; foraEm = performance.now() + 3200; avisar(`${morto.por[0].toUpperCase() + morto.por.slice(1)} comeu você! Você está fora.`, 3200, "ruim"); } else if (mata) morto.vidas = 3 - w.j[eu].foi; } else if (!jogo && gente[e.k].id) avisar(`${nomeDe(e.i, j.n)[0].toUpperCase() + nomeDe(e.i, j.n).slice(1)} comeu ${gente[e.k].nome}!${w.j[e.k].saiu ? " Está fora." : ""}`, 1700); else if (mata && jogo && gente[e.k].id && w.j[e.k].saiu && !euSai()) avisar(`${gente[e.k].nome} está fora!`, 1500);
    } else if (e.t === "sobe") { if (cena) { cena.b[e.i].pop = 1; cena.efeito("sobe", { i: e.i, r: RAIOS[e.n] }, 0.8); } if (meu) { barulho("sobe"); vibra([30, 30, 60]); if (e.n < TOPO) avisar(`Você virou ${B[e.n].nome}! ${HABILIDADES[B[e.n].hab].nota}`, 2600, "bom"); } else if (gente[e.i].id) { barulho("sobe", perto(j.x, j.y)); if (!jogo && e.n < TOPO) avisar(`${gente[e.i].nome} virou ${B[e.n].nome}!`, 1700, "bom"); } }
    else if (e.t === "topo") { barulho("topo"); avisar(meu ? `Você é ${B[TOPO].artigo} ${B[TOPO].nome}! Aproveite o passeio!` : `${gente[e.i].nome} virou ${B[TOPO].nome}! Já vai acabar.`, 6000, "bom"); cena?.estoura(j.x, j.y, "#ffe14a", 40, 11, 0.3); }
    else if (e.t === "volta" && meu) { morto = null; aviso.hidden = true; barulho("volta"); avisar("Voltou com fome: comida vale o dobro!", 2200, "bom"); } else if ((e.t === "tonto" || e.t === "voou") && meu) { vibra(40); avisar(e.t === "tonto" ? `Tonto! Foi ${nomeDe(e.por)}.` : `${nomeDe(e.por)[0].toUpperCase() + nomeDe(e.por).slice(1)} empurrou você!`, 1200, "ruim"); }
  }
  const cliente = new Cliente({ cfg: dados.cfg, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto });
  const controles = jogo ? new Controles(raiz, tela, (c) => { if (cliente.passoAgora() > -5 && !euSai()) cliente.apertar(c); }, () => { const e = cena?.eu; if (!e) return null; const r = tela.getBoundingClientRect(); return { x: r.left + e[0], y: r.top + e[1] }; }) : null;
  cliente.pedir();
  // Quem saiu do mata-mata: um toque no mapa solta uma comida ali.
  if (jogo && mata) tela.addEventListener("pointerup", (ev) => {
    const w = cliente.visto, j = w.j[eu]; if (!euSai() || !cena || performance.now() < foraEm - 2200) return; if (j.rec > w.passo) return; const r = tela.getBoundingClientRect(), [x, y] = cena.chaoEm(ev.clientX - r.left, ev.clientY - r.top), { larg, alto } = dados.cfg; if (x < 0 || y < 0 || x >= larg || y >= alto) return;
    cliente.apertar(SOLTA + Math.floor((y / alto) * GRADE) * GRADE + Math.floor((x / larg) * GRADE)); barulho("sobe", 0.6); vibra(20);
  });

  // ---------- modo Fácil, só para mim ----------
  function mostrarFacil() { facil.hidden = dados.facilDeTodos || (mata && cliente.passoAgora() > -1); facil.setAttribute("aria-pressed", String(!!facilAgora)); facil.replaceChildren(h("span", {}, "🐢"), h("small", {}, facilAgora ? "Fácil ligado" : "Fácil")); facil.setAttribute("aria-label", facilAgora ? "Desligar o modo Fácil" : mata ? "Ligar o modo Fácil: aguenta duas mordidas" : "Ligar o modo Fácil: comido não desce"); }
  function trocarFacil(v = !facilAgora) { facilAgora = v; guarda(v ? "1" : "0"); cliente.apertar(FACIL + (v ? 1 : 0)); mostrarFacil(); if (cliente.passoAgora() > 0) avisar(v ? mata ? "Fácil: você aguenta duas mordidas." : "Fácil: se for comido, você não desce." : "Modo normal.", 1800); }
  if (jogo) { mostrarFacil(); if (!dados.facil && !dados.facilDeTodos && guarda() === "1" && !(mata && cliente.passoAgora() > -1)) trocarFacil(true); fecha.hidden = !dados.chefe; }

  // ---------- painéis ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function painel(w) {
    const p = Math.max(0, w.passo), falta = w.fimEm ? w.fimEm - p : dados.dura ? dados.dura - p : -1, s = Math.max(0, Math.ceil((falta * PASSO) / 1000 - 0.05)); poe(relogio, falta < 0 ? "Sem tempo" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`); if (mata) { relogio.textContent += `  👥 ${pessoas.filter((i) => !w.j[i].saiu).length}`; if (!facil.hidden && p > 0) facil.hidden = true; } relogio.classList.toggle("pouco", falta >= 0 && s <= 20);
    const ordem = [...pessoas].sort((a, b) => (w.j[b].saiu || 1e9) - (w.j[a].saiu || 1e9) || nota(w.j[b]) - nota(w.j[a])), sai = euSai(); raiz.classList.toggle("fora", sai);
    if (jogo) {
      const j = w.j[eu]; poe(lugar, sai ? "Fora" : `${ordem.indexOf(eu) + 1}º de ${pessoas.length}`);
      if (j.n !== nEra) { nEra = j.n; const q = B[j.n]; agoraE.replaceChildren(retrato(dados.cfg.mundo, j.n)); depoisE.replaceChildren(j.n < TOPO ? retrato(dados.cfg.mundo, j.n + 1, "vem") : "👑"); poe(degrau, `${q.nome} ${j.n + 1}/${DEGRAUS}`); poe(controles.icone, q.icone); poe(controles.nome, q.golpe); controles.bt.setAttribute("aria-label", `${q.golpe}. ${HABILIDADES[q.hab].nota}`); }
      cheio.style.width = `${j.n === TOPO ? 100 : Math.min(100, (j.xp / PRECISA[j.n]) * 100)}%`; const H = HABILIDADES[B[j.n].hab], tudo = (H.dura + H.volta) * SEG, resta = Math.max(0, j.rec - w.passo); controles.bt.style.setProperty("--p", String(Math.round((1 - resta / tudo) * 100))); controles.bt.classList.toggle("pronta", !resta && !!j.vivo); raiz.classList.toggle("morto", !j.vivo && w.passo > 0);
      if (sai) {
        if (segue < 0 || !w.j[segue].vivo) segue = ordem.find((i) => w.j[i].vivo) ?? -1; const agora = performance.now(), resta = Math.ceil((j.rec - w.passo) / SEG), vendo = segue >= 0 ? `Vendo ${gente[segue].nome}. ` : "";
        if (agora > foraEm) avisar(`Você está fora. ${vendo}${resta > 0 ? `Outra comida em ${resta}` : "Toque no mapa para soltar uma comida!"}`, 900, "baixo");
      } else if (!j.vivo && morto) { const t = Math.max(1, Math.ceil((j.volta - w.passo) / SEG)); avisar(`${morto.por[0].toUpperCase() + morto.por.slice(1)} comeu você! ${morto.vidas ? (morto.vidas > 1 ? "Aguenta mais uma. Volta" : "É a última vida! Volta") : morto.desceu ? `Volta como ${B[morto.n].nome}` : "Volta igual"} em ${t}`, 900, "ruim"); }
      if (!sai && cena?.setas.some((q) => q[2] < 0 && q[3] < 11) && performance.now() - perigoEm > 2600) { perigoEm = performance.now(); barulho("perigo", 0.7); }
    }
    const mostra = jogo ? (pessoas.length > 1 ? ordem.slice(0, 3) : []) : ordem, ch = JSON.stringify(mostra.map((i) => [i, w.j[i].n, w.j[i].vivo, !!w.j[i].saiu])); if (ch !== ladoEra) { ladoEra = ch; lado.style.setProperty("--n", mostra.length); lado.replaceChildren(...mostra.map((i) => h("li", { class: (i === eu ? "minha " : "") + (w.j[i].vivo ? "" : "saiu"), cor: gente[i].cor }, !jogo && carinha(gente[i].boneco), h("span", {}, gente[i].nome), w.j[i].saiu ? h("em", {}, "fora") : retrato(dados.cfg.mundo, w.j[i].n)))); }
  }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 75) return; const m = [...quadros].sort((a, b) => a - b)[37]; quadros = []; if (m > 23 && document.visibilityState === "visible" && cena?.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (!cena || document.hidden) return; const t0 = performance.now();
    controles?.olhar(); cliente.quadro(dt); const t = cliente.tempo, falta = Math.ceil((-t * PASSO) / 1000), c = falta > 0 ? String(falta) : t < 24 ? "Já!" : ""; if (c !== contaEra) { contaEra = c; poe(conta, c); conta.hidden = !c; inicio.hidden = !(falta > 0); raiz.dataset.fase = falta > 0 ? "contagem" : "corrida"; if (c && (falta <= 3)) barulho(c === "Já!" ? "vai" : "conta"); }
    cena.quadro({ w: cliente.visto, pos: cliente.pos, dt: dt / 1000, eu: euSai() && segue >= 0 ? segue : eu, fora: euSai() }); if (em - paineis > 100) { paineis = em; painel(cliente.visto); }
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } quadrosMs.push(performance.now() - t0); if (quadrosMs.length > 120) quadrosMs.shift(); if (dt < 240) nitidez(dt);
  }
  const chegou = ({ detail }) => cliente.chegou(detail);
  addEventListener("bp-vivo", chegou); if (jogo) document.documentElement.classList.add("evo-cheia"); requestAnimationFrame(quadro);
  // Para as provas medirem de fora (testes e ferramentas): nada aqui muda o jogo.
  raiz.prova = () => { const w = cliente.visto; return { fase: dados.fase, eu, passo: cliente.certo?.passo, visto: w.passo, agora: cliente.tempo, pos: cliente.pos.map((p) => [p.x, p.y]), n: jogo ? w.j[eu].n : null, xp: jogo ? w.j[eu].xp : null, vivo: jogo ? w.j[eu].vivo : null, foi: jogo ? w.j[eu].foi : null, bichos: jogo ? w.j[eu].bichos : null, niveis: w.j.map((j) => j.n), rei: w.rei, saiu: jogo ? w.j[eu].saiu : 0, rec: jogo ? w.j[eu].rec : 0, comidas: w.ex.length, segue, corrige: cliente.corrige, diferentes: cliente.diferentes, nivel: cena?.nivel, chamadas: cena?.chamadas, ms: quadrosMs.reduce((a, b) => a + b, 0) / (quadrosMs.length || 1) }; };
  raiz.mundo = () => cliente.visto;
  return {
    atualizar(d) { dados = d; cliente.t0 = d.t0; if (jogo) fecha.hidden = !d.chefe; if (fecha.hidden) menu.hidden = true; },
    desmontar() { vivo = false; removeEventListener("bp-vivo", chegou); vigia.disconnect(); controles?.soltar(); cena?.soltar(); calar(); document.documentElement.classList.remove("evo-cheia"); },
  };
}

/** O fim: a escada com a foto de até onde cada um chegou. */
export function fim(el, dados) {
  nitidezDasFiguras(128); const M = MUNDOS[dados.cfg.mundo], tres = dados.ordem.slice(0, 3), altura = [100, 72, 52];
  const raiz = h("div", { class: "evo-fim", role: "img", "aria-label": tres.map((i, k) => `${k + 1}º ${dados.gente[i].nome}, ${M.bichos[dados.nivel[i]].nome}`).join("; ") }, (tres.length > 2 ? [1, 0, 2] : tres.length > 1 ? [1, 0] : [0]).map((k) => { const i = tres[k], c = h("div", { class: "evo-podio" }, retrato(dados.cfg.mundo, dados.nivel[i]), h("b", {}, dados.gente[i].nome), h("div", { cor: corDe(dados.gente[i].boneco) }, `${dados.nivel[i] + 1}`)); c.lastChild.style.height = altura[k] * 0.055 + "rem"; return c; }));
  el.append(raiz); return { atualizar() {}, desmontar() { limpar(); } };
}
