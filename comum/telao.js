// A tela principal (TV, notebook, tablet ou celular): põe cada bloco do jogo numa zona (arranjo.js) e dá à letra o maior tamanho que cabe.
// O celular de quem joga usa o Pintor comum (tela.js); só este arquivo conhece as zonas. Nada aqui usa cqw/cqh nem depende de :has(): há TV com navegador de 2021.
import { boneco, corDe, h } from "./h.js?v=54c78d4f9d";
import { jaMostra } from "./mesa.js?v=54c78d4f9d";
import { Pintor } from "./tela.js?v=54c78d4f9d";
import { ehEquipes, repartir } from "./arranjo.js?v=54c78d4f9d";

/** O formato da tela, e 1% da largura e da altura dela para o CSS (--cw e --ch). Quem manda é o tamanho do elemento, nunca o da janela. */
export function medirTela(el) {
  const { clientWidth: w, clientHeight: a } = el, forma = w < a ? "alto" : a < 480 ? "baixo" : w / a < 1.5 ? "quadro" : "largo";
  el.dataset.forma = forma; el.style.setProperty("--cw", w / 100 + "px"); el.style.setProperty("--ch", a / 100 + "px");
  return forma;
}

// ---------- caber: a letra cresce até encher a zona, e nunca passa dela ----------
const PALAVRAS = "figcaption b, figcaption small, .b-lista li span, .b-lista li b, .placa b, .placa strong, .passos li, .b-lista li"; // uma palavra maior que o lugar dela também não cabe
const passa = (zona, dentro) => dentro.offsetHeight > zona.clientHeight + 1 || dentro.scrollWidth > zona.clientWidth + 1 || [...dentro.querySelectorAll(PALAVRAS)].some((e) => e.scrollWidth > e.clientWidth + 1)
  || [...dentro.querySelectorAll("figure")].some((f) => f.firstElementChild.offsetWidth * 1.1 > f.clientWidth);
const achados = new WeakMap(); // elemento -> { colunas: o tamanho da última vez }. Quase toda mensagem muda uma palavra só, e o tamanho continua o mesmo: duas contas em vez de oito
/** Procura o maior tamanho (entre min e max) em que `cabe()` é verdade. Se nem o menor couber, fica o menor. */
function maior(el, min, max, cabe) {
  const poe = (k) => el.style.setProperty("--k", k.toFixed(3)), c = el.style.getPropertyValue("--colunas"), ks = achados.get(el) ?? achados.set(el, {}).get(el), era = ks[c];
  if (era > min && era < max) { const acima = Math.min(max, era + (max - min) / 60); poe(acima); if (!cabe()) { poe(era); if (cabe()) return era; } }
  poe(max); if (cabe()) return (ks[c] = max);
  poe(min); if (!cabe()) return (ks[c] = min);
  let a = min, b = max;
  for (let i = 0; i < 7; i++) { const m = (a + b) / 2; poe(m); if (cabe()) a = m; else b = m; }
  poe(a); return (ks[c] = a);
}
/** Listas e gente: experimenta as colunas e fica com a que deixa a letra maior. Começa pela da última vez: as outras quase sempre caem na primeira conta. */
function maiorComColunas(zona, dentro, min, max, colunas) {
  const antes = Number(dentro.style.getPropertyValue("--colunas")), cabe = () => !passa(zona, dentro); let bom = [0, colunas[0]];
  for (const c of colunas.includes(antes) ? [antes, ...colunas.filter((x) => x !== antes)] : colunas) {
    dentro.style.setProperty("--colunas", c);
    if (bom[0] >= min) { if (bom[0] >= max) break; dentro.style.setProperty("--k", Math.min(max, bom[0] * 1.03).toFixed(3)); if (!cabe()) continue; }
    const k = maior(dentro, min, max, cabe), vale = cabe() ? k : k * 0.5 * Math.min(1, zona.clientHeight / dentro.offsetHeight);
    if (vale > bom[0] * 1.03) bom = [vale, c];
  }
  dentro.style.setProperty("--colunas", bom[1]); return maior(dentro, min, max, cabe);
}
/** Telas sem partida (espera e instrução): as partes já vêm nas zonas, aqui só se acerta o tamanho. Cada acerto: [zona, menor, maior, colunas?]. */
export function acertar(el, acertos) {
  const lista = acertos(medirTela(el)), nome = el.querySelector(".nome-do-jogo h1"), regras = el.querySelector(".z-regras");
  const passar = () => { for (const [sel, min, max, colunas] of lista) { const z = el.querySelector(sel), d = z?.firstElementChild; if (d) colunas ? maiorComColunas(z, d, min, max, colunas) : maior(d, min, max, () => !passa(z, d)); } };
  // Na instrução, as regras mandam: o nome do jogo fica numa linha só e, se ainda faltar lugar, a capa sai.
  const numaLinha = () => { if (!nome) return; nome.style.whiteSpace = "nowrap"; maior(nome, 0.55, 1, () => nome.scrollWidth <= nome.clientWidth + 1); if (nome.scrollWidth > nome.clientWidth + 1) nome.style.whiteSpace = ""; };
  regras?.parentNode.classList.remove("sem-capa"); numaLinha(); passar();
  if (regras && passa(regras, regras.firstElementChild)) { regras.parentNode.classList.add("sem-capa"); numaLinha(); passar(); }
}
export const zona = (nome, ...f) => h("div", { class: "zona z-" + nome }, h("div", { class: "dentro" }, ...f));
export const roda = (ps, extra = () => null) => h("div", { class: "roda" }, ps.map((p) => h("figure", { class: p.fora ? "apagado" : "", cor: corDe(p.boneco) }, boneco(p.boneco, "", p.equipe), h("figcaption", {}, h("b", {}, p.nome), extra(p)))));

const figuraGrande = (a) => a === "figura" || a === "grade" || a === "faixa";
/** Do bloco, só o que muda o lugar das coisas. Um traço novo no desenho ao vivo ou a barra andando não pedem conta nova. */
const lugarDo = (b) => (b.t === "especial" ? [b.nome, b.dados.fase, b.dados.cartas?.length, b.dados.colunas, b.dados.itens?.length, !!b.dados.antes, b.dados.times] : b.t === "desenho" ? { ...b, tracos: 0 } : b.t === "barra" || b.t === "regua" ? { ...b, valor: 0, alvo: 0 } : b);

export class Telao extends Pintor {
  /** ctx: o do Pintor, e mais { barra: os botões deste aparelho ou null, seguir: o "Continuar" da mesa ou null, nome do jogo, jogam() -> quem joga } */
  constructor(el, ctx) {
    super(el, ctx);
    this.zonas = {};
    this.centro = h("section", { class: "tp-centro" });
    for (const z of ["msg", "pri", "lado", "mando"]) { const el = zona(z); this.zonas[z] = { el, dentro: el.firstChild }; this.centro.append(el); }
    this.jogo = h("div", { class: "tp-jogo" }, ctx.nome); this.codigo = h("div", { class: "tp-codigo" });
    this.topo = h("header", { class: "tp-topo topo-tela" }, h("div", { class: "tp-nome" }, this.jogo, this.codigo), this.titulo, h("div", { class: "tp-canto" }, ctx.seguir?.botao, this.tempo));
    this.fazer.className = "tp-fazer"; if (ctx.seguir) this.fazer.append(ctx.seguir.caixa); // "Falta gente. Continuar?" entra no lugar da faixa: nada abre por cima do jogo
    this.pe = h("footer", { class: "tp-pe" });
    this.grade = h("div", { class: "tp-grade" }, this.topo, this.fazer, this.centro, this.pe);
    el.replaceChildren(this.grade);
    this.vigia = new ResizeObserver(() => this.caber()); this.vigia.observe(el);
    this.centro.addEventListener("load", () => this.caber(), true);
    // Um especial que refaz as peças dele (cartas viradas, "Zerar mesmo?") pode precisar de outro tamanho. Quem cobre a tela cuida de si.
    let pedido = 0;
    this.espia = new MutationObserver(() => { if (this.r?.arranjo === "cheia" || pedido) return; pedido = requestAnimationFrame(() => { pedido = 0; this.caber(); }); });
    for (const z of ["pri", "mando"]) this.espia.observe(this.zonas[z].dentro, { childList: true, subtree: true });
    document.fonts?.ready.then(() => this.caber());
  }
  fechar() { this.vigia.disconnect(); this.espia.disconnect(); this.r = null; super.fechar(); }

  /** `extra`: peças de fora do jogo para a zona do lado (os campeões, no fim). */
  mostrar(t, s, extra = []) {
    const mudou = this.cabeca(t), fim = s.fase === "fim", { seguir, barra } = this.ctx;
    this.codigo.textContent = s.codigo;
    if (seguir) { seguir.pintar(s); seguir.botao.hidden = !!s.ferramenta; this.topo.classList.toggle("com-seguir", !s.ferramenta); } // o lugar dele fica guardado, menos em Diversos, que nunca o usa
    const pergunta = !!seguir && !seguir.caixa.hidden;
    this.fazer.classList.toggle("pergunta-tela", pergunta);
    this.fazer.hidden = fim || (!t.fazer && !pergunta); // no fim não há o que fazer: o resultado precisa do lugar
    const r = repartir(barra ? { ...t, blocos: [...t.blocos, { t: "barra-da-tela" }] } : t, { fase: s.fase, placar: s.placar?.length && !jaMostra(t, s.placar) ? s.placar : null, ganhos: s.placar });
    this.r = r;
    Object.assign(this.el.dataset, { arranjo: r.arranjo, fase: s.fase, cena: r.zonas.pri[0]?.nome ?? "" });
    const passada = { vistos: new Set(), conta: {}, mudou };
    for (const [z, blocos] of Object.entries(r.zonas)) { const { el, dentro } = this.zonas[z]; this.porBlocos(dentro, blocos, passada); el.hidden = !blocos.length; }
    this.tirarVelhos(passada.vistos);
    if (extra.length) { const { el, dentro } = this.zonas.lado; dentro.prepend(...extra); el.hidden = false; }
    this.turma(s, r);
    const lugar = JSON.stringify([s.fase, pergunta, t.titulo, t.fazer, !!t.prazo, Object.values(r.zonas).map((bs) => bs.map(lugarDo)), this.pe.textContent]);
    if (lugar !== this.lugar) { this.lugar = lugar; this.caber(); this.espia.takeRecords(); } // o que esta mensagem mudou já foi arrumado
  }
  /** O pé: cada pessoa uma vez só, com os pontos (se houver) e com o sinal de quem já foi. */
  turma(s, r) {
    const foi = r.chamada && new Map(r.chamada.map((i) => [i.id, i.nota === "pronto"])), pts = s.fase === "fim" ? this.daNoite(s) : r.pontos;
    const itens = pts?.length ? [...pts].sort((a, b) => b.pontos - a.pontos) : r.chamada?.map((i) => ({ jogador: i.id, nome: this.pessoa(i.id)?.nome })) ?? [];
    const ficha = (x) => { const p = this.pessoa(x.jogador), f = foi?.get(x.jogador);
      return h("span", { class: `ficha${x.cor ? " de-equipe" : ""}${f === true ? " foi" : f === false ? " falta" : ""}`, cor: x.cor ?? corDe(p?.boneco) }, p && boneco(p.boneco, "", p.equipe), h("i", {}, x.nome), x.pontos !== undefined && h("b", {}, String(x.pontos)), !!x.mais && h("em", {}, (x.mais > 0 ? "+" : "") + x.mais)); };
    const quantos = foi ? [...foi.values()].filter(Boolean).length : 0;
    this.pe.hidden = !itens.length; this.pe.classList.toggle("muitos", itens.length > 10);
    this.pe.replaceChildren(...[s.fase === "fim" && h("strong", {}, "Placar da noite"), foi && h("strong", { class: "conta" }, `${quantos} de ${foi.size}`, h("small", {}, quantos === foi.size ? " prontos!" : " prontos")), h("div", { class: "fichas" }, itens.map(ficha))].filter(Boolean));
  }
  daNoite(s) { return this.ctx.jogam().map((p) => ({ jogador: p.id, nome: p.nome, pontos: s.noite[p.id] ?? 0 })).sort((a, b) => b.pontos - a.pontos).slice(0, this.r.zonas.pri.some((b) => b.itens?.length > 12) ? 5 : 8); }

  forma() { return this.el.dataset.forma; }
  caber() {
    if (!this.r || !this.el.clientWidth) return;
    medirTela(this.el);
    let { arranjo } = this.r; const f = this.forma(), { msg, pri, lado, mando } = this.zonas, { zonas: z } = this.r, deitado = f !== "alto";
    this.el.dataset.forma = f;
    // Com uma figura do lado, a faixa do que fazer sobe na coluna do apoio: a figura fica com a altura inteira.
    const naColuna = arranjo === "figura" && deitado && !this.fazer.hidden && !this.fazer.classList.contains("pergunta-tela");
    if ((this.fazer.parentNode === this.centro) !== naColuna) naColuna ? this.centro.prepend(this.fazer) : this.topo.after(this.fazer);
    // O topo: uma linha; se a frase for comprida, a letra diminui, e só depois quebra em duas.
    const tt = this.titulo; tt.classList.remove("duas");
    if (!tt.hidden && maior(tt, 0.62, 1, () => tt.scrollWidth <= tt.clientWidth + 1) <= 0.63 && tt.scrollWidth > tt.clientWidth + 1) { tt.classList.add("duas"); maior(tt, 0.5, 0.72, () => tt.scrollWidth <= tt.clientWidth + 1 && tt.scrollHeight <= tt.clientHeight + 2); }
    const pe = this.pe; pe.classList.remove("sem-nome");
    const teto = this.el.clientHeight * (f === "alto" ? 0.3 : 0.2);
    if (!pe.hidden && maior(pe, f === "largo" || f === "quadro" ? 0.78 : 0.86, arranjo === "palavra" && deitado ? 1.15 : 1, () => pe.offsetHeight <= teto) <= 0.87 && pe.offsetHeight > teto) { pe.classList.add("sem-nome"); maior(pe, 0.8, 1.2, () => pe.offsetHeight <= teto); }
    if (arranjo === "cheia") return void this.el.style.setProperty("--mando", mando.el.hidden ? "0px" : mando.dentro.offsetHeight + 8 + "px"); // a tira dos botões, embaixo do jogo

    // Os botões numa linha: a letra cede um pouco; depois desfazer e zerar ficam só em Opções; por fim, duas linhas.
    if (!mando.el.hidden) { const m = mando.dentro, naLinha = () => m.scrollWidth <= mando.el.clientWidth + 1; m.classList.remove("enxuta", "dobra"); maior(m, 0.76, 1, naLinha); for (const c of ["enxuta", "dobra"]) if (!naLinha()) { m.classList.add(c); maior(m, 0.86, 1, naLinha); } }
    const H = this.centro.clientHeight, W = this.centro.clientWidth, c = this.centro.style;
    const temLado = !lado.el.hidden, temMsg = !msg.el.hidden, altoDe = (x) => (x.el.hidden ? 0 : x.dentro.offsetHeight), vao = parseFloat(getComputedStyle(this.centro).rowGap) || 0;
    c.gridTemplateColumns = "minmax(0, 1fr)"; c.gridTemplateRows = "auto"; c.gridTemplateAreas = '"msg" "pri" "lado" "mando"'; // começa sempre do mesmo ponto: medir em cima do arranjo de antes dava outro resultado
    const hm = mando.el.hidden ? 0 : mando.dentro.offsetHeight + vao; let A = H - hm; const a0 = [], l0 = []; // o que sobra para o jogo
    // Cartas com um recado: em cima ou ao lado, o que deixar cada carta maior.
    if (arranjo === "grade" && z.pri[0].nome === "cartas" && deitado && temMsg && !temLado) {
      const n = z.pri[0].dados.cartas.length, cada = (w, a) => Math.max(...[2, 3, 4, 5, 6].filter((k) => n % k === 0).map((k) => Math.min(w / k, (a / Math.ceil(n / k)) * 0.89))), hx = parseFloat(getComputedStyle(this.centro).fontSize) * 2.2;
      if (cada(W * 0.68, A) > cada(W, A - hx) * 1.06) arranjo = "figura";
    }
    this.r.usado = this.el.dataset.arranjo = arranjo;
    const linhas = (...l) => { c.gridTemplateRows = [...l.map((x) => (typeof x === "number" ? Math.max(0, Math.floor(x)) + "px" : x)), ...(hm ? ["auto"] : [])].join(" "); };
    const areas = (...l) => { const cols = l[0].split(" ").length; c.gridTemplateAreas = [...l, ...(hm ? [Array(cols).fill("mando").join(" ")] : [])].map((x) => `"${x}"`).join(" "); };
    /** O recado em cima: do tamanho dele, até uma parte da altura. */
    const recado = (parte, max = 1.5) => { if (!temMsg) return 0; msg.el.style.height = "auto"; maior(msg.dentro, 0.62, max, () => altoDe(msg) <= A * parte && msg.dentro.scrollWidth <= msg.el.clientWidth + 1); return altoDe(msg) + vao; };
    const lista = (zona, min, max, tetoCol = 3) => { zona.dentro.classList.remove("sem-botao", "sem-capinha"); const pl = [...zona.dentro.querySelectorAll(".b-placas")].at(-1); if (pl) { const q = pl.querySelectorAll(".placa").length, col = q > 4 || (!deitado && q !== 1 && !(q <= 4 && W < 480 && pl.querySelector(".ponto"))) ? 2 : 1; zona.dentro.style.setProperty("--pl", col); pl.classList.toggle("estreitas", !!pl.querySelector(".ponto") && zona.el.clientWidth / col < 210); } const n = Math.max(0, ...[...zona.dentro.querySelectorAll(".b-lista")].map((u) => u.children.length)); maiorComColunas(zona.el, zona.dentro, min, max, [1, 2, 3].filter((x) => x <= tetoCol && x <= Math.max(1, n / 2.5))); if (pl?.querySelector(".ponto") && zona.dentro.querySelector(".adv-capa") && passa(zona.el, zona.dentro)) { zona.dentro.classList.add("sem-capinha"); maior(zona.dentro, min, max, () => !passa(zona.el, zona.dentro)); } /* dar o ponto vale mais que a capa do disco */ if (pl?.querySelector(".ponto") && !zona.dentro.classList.contains("sem-botao") && passa(zona.el, zona.dentro)) { zona.dentro.classList.add("sem-botao"); pl.classList.remove("estreitas"); maior(zona.dentro, min, max, () => !passa(zona.el, zona.dentro)); } /* não cabe botão de um dedo: fica só o número, e os pontos se mexem em Opções */ };
    c.gridTemplateColumns = "minmax(0, 1fr)";

    // O caminho do jogo (trilha): coluna própria com a tela deitada, faixa no alto com ela em pé.
    const trilha = z.lado[0]?.t === "trilha", poucos = arranjo === "gente" && z.pri[0].itens.length <= 5;
    if (trilha && deitado && !figuraGrande(arranjo)) {
      c.gridTemplateColumns = "minmax(0, 1fr) minmax(0, 1.25fr)";
      if (arranjo === "palavra") { areas("lado msg"); linhas(A); msg.el.style.height = "100%"; maior(msg.dentro, 0.6, 2.2, () => !passa(msg.el, msg.dentro)); }
      else { temMsg ? areas("lado msg", "lado pri") : areas("lado pri"); linhas(...(temMsg ? ["auto"] : []), "minmax(0, 1fr)"); const m = recado(poucos ? 0.5 : 0.36, 1.35); linhas(...(temMsg ? [m - vao] : []), "minmax(0, 1fr)"); this.cabeGente(pri, z.pri); }
      // O caminho encolhe até um ponto; dali em diante somem as fases e a legenda, e ficam o placar e as bolinhas.
      lado.el.classList.remove("curta"); if (maior(lado.dentro, 0.75, 1.3, () => !passa(lado.el, lado.dentro)) < 0.76) { lado.el.classList.add("curta"); maior(lado.dentro, 0.6, 1.3, () => !passa(lado.el, lado.dentro)); }
    }
    else if (arranjo === "palavra" && temLado) { // a frase manda; os pontos dos times numa faixa embaixo
      areas("msg", "lado"); lado.el.style.height = "auto"; lado.dentro.style.setProperty("--pl", this.colunasPlacas(z.lado[0], deitado)); lado.dentro.querySelector(".b-placas")?.classList.toggle("estreitas", !!lado.dentro.querySelector(".ponto") && W / this.colunasPlacas(z.lado[0], deitado) < 210); maior(lado.dentro, 0.7, 1.1, () => altoDe(lado) <= A * 0.6 && !passa({ clientHeight: 1e4, clientWidth: lado.el.clientWidth }, lado.dentro)); const hl = altoDe(lado); lado.el.style.height = "";
      linhas("minmax(0, 1fr)", hl); msg.el.style.height = "100%"; maior(msg.dentro, 0.6, 2.4, () => !passa(msg.el, msg.dentro));
    }
    else if (arranjo === "palavra") { linhas(A); areas("msg"); msg.el.style.height = "100%"; maior(msg.dentro, 0.6, 2.7, () => !passa(msg.el, msg.dentro)); }
    else if (arranjo === "figura") {
      const larga = this.proporcao(); // largura dividida pela altura da figura
      if (deitado) {
        const apoio = temLado || temMsg || naColuna, w = Math.min(A * larga, W * (apoio ? (z.lado.some((b) => b.t === "lista" && b.itens.length > 8) ? 0.3 : z.lado.some((b) => b.t === "lista" && b.itens.length > 5) ? 0.5 : 0.6) : 1));
        c.gridTemplateColumns = apoio ? `${Math.floor(w)}px minmax(0, 1fr)` : "minmax(0, 1fr)"; this.figura(w, A, larga);
        const a = [], l = []; let resto = A;
        if (naColuna) { a.push("pri faz"); const hz = this.fazer.offsetHeight; l.push(hz); resto -= hz + vao; }
        if (temMsg && (temLado || naColuna)) { a.push("pri msg"); areas(...a, ...(temLado ? ["pri lado"] : [])); linhas(...l, 0, ...(temLado ? ["minmax(0, 1fr)"] : [])); msg.el.style.height = "auto"; maior(msg.dentro, 0.62, 1.3, () => altoDe(msg) <= resto * (temLado ? 0.42 : 1) && msg.dentro.scrollWidth <= msg.el.clientWidth + 1); if (temLado) l.push(altoDe(msg)); else l.push("minmax(0, 1fr)"); }
        else if (temMsg) { a.push("pri msg"); l.push(A); }
        if (temLado) { a.push("pri lado"); l.push("minmax(0, 1fr)"); }
        if (naColuna && !temMsg && !temLado) l[0] = "minmax(0, 1fr)";
        if (!a.length) { a.push("pri"); l.push(A); }
        areas(...a); linhas(...l);
        if (temLado) lista(lado, 0.6, 1.45, 2); else if (temMsg && !naColuna) { msg.el.style.height = "100%"; maior(msg.dentro, 0.6, 1.8, () => !passa(msg.el, msg.dentro)); }
      } else {
        const m = recado(0.24), livre = z.pri[0].nome === "adivinha-musica", hf = Math.min(livre ? H : W / larga, (A - m) * (temLado ? (this.el.dataset.fase === "fim" ? (z.pri[0].nome === "cartas" ? 0.54 : 0.55) : z.pri[0].nome === "cartas" ? 0.74 : z.lado.some((b) => b.t === "lista" && b.itens.length > 8) ? 0.2 : z.lado.some((b) => b.t === "placas" && b.itens.length > 4) ? 0.4 : 0.56) : 1)); livre ? this.figura(W, Math.max(208, hf), W / Math.max(208, hf)) : this.figura(hf * larga, hf, larga);
        const a = [], l = []; if (temMsg) { a.push("msg"); l.push(m - vao); } a.push("pri"); l.push(temLado ? (livre ? Math.max(208, hf) : hf) : "minmax(0, 1fr)"); if (temLado) { a.push("lado"); l.push("minmax(0, 1fr)"); }
        areas(...a); linhas(...l); if (temLado) lista(lado, 0.72, 1.3, 2);
      }
    } else { // faixa, grade, gente e lista: recado em cima, o principal no meio, o apoio embaixo ou do lado
      if (trilha) { lado.el.style.height = "auto"; maior(lado.dentro, 0.72, 1, () => altoDe(lado) <= A * (this.el.dataset.fase === "fim" ? 0.46 : 0.32)); a0.push("lado"); l0.push(altoDe(lado)); lado.el.style.height = ""; A -= altoDe(lado) + vao; }
      const muitos = z.pri.some((b) => b.itens?.length > 8), fim = this.el.dataset.fase === "fim", m = recado(arranjo === "gente" || arranjo === "lista" ? (muitos ? 0.24 : 0.4) : 0.3, arranjo === "grade" ? 1.1 : 1.45), a = [...a0], l = [...l0];
      if (temMsg) { a.push("msg"); l.push(m - vao); }
      const aoLado = temLado && !trilha && deitado && (arranjo === "gente" || arranjo === "lista" || fim);
      if (aoLado) { c.gridTemplateColumns = fim ? (muitos ? "minmax(0, 2.6fr) minmax(0, 1fr)" : "minmax(0, 1.9fr) minmax(0, 1fr)") : "minmax(0, 1.05fr) minmax(0, 1fr)"; if (temMsg) a[a.length - 1] = "msg msg"; a.push("pri lado"); l.push("minmax(0, 1fr)"); }
      else {
        a.push("pri"); l.push("minmax(0, 1fr)");
        if (temLado && !trilha) { lado.el.style.height = "auto"; lado.dentro.style.setProperty("--colunas", 1); lado.dentro.style.setProperty("--pl", this.colunasPlacas(z.lado[0], deitado)); maior(lado.dentro, fim ? 0.45 : 0.7, 1.15, () => altoDe(lado) <= A * (arranjo === "gente" && !(fim && muitos) ? 0.4 : 0.22)); a.push("lado"); l.push(altoDe(lado)); lado.el.style.height = ""; }
      }
      areas(...a); linhas(...l);
      if (aoLado) lista(lado, 0.6, 1.4, 2);
      if (arranjo === "gente") this.cabeGente(pri, z.pri);
      else if (arranjo === "lista") { const grupos = z.pri.filter((b) => b.t === "lista").length; pri.dentro.style.setProperty("--grupos", deitado || grupos === 3 || z.pri.some((b) => b.t === "jogadores") ? grupos : 1); pri.dentro.classList.toggle("em-grupos", grupos > 1); pri.dentro.classList.toggle("com-gente", z.pri.some((b) => b.t === "jogadores")); grupos > 1 ? (pri.dentro.style.setProperty("--colunas", 1), maior(pri.dentro, 0.55, 1.6, () => !passa(pri.el, pri.dentro))) : lista(pri, 0.6, 1.6, deitado ? 3 : 2); }
      else if (arranjo === "grade") this.quadros(pri.el.clientWidth, pri.el.clientHeight);
      else {
        const hf = pri.el.clientHeight, wf = pri.el.clientWidth, nomes = pri.dentro.querySelector(".nomes-da-corda");
        if (nomes) { maior(pri.dentro, 0.7, 1.15, () => nomes.offsetHeight <= hf * 0.36); const s = hf - nomes.offsetHeight - vao; this.figura(Math.min(wf, s * this.proporcao()), s, this.proporcao()); } // a corda fica com o que os nomes deixam
        else { this.figura(Math.min(wf, hf * this.proporcao()), hf, this.proporcao()); maior(pri.dentro, 0.7, 1.4, () => !passa(pri.el, pri.dentro)); }
      }
    }
  }
  cabeGente(pri, blocos) { const n = Math.max(...blocos.map((b) => b.itens?.length ?? 1)); maiorComColunas(pri.el, pri.dentro, 0.5, n <= 5 ? 2.6 : 1.9, [2, 3, 4, 5, 6, 7, 8, 9, 10].filter((x) => (x <= n || x === 2) && x >= n / 7)); }
  /** Proporção do desenho principal (largura / altura). */
  proporcao() {
    const b = this.r.zonas.pri[0], im = this.zonas.pri.dentro.querySelector("img");
    if (b.t === "desenho") return 1; if (b.t === "imagem") return im?.naturalWidth ? im.naturalWidth / im.naturalHeight : 16 / 9; if (b.t === "regua") return 6;
    if (b.nome === "corda") return 1000 / 430; if (b.nome === "tripulacao") return 1.7; if (b.nome === "bingo") return this.forma() === "alto" ? 1.4 : 1.42; if (b.nome === "teclas") return 3;
    if (b.nome === "adivinha-musica") { const { clientWidth: w, clientHeight: a } = this.centro; return (w * 0.58) / a; } // o palco da música não tem forma própria: enche o lugar
    if (b.nome === "cartas") { const c = this.colunasDe(b); return (c * 0.89) / Math.ceil(b.dados.cartas.length / c) * 1.01; }
    if (b.nome === "cena") { const { itens, colunas, antes } = b.dados, um = colunas / Math.ceil(itens.length / colunas); return antes ? (this.forma() === "alto" ? um * 0.95 : um * 1.9) : um; }
    return 1;
  }
  figura(w, a, larga) { const l = Math.min(w, a * larga); this.zonas.pri.dentro.style.setProperty("--fl", Math.floor(l) + "px"); this.zonas.pri.dentro.style.setProperty("--fa", Math.floor(l / larga) + "px"); if ((this.r.usado ?? this.r.arranjo) === "figura" && this.r.zonas.pri[0].nome === "cartas") this.quadros(l, l / larga); }
  /** Colunas das cartas quando elas são a figura: as que o jogo fixou, ou as que fecham a grade sem sobrar carta. */
  colunasPlacas(b, deitado) { const n = b?.itens?.length ?? 1; return deitado ? (n > 4 ? Math.ceil(n / 2) : n) : n > 1 ? 2 : 1; }
  colunasDe(b) { const n = b.dados.cartas.length; return b.dados.colunas ?? (n < 4 ? n : n % 2 === 0 && (n === 4 || this.forma() === "alto") ? 2 : n === 10 ? 5 : n % 3 === 0 ? 3 : n % 4 === 0 ? 4 : n % 5 === 0 ? 5 : n % 2 === 0 ? 2 : 3); }
  /** Quadros iguais (cartas, desenhos, placas): quantas colunas deixam cada um maior, sem nunca sobrar um sozinho na última linha (só número primo não fecha). */
  quadros(W, A, semBotao = false) {
    const { dentro } = this.zonas.pri, b = this.r.zonas.pri[0], cartas = b.nome === "cartas", placas = b.t === "placas", n = cartas ? b.dados.cartas.length : placas ? b.itens.length : this.r.zonas.pri.length, vao = Math.max(6, A * 0.022);
    const u = parseFloat(getComputedStyle(this.grade).fontSize), mexe = b.mexe && !semBotao ? Math.max(48, u * 1.6) : 0, e = dentro.style, topos = [...dentro.querySelectorAll(".de-quem")];
    const fixas = (this.r.usado ?? this.r.arranjo) === "figura" && cartas ? this.colunasDe(b) : b.dados?.colunas, fecha = [2, 3, 4, 5].some((k) => n > k && n % k === 0); let bom = null;
    dentro.toggleAttribute("data-grade", !cartas && !placas); dentro.classList.toggle("so-placas", placas);
    for (let c = 1; c <= n; c++) {
      if (fixas ? c !== fixas : fecha && n % c) continue;
      const l = Math.ceil(n / c), w = (W - vao * (c - 1)) / c, a = (A - vao * (l - 1)) / l;
      if (cartas) { const x = Math.min(w, a * 0.89); if (!bom || x > bom.x) bom = { x, c, w: x, a: x / 0.89 }; continue; }
      if (placas) { const x = Math.min(w, a * 2.4, mexe ? (a - mexe - u) * 3 : 1e9) * (n % c ? 0.7 : 1); if (!bom || x > bom.x) bom = { x, c, w: Math.min(w, a * 3.2), a: Math.min(a, w * 1.1) }; continue; } // placa: letra é que manda, e a letra pede largura
      e.setProperty("--ql", Math.floor(Math.min(w, a)) + "px"); const cab = Math.max(0, ...topos.map((x) => x.offsetHeight)); // o nome pode pedir duas linhas: o papel cede
      for (const pe of b.pontos === undefined ? [0] : mexe ? [0, 1, 2] : [0, 1]) { // os pontos do lado do papel, embaixo, ou os botões do lado e o número junto do nome
        const ao = pe === 1 ? 0 : pe ? mexe + 6 : mexe ? mexe + 10 : b.pontos === undefined ? 0 : u * 2, x = Math.min(w - ao, a - cab - (pe === 1 ? Math.max(mexe, u * 1.6) : 0)), falta = mexe && (x < 72 || (pe === 1 ? w < mexe * 2 + u * 2 : a - cab < mexe * 2 + (pe ? 0 : u * 1.5))), vale = falta ? x * 0.3 : x;
        if (!bom || vale > bom.x + 1) bom = { x: vale, real: x, falta, c, pe, ao, cab, w: Math.max(x + ao, b.pontos === undefined ? Math.min(w, a) : 0), a };
      }
    }
    if (bom.falta) return this.quadros(W, A, true); // não cabe botão de um dedo: fica só o número, e os pontos se mexem em Opções
    dentro.classList.toggle("sem-botao", semBotao); dentro.classList.toggle("sem-pontos", !cartas && !placas && b.pontos === undefined);
    if (bom.real) { bom.x = bom.real; e.setProperty("--ql", Math.floor(bom.w) + "px"); bom.x -= Math.max(0, Math.max(...topos.map((x) => x.offsetHeight)) - bom.cab); } // nome mais alto que o esperado: só o papel cede
    e.setProperty("--colunas", bom.c); e.setProperty("--ql", Math.floor(bom.w) + "px"); e.setProperty("--qa", Math.floor(bom.a) + "px"); e.setProperty("--qp", Math.floor(bom.x) + "px"); e.setProperty("--qv", vao + "px"); dentro.classList.toggle("pontos-embaixo", bom.pe === 1); dentro.classList.toggle("numero-no-nome", bom.pe === 2);
    const g = dentro.querySelector(".cartas"); if (g) { g.style.setProperty("--colunas", bom.c); g.style.setProperty("--w", Math.floor(bom.x) + "px"); }
    if (placas) maior(dentro, 0.7, 4, () => ![...dentro.querySelectorAll(".placa")].some((x) => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1 || [...x.querySelectorAll("b, strong")].some((q) => q.scrollWidth > q.clientWidth + 1)));
  }
  // ---------- peças que na tela principal são outras ----------
  b_placas(b) { const r = super.b_placas(b); r.querySelector(".pe-pontos")?.remove(); return r; /* sortear, desfazer e zerar descem para a zona dos botões */ }
  b_mandoDosTimes(b) { const r = super.b_placas({ ...b, itens: [], mexe: true }); r.classList.add("mando-times"); return r; }
  criar(b) {
    if (b.t === "barra-da-tela") { const caixa = h("div", { class: "b" }, this.ctx.barra); return { el: caixa }; }
    const p = super.criar(b);
    if (ehEquipes(b)) p.el.classList.add("equipes");
    if (b.t === "lista" && b.itens.length > 8) p.el.classList.add("longa");
    return p;
  }
  b_especial(b, m, peca) {
    if (b.nome === "corda") { // os nomes saem do desenho (ficavam miúdos) e vão para as placas das equipes
      const r = super.b_especial(b, m, peca); r.classList.add("e-corda"); const caixa = h("div", { class: "corda-com-nomes" }, r, h("div", { class: "nomes-da-corda" }));
      const nomes = (d) => caixa.lastChild.replaceChildren(...d.equipes.map((q, i) => h("p", { cor: q.cor }, h("b", {}, q.nome), h("span", {}, (d.times[i] ?? []).map((id) => this.pessoa(id)?.nome).filter(Boolean).join(", ")))));
      nomes(b.dados); const at = peca.atualizar; peca.atualizar = (n) => { at(n); nomes(n.dados); }; return caixa;
    }
    const r = super.b_especial(b, m, peca); r.classList.add("e-" + b.nome); return r;
  }
}
