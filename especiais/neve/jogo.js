// Bola de Neve na tela: o aparelho é o jogo inteiro (tela cheia, seguindo o próprio boneco); a TV, se houver, só assiste ao gelo todo. O esqueleto veio do Último de Pé.
import { ARENAS, NOMES_TEMAS } from "./arenas.js?v=33adc944dd";
import { Cena, NIVEIS } from "./cena.js?v=33adc944dd";
import { Cliente } from "./cliente.js?v=33adc944dd";
import { Controles } from "./controles.js?v=33adc944dd";
import { criar, falta, lugares, noJogo, subita, vento } from "./motor.js?v=33adc944dd";
import { barulho, calar } from "./som.js?v=33adc944dd";
import { TEMAS } from "./temas.js?v=33adc944dd";
import { PASSO } from "../ultimo/conta.js?v=33adc944dd";
import { boneco as carinha, corDe, h } from "../../comum/h.js?v=33adc944dd";


const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
let nivelBom = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3 ? 1 : 0; // aparelho modesto já começa um degrau abaixo
const GAVETA = "bp-neve-facil", BR = { r: 1, g: 1, b: 1 };

export function montar(el, dados, api) {
  const unica = dados.total === 1, eu = dados.eu, jogo = eu >= 0, { gente } = dados, cores = gente.map((g) => corDe(g.boneco));
  const tela = h("canvas", { class: "nev-tela", "aria-label": jogo ? "O gelo. Arraste o dedo para andar e solte para atirar." : "O gelo inteiro" });
  const rodada = h("b", { class: "nev-rodada" }), dePe = h("b"), derr = h("b", { hidden: true }), alto = h("div", { class: "nev-alto" }, rodada, dePe, derr), placa = h("div", { class: "nev-placa", role: "status", hidden: true });
  const aviso = h("div", { class: "nev-aviso", role: "status", hidden: true }), conta = h("div", { class: "nev-conta", hidden: true }), dica = h("div", { class: "nev-dica-dedo", hidden: true }, h("i", { "aria-hidden": "true" }, "👆"), h("span", {}, "Arraste e segure")), lado = h("ol", { class: "nev-lado" }), pausa = h("section", { class: "nev-pausa nev-rola", hidden: true }), problema = h("div", { class: "nev-sem3d", role: "alert", hidden: true });
  const fecha = h("button", { type: "button", class: "nev-acaba", "aria-label": "Acabar", hidden: true, onclick: () => { menu.hidden = !menu.hidden; } }, "🏁");
  const menu = h("div", { class: "nev-menu", role: "group", hidden: true }, h("b", {}, "Acabar agora?"), ...(unica ? [["Acabar a partida", "acabar"]] : [["Só esta partida", "acabarRodada"], ["O campeonato inteiro", "acabar"]]).map(([t, a]) => h("button", { type: "button", class: "bt", onclick: () => { menu.hidden = true; api.enviar(a); } }, t)), h("button", { type: "button", class: "bt forte", onclick: () => { menu.hidden = true; } }, "Continuar jogando"));
  const raiz = h("div", { class: "nev " + (jogo ? "nev-jogo" : "nev-tv"), cor: jogo ? cores[eu] : null }, tela, alto, placa, lado, aviso, conta, dica, pausa, problema, jogo && fecha, jogo && menu); el.append(raiz);
  let cliente = null, cena = null, controles = null, vivo = true, ultimo = 0, quadros = [], amostra = null, avisoAte = 0, contaEra = null, ladoEra = "", paineis = 0, girou = 0, quadrosMs = [], soltou = 0, cheia = false, passada = 0, ventava = false;

  // ---------- 3D ----------
  const erro3d = (titulo, texto, botao) => { problema.replaceChildren(h("b", {}, titulo), h("span", {}, texto), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, botao)); problema.hidden = false; };
  try { cena = new Cena(tela, { palco: !jogo, nivel: nivelBom }); cena.turma(gente.map((g, i) => ({ boneco: g.boneco, cor: cores[i], nome: g.id && i !== eu ? g.nome : null }))); } catch (e) { console.warn("neve: sem 3D", String(e?.message ?? e)); erro3d("Este aparelho não abriu o 3D", "Feche outras abas ou jogos e tente de novo. Se não der, entre na sala por outro navegador.", "Tentar de novo"); }
  const perdeu = (ev) => { ev.preventDefault(); if (vivo) erro3d("O desenho parou", "O aparelho precisou da memória. O jogo continua na sala.", "Voltar ao jogo"); }; tela.addEventListener("webglcontextlost", perdeu);
  const vigia = new ResizeObserver(() => { const r = tela.getBoundingClientRect(); if (r.width > 2) cena?.medir(r.width, r.height); }); vigia.observe(tela);

  // ---------- o que acontece vira som, tremida e aviso ----------
  const avisar = (texto, ms = 1700, classe = "") => { aviso.textContent = texto; aviso.className = "nev-aviso " + classe; aviso.hidden = false; avisoAte = performance.now() + ms; };
  const perto = (x, z) => { if (!jogo) return 0.5; const p = cliente.pos[eu]; return Math.max(0, 1 - Math.hypot(p.x - x, p.z - z) / 11) * 0.7; };
  const nome = (i) => gente[i].nome;
  function aoVisto(e) { if (e.t === "tiro" && e.i === eu && jogo) { barulho("tiro", 0.5 + e.b * 0.5); vibra(e.b > 0.5 ? 25 : 10); cheia = false; if (e.b > 0.15) soltou++; cena?.estoura(e.x, 0.4, e.z, BR, 6 + e.b * 8, 2.5); } }
  function aoCerto(e, w) {
    const meu = e.i === eu && jogo, v = e.x !== undefined ? perto(e.x, e.z) : 0.5;
    if (e.t === "bate") { const f = Math.min(1, e.J / 11); barulho("bate", meu ? 0.6 + f * 0.4 : v * (0.4 + f)); cena?.estoura(e.x, 0.6, e.z, BR, 6 + f * 14, 2.5 + f * 3, 1.1); if (meu && cena) cena.treme = Math.min(1, 0.35 + f); if (meu) vibra(20 + f * 60); else if (e.por === eu && jogo && f > 0.45) { barulho("tabela", 0.8); if (cena) cena.treme = Math.max(cena.treme, 0.3); } }
    else if (["escudo", "bolas", "puf"].includes(e.t)) { barulho(e.t, meu ? 1 : v); cena?.estoura(e.x, 0.6, e.z, BR, 10, 3.5); if (e.t === "escudo" && meu && e.b > 0.2) avisar("A sua bola segurou!", 900, "bom"); }
    else if (["ombro", "tabela"].includes(e.t)) barulho(e.t, v); else if (e.t === "tiro" && !meu) barulho("tiro", v * 0.7); else if (e.t === "ploft") { barulho("ploft", v + 0.2); cena?.estoura(e.x, 0.3, e.z, BR, 14, 4); } else if (e.t === "foi") barulho("foi", 0.4);
    else if (e.t === "caiu") {
      barulho("caiu", meu ? 1 : 0.4); cena?.estoura(e.x, e.y + 0.5, e.z, cena.gente[e.i].cor, 12, 4);
      if (meu) { vibra([90, 50, 90]); avisar(e.por >= 0 ? `${nome(e.por)} derrubou você!` : "Caiu do gelo!", 2200, "ruim"); const mais = w.j[eu].vidas; setTimeout(() => { if (vivo && cliente && dados.fase === "corrida") avisar(mais ? `Você já volta! ${mais === 1 ? "Última vida." : `Restam ${mais} vidas.`}` : `${dados.mata ? "Você está fora! Virou" : "Você virou"} nuvem. Arraste, e solte para jogar neve!`, mais ? 1900 : 3200); }, mais ? 1100 : 2300); }
      else if (e.por === eu && jogo) { barulho("derrubou"); avisar(`Você derrubou ${nome(e.i)}!${unica ? (e.vida ? " Mais uma vida!" : "") : " +1"}`, 1500, "bom"); vibra([30, 30, 60]); } else if (!jogo) avisar(e.por >= 0 ? `${nome(e.por)} derrubou ${nome(e.i)}!` : `${nome(e.i)} caiu!`, 1600);
    } else if (e.t === "voltou") { cena?.estoura(e.x, e.y + 0.5, e.z, BR, 12, 3.5); if (meu) { barulho("salvo"); vibra(30); } } else if (e.t === "subita") { barulho("vento"); avisar("Morte súbita: agora quem cai não volta!", 3000, "ruim"); }
    else if (e.t === "salvo") { if (meu) { barulho("salvo"); avisar("Essa não valeu! De volta ao gelo.", 1800, "bom"); } }
    if (e.t === "venceu") { const l = lugares(w), q = w.j.flatMap((o, i) => (noJogo(o) && !l[i] ? [i] : [])); api.som("fim", 0.7); if (q.length) avisar(q.includes(eu) ? "Você é o último de pé!" : `${nome(q[0])} ficou de pé!`, 2600, "bom"); else avisar("Caíram juntos: empate!", 2600); for (const i of q) cena?.estoura(w.j[i].x, w.j[i].y + 1.2, w.j[i].z, { r: 1, g: 0.8, b: 0.1 }, 30, 6, 1.2); if (q.includes(eu)) vibra([40, 40, 40, 40, 120]); }
  }

  // ---------- as fases ----------
  function arrumar() {
    const correndo = dados.fase === "contagem" || dados.fase === "corrida";
    if (correndo && cliente?.r !== dados.r) {
      cliente = new Cliente({ cfg: dados.cfg, r: dados.r, eu, t0: dados.t0, agora: api.agora, enviar: api.enviar, aoCerto, aoVisto }); amostra = null; contaEra = null; avisoAte = 0; soltou = Math.min(soltou, 2); cheia = false; cliente.pedir();
      if (jogo && !controles) controles = new Controles(raiz, tela, (c) => { if (cliente) cliente.apertar(cliente.passoAgora() < 0 ? 0 : c); }); cena?.arena(cliente.visto); avisar(ARENAS[dados.arena].regra, Math.max(1500, dados.t0 - api.agora() + 1500), "regra");
    } else if (cliente && correndo) cliente.t0 = dados.t0;
    if (dados.fase === "pausa") { controles?.soltar(); controles = null; cliente = null; aviso.hidden = true; dica.hidden = true; mostrarPausa(); } else pausa.hidden = true;
    raiz.dataset.fase = dados.fase; fecha.hidden = !dados.chefe || dados.fase !== "corrida"; if (fecha.hidden) menu.hidden = true; rodada.textContent = unica ? "" : `${dados.r} de ${dados.total}`; rodada.hidden = unica && !jogo; ladoEra = ""; placa.hidden = true;
  }
  let pausaEra = "";
  function mostrarPausa() {
    pausa.hidden = false; const A = ARENAS[dados.arena], id = jogo ? gente[eu].id : null, pronto = jogo && dados.prontos.includes(id), chave = JSON.stringify([dados.r, dados.prontos, dados.facil, dados.chefe, dados.arena]); if (chave === pausaEra) return; pausaEra = chave;
    if (!amostra || amostra.cfg.arena !== dados.arena) amostra = criar({ arena: dados.arena, semente: 7 + dados.r, n: gente.length, gente: gente.map(() => true), facil: gente.map(() => false), calmo: false, lugar: gente.map((_, i) => i) });
    const partes = [], u = dados.ult;
    if (u) {
      const ordem = gente.map((_, i) => i).sort((a, b) => dados.pontos[b] - dados.pontos[a] || u.lugar[a] - u.lugar[b]), mostra = jogo ? [...new Set([...ordem.slice(0, 4), ...(ordem.indexOf(eu) > 3 ? [eu] : [])])] : ordem;
      partes.push(h("div", { class: "nev-placar" }, h("h2", {}, u.texto), h("ol", { class: mostra.length > 8 ? "muitos" : "" }, mostra.map((i) => h("li", { class: i === eu ? "minha" : "", cor: cores[i] }, h("i", {}, `${1 + dados.pontos.filter((p) => p > dados.pontos[i]).length}º`), carinha(gente[i].boneco), h("span", {}, nome(i)), h("small", {}, (u.der[i] && dados.ganhou[i] ? "💥".repeat(Math.min(3, u.der[i])) + " " : "") + (dados.ganhou[i] ? `+${dados.ganhou[i]}` : "")), h("b", {}, String(dados.pontos[i])))))));
    }
    const cartao = h("div", { class: "nev-cartao" }, h("i", { "aria-hidden": "true" }, A.emoji), h("div", {}, h("small", {}, NOMES_TEMAS[A.tema]), h("b", {}, A.nome), h("span", {}, A.regra))); cartao.style.setProperty("--a", TEMAS[A.tema].fundo); cartao.style.setProperty("--b", TEMAS[A.tema].lado);
    const ensina = !u && h("ul", { class: "nev-ensina" }, [["👆", "Arraste: a bola cresce"], ["💨", "Solte o dedo: atira"], ["🌊", "Não caia do gelo"]].map(([i, t]) => h("li", {}, h("i", { "aria-hidden": "true" }, i), t)));
    const falta = gente.filter((g) => g.id && !dados.prontos.includes(g.id)).length; partes.push(h("div", { class: "nev-proxima" }, h("h3", {}, dados.mata ? "Uma vida só: caiu, saiu. O último no gelo vence!" : unica ? "Três vidas. Derrubou alguém? Ganha uma de volta!" : `Partida ${dados.r} de ${dados.total}`), cartao, ensina || h("p", { class: "nev-dica" }, "💡 " + A.dica)));
    if (jogo) partes.push(h("div", { class: "nev-pe" }, !dados.facilDeTodos && h("button", { type: "button", class: "bt nev-facil", "aria-pressed": String(dados.facil), onclick: () => { try { localStorage.setItem(GAVETA, dados.facil ? "0" : "1"); } catch { /* navegação privada */ } api.enviar("facil", !dados.facil); } }, dados.facil ? "🐢 Fácil para mim: ligado" : "🐢 Fácil para mim: desligado"), h("button", { type: "button", class: "bt forte nev-pronto", disabled: pronto, onclick: () => api.enviar("pronto") }, pronto ? (falta ? `Esperando ${falta}` : "Vamos!") : "Pronto!"), dados.chefe && pronto && falta > 0 && h("button", { type: "button", class: "bt", onclick: () => api.enviar("seguir") }, "Começar já ▶")));
    else partes.push(h("p", { class: "nev-dica" }, falta ? `Falta ${falta} ${falta === 1 ? "pessoa tocar" : "pessoas tocarem"} no aparelho` : "Vamos!"));
    pausa.replaceChildren(...partes);
  }
  if (jogo && !dados.facil && !dados.facilDeTodos) try { if (localStorage.getItem(GAVETA) === "1") api.enviar("facil", true); } catch { /* navegação privada */ }

  // ---------- cada quadro ----------
  const poe = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function painel(w) {
    poe(dePe, `${w.j.filter(noJogo).length} ${unica ? "no jogo" : "de pé"}`); const meu = jogo ? w.j[eu] : null; if (meu && unica) { poe(rodada, meu.vidas ? "❤️ " + meu.vidas : "☁️"); rodada.setAttribute("aria-label", `${meu.vidas} ${meu.vidas === 1 ? "vida" : "vidas"}`); } if (meu) { derr.hidden = !meu.nDer; poe(derr, `💥 ${meu.nDer}`); }
    const V = vento(w.P, w.t), risco = meu?.vivo === 1 && meu.k >= 0 && falta(w.P, meu.k, w.t) < 75, t = cliente.tempo > 0 && !w.fimEm ? (risco ? "Saia daí, o gelo vai quebrar!" : V ? (V.aviso ? "Lá vem vento!" : "Segura o vento!") : meu?.vivo === 0 && meu.vidas ? `☁️ Escolha onde voltar: ${Math.max(1, Math.ceil((meu.volta - w.passo) / 30))}` : meu?.vivo === 0 ? (w.passo >= meu.em ? "☁️ Solte para jogar neve" : "☁️ Juntando neve…") : subita(w) ? "Morte súbita!" : "") : ""; placa.hidden = !t; poe(placa, t); placa.classList.toggle("alerta", !!risco); if (V && !V.aviso && !ventava) barulho("vento"); ventava = !!V && !V.aviso;
    if (meu?.vivo === 1) { if (meu.b > 0.92 && !cheia) { cheia = true; barulho("cheia"); vibra(15); } if (meu.c & 31 && !meu.to && performance.now() - passada > 230) { passada = performance.now(); barulho("passo", 0.5 + meu.b * 0.5); } }
    const ensina = jogo && soltou < 2 && meu.vivo === 1 && !w.fimEm && cliente.tempo > 0, q = !ensina ? "" : meu.c & 31 ? (meu.b > 0.35 ? "Agora solte!" : "") : meu.b < 0.05 ? "Arraste e segure" : ""; dica.hidden = !q; if (q) poe(dica.lastChild, q);
    if (!jogo) { const ch = w.j.map((j) => j.vivo + "." + j.nDer + "." + j.vidas).join(); if (ch !== ladoEra) { ladoEra = ch; const nota = (i) => (noJogo(w.j[i]) ? 1e6 + w.j[i].vidas : w.j[i].saiu), ordem = gente.map((_, i) => i).sort((a, b) => nota(b) - nota(a) || dados.pontos[b] - dados.pontos[a]); lado.replaceChildren(...ordem.map((i) => h("li", { class: !noJogo(w.j[i]) ? "saiu" : "", cor: cores[i] }, carinha(gente[i].boneco), h("span", {}, nome(i)), h("b", {}, (unica ? "❤️".repeat(w.j[i].vidas) : "") + "💥".repeat(Math.min(3, w.j[i].nDer)))))); lado.style.setProperty("--n", gente.length); } }
  }
  function nitidez(dt) { quadros.push(dt); if (quadros.length < 75) return; const m = [...quadros].sort((a, b) => a - b)[37]; quadros = []; if (m > 23 && document.visibilityState === "visible" && cena?.baixar()) nivelBom = cena.nivel; }
  function quadro(em) {
    if (!vivo) return; requestAnimationFrame(quadro); const dt = Math.min(250, em - (ultimo || em)); ultimo = em; if (!cena || document.hidden) return; const t0 = performance.now();
    if (cliente) {
      controles?.olharControle(); controles?.manda(); cliente.quadro(dt); const t = cliente.tempo, f = Math.ceil((-t * PASSO) / 1000), c = f > 0 ? (f <= 3 ? String(f) : "") : t < 24 ? "Já!" : ""; if (c !== contaEra) { contaEra = c; poe(conta, c); conta.hidden = !c; if (c) barulho(c === "Já!" ? "vai" : "conta"); }
      cena.quadro({ w: cliente.visto, pos: cliente.pos, frac: cliente.fracao, dt: dt / 1000, tempo: em / 1000, eu }); if (em - paineis > 100) { paineis = em; painel(cliente.visto); }
    } else if (amostra && em - girou > (NIVEIS[cena.nivel].volta ? 0 : 60)) { girou = em; cena.quadro({ w: amostra, pos: amostra.j, frac: 1, dt: dt / 1000, tempo: em / 1000, eu: -1, mostrando: true }); }
    if (avisoAte && em > avisoAte) { aviso.hidden = true; avisoAte = 0; } quadrosMs.push(performance.now() - t0); if (quadrosMs.length > 120) quadrosMs.shift(); if (dt < 240) nitidez(dt);
  }
  const chegou = ({ detail }) => { if (cliente) cliente.chegou(detail); };
  addEventListener("bp-vivo", chegou); if (jogo) document.documentElement.classList.add("nev-cheia"); arrumar(); requestAnimationFrame(quadro);
  // Para as provas medirem de fora: nada aqui muda o jogo.
  raiz.prova = () => ({ fase: dados.fase, r: dados.r, arena: dados.arena, eu, passo: cliente?.certo?.passo, visto: cliente?.visto.passo, agora: cliente?.tempo, pos: cliente?.pos.map((p) => [p.x, p.y, p.z]), vivos: cliente?.visto.j.map((j) => j.vivo), vidas: cliente?.visto.j.map((j) => j.vidas), bola: jogo ? cliente?.visto.j[eu].b : null, tiros: jogo ? cliente?.visto.j[eu].nTiro : null, der: jogo ? cliente?.visto.j[eu].nDer : null, corrige: cliente?.corrige, diferentes: cliente?.diferentes, nivel: cena?.nivel, chamadas: cena?.r.info.render.calls, triangulos: cena?.r.info.render.triangles, ms: quadrosMs.reduce((a, b) => a + b, 0) / (quadrosMs.length || 1) });
  raiz.mundo = () => cliente?.visto;
  return {
    atualizar(d) { const era = dados; dados = d; if (era.fase !== d.fase || era.r !== d.r || era.t0 !== d.t0) arrumar(); else if (d.fase === "pausa") mostrarPausa(); fecha.hidden = !d.chefe || d.fase !== "corrida"; },
    desmontar() { vivo = false; removeEventListener("bp-vivo", chegou); tela.removeEventListener("webglcontextlost", perdeu); vigia.disconnect(); controles?.soltar(); cena?.soltar(); calar(); document.documentElement.classList.remove("nev-cheia"); },
  };
}
