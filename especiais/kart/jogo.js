// A corrida neste aparelho: a rede, a câmera e tudo que fica por cima do 3D.
// Cada aparelho roda o mesmo motor da sala. `certo` é a corrida até onde a sala confirmou; `visto` é uma cópia adiantada até AGORA, com os meus
// comandos que ainda estão no caminho: por isso o kart obedece na hora, mesmo com a rede lenta.
import { gaveta } from "../../comum/gaveta.js?v=2917761bb5";
import { corDe, h } from "../../comum/h.js?v=2917761bb5";
import { projetar, seguidor } from "../../comum/seguir.js?v=2917761bb5";
import { Cena, NIVEIS } from "./cena.js?v=2917761bb5";
import { Controles, JEITOS } from "./controles.js?v=2917761bb5";
import { andar, B, CARGA, clonar, daFoto, jeito, KARTS, LARGA, PASSO, PILOTOS, pista, PODERES, resumo } from "./motor.js?v=2917761bb5";
import { TODAS } from "./pistas.js?v=2917761bb5";
import { calar, roncar, tocar } from "./som.js?v=2917761bb5";

export const SINAIS = ["👋 Oi!", "😂 Haha!", "👏 Boa!", "😱 Socorro!", "🔥 Estou chegando!", "🙏 Foi mal!"];
const RAD = Math.PI / 32768, lim = (v, a, b) => (v < a ? a : v > b ? b : v), curto = (a) => ((a + 98304) & 65535) - 32768;
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const tempo = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")},${String(Math.floor(ms / 10) % 100).padStart(2, "0")}`;
const poe = (el, v) => { if (el.textContent !== v) el.textContent = v; };
const guardado = (k) => { try { return localStorage.getItem(gaveta(k)); } catch { return null; } }, guarda = (k, v) => { try { localStorage.setItem(gaveta(k), v); } catch { /* gaveta cheia */ } };

/** A pista vista de cima, para votar e para o mapa. Devolve a folha e a conta que leva do mundo para ela. */
export function planta(q, lado, grosso = 1) {
  const p = pista(q), c = h("canvas", { width: lado, height: lado }), x = c.getContext("2d"); let a = 1e9, b = -1e9, d = 1e9, e = -1e9;
  if (p.arena) { a = -p.w; b = p.w; d = -p.h; e = p.h; } else for (const w of p.vias) for (let i = 0; i < w.n; i++) { a = Math.min(a, w.x[i]); b = Math.max(b, w.x[i]); d = Math.min(d, w.z[i]); e = Math.max(e, w.z[i]); }
  const m = lado * 0.09, k = (lado - m * 2) / Math.max(b - a, e - d), em = (X, Z) => [lado / 2 - (X - (a + b) / 2) * k, lado / 2 - (Z - (d + e) / 2) * k]; x.lineCap = x.lineJoin = "round";
  if (p.arena) { const [l, t] = em(b, e); x.fillStyle = "#ffffff38"; x.strokeStyle = "#fff"; x.lineWidth = lado * 0.02; x.beginPath(); x.roundRect(l, t, (b - a) * k, (e - d) * k, lado * 0.05); x.fill(); x.stroke(); x.fillStyle = "#ffffffa0"; for (const o of p.obst) { const [X, Y] = em(o.x, o.z); x.beginPath(); x.arc(X, Y, Math.max(2, o.r * k), 0, 7); x.fill(); } }
  else { for (const [cor, g] of [["#0b1330", 0.085], ["#ffffff", 0.05]]) for (const w of [...p.vias].reverse()) { x.strokeStyle = cor; x.lineWidth = lado * g * grosso * (w.fechada ? 1 : 0.6); x.beginPath(); for (let i = 0; i < w.n; i += 2) x.lineTo(...em(w.x[i], w.z[i])); if (w.fechada) x.closePath(); x.stroke(); } const [X, Y] = em(p.vias[0].x[0], p.vias[0].z[0]); x.fillStyle = "#ff5a4f"; x.beginPath(); x.arc(X, Y, lado * 0.045 * grosso, 0, 7); x.fill(); }
  return { c, em };
}

let novoRecorde = 0; // vale para a tela do fim, que pode ser outra no mesmo aparelho
export function abrir(raiz, dados, api, fraco, perdeu) {
  const eu = dados.eu, jogo = eu >= 0, tela = h("canvas", { class: "kart-tela", "aria-label": jogo ? "A corrida. Arraste o dedo para virar." : "A corrida" }), painel = h("div", { class: "kart-painel" });
  raiz.append(tela, painel); let nivel = Math.min(NIVEIS.length - 1, +(guardado("kart-nivel") ?? 1) + fraco), fixo = guardado("kart-fixo") !== null; if (fixo) nivel = +guardado("kart-fixo");
  const cena = new Cena(tela); let vivo = true, quadro = 0, fase = null, parte = null, larg = 1, alto = 1, antesT = 0;
  const caiu = (e) => { e.preventDefault(); if (vivo) { tela.style.visibility = "hidden"; perdeu(); } }; tela.addEventListener("webglcontextlost", caiu);
  const medir = () => { const r = tela.getBoundingClientRect(); if (!r.width || !r.height) return; larg = r.width; alto = r.height; cena.tamanho(larg, alto, nivel); parte?.medir?.(); }, vigia = new ResizeObserver(medir); vigia.observe(raiz);
  // Aparelho lento baixa sozinho a nitidez e a distância; se sobrar folga por um bom tempo, sobe de novo, uma vez só.
  let soma = 0, conta = 0, sobra = 0, subiu = false, foiAgora = 0;
  function medirQuadros(ms, agora) { if (fixo || ms > 400 || document.hidden || agora - foiAgora < 1200) { soma = conta = 0; return; } soma += ms; if (++conta < 45) return; const m = soma / conta; soma = conta = 0; if (m > 25 && nivel < NIVEIS.length - 1) { nivel += m > 45 && nivel < 3 ? 2 : 1; sobra = 0; } else if (m < 17.5 && nivel > 0 && !subiu && ++sobra > 8) { nivel--; subiu = true; } else return; foiAgora = agora; guarda("kart-nivel", nivel); cena.tamanho(larg, alto, nivel); }
  function rodar(em) { if (!vivo) return; quadro = requestAnimationFrame(rodar); const ms = em - antesT; antesT = em; if (!parte) return; const dt = lim(ms / 1000, 0.001, 0.1); medirQuadros(ms, em); parte.quadro(dt, em); }
  const nomeDe = (i) => dados.gente[i].nome, corDeQuem = (i) => (dados.equipes ? dados.times[dados.lados[i]].cor : corDe(dados.gente[i].boneco)), paraCena = (i, so) => { const g = (so ?? dados.gente)[i]; return { k: g.k, p: g.p, robo: !g.id, nome: g.nome, cor: corDeQuem(i), aro: dados.equipes ? dados.times[dados.lados[i]].cor : i === eu ? "#ffe07a" : null }; };
  const botao = (cl, txt, f, extra = {}) => h("button", { type: "button", class: cl, onclick: f, ...extra }, txt);

  // ================= escolher o piloto e o kart =================
  function escolha() {
    const antes = {}, meu = () => dados.gente[eu], relogio = h("b", { class: "kart-falta" }), nomes = h("div", { class: "kart-nomes" }), pistas = h("div", { class: "kart-pistas" }), quem = h("p", { class: "kart-quem" }); let pr = null, barras = null, linhas = null, facil = null;
    const roda = (tipo, d) => { const k = tipo === "kart" ? "k" : "p"; meu()[k] = (meu()[k] + d + 8) % 8; api.enviar(tipo, meu()[k]); tocar("roda"); pintar(); };
    if (jogo) {
      linhas = ["piloto", "kart"].map((t) => { const n = h("b"), j = h("small"); return { t, n, j, el: h("div", { class: "kart-troca" }, botao("bt", "◀", () => roda(t, -1), { "aria-label": `${t} anterior` }), h("span", {}, n, j), botao("bt", "▶", () => roda(t, 1), { "aria-label": `próximo ${t}` })) }; });
      barras = ["Velocidade", "Arrancada", "Curva", "Peso"].map((n) => { const i = h("i"); return { i, el: h("label", {}, n, h("u", {}, i)) }; }); facil = botao("bt kart-facil", "", () => { meu().fa = !meu().fa; api.enviar("facil", meu().fa); pintar(); }); pr = botao("bt forte kart-pronto", "Pronto", () => { meu().pronto = !meu().pronto; api.enviar("pronto", meu().pronto); pintar(); });
      painel.append(h("div", { class: "kart-escolhe kart-rola" }, linhas.map((l) => l.el), h("div", { class: "kart-barras" }, barras.map((b) => b.el)), pistas, h("div", { class: "kart-fecho" }, facil, pr), quem), relogio);
    } else painel.append(h("div", { class: "kart-tvescolhe" }, h("h2", {}, dados.modo === "batalha" ? "🎈 Batalha de balões" : dados.modo === "copa" ? "🏆 Copa de 4 corridas" : dados.modo === "relogio" ? "⏱️ Contra o relógio" : "🏁 Grande corrida"), nomes, pistas, quem), relogio);
    function vitrine() { const s = JSON.stringify(jogo ? [meu().k, meu().p] : dados.gente.map((g) => [g.k, g.p])); if (s === antes.v) return; antes.v = s; cena.vitrine(jogo ? [paraCena(eu)] : dados.gente.map((_, i) => paraCena(i))); }
    function pintar() {
      vitrine(); const votos = dados.cands.map((_, j) => dados.gente.filter((g) => g.id && g.voto === j).length);
      const s = JSON.stringify([dados.cands, dados.proxima, votos, jogo && meu().voto]); if (s !== antes.p) { antes.p = s; pistas.replaceChildren(...cartoes(dados.cands.length ? dados.cands : dados.proxima >= 0 ? [dados.proxima] : [], votos)); }
      if (jogo) { const g = meu(), a = PILOTOS[g.p], b = KARTS[g.k]; poe(linhas[0].n, a.nome); poe(linhas[0].j, "Piloto"); poe(linhas[1].n, b.nome); poe(linhas[1].j, b.jeito); jeito(g.k, g.p).forEach((v, i) => { barras[i].i.style.width = `${lim(50 + v * 15, 8, 100)}%`; }); facil.textContent = g.fa ? "🙋 Fácil ligado: ajuda na pista" : "🙋 Fácil: desligado"; facil.classList.toggle("sim", g.fa); pr.textContent = g.pronto ? "✓ Pronto! Esperando" : "Pronto"; pr.classList.toggle("foi", g.pronto); }
      else { const t = JSON.stringify(dados.gente.map((g) => [g.nome, g.pronto, g.k, g.p])); if (t !== antes.n) { antes.n = t; nomes.replaceChildren(...dados.gente.map((g, i) => h("span", { style: `--cor:${corDeQuem(i)}` }, h("b", {}, g.nome + (g.id ? "" : " 🤖")), h("small", {}, `${PILOTOS[g.p].nome} no ${KARTS[g.k].nome}`), g.id && g.pronto ? h("i", {}, "✓") : null))); nomes.style.setProperty("--n", dados.gente.length <= 4 ? dados.gente.length : Math.ceil(dados.gente.length / 2)); } }
      const f = dados.gente.filter((g) => g.id && !g.pronto).length; poe(quem, f && (!jogo || meu().pronto) ? `Falta${f > 1 ? "m" : ""} ${f} pessoa${f > 1 ? "s" : ""}.` : "");
    }
    pintar(); return { atualizar: pintar, quadro(dt) { contar(relogio); const cobre = painel.firstChild.getBoundingClientRect(), r = tela.getBoundingClientRect(), deitado = r.width > r.height; if (jogo && deitado) { cena.cam.setViewOffset(r.width, r.height, r.width * 0.24, 0, r.width, r.height); cena.desenharVitrine(dt, 0.02); } else { if (jogo) cena.cam.clearViewOffset(); else cena.cam.clearViewOffset(); cena.desenharVitrine(dt, jogo ? lim(cobre.height / r.height, 0, 0.75) : lim((r.bottom - nomes.getBoundingClientRect().top) / r.height, 0.2, 0.75)); } }, soltar() { cena.cam.clearViewOffset(); } };
  }
  function cartoes(lista, votos) { return lista.map((q, j) => { const t = TODAS[q], voto = dados.cands.length > 0, el = h(voto && jogo ? "button" : "div", { class: "kart-carta" + (voto && jogo && dados.gente[eu].voto === j ? " meu" : ""), ...(voto && jogo ? { type: "button", onclick: () => { dados.gente[eu].voto = j; api.enviar("voto", j); parte?.atualizar(); } } : {}) }, planta(q, 128).c, h("b", {}, `${t.emoji} ${t.nome}`), voto && votos[j] ? h("i", {}, "🗳️ " + votos[j]) : null); return el; }); }
  function contar(el) { const s = dados.prazo ? Math.max(0, Math.ceil((dados.prazo - api.agora()) / 1000)) : null; poe(el, s === null || s > 99 ? "" : String(s)); }

  // ================= a tabela entre as corridas e o pódio =================
  function tabela() {
    const fim = dados.fase === "fim", geral = fim ? [] : [...dados.ordem].sort((a, b) => dados.soma[b] - dados.soma[a]), tres = (fim ? dados.podio : geral.slice(0, 3)).filter((i) => i >= 0), relogio = h("b", { class: "kart-falta" }), pistas = h("div", { class: "kart-pistas" }); cena.vitrine(tres.map((i) => paraCena(i)), true); let pr = null; let antes = "";
    if (!fim) {
      const batalha = dados.cfg.modo === "batalha", linhas = geral.map((i, l) => h("li", { class: i === eu ? "eu" : "", style: `--cor:${corDeQuem(i)}` }, h("i", {}, `${l + 1}º`), h("span", {}, nomeDe(i) + (dados.gente[i].id ? "" : " 🤖")), h("small", {}, batalha ? "" : dados.tempos[i] ? tempo(dados.tempos[i]) : ""), h("em", {}, `+${dados.ganho[i]}`), h("b", {}, String(dados.soma[i]))));
      if (jogo) pr = botao("bt forte kart-pronto", "Pronto", () => { dados.gente[eu].pronto = true; api.enviar("pronto"); parte.atualizar(); });
      const times = dados.equipes ? h("p", { class: "kart-times" }, dados.times.map((t, l) => h("b", { style: `--cor:${t.cor}` }, `${t.nome} ${dados.soma.reduce((a, x, i) => a + (dados.lados[i] === l ? x : 0), 0)}`))) : null;
      painel.append(h("div", { class: "kart-tabela" + (linhas.length > 8 ? " muitos" : "") }, h("h2", {}, dados.etapa > 1 ? `Copa depois de ${dados.etapa} de ${dados.etapas}` : `Corrida 1 de ${dados.etapas}`), times, h("ol", { class: "kart-rola" }, linhas), h("div", { class: "kart-depois" }, pistas, pr)), relogio); painel.querySelector("li.eu")?.scrollIntoView({ block: "nearest" }); tocar("chega");
    }
    else if (novoRecorde && dados.cfg.modo === "relogio") painel.append(h("b", { class: "kart-recorde" }, `⏱️ Novo recorde seu: ${tempo(novoRecorde)}`));
    const pintar = () => { if (fim) return; const votos = dados.cands.map((_, j) => dados.gente.filter((g) => g.id && g.voto === j).length), s = JSON.stringify([dados.cands, dados.proxima, votos, jogo && dados.gente[eu].voto]); if (s !== antes) { antes = s; pistas.replaceChildren(h("span", {}, dados.cands.length ? "Vote na próxima" : "A próxima"), ...cartoes(dados.cands.length ? dados.cands : dados.proxima >= 0 ? [dados.proxima] : [], votos)); } if (pr) { pr.textContent = dados.gente[eu].pronto ? "✓ Pronto! Esperando" : "Pronto"; pr.classList.toggle("foi", dados.gente[eu].pronto); } };
    pintar(); return { atualizar: pintar, quadro(dt) { contar(relogio); const r = tela.getBoundingClientRect(), deitado = r.width > r.height; if (fim) return cena.desenharVitrine(dt, 0); if (deitado) { cena.cam.setViewOffset(r.width, r.height, r.width * 0.25, 0, r.width, r.height); cena.larg = 17.5; cena.desenharVitrine(dt, 0.05); } else cena.desenharVitrine(dt, 0.66); }, soltar() { cena.cam.clearViewOffset(); } };
  }

  // ================= a corrida =================
  function corrida() {
    const cfg = dados.cfg, T = TODAS[cfg.pista], p = pista(cfg.pista), batalha = cfg.modo === "batalha", sos = cfg.modo === "relogio", gente = dados.gente, n = gente.length, meuT0 = dados.t0;
    // o meu melhor tempo nesta pista, gravado neste aparelho
    const chaveF = "kart-f-" + T.id; let recorde = null; if (sos && jogo) try { recorde = JSON.parse(guardado(chaveF)); if (!Array.isArray(recorde?.c) || !(recorde.t > 0)) recorde = null; } catch { recorde = null; }
    if (jogo) novoRecorde = 0; const trilha = [], naCena = gente.map((_, i) => ({ ...paraCena(i), vulto: sos && i !== eu && jogo })); if (recorde) naCena.push({ k: recorde.k, p: recorde.p, nome: "Seu recorde", cor: "#fff3dc", aro: "#8fffd0", vulto: true });
    if (jogo) cena.cam.clearViewOffset(); else cena.cam.setViewOffset(larg, alto, -larg * 0.07, 0, larg, alto); cena.abrir(cfg.pista, naCena, batalha); cena.tamanho(larg, alto, nivel);

    // ---------- por cima do 3D ----------
    const lugar = h("b", { class: "kart-lugar" }), voltas = h("b", { class: "kart-voltas" }), relogio = h("b", { class: "kart-relogio" }), aviso = h("div", { class: "kart-aviso", role: "status", hidden: true }), grande = h("div", { class: "kart-grande", hidden: true }), contra = h("div", { class: "kart-contra", hidden: true }, "↩ Contramão"), suja = h("div", { class: "kart-suja", hidden: true }), veloz = h("div", { class: "kart-veloz" }), lista = h("ol", { class: "kart-lista" }), falas = h("div", { class: "kart-falas" });
    const PX = 220, mapa = h("canvas", { class: "kart-mapa", width: PX, height: PX, "aria-hidden": "true" }), fundo = planta(cfg.pista, PX), mx = mapa.getContext("2d"), titulo = h("div", { class: "kart-titulo" }, h("small", {}, dados.etapas > 1 ? `Corrida ${dados.etapa + 1} de ${dados.etapas}` : batalha ? "Arena" : `${cfg.voltas} voltas`), h("b", {}, `${T.emoji} ${T.nome}`));
    let ctl = null, menu = null, assiste = null;
    if (jogo) {
      ctl = new Controles(raiz, { mudou: (c) => mandar(c), usar: (tras) => { const k = visto?.k[eu]; if (!k?.it || k.ro || k.fim) return; const pt = PODERES[k.it].tras, t = tras === null ? !!pt : tras; pulso = t ? B.TRAS : B.USA; mandar(ctl.codigo, true); } });
      const sinais = h("div", { class: "kart-sinais", hidden: true }, SINAIS.map((s, i) => botao("bt", s, () => { api.enviar("sinal", i); sinais.hidden = true; }))), ajustes = h("div", { class: "kart-ajustes", hidden: true });
      const vestir = () => ajustes.replaceChildren(h("b", {}, "Como virar"), ...JEITOS.map(([id, nome]) => botao("bt" + (ctl.jeito === id ? " sim" : ""), nome, async () => { if (!(await ctl.trocar(id))) avisar("Este aparelho não deixou usar a inclinação.", 2500); vestir(); })), botao("bt" + (dados.gente[eu].fa ? " sim" : ""), dados.gente[eu].fa ? "🙋 Fácil ligado" : "🙋 Fácil desligado", () => { dados.gente[eu].fa = !dados.gente[eu].fa; api.enviar("facil", dados.gente[eu].fa); vestir(); }), dados.chefe ? botao("bt kart-acabar", "🏁 Acabar agora", (e) => { const b = e.currentTarget; if (b.dataset.certeza) { ajustes.hidden = true; return api.enviar("acabar"); } b.dataset.certeza = 1; b.textContent = "🏁 Toque de novo para acabar"; }) : null);
      menu = h("div", { class: "kart-menu" }, botao("bt", "💬", () => { sinais.hidden = !sinais.hidden; ajustes.hidden = true; }, { "aria-label": "Mandar um sinal" }), botao("bt", "⚙️", () => { ajustes.hidden = !ajustes.hidden; sinais.hidden = true; vestir(); }, { "aria-label": "Ajustes" })); assiste = botao("bt kart-assiste", "👀 Ver outro", () => { segue = (segue + 1) % n; }, { hidden: true });
      painel.append(veloz, suja, ...ctl.nos, h("div", { class: "kart-alto" }, lugar, h("span", {}, voltas, relogio)), mapa, menu, sinais, ajustes, falas, assiste, contra, aviso, grande, titulo);
    } else painel.append(lista, h("div", { class: "kart-tvalto" }, titulo, voltas, relogio), mapa, falas, aviso, grande);

    // ---------- a rede ----------
    let certo = null, visto = null, antes = null, minhas = [], seq = null, pediu = 0, vistoAte = 0, tempoC = null, ultimo = null, corrige = 0, acabou = false, recebeu = 0; const cmds = new Map(), desvio = gente.map(() => ({ x: 0, y: 0, z: 0, a: 0 })), pos = naCena.map((_, i) => ({ x: 0, y: 0, z: 0, a: 0, k: null, some: i >= n })), coisasAntes = new Map(), coisas = new Map();
    const agoraP = () => (api.agora() - dados.t0) / PASSO;
    function pedir() { if (acabou || performance.now() - pediu < 700) return; pediu = performance.now(); api.enviar("vivo"); }
    const guardar = (q, i, c) => { if (!cmds.has(q)) cmds.set(q, []); cmds.get(q).push([i, c]); if (i === eu) { const j = minhas.findIndex((m) => m.c === c); if (j >= 0) minhas.splice(0, j + 1); } };
    function chegou({ detail: m }) {
      if (acabou || !vivo) return; recebeu = performance.now();
      if (m.f) { if (m.c !== undefined && m.c !== dados.etapa) return; certo = daFoto(cfg, m.f); cmds.clear(); for (let i = 0; i < m.e.length; i += 3) guardar(m.e[i], m.e[i + 1], m.e[i + 2]); }
      else { if (!certo) return pedir(); if (seq !== null && m.s !== seq + 1) { seq = null; certo = null; return pedir(); } for (let i = 0; i < (m.e?.length ?? 0); i += 3) guardar(m.p + m.e[i], m.e[i + 1], m.e[i + 2]); }
      seq = m.s; while (certo.passo < m.p) { const q = certo.passo + 1; andar(certo, cmds.get(q)); cmds.delete(q); gravar(q); } const fui = jogo && certo.k[eu].fim; if (fui && certo.passo - fui < 60) { chegar(certo.k[eu].pos); if (!salvou) salvarRecorde(fui); }
      for (let i = 0; i < (m.z?.length ?? 0); i += 2) falou(m.z[i], m.z[i + 1]);
      if (m.h !== undefined && m.h !== resumo(certo)) { console.warn("kart: a corrida daqui ficou diferente da sala; pedindo outra"); raiz.dataset.diferente = 1 + +(raiz.dataset.diferente ?? 0); certo = null; pediu = 0; return pedir(); }
      refazer();
    }
    /** Refaz o adiantado, do confirmado até agora. O que mudou de lugar escorrega em vez de pular. */
    function refazer() {
      if (!certo) return; const era = visto && pos.slice(0, n).map((o) => ({ x: o.x, y: o.y, z: o.z, a: o.a })); minhas = minhas.filter((m) => m.p > certo.passo - 25); visto = clonar(certo); antes = null; ate(Math.floor(tempoC ?? agoraP()) + 1); if (!era) return; for (const d of desvio) d.x = d.y = d.z = d.a = 0; ler();
      for (let i = 0; i < n; i++) { const o = pos[i], d = desvio[i], ex = era[i].x - o.x, ey = era[i].y - o.y, ez = era[i].z - o.z, l = Math.hypot(ex, ez); if (l < 9 && l > 0) { d.x = ex; d.y = ey; d.z = ez; d.a = curto(era[i].a - o.a); if (Math.abs(d.a) > 12000) d.a = 0; } if (i === eu && l < 9) corrige = Math.max(corrige, l); } ler();
    }
    function ate(q) {
      q = Math.min(q, certo.passo + 30); while (visto.passo < q) { const s = visto.passo + 1, cs = [...(cmds.get(s) ?? [])]; for (const m of minhas) if (Math.max(m.p, certo.passo + 1) === s) cs.push([eu, m.c]); if (s === q) { antes = visto.k.map((k) => ({ x: k.x, y: k.y, z: k.z, a: k.a })); coisasAntes.clear(); for (const c of visto.coisas) coisasAntes.set(c.id, { x: c.x, y: c.y, z: c.z }); } andar(visto, cs); if (s > vistoAte) { vistoAte = s; for (const e of visto.ev) aconteceu(e); } }
    }
    function ler() {
      if (!visto) return; const f = lim((tempoC ?? agoraP()) - visto.passo + 1, 0, 1);
      for (let i = 0; i < n; i++) { const k = visto.k[i], a = antes?.[i] ?? k, d = desvio[i], o = pos[i], pulo = Math.abs(k.x - a.x) + Math.abs(k.z - a.z) > 6; const g = pulo ? 1 : f; o.x = a.x + (k.x - a.x) * g + d.x; o.y = a.y + (k.y - a.y) * g + d.y; o.z = a.z + (k.z - a.z) * g + d.z; o.a = (pulo ? k.a : a.a + curto(k.a - a.a) * f) + d.a; o.k = k; const w = p.arena ? null : p.vias[k.via]; o.chao = !w ? 0 : w.vao[k.i] || (w.borda[k.i] === 1 && Math.abs(k.d) > w.l + 0.6) ? w.y[k.i] - 40 : k.ar ? w.y[k.i] + (Math.abs(k.d) < w.l ? w.alto[k.i] : 0) : o.y; }
      coisas.clear(); for (const c of visto.coisas) { const a = coisasAntes.get(c.id); if (a && Math.abs(a.x - c.x) + Math.abs(a.z - c.z) < 5) coisas.set(c.id, { x: a.x + (c.x - a.x) * f, y: a.y + (c.y - a.y) * f, z: a.z + (c.z - a.z) * f }); }
      if (recorde) { const o = pos[n], s = ((tempoC ?? 0) - LARGA) / 5, i = Math.floor(s), a = recorde.c[i], b = recorde.c[i + 1]; o.some = !a || !b || s < 0; if (!o.some) { const g = s - i; o.x = a[0] + (b[0] - a[0]) * g; o.y = a[1] + (b[1] - a[1]) * g; o.z = a[2] + (b[2] - a[2]) * g; o.a = a[3] + curto(b[3] - a[3]) * g; o.chao = o.y; o.k = PARADO; } }
    }
    const PARADO = { g: 0, dr: 0, v: 20, ar: 0, vy: 0, gi: 0, pi: 0, tr: 0, so: 0, tu: 0, fg: 0, es: 0, res: 0, bal: 0, ca: 0, d: 0, i: 0, via: 0 };
    /** O caminho do fantasma vem da corrida confirmada pela sala, no lugar certo da lista mesmo se faltar um pedaço. */
    function gravar(s) { if (!sos || !jogo || s < LARGA || (s - LARGA) % 5) return; const k = certo.k[eu]; if (!k.fim || s - k.fim < 6) trilha[(s - LARGA) / 5] = [+k.x.toFixed(1), +k.y.toFixed(1), +k.z.toFixed(1), k.a]; }

    // ---------- o que eu mando ----------
    let ultC = 7, ultEm = 0, depois = 0, pulso = 0;
    function mandar(c, ja = false) {
      if (!certo || acabou || !jogo) return; const agora = performance.now(); if (c === ultC && !pulso) return; const so = !ja && (c & ~15) === (ultC & ~15) && !pulso; clearTimeout(depois);
      if (so && agora - ultEm < 80) { depois = setTimeout(() => mandar(ctl.codigo), 82 - (agora - ultEm)); return; } // só virar: até 12 vezes por segundo; botão vai na hora
      ultC = c; ultEm = agora; const cod = c | pulso, q = Math.max(1, Math.floor(Math.max(tempoC ?? -1e9, agoraP())) + 1); pulso = 0; minhas.push({ p: q, c: cod }); api.enviar("guia", [q, cod]); raiz.dataset.virou = agora; refazer();
    }

    // ---------- o que acontece vira som, tremida e enfeite ----------
    let quedas = 0, avisoAte = 0, grandeAte = 0, treme = 0, segue = jogo ? eu : 0, olha = null; const ja = new Map(), falando = new Map();
    const avisar = (t, dura = 1600) => { poe(aviso, t); aviso.hidden = false; avisoAte = performance.now() + dura; }, gritar = (t, dura = 900, cl = "") => { grande.className = "kart-grande " + cl; grande.textContent = t; grande.hidden = false; grande.style.animation = "none"; void grande.offsetWidth; grande.style.animation = ""; grandeAte = performance.now() + dura; };
    function falou(i, s) { if (!SINAIS[s] || !gente[i]) return; falando.get(i)?.remove(); const b = h("p", { style: `--cor:${corDeQuem(i)}` }, h("b", {}, nomeDe(i)), " " + SINAIS[s]); falando.set(i, b); falas.append(b); while (falas.children.length > 3) falas.firstChild.remove(); setTimeout(() => b.remove(), 3500); if (i !== eu) tocar("sinal", 0.6); }
    function aconteceu(e) {
      const i = e.i ?? -1, chave = e.t + i, s = vistoAte; if (i >= 0 && s - (ja.get(chave) ?? -99) < 10) return; ja.set(chave, s); const o = i >= 0 ? pos[i] : null, k = i >= 0 ? visto.k[i] : null, meu = i === (jogo ? eu : segue), alvo = pos[segue], d = k ? Math.hypot(k.x - alvo.x, k.z - alvo.z) : e.x !== undefined ? Math.hypot(e.x - alvo.x, e.z - alvo.z) : 0, vol = meu ? 1 : Math.max(0, 0.6 - d / 45); if (d > 60 && !["chega"].includes(e.t)) return; const X = k?.x ?? e.x, Y = k?.y ?? 0, Z = k?.z ?? e.z; void o;
      const som = (n) => vol > 0.04 && tocar(n, vol), eMeu = jogo && i === eu;
      switch (e.t) {
        case "pula": som("pula"); break; case "turbo": case "largou": som("turbo"); if (e.t === "largou" && eMeu) avisar("🔥 Largada perfeita!"); break; case "solta": som("solta"); cena.estouro(X, Y, Z, [[1, 0.8, 0.3], [1, 1, 1]], 8, 4); if (eMeu) vibra(12 * e.n); break;
        case "vacuo": som("vacuo"); if (eMeu) avisar("💨 Vácuo!", 900); break; case "manobra": som("roda"); if (eMeu) avisar("🤸 Manobra!", 800); break;
        case "bate": som("bate"); cena.estouro(X, Y, Z, [[1, 0.85, 0.25], [1, 0.45, 0.35], [1, 1, 1]], 18, 7); if (eMeu) { vibra([40, 30, 40]); treme = 0.5; if (e.por >= 0 && e.por !== eu) avisar(`${PODERES.find((x) => x?.id === e.que)?.emoji ?? "💥"} ${nomeDe(e.por)} pegou você`, 1500); } else if (jogo && e.por === eu) { avisar(`🎯 Você pegou ${nomeDe(i)}`, 1300); vibra(20); } if (batalha) { som("estoura"); cena.estouro(X, Y + 1.8, Z, [[1, 0.4, 0.5], [0.4, 0.8, 1], [1, 0.9, 0.3]], 14, 6); } break;
        case "zerou": if (eMeu) avisar("Sem balões! Você volta com 3.", 2200); break; case "salvo": som("salvo"); if (eMeu) avisar("🫧 A bolha salvou você", 1300); break; case "cai": som("cai"); if (this_mar()) cena.estouro(X, p.arena ? 0 : p.vias[k.via].y[k.i] - 3, Z, cena.mundo.C.mar ? [[1, 1, 1], [0.7, 0.9, 1]] : [[1, 1, 1]], 18, 6); if (eMeu) { vibra(60); if (++quedas === 3 && !k.fa) avisar("🙋 Dica: ligue o Fácil em ⚙️ e o kart não cai mais", 3500); } break;
        case "mureta": som("mureta"); if (eMeu) vibra(15); break; case "encosta": tocar("encosta", vol); break; case "caixa": if (meu) tocar("caixa"); { const c = p.caixas[e.c]; cena.estouro(c.x, c.y + 0.6, c.z, [[0.5, 0.42, 1], [1, 0.8, 0.25]], 14, 5); } break;
        case "usa": { const id = PODERES[e.it].id; som({ pimenta: "turbo", trio: "turbo", foguete: "solta", piao: "mola", buzina: "buzina", ima: "vacuo", bolha: "salvo" }[id] ?? "joga"); if (id === "buzina") cena.estouro(X, Y, Z, [[1, 1, 1], [1, 0.9, 0.4]], 26, 12); if (!jogo && meu) avisar(`${PODERES[e.it].emoji} ${nomeDe(i)}: ${PODERES[e.it].nome}`, 1300); break; }
        case "suja": som("suja"); if (eMeu) sujar(); break; case "dorme": som("dorme"); if (eMeu) avisar("😴 Que sono...", 1500); break; case "mola": case "boing": som("mola"); break; case "pousa": if (e.f > 16) som("mureta"); break; case "quica": tocar("encosta", vol); break; case "escorrega": som("roda"); break;
        case "volta": if (eMeu) { const u = e.n === cfg.voltas - 1; tocar(u ? "ultima" : "volta"); gritar(u ? "Última volta!" : tempo(e.tempo * PASSO), 1500, "kg-medio"); } break;
        case "chega": if (eMeu) chegar(e.pos); else if (!jogo && e.pos < 3) { tocar("chega", 0.7); avisar(`🏁 ${nomeDe(i)} chegou em ${e.pos + 1}º`, 2200); } break;
      }
    }
    const this_mar = () => !!cena.mundo;
    let cheguei = false, salvou = false;
    function chegar(q) { if (cheguei) return; cheguei = true; tocar("chega"); vibra([30, 40, 80]); gritar(sos && n < 3 ? "Chegou!" : `${q + 1}º lugar!`, 2600); }
    function salvarRecorde(fim) {
      salvou = true; if (!sos) return; const t = (fim - LARGA) * PASSO; if (recorde && recorde.t <= t) return; let falta = 0; // quem recarregou no meio não tem o caminho inteiro
      for (let i = 0; i <= (fim - LARGA) / 5; i++) if (trilha[i]) falta = 0; else if (!i || ++falta > 15) return; else trilha[i] = trilha[i - 1];
      novoRecorde = t; guarda(chaveF, JSON.stringify({ t, k: gente[eu].k, p: gente[eu].p, c: trilha })); setTimeout(() => vivo && avisar(recorde ? "⏱️ Novo recorde seu!" : "⏱️ Seu fantasma ficou gravado", 2500), 900);
    }
    function sujar() { const c = ["#7ddb6a", "#ff8fbf", "#ffd23d"]; suja.replaceChildren(...Array.from({ length: 7 }, (_, i) => h("i", { style: `left:${8 + ((i * 37) % 84)}%;top:${10 + ((i * 53) % 62)}%;--t:${0.7 + ((i * 7) % 5) * 0.22};background:${c[i % 3]}` }))); }

    // ---------- a câmera ----------
    const cam = { x: 0, y: 0, z: 0, a: 0, alt: 0, fov: 64, perto: 1, pronta: false }, tv = { em: -99, tipo: 0, quem: Math.max(0, gente.findIndex((g) => g.id)), corte: true }, V = cena.V;
    const seg = jogo ? null : seguidor({ tela, dentro: raiz, gente, cores: gente.map((_, i) => corDeQuem(i)), podem: () => (visto ? gente.map((_, i) => i) : []), ponto: (i) => projetar(cena.cam, tela, pos[i].x, pos[i].y + 0.8, pos[i].z), aoMudar: () => { tv.em = -999; } });
    function seguir(o, dt) {
      const k = o.k, pe = larg < alto, dist = pe ? 7.4 : 6.3, sobe = pe ? 3.9 : 2.9; if (!cam.pronta) { cam.a = o.a; cam.alt = o.y; cam.pronta = true; }
      const quer = k.gi || k.res ? cam.a : k.dr ? o.a - k.dr * -900 : o.a; cam.a += curto(quer - cam.a) * (1 - Math.exp(-dt * (k.v < 2 ? 3 : 6.5))); cam.alt += (o.y - cam.alt) * (1 - Math.exp(-dt * (o.y < cam.alt && k.ar ? 3 : 9))); if (k.y < -20 || k.res > 26) cam.alt += 0; const rapido = k.tu || k.fg ? 1 : 0; cam.fov += ((pe ? 74 : 62) + rapido * 11 - cam.fov) * (1 - Math.exp(-dt * 5));
      const s = Math.sin(cam.a * RAD), c = Math.cos(cam.a * RAD), t = (treme = Math.max(0, treme - dt)) * 0.5; let D = dist, H = sobe, giro = 0; const v = visto.passo + 0; void v;
      const abre = lim(1 - (tempoC ?? 0) / 52, 0, 1); if (abre > 0) { const e = abre * abre * (3 - 2 * abre); D += e * 26; H += e * 15; giro = e * 2.6; } else if (k.fim && !assiste?.dataset.livre) { giro = (tempoC - k.fim) * 0.012; }
      const S = Math.sin(cam.a * RAD + giro), C = Math.cos(cam.a * RAD + giro);
      let cabe = D; for (const b of p.obst) { const X = b.x - o.x, Z = b.z - o.z, l = -X * S - Z * C, r = b.r + 1.1, q = r * r - (X * X + Z * Z - l * l); if (l > 0 && q > 0) cabe = Math.min(cabe, l - Math.sqrt(q)); } // nada fica entre a câmera e o kart
      cabe = Math.max(2.6, cabe) / D; cam.perto = cabe < cam.perto ? cabe : cam.perto + (cabe - cam.perto) * (1 - Math.exp(-dt * 3)); D *= cam.perto; H += (1 - cam.perto) * 1.6; cena.cam.position.set(o.x - S * D + Math.sin(performance.now() / 23) * t, cam.alt + H + Math.sin(performance.now() / 31) * t, o.z - C * D); cena.cam.fov = cam.fov; cena.cam.updateProjectionMatrix(); const f = giro ? 0 : 4.5; cena.cam.lookAt(V.set(o.x + s * f, cam.alt + (pe ? 1.2 : 1.35), o.z + c * f));
    }
    /** Na TV, a câmera procura a disputa entre as pessoas de verdade: de preferência colada, de preferência na frente. Se alguém foi escolhido, fica atrás dele. */
    function dirigir(dt) {
      const t = tempoC ?? 0, ks = visto.k, fixo = seg.alvo(); if (fixo >= 0) { if (tv.quem !== fixo || tv.tipo) { tv.corte = true; cam.pronta = false; } tv.quem = fixo; tv.tipo = 0; tv.em = t; } else if (t - tv.em > (tv.tipo === 2 ? 110 : 190) || (ks[tv.quem].fim && t - tv.em > 60)) {
        let m = -1e9, q = 0; const pess = ks.filter((k) => gente[k.le].id), l = pess.length ? pess : ks; for (const k of l) { let v = (gente[k.le].id ? 6 : 0) - k.pos * 0.7 - (k.le === tv.quem ? 5 : 0) - (k.fim ? 20 : 0) + (k.fg || k.pi ? 4 : 0) + ((visto.passo * 7 + k.le * 13) % 5) * 0.6; for (const o of ks) if (o !== k) { const d = Math.hypot(o.x - k.x, o.z - k.z); if (d < 9) v += gente[o.le].id ? 4 : 1.6; } if (v > m) { m = v; q = k.le; } }
        tv.quem = q; tv.tipo = batalha ? (tv.tipo + 1) % 2 : (tv.tipo + 1) % 4; tv.em = t; tv.corte = true; cam.pronta = false; const k = ks[q]; if (tv.tipo === 2) { const w = p.vias[k.via], j = w.fechada ? (k.i + 24) % w.n : Math.min(w.n - 1, k.i + 24), s = Math.sign(k.d || 1), d = s * (w.l + w.beira + 1.5); tv.p = [w.x[j] - w.tz[j] * d, w.y[j] + 3.2, w.z[j] + w.tx[j] * d]; }
      }
      segue = tv.quem; const o = pos[segue], s = Math.sin(o.a * RAD), c = Math.cos(o.a * RAD), P = cena.cam.position; if (t < 52 || tv.tipo === 0) { seguir(o, dt); return; } let x, y, z, fov = 52;
      if (tv.tipo === 1) { x = o.x + s * 9 + c * 3; y = o.y + 3; z = o.z + c * 9 - s * 3; } else if (tv.tipo === 2) { [x, y, z] = tv.p; fov = 44; } else { x = o.x - s * 12 - c * 5; y = o.y + 9; z = o.z - c * 12 + s * 5; }
      const f = tv.corte ? 1 : 1 - Math.exp(-dt * 4); if (tv.corte) olha = null; tv.corte = false; P.set(P.x + (x - P.x) * f, P.y + (y - P.y) * f, P.z + (z - P.z) * f); olha ??= [o.x, o.y, o.z]; const g = 1 - Math.exp(-dt * 12); olha[0] += (o.x - olha[0]) * g; olha[1] += (o.y - olha[1]) * g; olha[2] += (o.z - olha[2]) * g; cena.cam.fov = fov; cena.cam.updateProjectionMatrix(); cena.cam.lookAt(V.set(olha[0], olha[1] + 1, olha[2]));
    }

    // ---------- os números ----------
    let vezes = 0, contou = 9, rol = 0;
    function numeros(em) {
      const t = tempoC ?? 0, k = visto.k[segue], v = visto; if (em > avisoAte) aviso.hidden = true; if (em > grandeAte) grande.hidden = true; const falta = LARGA - t, s = Math.ceil(falta / 25); if (falta > 0 && s <= 3 && s !== contou) { contou = s; gritar(String(s), 900, "kg-conta"); tocar("conta"); } else if (falta <= 0 && contou !== 0) { contou = 0; if (falta > -25) { gritar(batalha ? "Valendo!" : "Já!", 800, batalha ? "kg-medio" : "kg-ja"); tocar("ja"); } } titulo.hidden = jogo && falta < 90;
      if (jogo) {
        const m = visto.k[eu], d = ctl.derrapa, n1 = m.dr ? (m.ca >= CARGA[2] ? 3 : m.ca >= CARGA[1] ? 2 : m.ca >= CARGA[0] ? 1 : 0) : 0; if (d.dataset.n !== String(n1)) { if (n1 > +(d.dataset.n ?? 0)) { tocar("roda"); vibra(10); } d.dataset.n = n1; } d.classList.toggle("vai", !!m.dr);
        contra.hidden = m.ct < 18 || !!m.fim; suja.hidden = !m.ti; if (m.ti) suja.style.opacity = lim(m.ti / 40, 0, 1); veloz.classList.toggle("vai", !!(m.tu || m.fg)); roncar(falta > 0 ? (m.cm & B.PULA ? 9 : 3) : Math.abs(m.v), m.dr && !m.ar, !document.hidden && !m.fim);
        const b = ctl.poder, [a, q] = b.children; b.classList.toggle("tem", !!m.it && !m.ro); b.classList.toggle("roda", !!m.ro); if (m.ro) { if (em - rol > 90) { rol = em; poe(a, PODERES[1 + ((em / 90) | 0) % (PODERES.length - 1)].emoji); poe(q, ""); if ((m.ro & 3) === 0) tocar("roda", 0.5); } } else { if (b.dataset.it !== String(m.it) && m.it) { tocar("pronto"); if (!vistos.has(m.it)) { vistos.add(m.it); avisar(`${PODERES[m.it].emoji} ${PODERES[m.it].nome}: ${PODERES[m.it].faz.toLowerCase()}`, 2200); } } poe(a, m.it ? PODERES[m.it].emoji : ""); poe(q, m.n > 1 ? `×${m.n}` : ""); } b.dataset.it = m.ro ? "" : m.it;
        if (m.fim) { assiste.hidden = false; raiz.classList.add("kart-chegou"); poe(assiste, segue === eu ? "👀 Ver os outros" : `👀 ${nomeDe(segue)}. Próximo`); if (segue !== eu) assiste.dataset.livre = 1; else delete assiste.dataset.livre; }
      }
      if ((vezes++ & 3) !== 0) return; const eu1 = visto.k[jogo ? eu : segue];
      if (batalha) { poe(lugar, `🎯${eu1.pt}`); poe(voltas, "🎈".repeat(Math.max(0, eu1.bal))); const r = cfg.dura ? Math.max(0, Math.ceil(((LARGA + cfg.dura - Math.max(LARGA, t)) * PASSO) / 1000)) : null; poe(relogio, r === null ? `até ${cfg.meta}` : `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`); }
      else { poe(lugar, sos && n < 2 ? "⏱️" : `${eu1.pos + 1}º`); lugar.dataset.p = eu1.pos; const lid = jogo ? eu1 : v.k.reduce((a, b) => (b.ac > a.ac ? b : a)); poe(voltas, `Volta ${lim(lid.vo + 1, 1, cfg.voltas)}/${cfg.voltas}`); poe(relogio, tempo(Math.max(0, ((lid.fim || t) - LARGA) * PASSO)).replace(/\d$/, "")); }
      mx.clearRect(0, 0, PX, PX); mx.drawImage(fundo.c, 0, 0); const ponto = (x, z, cor, r, aro) => { const [X, Y] = fundo.em(x, z); mx.beginPath(); mx.arc(X, Y, r, 0, 7); mx.fillStyle = cor; mx.fill(); mx.lineWidth = 4; mx.strokeStyle = aro; mx.stroke(); }; for (let i = 0; i < n; i++) if (i !== segue) ponto(pos[i].x, pos[i].z, corDeQuem(i), 8, gente[i].id ? "#fff" : "#0b1330"); ponto(pos[segue].x, pos[segue].z, corDeQuem(segue), 12, "#fff");
      if (!jogo && (vezes & 15) === 1) { const o = [...v.k].sort((a, b) => a.pos - b.pos), s = o.map((k) => [k.le, k.it && !k.ro ? k.it : 0, k.bal, k.pt, !!k.fim].join()).join("|") + segue; seg.pintar(segue); if (s !== lista.dataset.s) { lista.dataset.s = s; lista.replaceChildren(...o.map((k, i) => h("li", { "data-seguir": k.le, class: k.le === segue ? "eu" : "", style: `--cor:${corDeQuem(k.le)}` }, h("i", {}, `${i + 1}º`), h("span", {}, nomeDe(k.le) + (gente[k.le].id ? "" : " 🤖")), h("b", {}, batalha ? `${k.pt}` : k.fim ? "🏁" : k.it && !k.ro ? PODERES[k.it].emoji : "")))); } }
    }
    const vistos = new Set((guardado("kart-vistos") ?? "").split(",").filter(Boolean).map(Number));

    addEventListener("bp-vivo", chegou); pedir();
    raiz.prova = () => ({ fase: "corrida", passo: certo?.passo, visto: visto?.passo, agora: tempoC, eu, k: visto && jogo ? { ...visto.k[eu] } : null, pos: pos.map((o) => [o.x, o.y, o.z]), nivel, corrige, zeraCorrige: () => { corrige = 0; }, diferente: raiz.dataset.diferente ?? 0, cam: cena.cam.position.toArray(), gl: cena.r.info.render, mem: cena.r.info.memory, resumo: certo ? [certo.passo, resumo(certo)] : null, tv: { ...tv } });
    raiz.motor = () => ({ visto, certo, p });
    return {
      medir() { if (!jogo) cena.cam.setViewOffset(larg, alto, -larg * 0.07, 0, larg, alto); },
      atualizar() { if (dados.t0 !== meuT0) tempoC = null; },
      quadro(dt, em) {
        const a = agoraP(); if (tempoC === null || Math.abs(a - tempoC) > 12) tempoC = a; else { const real = Math.min(1000, em - (ultimo ?? em)); tempoC += real / PASSO; tempoC += (a - tempoC) * Math.min(1, real / 500); } ultimo = em; if (certo) tempoC = Math.min(tempoC, certo.passo + 30); if (em - recebeu > 2500) pedir(); ctl?.ler(); if (!certo) return; if (!visto) refazer();
        ate(Math.floor(tempoC) + 1); for (const d of desvio) { const f = Math.exp(-dt * 9); d.x *= f; d.y *= f; d.z *= f; d.a *= f; } ler(); const corte = tv.corte; if (jogo) seguir(pos[segue], dt); else dirigir(dt); cena.cam.updateMatrixWorld(); numeros(em);
        cena.desenhar({ v: visto, pos, passo: tempoC, eu: jogo ? segue : -1, tv: !jogo, coisas, corte }, dt);
      },
      soltar() { acabou = true; seg?.fechar(); clearTimeout(depois); removeEventListener("bp-vivo", chegou); ctl?.soltar(); roncar(0, 0, false); guarda("kart-vistos", [...vistos].join()); delete raiz.dataset.jeito; raiz.classList.remove("kart-chegou"); raiz.prova = () => ({ fase: dados.fase }); },
    };
  }

  function trocar() {
    const nova = dados.fase + (dados.fase === "corrida" ? dados.etapa : ""); if (nova === fase) return parte?.atualizar(); fase = nova; parte?.soltar?.(); parte = null; painel.replaceChildren(); painel.dataset.fase = dados.fase; medir();
    parte = dados.fase === "escolha" ? escolha() : dados.fase === "corrida" ? corrida() : tabela();
  }
  raiz.prova = () => ({ fase: dados.fase }); raiz.cena = cena;
  try { trocar(); } catch (e) { vigia.disconnect(); tela.removeEventListener("webglcontextlost", caiu); cena.soltar(); throw e; }
  quadro = requestAnimationFrame(rodar);
  return { atualizar(d) { dados = d; trocar(); }, desmontar() { vivo = false; cancelAnimationFrame(quadro); vigia.disconnect(); tela.removeEventListener("webglcontextlost", caiu); parte?.soltar?.(); parte = null; calar(); cena.soltar(); } };
}
