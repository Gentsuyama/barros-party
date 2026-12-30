// Craque da Vez na tela. Este arquivo é leve: o vestiário abre na hora e o 3D só é buscado quando a bola vai rolar.
import { boneco, corDe, h } from "../comum/h.js?v=33adc944dd";
import { trazer } from "../comum/trazer.js?v=33adc944dd";
import { escudo } from "./gramado/escudo.js?v=33adc944dd";
import { CAMPOS, ESQUEMAS, estrelas, TIMES } from "./gramado/times.js?v=33adc944dd";

export const css = true;
export function montar(el, dados, api) {
  let parte = null, morto = false, qual = null; const chave = (d) => (d.fase === "jogo" ? "jogo" + d.partida : d.fase);
  const trocar = async (d) => {
    dados = d; const novo = chave(d); if (qual === novo) return parte?.atualizar(d); qual = novo; parte?.desmontar(); parte = null; el.replaceChildren(); document.documentElement.classList.remove("gr-cheia");
    if (d.fase === "vestiario") return void (parte = vestiario(el, d, api)); if (d.fase === "entre") return void (parte = entre(el, d, api)); if (d.fase === "fim") { el.append(d.tor ? quadroTorneio(d) : cartaz(d)); return void (parte = { atualizar() {}, desmontar() {} }); }
    const caixa = h("div", { class: "gr " + (d.eu >= 0 ? "gr-jogo" : "gr-tv") }, h("p", { class: "gr-carrega" }, "Cortando a grama...")); el.append(caixa); if (d.eu >= 0) document.documentElement.classList.add("gr-cheia");
    try { const m = await trazer(() => import("./gramado/jogo.js?v=33adc944dd")); await document.fonts?.ready; await new Promise((r) => setTimeout(r, 30)); if (morto || qual !== novo) return; caixa.replaceChildren(); parte = m.abrir(caixa, dados, api); }
    catch (e) { console.error(e); if (!morto) caixa.replaceChildren(h("div", { class: "gr-erro", role: "alert" }, h("b", {}, "Este aparelho não conseguiu abrir o 3D."), h("p", {}, "Feche outras abas e tente de novo. Se não der, use outro aparelho: um robô segura o seu lugar."), h("button", { type: "button", class: "bt forte", onclick: () => { qual = null; trocar(dados); } }, "Tentar de novo"))); }
  };
  trocar(dados); return { atualizar: trocar, desmontar() { morto = true; parte?.desmontar(); document.documentElement.classList.remove("gr-cheia"); } };
}
const barras = (k) => h("div", { class: "gr-barras" }, ["Ataque", "Meio", "Defesa"].map((n, i) => h("span", { title: n }, h("small", {}, n), h("i", { class: "f" + TIMES[k].forca[i] }, h("em"))))), estrela = (k) => { const n = estrelas(k); return "★".repeat(Math.floor(n)) + (n % 1 ? "½" : ""); };
const cartaz = (d) => h("div", { class: "gr-cartaz" }, [0, 1].map((t) => h("div", {}, escudo(d.times[t], 84), h("b", {}, TIMES[d.times[t]].nome))));

/** O vestiário: cada lado escolhe o time e o esquema; quem abriu a sala escolhe o campo. */
function vestiario(el, dados, api) {
  const joga = dados.eu >= 0, meu = joga ? dados.gente[dados.eu].t : -1; let lado = joga ? meu : 0, abre = "time", chaveEra = ""; const raiz = h("div", { class: "gr-vest" + (joga ? "" : " gr-vest-tv") }); el.append(raiz);
  function pintar(d) {
    dados = d; const k = JSON.stringify([d.times, d.esq, d.campo, d.prontos, d.gente, d.chefe, lado, abre]); if (k === chaveEra) return; chaveEra = k; const topo = raiz.querySelector(".gr-lista")?.scrollTop ?? 0, rivalMeu = d.juntos && !d.tor, pronto = joga && d.prontos.includes(d.gente[d.eu].id);
    const time = (t) => h(joga && (t === meu || rivalMeu) ? "button" : "div", { type: "button", class: "gr-lado" + (joga && lado === t && abre === "time" ? " escolhendo" : ""), cor: TIMES[d.times[t]].c1, onclick: joga ? () => { if (t === meu || rivalMeu) { lado = t; abre = "time"; pintar(dados); } } : null }, escudo(d.times[t], joga ? 60 : 128), h("b", {}, TIMES[d.times[t]].nome), h("small", {}, estrela(d.times[t])), barras(d.times[t]), h("div", { class: "gr-gente" }, d.gente.filter((g) => g.t === t).map((g) => h("span", { class: d.prontos.includes(g.id) ? "ok" : "", cor: corDe(g.boneco) }, boneco(g.boneco), h("i", {}, g.nome))), !d.gente.some((g) => g.t === t) ? h("em", {}, "🤖 Robôs") : null));
    const aba = (n, r) => h("button", { type: "button", class: "gr-aba" + (abre === n ? " ligada" : ""), onclick: () => { abre = n; if (n === "time") lado = meu; pintar(dados); } }, r), pen = d.modo === "penaltis";
    const lista = abre === "time" ? TIMES.map((t, i) => h("button", { type: "button", class: "gr-ficha" + (d.times[lado] === i ? " minha" : ""), disabled: !d.tor && d.times[1 - lado] === i, onclick: () => api.enviar("time", [lado, i]) }, escudo(i, 46), h("b", {}, t.nome), h("small", {}, estrela(i)))) : abre === "esquema" ? ESQUEMAS[d.tam].map(([n, l], i) => h("button", { type: "button", class: "gr-ficha gr-esq" + (d.esq[meu] === i ? " minha" : ""), onclick: () => api.enviar("esquema", i) }, prancheta(l), h("b", {}, n), h("small", {}, l.join("-")))) : CAMPOS.map((c, i) => h("button", { type: "button", class: "gr-ficha gr-campo" + (d.campo === i ? " minha" : ""), disabled: !d.chefe, onclick: () => api.enviar("campo", i) }, h("span", {}, c.emoji), h("b", {}, c.nome), h("small", {}, c.diz)));
    raiz.replaceChildren(h("div", { class: "gr-frente" }, time(0), h("strong", {}, "x"), time(1)), h("p", { class: "gr-onde" }, `${CAMPOS[d.campo].emoji} ${CAMPOS[d.campo].nome}. ${CAMPOS[d.campo].diz}.`), ...(joga ? [h("div", { class: "gr-abas" }, aba("time", "🛡️ Time"), pen ? null : aba("esquema", "📋 Esquema"), aba("campo", "🏟️ Campo")), h("div", { class: "gr-lista gr-rola" }, lista), h("div", { class: "gr-pe" }, h("button", { type: "button", class: "gr-op" + (d.gente[d.eu].facil ? " ligado" : ""), onclick: () => { const f = d.gente[d.eu].facil ? 0 : 1; lembrar(f); api.enviar("ajuste", [f, d.gente[d.eu].troca]); } }, d.gente[d.eu].facil ? "🐣 Fácil" : "🎮 Completo", h("small", {}, d.gente[d.eu].facil ? "2 botões, mira ajudada" : "4 botões")), h("button", { type: "button", class: "bt forte gr-pronto", onclick: () => api.enviar("pronto") }, pronto ? "✔ Pronto! Esperando..." : "Pronto"))] : [])); const l = raiz.querySelector(".gr-lista"); if (l) l.scrollTop = topo;
  }
  if (joga) { const f = lembrado(); if (f !== null && +f !== dados.gente[dados.eu].facil) api.enviar("ajuste", [+f, dados.gente[dados.eu].troca]); } pintar(dados); return { atualizar: pintar, desmontar() {} };
}
const lembrado = () => { try { return JSON.parse(localStorage.getItem("bp-craque"))?.facil ?? null; } catch { return null; } }, lembrar = (f) => { try { localStorage.setItem("bp-craque", JSON.stringify({ ...JSON.parse(localStorage.getItem("bp-craque") ?? "{}"), facil: !!f })); } catch { /* navegação privada */ } };
function prancheta(l) { const c = h("canvas", { width: 120, height: 84, class: "gr-prancheta" }), x = c.getContext("2d"); x.fillStyle = "#3f9f55"; x.beginPath(); x.roundRect(0, 0, 120, 84, 10); x.fill(); x.strokeStyle = "#ffffff70"; x.lineWidth = 2; x.strokeRect(5, 5, 110, 74); x.beginPath(); x.arc(5, 42, 14, -1.57, 1.57); x.stroke(); x.fillStyle = "#c9f04a"; const p = (a, b) => { x.beginPath(); x.arc(a, b, 5.5, 0, 7); x.fill(); }; p(12, 42); x.fillStyle = "#fff"; l.forEach((n, i) => { for (let q = 0; q < n; q++) p(34 + (i * 68) / (l.length - 1), 42 + (n === 1 ? 0 : (q / (n - 1) - 0.5) * (n === 2 ? 38 : 58))); }); return c; }

/** Entre um jogo e outro da copa ou do campeonato. */
function quadroTorneio(d) {
  const t = d.tor, n = (k) => TIMES[k], linha = ([a, b, x, y, v], meu) => h("li", { class: meu ? "meu" : "" }, h("span", { class: v === 1 ? "perdeu" : "" }, escudo(a, 24), n(a).nome), h("b", {}, `${x} x ${y}`), h("span", { class: v === 0 ? "perdeu" : "" }, n(b).nome, escudo(b, 24)));
  if (d.tabela) return h("div", { class: "gr-torneio" }, h("table", {}, h("tr", {}, ["", "Time", "Pontos", "Saldo", "Gols"].map((x) => h("th", {}, x))), d.tabela.map((l, i) => h("tr", { class: l.k === d.times[0] ? "meu" : "" }, h("td", {}, `${i + 1}º`), h("td", {}, escudo(l.k, 26), n(l.k).nome), h("td", {}, String(l.p)), h("td", {}, (l.s > 0 ? "+" : "") + l.s), h("td", {}, String(l.g))))));
  return h("div", { class: "gr-torneio" }, t.feitos.map((r, i) => h("div", {}, h("h3", {}, ["Quartas de final", "Semifinal", "Final"][i]), h("ul", {}, r.map((j, q) => linha(j, q === 0))))));
}
function entre(el, dados, api) {
  const raiz = h("div", { class: "gr-vest gr-entre" }), joga = dados.eu >= 0; el.append(raiz); const pintar = (d) => { const [a, b] = d.tor.agora, pronto = joga && d.prontos.includes(d.gente[d.eu].id); raiz.replaceChildren(h("h2", {}, `${d.ultimo[0]} a ${d.ultimo[1]}! ${d.modo === "copa" ? "Próxima: " + ["", "semifinal", "final"][d.tor.rodada] : `Rodada ${d.tor.rodada + 1} de 3`}`), h("div", { class: "gr-cartaz" }, h("div", {}, escudo(a, 72), h("b", {}, TIMES[a].nome)), h("strong", {}, "x"), h("div", {}, escudo(b, 72), h("b", {}, TIMES[b].nome), h("small", {}, estrela(b)))), quadroTorneio(d), joga ? h("button", { type: "button", class: "bt forte gr-pronto", onclick: () => api.enviar("pronto") }, pronto ? "✔ Pronto! Esperando..." : "Entrar em campo") : ""); }; pintar(dados); return { atualizar: pintar, desmontar() {} };
}
