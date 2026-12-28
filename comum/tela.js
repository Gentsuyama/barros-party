// Desenha a Tela que o servidor manda (jogos/contrato.ts). Só refaz o bloco que mudou: quem está digitando não perde o texto.
import { boneco, confete, corDe, h } from "./h.js?v=e68027fb61";
import { trazer } from "./trazer.js?v=e68027fb61";
import { musica, som } from "./som.js?v=e68027fb61";
import { encaixar, versoDoPapel } from "./papeis.js?v=e68027fb61";

/** O CSS de um especial, uma vez só. Quem monta a peça espera por ele: sem isso ela piscava sem estilo. */
const folhas = new Map();
export function pedirCss(nome) {
  if (!folhas.has(nome)) folhas.set(nome, trazer(() => new Promise((ok, falha) => document.head.append(h("link", { rel: "stylesheet", href: `especiais/${nome}.css?v=e68027fb61`, "data-especial": nome, onload: ok, onerror: (e) => { e.target.remove(); falha(new TypeError("sem o estilo de " + nome)); } })))).catch((e) => { console.error(e); folhas.delete(nome); }));
  return folhas.get(nome);
}
const COM_RASCUNHO = new Set(["entrada", "campos", "desenhar"]);

export class Pintor {
  /** ctx: { enviar(tipo, v), agora(), pessoas() -> [{id,nome,boneco}], eu, palco } */
  constructor(el, ctx) {
    this.el = el; this.ctx = ctx; this.pecas = new Map(); this.som = null;
    this.titulo = h("h2", { class: "titulo" });
    this.agora = h("b"); this.porque = h("span");
    this.fazer = h("div", { class: "fazer", hidden: true, "aria-live": "polite" }, this.agora, this.porque); // sempre no mesmo lugar e sem animar
    this.tempo = h("div", { class: "tempo", role: "timer" }, h("i"), h("span"));
    this.corpo = h("div", { class: "blocos" });
    el.replaceChildren(h("div", { class: "topo-tela" }, this.titulo, this.fazer, this.tempo), this.corpo);
    this.relogio = setInterval(() => this.contar(), 200);
  }
  fechar() { clearInterval(this.relogio); for (const p of this.pecas.values()) p.fim?.(); this.pecas.clear(); this.el.replaceChildren(); musica.parar(); }
  pessoa(id) { return this.ctx.pessoas().find((p) => p.id === id); }

  contar() {
    const p = this.prazo;
    this.tempo.hidden = !p || this.dura <= 2100; // o instante final de um "Continuar" não vira contagem
    if (this.tempo.hidden) return;
    const falta = Math.max(0, p - this.ctx.agora()), s = Math.ceil(falta / 1000);
    this.tempo.lastChild.textContent = s > 90 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : s;
    this.tempo.firstChild.style.transform = `scaleX(${Math.min(1, falta / this.dura)})`;
    this.tempo.classList.toggle("acabando", s <= 5);
    if (s <= 5 && s > 0 && s !== this.ultimoS && this.dura > 8000 && this.ctx.palco) som("tique");
    this.ultimoS = s;
  }

  mostrar(t) {
    const passada = { vistos: new Set(), conta: {}, mudou: this.cabeca(t) };
    this.porBlocos(this.corpo, t.blocos, passada);
    this.tirarVelhos(passada.vistos);
  }
  /** Título, o que fazer, tempo, som e confete. Devolve true se a tela é outra. */
  cabeca(t) {
    this.titulo.textContent = t.titulo ?? "";
    this.titulo.hidden = !t.titulo;
    this.fazer.hidden = !t.fazer;
    this.agora.textContent = t.fazer?.agora ?? "";
    this.porque.textContent = t.fazer?.porque ?? "";
    if (t.prazo !== this.prazo) { this.prazo = t.prazo; this.dura = Math.max(1000, (t.prazo ?? 0) - this.ctx.agora()); }
    this.contar();
    if (t.som && t.som !== this.som) som(t.som);
    this.som = t.som;
    if (t.confete && t.confete !== this.chuva && this.anterior && this.ctx.palco) confete();
    this.chuva = t.confete;

    const nova = JSON.stringify([t.titulo, t.fazer, t.blocos, t.papel]), mudou = nova !== this.anterior;
    this.anterior = nova;
    this.papel = t.papel && t.blocos.find((b) => b.t === "segredo") ? t.papel : null; // a explicação do papel vai no verso da primeira carta secreta
    return mudou;
  }
  /** Põe os blocos em `corpo`, na ordem. A peça que já existe fica: a chave não diz onde ela mora, então mudar de lugar não refaz o desenho nem o vídeo. */
  porBlocos(corpo, blocos, { vistos, conta, mudou }) {
    let antes = null, { papel } = this;
    for (let b of blocos) {
      if (papel && b.t === "segredo") { b = { ...b, papel }; papel = null; }
      const base = `${b.t}|${b.id ?? b.nome ?? ""}`;
      const chave = `${base}|${(conta[base] = (conta[base] ?? 0) + 1)}`;
      vistos.add(chave);
      const texto = JSON.stringify(b);
      let p = this.pecas.get(chave);
      const jaMandou = p?.mandou && mudou; // a ação foi aceita e a tela andou: rascunho velho sai
      if (!p || jaMandou || (p.texto !== texto && !(p.atualizar || (COM_RASCUNHO.has(b.t) && this.mesmoFormato(p.b, b))))) {
        p?.fim?.();
        const velho = p?.el;
        p = this.criar(b);
        if (velho) { p.el.classList.add("parado"); velho.replaceWith(p.el); } // refeito no lugar: sem animar de novo
        this.pecas.set(chave, p);
      } else if (p.texto !== texto) p.atualizar?.(b);
      p.texto = texto; p.b = b;
      if (p.el.parentNode !== corpo || p.el.previousSibling !== antes) antes ? antes.after(p.el) : corpo.prepend(p.el);
      antes = p.el;
    }
  }
  tirarVelhos(vistos) { for (const [k, p] of this.pecas) if (!vistos.has(k)) { p.fim?.(); p.el.remove(); this.pecas.delete(k); } }
  mesmoFormato(a, b) { return a.t !== "campos" || JSON.stringify(a.campos) === JSON.stringify(b.campos); }
  /** O servidor recusou a última ação: o rascunho continua valendo. */
  recusou() { for (const p of this.pecas.values()) { p.mandou = false; p.recusou?.(); } }

  criar(b) {
    const peca = { mandou: false };
    const mandar = (v) => { peca.mandou = true; this.ctx.enviar(b.id, v); };
    const f = this["b_" + b.t];
    const r = f ? f.call(this, b, mandar, peca) : h("div");
    peca.el = r;
    r.classList.add("b", "b-" + b.t);
    return peca;
  }

  gente(id, classe) { const p = this.pessoa(id); return p ? boneco(p.boneco, classe, p.equipe) : null; }

  b_texto(b) { return h("p", { class: "tom-" + (b.tom ?? "normal") }, b.v); }
  b_emoji(b) { return h("div", { "aria-hidden": "true" }, b.v); }
  b_imagem(b) { return h("img", { src: b.src, alt: b.alt }); }
  b_segredo(b) {
    const e = h("button", { type: "button", class: "carta" },
      h("span", { class: "carta-frente" }, h("b", {}, b.titulo), h("small", {}, "Segure o dedo para ver")),
      b.papel ? versoDoPapel(b) : h("span", { class: "carta-verso" }, h("strong", {}, b.v), b.ajuda && h("small", {}, b.ajuda)));
    // O verso abre por cima, para o lado que tem espaço: a carta fechada tem o mesmo tamanho para todos, e o tamanho não conta o que está escrito.
    const vira = (v) => () => { const r = e.getBoundingClientRect(); e.classList.toggle("para-cima", r.top + r.height / 2 > innerHeight / 2); e.classList.toggle("aberta", v); if (v && b.papel) encaixar(e); };
    e.addEventListener("pointerdown", vira(true));
    for (const x of ["pointerup", "pointerleave", "pointercancel", "blur"]) e.addEventListener(x, vira(false));
    e.addEventListener("keydown", (ev) => { if (ev.key === " " || ev.key === "Enter") vira(true)(); });
    e.addEventListener("keyup", vira(false));
    e.addEventListener("contextmenu", (ev) => ev.preventDefault());
    return e;
  }
  b_escolha(b, mandar) {
    const varios = b.max !== undefined;
    const marcadas = new Set([b.marcada ?? []].flat());
    const caixa = h("div", { class: `opcoes col${b.colunas ?? (b.opcoes.length > 5 ? 2 : 1)}` });
    let ok;
    const pinta = () => {
      for (const o of caixa.children) { const s = marcadas.has(o.dataset.v); o.classList.toggle("marcada", s); o.setAttribute("aria-pressed", s); }
      if (ok) ok.disabled = marcadas.size < (b.min ?? 1) || marcadas.size > b.max;
    };
    for (const o of b.opcoes) {
      const e = h("button", { type: "button", class: "opcao", disabled: o.off, cor: o.cor ?? (o.jogador ? corDe(this.pessoa(o.jogador)?.boneco) : null), onclick: () => {
        if (varios) {
          if (marcadas.has(o.v)) marcadas.delete(o.v); else { if (b.max === 1) marcadas.clear(); if (marcadas.size < b.max) marcadas.add(o.v); }
        } else { marcadas.clear(); marcadas.add(o.v); mandar(o.v); }
        pinta();
      } }, o.jogador && this.gente(o.jogador), o.emoji && h("span", { class: "emoji" }, o.emoji), o.rotulo && h("span", {}, o.rotulo, o.nota && h("small", { class: "nota" }, o.nota)));
      e.dataset.v = o.v;
      if (o.cor) e.classList.add("com-cor");
      caixa.append(e);
    }
    const r = h("div", {}, caixa);
    if (varios) { ok = h("button", { type: "button", class: "bt forte", onclick: () => mandar([...marcadas]) }, b.botao ?? "Confirmar"); r.append(ok); }
    pinta();
    return r;
  }
  b_entrada(b, mandar) {
    const c = h(b.longa ? "textarea" : "input", { placeholder: b.dica, "aria-label": b.dica, maxLength: b.max, autocomplete: "off", rows: 3 });
    return h("form", { class: b.rapida ? "rapida" : "", onsubmit: (ev) => { ev.preventDefault(); const v = c.value.trim(); if (!v) return;
      if (b.rapida) { this.ctx.enviar(b.id, v); c.value = ""; c.focus(); } else { mandar(v); c.blur(); } } }, c, h("button", { class: "bt forte" }, b.botao ?? "Enviar"));
  }
  b_campos(b, mandar, peca) {
    const cs = b.campos.map((c) => [c.k, h("input", { maxLength: b.max, autocomplete: "off", "aria-label": c.rotulo }), c.rotulo]);
    const v = () => Object.fromEntries(cs.map(([k, i]) => [k, i.value.trim()]));
    let espera;
    peca.fim = () => clearTimeout(espera);
    return h("form", {
      oninput: () => { if (b.parcial) { clearTimeout(espera); espera = setTimeout(() => this.ctx.enviar(b.id, v()), 500); } },
      onsubmit: (ev) => { ev.preventDefault(); clearTimeout(espera); document.activeElement?.blur(); mandar(v()); },
    }, cs.map(([, i, r]) => h("label", {}, h("span", {}, r), i)), b.botao !== "" && h("button", { class: "bt forte" }, b.botao ?? "Enviar"));
  }
  b_botao(b, mandar) { return h("button", { type: "button", class: "bt forte", disabled: b.off, cor: b.cor, onclick: () => mandar(b.v) }, b.nota ? h("span", {}, b.rotulo, h("small", { class: "nota" }, b.nota)) : b.rotulo); }
  b_trilha(b) {
    return h("div", {},
      b.placar && h("div", { class: "lados" }, b.placar.map((p) => h("span", { cor: p.cor }, h("b", {}, p.nome), h("i", { "aria-label": `${p.pontos} de ${p.max}` }, "★".repeat(p.pontos) + "☆".repeat(p.max - p.pontos))))),
      b.passos.length > 0 && h("ol", { class: "passos" }, b.passos.map((p, n) => h("li", { class: p.estado }, h("i", { "aria-label": `${n + 1}, ${{ bom: "deu certo", ruim: "falhou", agora: "agora", vem: "ainda vem" }[p.estado]}` }, { bom: "✓", ruim: "✕" }[p.estado] ?? String(n + 1)), h("span", {}, p.rotulo)))),
      b.fases && h("ol", { class: "fases" }, b.fases.map((f, i) => h("li", { class: i === b.fase ? "agora" : "" }, h("b", {}, String(i + 1)), h("span", {}, f)))),
      b.risco && h("p", { class: "risco" + (b.risco.valor >= b.risco.max - 1 ? " perto" : "") }, h("span", {}, b.risco.rotulo), h("i", { "aria-label": `${b.risco.valor} de ${b.risco.max}` }, Array.from({ length: b.risco.max }, (_, i) => h("u", { class: i < b.risco.valor ? "cheio" : "" })))),
      b.nota && h("p", {}, b.nota));
  }
  b_lista(b) {
    return h("ul", {}, b.itens.map((i) => h("li", { class: `tom-${i.tom ?? "normal"}${i.riscado ? " riscado" : ""}${i.cor ? " com-cor" : ""}`, cor: i.cor }, i.jogador && this.gente(i.jogador), h("span", {}, i.texto), i.extra && h("b", {}, i.extra))));
  }
  b_jogadores(b) {
    return h("div", {}, b.itens.map((i) => {
      const p = this.pessoa(i.id);
      return h("figure", { class: (i.apagado ? "apagado " : "") + (i.destaque ? "destaque" : ""), cor: corDe(p?.boneco) }, boneco(p?.boneco, "", p?.equipe), h("figcaption", {}, h("b", {}, p?.nome ?? "?"), i.nota && h("small", {}, i.nota)));
    }));
  }
  /** Uma placa por time, com os pontos. A letra cresce até a palavra mais comprida caber na largura. */
  b_placas(b) {
    const caixa = h("div", { class: `grade n${b.itens.length}${b.faixa ? " faixa-pontos" : ""}${b.mexe ? " mexe" : ""}` }, b.itens.map((i, t) => {
      const conta = i.pontos === undefined ? null : this.pontosDe(i.time ?? t, i.nome, i.pontos, b.mexe);
      const e = h("div", { class: "placa" + (i.destaque ? " destaque" : ""), cor: i.cor }, i.nome && h("b", {}, i.nome), i.texto && h("strong", {}, i.texto), conta);
      e.style.setProperty("--l", Math.max(5, i.texto.length > 16 ? i.texto.length / 2 : 0, ...i.texto.split(/[ -]/).map((x) => x.length)));
      return e;
    }));
    if (!b.mexe) return h("div", { hidden: !b.itens.length }, caixa);
    // Zerar pergunta aqui mesmo, no lugar dos botões.
    const pe = h("div", { class: "pe-pontos" }), bt = (rotulo, aoTocar, classe = "", off = false) => h("button", { type: "button", class: "bt " + classe, disabled: off, onclick: aoTocar }, rotulo);
    const normal = () => pe.replaceChildren(...[b.sortear && bt(b.sortear, () => this.ctx.enviar("sortear"), "forte"), bt("↩ Desfazer ponto", () => this.ctx.enviar("desfazerPonto"), "", !b.desfaz),
      bt("Zerar", () => { pe.replaceChildren(h("b", {}, "Zerar os pontos de todos?"), bt("Sim, zerar", () => { this.ctx.enviar("zerar"); normal(); }, "perigo"), bt("Não", normal)); }, "", !b.zera)].filter(Boolean));
    normal();
    return h("div", {}, b.itens.length > 0 && caixa, pe);
  }
  b_barra(b, _m, peca) {
    const i = h("i"), r = h("span");
    peca.atualizar = (n) => { i.style.transform = `scaleX(${Math.max(0, Math.min(1, n.valor / (n.max || 1)))})`; if (n.cor) i.style.background = n.cor; r.textContent = n.rotulo ?? ""; r.hidden = !n.rotulo; };
    peca.atualizar(b);
    return h("div", {}, r, h("div", { class: "trilho" }, i));
  }
  b_regua(b, mandar, peca) {
    const c = h("input", { type: "range", min: 0, max: 100, disabled: !b.id, "aria-label": `${b.esquerda} até ${b.direita}` });
    const alvo = h("i", { class: "alvo" });
    const trilho = h("div", { class: "trilho" }, alvo, c);
    let mexendo = false;
    c.addEventListener("input", () => { mexendo = true; });
    c.addEventListener("change", () => { mexendo = false; if (!b.botao) mandar(Number(c.value)); });
    peca.atualizar = (n) => { if (!mexendo && !(b.botao && peca.b && peca.b.valor === n.valor)) c.value = n.valor; alvo.hidden = n.alvo === undefined; if (n.alvo !== undefined) alvo.style.left = n.alvo + "%"; };
    peca.atualizar(b);
    return h("div", {}, trilho, h("div", { class: "pontas" }, h("span", {}, b.esquerda), h("span", {}, b.direita)), b.id && b.botao && h("button", { type: "button", class: "bt forte", onclick: () => mandar(Number(c.value)) }, b.botao));
  }
  /** Os pontos de um time, com − e + quando quem vê pode mexer. */
  pontosDe(time, nome, n, mexe) {
    const bt = (v, rotulo, sinal, off) => h("button", { type: "button", class: "ponto", "aria-label": `${rotulo} 1 ponto: ${nome}`, disabled: off, onclick: () => this.ctx.enviar("ponto", v) }, sinal);
    return h("span", { class: "conta-pontos" }, mexe && bt("-" + time, "Tirar", "−", !n), h("em", {}, String(n), !mexe && h("small", {}, n === 1 ? " ponto" : " pontos")), mexe && bt("+" + time, "Somar", "+"));
  }
  b_desenho(b, _m, peca) {
    const c = h("canvas", { width: 800, height: 800, role: "img", "aria-label": "Desenho" });
    const nome = h("b"), nota = h("span"), topo = h("div", { class: "de-quem" }, nome, nota), r = h("div", {}, topo, c); let conta = null, era = "";
    peca.atualizar = (n) => { // desenho ao vivo: só repinta
      topo.hidden = !n.rotulo; nome.textContent = n.rotulo ?? ""; nota.textContent = n.nota ?? "";
      r.classList.toggle("par", !!n.par); r.style.setProperty("--c", n.cor ?? "transparent");
      pintarTracos(c, n.tracos);
      const agora = n.pontos === undefined ? "" : n.pontos + "|" + !!n.mexe; if (agora === era) return;
      era = agora; conta?.remove(); conta = agora ? this.pontosDe(n.time, n.rotulo ?? "", n.pontos, n.mexe) : null; if (conta) r.append(conta); r.classList.toggle("com-pontos", !!conta); r.classList.toggle("mexe", !!n.mexe);
    };
    peca.atualizar(b);
    return r;
  }
  b_desenhar(b, mandar, peca) {
    const c = h("canvas", { width: 800, height: 800, "aria-label": "Área de desenho" });
    // Desenho que ficou sem "Pronto" vai sozinho pouco antes de o tempo acabar.
    let foi = false;
    const mandarJa = () => { if (tracos.length && !foi) { foi = true; mandar(tracos.slice(-400)); } };
    // Ao vivo: 10 vezes por segundo, só os traços que mudaram; de tempos em tempos o desenho inteiro, caso um pedaço tenha se perdido.
    let enviado = [], inteiro = 0, sujo = false;
    const aoVivo = () => {
      const agora = tracos.map((x) => JSON.stringify(x)), n = agora.findIndex((x, i) => x !== enviado[i]), desde = n < 0 ? agora.length : n;
      if (desde === agora.length && agora.length === enviado.length) { if (sujo && Date.now() - inteiro > 2000) { sujo = false; this.ctx.enviar(b.id, tracos); } return; }
      enviado = agora; sujo = true; inteiro = Date.now();
      this.ctx.enviar(b.id, { desde, tracos: tracos.slice(desde) });
    };
    peca.recusou = () => { enviado = []; };
    const vigia = b.aoVivo ? setInterval(aoVivo, 100) : setInterval(() => { if (this.prazo && this.prazo - this.ctx.agora() < 1200) mandarJa(); }, 200);
    peca.fim = () => clearInterval(vigia);
    const tracos = structuredClone(b.tracos ?? []), cheio = b.aoVivo ? 5900 : 11_900; let cor = "#1d2b4f", larg = 14, atual = null;
    const riscos = tracos.map((_, i) => i); // onde cada risco começou: um risco comprido vira vários traços, e "Desfazer" tira todos
    const ponto = (ev) => { const r = c.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top].map((v) => Math.max(0, Math.min(1000, Math.round((v / r.width) * 1000)))); };
    if (tracos.length) pintarTracos(c, tracos); // voltou no meio do desenho
    c.addEventListener("pointerdown", (ev) => { if (b.aoVivo && (tracos.length >= 400 || tracos.reduce((t, q) => t + q.p.length, 0) > cheio)) return; c.setPointerCapture(ev.pointerId); atual = { c: cor, l: larg, p: ponto(ev) }; riscos.push(tracos.length); tracos.push(atual); pintarTracos(c, tracos); });
    c.addEventListener("pointermove", (ev) => {
      if (!atual) return;
      const [x, y] = ponto(ev), n = atual.p.length;
      if (Math.hypot(x - atual.p[n - 2], y - atual.p[n - 1]) < 6 || tracos.reduce((t, q) => t + q.p.length, 0) > cheio) return;
      atual.p.push(x, y);
      if (b.aoVivo && atual.p.length >= 160 && tracos.length < 400) { atual = { c: atual.c, l: atual.l, p: [x, y] }; tracos.push(atual); }
      pintarTracos(c, tracos);
    });
    for (const e of ["pointerup", "pointercancel"]) c.addEventListener(e, () => { atual = null; });
    const cores = h("div", { class: "cores" }, ["#1d2b4f", "#e5484d", "#ff9f43", "#ffc83d", "#48c774", "#4aa8ff", "#9b6bff", "#8a5a33", "#ffffff"].map((x) =>
      h("button", { type: "button", cor: x, class: x === cor ? "sim" : "", "aria-label": x === "#ffffff" ? "borracha" : "cor", onclick: (ev) => { cor = x; for (const y of cores.children) y.classList.remove("sim"); ev.currentTarget.classList.add("sim"); } })));
    const grossura = h("button", { type: "button", class: "bt", onclick: () => { larg = larg === 14 ? 36 : larg === 36 ? 6 : 14; grossura.textContent = larg === 6 ? "Fino" : larg === 14 ? "Médio" : "Grosso"; } }, "Médio");
    return h("div", {}, c, cores, h("div", { class: "linha" }, grossura,
      h("button", { type: "button", class: "bt", onclick: () => { tracos.length = riscos.pop() ?? 0; pintarTracos(c, tracos); } }, "Desfazer"),
      b.aoVivo ? h("button", { type: "button", class: "bt", onclick: () => { tracos.length = riscos.length = 0; pintarTracos(c, tracos); } }, "Limpar") : h("button", { type: "button", class: "bt forte", onclick: () => { foi = false; mandarJa(); } }, b.botao ?? "Pronto")));
  }
  b_especial(b, _m, peca) {
    const el = h("div");
    let vivo = null, morto = false, dados = b.dados;
    peca.atualizar = (n) => { dados = n.dados; vivo?.atualizar?.(dados); };
    peca.fim = () => { morto = true; vivo?.desmontar?.(); musica.parar(); };
    trazer(() => import(`../especiais/${b.nome}.js?v=e68027fb61`)).then(async (m) => {
      if (m.css) await pedirCss(b.nome);
      if (morto) return;
      const c = this.ctx;
      vivo = m.montar(el, dados, { enviar: (t, v) => c.enviar(t, v), agora: () => c.agora(), som, musica, palco: c.palco, eu: c.eu, jogadores: c.pessoas().map((p) => ({ id: p.id, nome: p.nome, boneco: p.boneco, cor: corDe(p.boneco), equipe: p.equipe })) });
    }).catch((e) => { console.error(e); el.replaceChildren(h("p", {}, "Não consegui abrir esta parte do jogo."), h("button", { type: "button", class: "bt forte", onclick: () => location.reload() }, "Tentar de novo")); });
    return el;
  }
}

export function pintarTracos(c, tracos) {
  const x = c.getContext("2d"), k = c.width / 1000;
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  x.lineCap = x.lineJoin = "round";
  for (const t of tracos) {
    x.strokeStyle = t.c; x.lineWidth = t.l * k; x.beginPath(); x.moveTo(t.p[0] * k, t.p[1] * k);
    if (t.p.length === 2) x.lineTo(t.p[0] * k + 0.1, t.p[1] * k);
    for (let i = 2; i < t.p.length; i += 2) x.lineTo(t.p[i] * k, t.p[i + 1] * k);
    x.stroke();
  }
}
