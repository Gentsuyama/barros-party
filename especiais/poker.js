// Poker de Brinquedo na tela. Celular: as suas cartas (fechadas até segurar o dedo), a aposta e, sem TV, a mesa. TV: a mesa inteira, nunca uma carta fechada.
// Tudo o que aparece vem da sala; aqui só se calcula o nome da própria mão e a chance, com as cartas que a pessoa vê.
import { boneco, corDe, h } from "../comum/h.js?v=02de06fb7f";
import { gaveta } from "../comum/gaveta.js?v=02de06fb7f";
import { chance, chanceAberta, melhor, nomeDaMao, TABELA, TIPOS, tipoDe } from "./poker/cartas.js?v=02de06fb7f";
import { carta, pilha } from "./poker/desenho.js?v=02de06fb7f";

export const css = true;
const num = (v) => String(v).replace(/\B(?=(\d{3})+$)/g, "."), pct = (x) => (x > 0 && x < 0.01 ? "<1%" : Math.round(x * 100) + "%");
const vibra = (v) => { try { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(v); } catch { /* iPhone não vibra */ } };
const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ler = (k, p) => { const v = localStorage.getItem(gaveta("bp-poker-" + k)); return v === null ? p : v === "1"; }, guardar = (k, v) => localStorage.setItem(gaveta("bp-poker-" + k), v ? "1" : "0");
const ESTILO = ["tranquilo", "atrevido", "cauteloso", "certeiro"], NIVEL = ["", "Aprendiz", "Esperto", "Bom de mesa", "Craque"];

/** Os lugares em volta da mesa: espaços iguais num retângulo de cantos redondos, começando embaixo e andando no sentido do jogo. */
function volta(n, w, a) {
  const ps = []; let total = 0;
  for (let i = 0; i <= 240; i++) { const g = Math.PI / 2 + (i / 240) * 2 * Math.PI, f = (x) => Math.sign(x) * Math.abs(x) ** 0.55, p = [f(Math.cos(g)) * w, f(Math.sin(g)) * a]; if (i) total += Math.hypot(p[0] - ps[i - 1][0], p[1] - ps[i - 1][1]); p.push(total); ps.push(p); }
  return Array.from({ length: n }, (_, k) => ps.find((p) => p[2] >= (total * k) / n - 0.01));
}

export function montar(raizFora, dados, api) {
  const tv = api.palco; let d = dados, abertas = false, aVista = ler("vista", false), cores4 = ler("cores4", null), querChance = ler("chance", false), verMesa = ler("mesa", null), escolhidas = [], naTroca = false, para = 0, certeza = "", contaDe = "", fimDoDedo = 0, folha = null, relogio = 0, antes = null;
  if (cores4 === null) cores4 = d.cores4;
  const raiz = h("div", { class: "pk " + (tv ? "pk-tv" : "pk-fone") });

  // ---------- a mesa ----------
  const diz = h("b"), porque = h("small"), topo = h("p", { class: "pk-diz", role: "status" }, diz, porque);
  const feltro = h("div", { class: "pk-feltro" }), info = h("div", { class: "pk-info" }), comuns = h("div", { class: "pk-comuns", "aria-label": "Cartas da mesa" }), pote = h("div", { class: "pk-pote" }), centro = h("div", { class: "pk-centro" }, info, comuns, pote), quadro = h("div", { class: "pk-mesa" }, feltro, centro);
  const lugares = d.lugares.map((l, i) => {
    const maos = h("span", { class: "pk-maos" }), fala = h("i", { class: "pk-fala" }), aposta = h("span", { class: "pk-aposta" }), monte = h("small"), extra = h("em"), botao = h("span", { class: "pk-botao", title: "Botão: joga por último" }, "D");
    const cara = h("span", { class: "pk-cara", cor: corDe(l.b) }, boneco(l.b), botao), nome = h("b", {}, l.n), eu = h("button", { type: "button", class: "pk-lugar", disabled: true, onclick: () => api.enviar("palpite", i) }, cara, maos, fala, nome, monte, extra);
    quadro.append(eu, aposta); return { eu, cara, maos, fala, aposta, monte, extra, botao, nome, cartas: "" };
  });

  // ---------- as minhas cartas e a jogada ----------
  const minhas = h("div", { class: "pk-minhas", role: "button", tabIndex: 0, "aria-label": "Suas cartas. Segure para ver." }), mao = h("b", { class: "pk-nome" }), chanceEl = h("small", { class: "pk-chance" }), meu = h("div", { class: "pk-meu" });
  const bt = (classe, rotulo, f, extra = {}) => h("button", { type: "button", class: "pk-bt " + classe, onclick: f, ...extra }, rotulo);
  const lado = h("div", { class: "pk-lado" }, mao, chanceEl, meu, h("div", { class: "pk-ajudas" }, bt("mini", ["🏅", h("span", {}, "Mãos")], () => tabela(), { "aria-label": "Tabela de mãos" }), bt("mini", ["⚙️", h("span", {}, "Ajustes")], () => ajustes(), { "aria-label": "Ajustes" })));
  const acao = h("div", { class: "pk-acao" }), tempo = h("div", { class: "pk-tempo" }, h("i")), painel = h("section", { class: "pk-painel" }, h("div", { class: "pk-linha" }, minhas, lado), tempo, acao);
  raiz.append(...(tv ? [topo, quadro] : [topo, quadro, painel])); raizFora.append(raiz);

  const cartasMinhas = () => (d.sec ? d.sec.slice(4).split(".").map(Number) : []), ve = () => abertas || aVista || (naTroca && d.trocar !== undefined);
  function pintarMinhas() {
    const cs = cartasMinhas(), v = ve() && cs.length > 0, m = v ? melhor(cs, d.mesa, d.variante) : null, chave = JSON.stringify([cs, v, cores4, escolhidas, d.trocar !== undefined, v && m.fazem]);
    if (minhas.dataset.k !== chave) {
      const nova = minhas.dataset.d !== d.sec; minhas.dataset.k = chave; minhas.dataset.d = d.sec ?? ""; minhas.dataset.n = cs.length;
      minhas.replaceChildren(...cs.map((c, i) => { const e = carta(v ? c : null, cores4, (nova ? "nova " : "") + (escolhidas.includes(i) ? "sai " : "") + (v && d.mesa.length && m.fazem.includes(c) ? "faz" : "")); e.dataset.i = i; return e; }));
    }
    minhas.classList.toggle("vazia", !cs.length); minhas.classList.toggle("largou", d.lugares[d.eu]?.s === "saiu");
    mao.textContent = !cs.length ? (d.lugares[d.eu]?.saiu ? `Você ficou em ${d.lugares[d.eu].saiu}º` : "Sem cartas nesta mão") : v ? nomeDaMao(m.v) : d.trocar !== undefined ? "Toque para marcar" : "Segure para ver";
    const naMesaSelo = v && d.mesa.length ? m.fazem : []; for (const e of comuns.children) e.classList.toggle("minha", naMesaSelo.includes(Number(e.dataset.c)) && e.dataset.c !== undefined);
    pintarChance(cs, v);
  }
  function pintarChance(cs, v) {
    const eu = d.lugares[d.eu], rivais = d.lugares.filter((l, i) => i !== d.eu && (l.s === "vivo" || l.s === "tudo")).length, serve = d.ajuda && querChance && v && rivais && ["vivo", "tudo"].includes(eu?.s) && d.fase !== "mostra";
    chanceEl.hidden = !serve; if (!serve) return;
    const chave = d.sec + "|" + d.mesa + "|" + rivais; if (chave !== contaDe) { contaDe = chave; chanceEl.dataset.v = chance(cs, d.mesa, rivais, d.variante, d.variante === "omaha" ? 160 : 700, Math.random); }
    chanceEl.textContent = `Chance: ${pct(Number(chanceEl.dataset.v))} contra ${rivais}`;
  }
  // Segurar mostra; soltar esconde. Na troca, um toque rápido marca a carta.
  let desde = 0, naCarta = null, jaVia = false;
  const abre = (x) => { if (abertas !== x) { abertas = x; pintarMinhas(); } };
  minhas.addEventListener("pointerdown", (ev) => { desde = ev.timeStamp || 1; jaVia = ve(); naCarta = ev.target.closest?.(".pk-carta")?.dataset.i ?? null; try { minhas.setPointerCapture(ev.pointerId); } catch { /* o dedo já saiu */ } abre(true); }); // a carta tocada é redesenhada: quem segue o dedo é a caixa
  const solta = (vale) => (ev) => { if (!desde) return; const curto = jaVia || ev.timeStamp - desde < 600; desde = 0; if (vale && curto && naCarta !== null && d.trocar !== undefined) marcar(Number(naCarta)); abre(false); };
  minhas.addEventListener("pointerup", solta(true)); for (const x of ["pointerleave", "pointercancel", "blur"]) minhas.addEventListener(x, solta(false));
  minhas.addEventListener("contextmenu", (e) => e.preventDefault());
  minhas.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); abre(true); } else if (d.trocar !== undefined && /^[1-5]$/.test(e.key)) marcar(Number(e.key) - 1); }); minhas.addEventListener("keyup", () => abre(false));
  function marcar(i) { if (escolhidas.includes(i)) escolhidas = escolhidas.filter((x) => x !== i); else if (escolhidas.length < d.trocar) escolhidas = [...escolhidas, i]; else escolhidas = [...escolhidas.slice(1), i]; vibra(12); pintarMinhas(); pintarAcao(true); }

  const poe = (...fs) => acao.replaceChildren(...fs.filter(Boolean));
  const jogar = (a, v) => { for (const b of acao.querySelectorAll("button")) b.disabled = true; certeza = ""; api.enviar("joga", { a, ...(v !== undefined ? { v } : {}), t: d.turno }); };
  /** Pôr tudo pede um segundo toque, no mesmo botão. */
  const comCerteza = (nome, f) => () => { if (certeza === nome) return f(); certeza = nome; pintarAcao(true); };
  function pintarAcao(forca = false) {
    const p = d.pode, eu = d.lugares[d.eu], chave = JSON.stringify([d.turno, d.fase, !!p, d.adianta, d.trocar, d.troquei, d.segui, d.faltam, d.podeMostrar, d.recompra, d.palpitar, d.palpite, d.acertos, d.fase === "aposta" || d.lugares.map((l) => l.s)]);
    if (!forca && acao.dataset.k === chave) return; const mudou = acao.dataset.k !== chave; acao.dataset.k = chave;
    acao.dataset.tipo = p ? "joga" : d.trocar !== undefined ? "troca" : d.fase === "mostra" ? "mostra" : eu.s === "fora" ? "fora" : "espera";
    if (p) {
      if (mudou) { para = p.min; certeza = ""; }
      const falta = p.pagar, tudoPagar = falta > 0 && falta === eu.f && d.variante !== "familia", linhas = [];
      const subir = bt("sobe", "", () => {}), rotulo = () => { const t = p.tudo && para === p.max; subir.replaceChildren(t ? (certeza === "sobe" ? "Confirmar: tudo!" : "Tudo dentro") : d.aposta ? "Aumentar" : "Apostar", h("strong", {}, `${d.aposta && !t ? "para " : ""}${num(para)}`)); subir.classList.toggle("certeza", certeza === "sobe"); subir.onclick = t ? comCerteza("sobe", () => jogar("aumentar", para)) : () => jogar("aumentar", para); };
      if (p.max > p.min) {
        const total = d.pote + falta, arruma = (v) => Math.min(p.max, Math.max(p.min, Math.round(v / d.ficha) * d.ficha)), fatias = [["Mínimo", p.min], ["½ pote", arruma(d.aposta + total / 2)], ["Pote", arruma(d.aposta + total)], [p.tudo ? "Tudo" : "Máximo", p.max]];
        // A barra anda devagar no começo e depressa no fim: metade dela cobre os valores mais usados.
        const barra = h("input", { type: "range", min: 0, max: 1000, step: 1, "aria-label": "Quanto apostar" }), de = (v) => Math.round(1000 * ((v - p.min) / (p.max - p.min)) ** 0.5), vira = (x) => (x >= 1000 ? p.max : arruma(p.min + (p.max - p.min) * (x / 1000) ** 2));
        const bts = fatias.map(([r, v]) => bt("fatia", r, () => { para = v; barra.value = de(v); certeza = ""; acerta(); })), acerta = () => { fatias.forEach(([, v], i) => bts[i].classList.toggle("sim", v === para)); rotulo(); };
        barra.addEventListener("input", () => { para = vira(Number(barra.value)); certeza = ""; acerta(); }); barra.value = de(para);
        const passo = (s) => () => { para = arruma(para + s * Math.max(d.ficha, d.blinds?.[0] ?? 1)); barra.value = de(para); certeza = ""; acerta(); };
        linhas.push(h("div", { class: "pk-fatias" }, bts), h("div", { class: "pk-barra" }, bt("mini", "−", passo(-1), { "aria-label": "Menos" }), barra, bt("mini", "+", passo(1), { "aria-label": "Mais" }))); acerta();
      } else if (p.max) { para = p.max; rotulo(); }
      linhas.push(h("div", { class: "pk-bts" }, falta > 0 && bt("larga", "Desistir", () => jogar("desistir")),
        falta ? bt("paga" + (certeza === "paga" ? " certeza" : ""), [tudoPagar ? (certeza === "paga" ? "Confirmar: tudo!" : "Pagar com tudo") : "Pagar", h("strong", {}, num(falta))], tudoPagar ? comCerteza("paga", () => jogar("pagar")) : () => jogar("pagar")) : bt("paga", ["Passar", h("small", {}, "de graça")], () => jogar("passar")), p.max > 0 && subir));
      poe(...linhas); return;
    }
    if (d.trocar !== undefined) {
      const n = escolhidas.length, ja = d.troquei, igual = ja && ja.length === n && ja.every((x) => escolhidas.includes(x));
      return poe(h("p", {}, ja ? `Escolhido: ${ja.length ? `trocar ${ja.length}` : "ficar com todas"}.` : `Marque até ${d.trocar} cartas para trocar.`), h("div", { class: "pk-bts" }, !aVista && bt("fino", naTroca ? "🙈 Esconder" : "👀 Ver as cartas", () => { naTroca = !naTroca; pintarMinhas(); pintarAcao(true); }), bt("paga", n ? `Trocar ${n} ${n > 1 ? "cartas" : "carta"}` : "Ficar com todas", () => { api.enviar("troca", escolhidas); }, { disabled: !!igual })));
    }
    if (d.fase === "mostra") return poe(h("div", { class: "pk-bts" }, d.podeMostrar && bt("fino", "Mostrar as minhas", () => api.enviar("mostrar")), d.recompra && bt("sobe", ["Pegar mais", h("strong", {}, `${num(d.recompra)} fichas`)], () => api.enviar("recompra")), bt("paga", d.segui ? `Esperando ${d.faltam}...` : "Próxima mão ▶", () => api.enviar("segue"), { disabled: d.segui })));
    if (eu.s === "fora") {
      const da = d.lugares.flatMap((l, i) => (l.s === "vivo" || l.s === "tudo" ? [i] : [])), nomeP = d.lugares[d.palpite]?.n;
      return poe(h("p", {}, d.palpitar ? "Quem ganha esta mão?" : nomeP ? `Seu palpite: ${nomeP}.` : "O próximo palpite abre na outra mão.", ` Acertos: ${d.acertos ?? 0}`),
        d.palpitar && h("div", { class: "pk-palpites" }, da.map((i) => h("button", { type: "button", class: i === d.palpite ? "sim" : "", "aria-pressed": String(i === d.palpite), onclick: () => api.enviar("palpite", i) }, boneco(d.lugares[i].b), h("span", {}, d.lugares[i].n)))),
        d.recompra && h("div", { class: "pk-bts" }, bt("sobe", ["Pegar mais", h("strong", {}, `${num(d.recompra)} fichas`)], () => api.enviar("recompra"))));
    }
    if (d.adianta !== undefined) {
      const op = (v, r, nota) => bt("adianta" + (d.adianta === v ? " sim" : ""), [r, h("small", {}, nota)], () => api.enviar("adianta", d.adianta === v ? "" : v), { "aria-pressed": String(d.adianta === v) });
      return poe(h("p", {}, "Quer deixar pronto?"), h("div", { class: "pk-bts" }, op("pd", "Passar ou desistir", "se apostarem, desisto"), op("p", "Só passar", "se apostarem, eu penso")));
    }
    poe(h("p", {}, eu.s === "saiu" ? "Você está fora desta mão." : eu.s === "tudo" ? "Você pôs todas as fichas." : "Espere as cartas."));
  }

  // ---------- folhas ----------
  function abrirFolha(titulo, ...f) {
    folha?.close(); const esta = folha = h("dialog", { class: "folha pk-folha", onclose: () => { esta.remove(); if (folha === esta) folha = null; }, onclick: (e) => { if (e.target === esta) esta.close(); } }, h("div", { class: "miolo" }, h("header", {}, h("h2", {}, titulo), h("button", { type: "button", "aria-label": "Fechar", onclick: () => esta.close() }, "✕")), ...f));
    document.body.append(folha); folha.showModal();
  }
  function tabela() {
    const cs = cartasMinhas(), t = aVista && cs.length ? tipoDe(melhor(cs, d.mesa, d.variante).v) : -1;
    abrirFolha("Da mais forte à mais fraca", h("ol", { class: "pk-tabela" }, TABELA.map(([k, txt, ex]) => h("li", { class: k === t ? "sim" : "" }, h("span", { class: "pk-ex" }, ex.map((c) => carta(c, cores4))), h("span", {}, h("b", {}, TIPOS[k]), h("small", {}, txt))))), d.variante === "omaha" && h("p", {}, "No Omaha valem sempre 2 cartas da sua mão e 3 da mesa."), d.blinds && h("p", {}, "Blinds são as apostas obrigatórias de duas pessoas. Elas passam para o lado a cada mão."));
  }
  function ajustes() {
    const chave = (nome, nota, valor, f) => h("label", { class: "chave pk-chave" }, h("input", { type: "checkbox", checked: valor, onchange: (e) => f(e.target.checked) }), h("span", {}, nome, h("small", {}, nota)));
    abrirFolha("Ajustes", chave("Cartas sempre à vista", "Só se ninguém puder olhar a sua tela.", aVista, (v) => { aVista = v; guardar("vista", v); pintar(); }),
      d.ajuda && chave("Minha chance de ganhar", "Conta feita só com as cartas que você vê.", querChance, (v) => { querChance = v; guardar("chance", v); pintar(); }),
      chave("Baralho de 4 cores", "Ouros azul e paus verde.", cores4, (v) => { cores4 = v; guardar("cores4", v); pintar(true); }),
      d.tela && chave("Ver a mesa aqui também", "Ela já aparece na tela principal.", verMesa === true, (v) => { verMesa = v; guardar("mesa", v); medir(); pintar(); }),
      d.chefe && chave("Acabar depois desta mão", "Quem estiver na frente vence.", d.ultima, (v) => api.enviar("encerrar", v)),
      h("p", { class: "pk-aviso" }, "Fichas de brinquedo: valem só nesta partida."));
  }

  // ---------- pintar ----------
  const naRua = (l) => l.s === "vivo" || l.s === "tudo";
  function pintarMesa(tudo) {
    const mostra = d.fase === "mostra", nivel = d.blinds ? `Blinds ${num(d.blinds[0])} e ${num(d.blinds[1])}` : "Entrada 1, aposta 2";
    diz.textContent = d.diz[0]; porque.textContent = d.diz[1] ?? "";
    info.replaceChildren(h("span", {}, `Mão ${d.mao}${d.maos ? ` de ${d.maos}` : ""}`), h("span", {}, nivel), ...(tv && d.sobe ? [h("span", {}, `Sobem ${d.sobe}`)] : []), ...(d.ultima ? [h("span", { class: "forte" }, "Última mão")] : []));
    // As cartas da mesa: as novas viram uma depois da outra.
    const casas = d.variante === "troca" ? 0 : d.variante === "familia" ? 3 : 5, k = JSON.stringify([d.mesa, cores4]);
    if (comuns.dataset.k !== k || tudo) {
      const tinha = antes && antes.mao === d.mao ? antes.mesa.length : 0; comuns.dataset.k = k; let q = 0;
      comuns.replaceChildren(...Array.from({ length: casas }, (_, i) => { if (i >= d.mesa.length) return h("span", { class: "pk-vaga" }); const e = carta(d.mesa[i], cores4, i >= tinha && antes ? "vira" : ""); e.dataset.c = d.mesa[i]; if (i >= tinha) e.style.animationDelay = q++ * 160 + "ms"; return e; }));
      if (antes && d.mesa.length > tinha) api.som("tambor");
    }
    comuns.hidden = !casas;
    const lado = d.potes.filter((p) => p.v > 0), naMesa = d.pote; pote.replaceChildren(...(naMesa ? [pilha(naMesa, d.blinds?.[1] ?? 2), h("b", {}, num(naMesa)), ...(lado.length > 1 ? [h("span", { class: "pk-lados" }, lado.map((p, i) => h("small", {}, `${i ? `Pote ${i + 1}` : "Principal"}: ${num(p.v)}`)))] : [])] : []));
    let ch = null; if (d.corre && !mostra) { const is = d.lugares.flatMap((l, i) => (Array.isArray(l.c) && naRua(l) ? [i] : [])), r = chanceAberta(is.map((i) => d.lugares[i].c), d.mesa, d.variante, d.variante === "omaha" ? 250 : 900, Math.random); ch = new Map(is.map((i, q) => [i, r[q]])); }
    const nomes = mostra && d.disputa ? new Map(d.lugares.flatMap((l, i) => (Array.isArray(l.c) ? [[i, melhor(l.c, d.mesa, d.variante)]] : []))) : null, faz = nomes ? d.lugares.flatMap((l, i) => (l.g && nomes.get(i) ? nomes.get(i).fazem : [])) : [];
    if (nomes) { const g = d.potes[0].g[0]; if (nomes.get(g)) porque.textContent = nomeDaMao(nomes.get(g).v) + (d.potes[0].g.length > 1 ? ", empate" : "") + "."; }
    for (const e of comuns.children) e.classList.toggle("faz", faz.includes(Number(e.dataset.c ?? -1)));
    d.lugares.forEach((l, i) => {
      const x = lugares[i], vez = d.vez === i, ord = d.ordem.indexOf(i);
      x.eu.className = `pk-lugar s-${l.s}${vez ? " vez" : ""}${l.g ? " ganhou" : ""}${i === d.eu ? " eu" : ""}${l.fora ? " caiu" : ""}${d.palpite === i ? " palpite" : ""}${mostra && !l.g && naRua(l) ? " perdeu" : ""}`;
      x.eu.disabled = !(d.palpitar && naRua(l)); x.eu.title = l.r ? `Robô ${NIVEL[l.r]}, ${ESTILO[l.e]}` : l.n;
      x.botao.hidden = d.botao !== i; x.nome.textContent = l.n + (l.r ? " 🤖" : ""); x.monte.textContent = l.saiu ? `${l.saiu}º lugar` : l.s === "tudo" && !mostra ? "tudo dentro" : num(l.f);
      const fala = l.fora ? "Caiu" : d.corre && !mostra ? "" : d.fase === "troca" && l.ja !== undefined ? (l.ja ? "Pronto" : "Escolhendo") : mostra ? (l.g ? "+" + num(l.g) : d.disputa && naRua(l) && !Array.isArray(l.c) ? "Escondeu" : "") : vez ? "" : l.d; x.fala.textContent = fala; x.fala.hidden = !fala; x.fala.dataset.f = l.g ? "g" : /Tudo/.test(fala) ? "t" : /Aumentou|Apostou/.test(fala) ? "a" : /Desistiu|Caiu/.test(fala) ? "d" : "";
      const ex = nomes?.get(i) ? (tv ? nomeDaMao(nomes.get(i).v) : TIPOS[tipoDe(nomes.get(i).v)]) : ch?.has(i) ? pct(ch.get(i)) : d.variante === "troca" && l.t !== undefined && d.fase !== "mostra" && naRua(l) ? `trocou ${l.t}` : ""; x.extra.textContent = ex; x.extra.hidden = !ex; x.monte.style.visibility = ex ? "hidden" : "";
      const c = JSON.stringify([l.c, cores4, d.mao, l.s === "saiu"]);
      if (x.cartas !== c) { x.cartas = c; const cs = Array.isArray(l.c) ? l.c : l.s === "saiu" || (!tv && i === d.eu) ? [] : Array(l.c).fill(null); x.maos.dataset.n = cs.length; x.maos.classList.toggle("abertas", Array.isArray(l.c)); x.maos.replaceChildren(...cs.map((q, n) => { const e = carta(q, cores4, q === null ? "" : "vira"); if (q !== null) { e.dataset.c = q; e.style.animationDelay = Math.max(0, ord) * 450 + n * 90 + "ms"; } return e; })); }
      for (const e of x.maos.children) e.classList.toggle("faz", !!l.g && faz.includes(Number(e.dataset.c ?? -1)));
      const a = l.a > 0 && !mostra ? String(l.a) : ""; if (x.aposta.dataset.v !== a) { x.aposta.dataset.v = a; x.aposta.replaceChildren(...(a ? [pilha(l.a, d.blinds?.[1] ?? 2), h("b", {}, num(l.a))] : [])); }
      x.aposta.hidden = !a;
    });
  }
  /** Fichas andando: das pessoas para o pote no fim da rodada, e do pote para quem ganhou. */
  function mover() {
    if (!antes || calmo() || quadro.hidden) return;
    const r = quadro.getBoundingClientRect(), onde = (e) => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2 - r.left, q.top + q.height / 2 - r.top]; };
    const voa = (de, ate, v, atraso) => { const e = pilha(v, d.blinds?.[1] ?? 2); e.classList.add("voa"); quadro.append(e); e.animate([{ transform: `translate(${de[0]}px, ${de[1]}px) translate(-50%, -50%)`, opacity: 1 }, { transform: `translate(${ate[0]}px, ${ate[1]}px) translate(-50%, -50%)`, opacity: 1, offset: 0.9 }, { transform: `translate(${ate[0]}px, ${ate[1]}px) translate(-50%, -50%)`, opacity: 0 }], { duration: 620, delay: atraso, easing: "cubic-bezier(.3,.7,.3,1)", fill: "both" }).onfinish = () => e.remove(); };
    if (d.fase !== antes.fase && d.mao === antes.mao) {
      if (antes.fase === "aposta") antes.lugares.forEach((l, i) => { if (l.a) voa(onde(lugares[i].cara), onde(pote), l.a, 0); });
      if (d.fase === "mostra") d.lugares.forEach((l, i) => { if (l.g) voa(onde(pote), onde(lugares[i].cara), l.g, 700 + d.ordem.length * 450); });
    }
  }
  function sons() {
    if (!antes) return; const eu = d.lugares[d.eu];
    if (d.pode && (!antes.pode || antes.turno !== d.turno)) { api.som("dia"); vibra([40, 60, 40]); }
    if (d.fase === "mostra" && antes.fase !== "mostra") { if (tv) api.som(d.disputa ? "aplauso" : "certo"); else if (eu?.g) { api.som("certo"); vibra(80); } }
    else if (tv && d.turno !== antes.turno && d.lugares.some((l, i) => l.a > (antes.lugares[i]?.a ?? 0))) api.som("tique");
  }
  function pintar(tudo = false) {
    raiz.classList.toggle("assiste", !tv && d.eu < 0); painel.hidden = d.eu < 0; // chegou no meio da partida: vê a mesa inteira, sem mão
    if (antes && antes.mao !== d.mao) { escolhidas = []; contaDe = ""; abertas = abertas && desde > 0; }
    if (d.trocar === undefined) { escolhidas = []; naTroca = false; } else if (!antes || antes.trocar === undefined) escolhidas = d.troquei ?? [];
    raiz.dataset.fase = d.fase; raiz.dataset.variante = d.variante;
    pintarMesa(tudo); sons();
    if (!tv && d.eu >= 0) { const eu = d.lugares[d.eu]; meu.replaceChildren(pilha(eu.f, d.blinds?.[1] ?? 2), h("span", {}, h("b", {}, num(eu.f)), h("small", {}, eu.a && d.fase !== "mostra" ? `na mesa: ${num(eu.a)}` : "fichas"))); raiz.classList.toggle("minha-vez", !!d.pode); pintarMinhas(); pintarAcao(tudo); }
    mover(); antes = d;
  }

  // ---------- tamanho: tudo é múltiplo da letra da mesa ----------
  let ultimo = "";
  function medir() {
    if (!raiz.isConnected) return;
    const deitado = !tv && innerWidth > innerHeight && innerHeight < 520, assiste = !tv && d.eu < 0, soCentro = !tv && !assiste && d.tela && verMesa !== true; document.documentElement.classList.toggle("pk-deitado", deitado);
    raiz.classList.toggle("so-centro", soCentro); raiz.classList.toggle("deitado", deitado);
    if (!tv) { const alto = Math.max(deitado ? (assiste ? 200 : 250) : 430, innerHeight - (raiz.getBoundingClientRect().top + scrollY) - (assiste ? 64 : deitado ? 6 : 10)); raiz.style.height = alto + "px"; }
    const W = quadro.clientWidth, H = quadro.clientHeight; if (!W || !H) return;
    const k = [W, H, soCentro, deitado, d.lugares.length].join(); if (k === ultimo) return; ultimo = k;
    const n = d.lugares.length, em = tv ? Math.max(9, Math.min(W / (W < H ? 34 : 54), H / (W < H ? 46 : 29))) : soCentro ? Math.max(12, Math.min(20, W / 20, H / 9)) : Math.max(10.5, Math.min(16, W / 27, H / (n > 7 ? 21 : 18)));
    quadro.style.setProperty("--e", em + "px");
    const lw = em * (tv ? 8.4 : 5.6), la = em * (tv ? 7.4 : 5.4), eu = Math.max(0, d.eu), ps = volta(n, (W - lw) / 2, (H - la) / 2), semMim = !tv && d.eu >= 0;
    lugares.forEach((x, i) => {
      const k = (i - eu + n) % n, [px, py] = ps[k], X = W / 2 + px, Y = H / 2 + py - (tv ? 0 : em * 0.2); x.eu.style.left = X + "px"; x.eu.style.top = Y + "px"; x.eu.hidden = semMim && k === 0;
      const f = tv ? 0.40 : 0.36, doLado = (tv || deitado) && Math.abs(px) < em * 3 && !(k === 0 && semMim); // quem está no meio da borda põe as fichas ao lado, para não cobrir o centro
      x.aposta.style.left = (doLado ? X - Math.sign(py) * em * (tv ? 7 : 4.6) : X - px * f) + "px"; x.aposta.style.top = (k === 0 && semMim ? H - em * 1.4 : doLado ? Y - Math.sign(py) * em * (tv ? 1.6 : 2.2) : Y - py * (tv ? 0.42 : 0.4)) + "px"; x.eu.dataset.lado = Math.abs(px) > W * 0.36 ? (px < 0 ? "e" : "d") : "";
    });
  }
  const vigia = new ResizeObserver(() => medir()); vigia.observe(raiz); vigia.observe(quadro); addEventListener("resize", medir);
  let topoAntes = 0;
  function correrTempo() {
    if (!tv) { const y = raiz.getBoundingClientRect().top + scrollY; if (Math.abs(y - topoAntes) > 1) { topoAntes = y; medir(); } } // a linha do placar apareceu ou sumiu em cima
    const falta = d.prazo ? Math.max(0, d.prazo - api.agora()) : 0, f = d.prazo && d.dura ? Math.min(1, falta / d.dura) : 0;
    if (d.vez >= 0) { const c = lugares[d.vez].cara; c.style.setProperty("--t", (f * 360).toFixed(0) + "deg"); c.classList.toggle("acabando", falta < 6000 && f > 0); }
    if (!tv) { const meuTempo = d.prazo && (d.pode || d.trocar !== undefined || d.fase === "mostra"); tempo.classList.toggle("sem", !meuTempo); tempo.firstChild.style.transform = `scaleX(${f})`; tempo.classList.toggle("acabando", falta < 6000); const s = Math.ceil(falta / 1000); if (d.pode && s <= 5 && s > 0 && s !== fimDoDedo) api.som("tique"); fimDoDedo = s; }
  }
  document.documentElement.classList.toggle("pk-aberto", !tv);
  medir(); pintar(true); requestAnimationFrame(() => { medir(); }); relogio = setInterval(correrTempo, 200);
  raiz.prova = () => ({ d, abertas, para, minhas: cartasMinhas() });
  return {
    atualizar(n) { const era = d.tela; d = n; if (era !== d.tela) medir(); if (d.lugares[d.eu]?.s && antes?.pode && !d.pode) certeza = ""; pintar(); },
    desmontar() { clearInterval(relogio); vigia.disconnect(); removeEventListener("resize", medir); folha?.close(); document.documentElement.classList.remove("pk-aberto", "pk-deitado"); },
  };
}
