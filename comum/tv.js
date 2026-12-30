// A TV da festa: espera com QR, instrução, partida e fim. Usada pela página /palco e pelo aparelho que vira dispositivo principal na sala.
import { boneco, capa, comoJogar, confete, corDe, falar, h, plural, semCapa } from "../comum/h.js?v=4ee0696329";
import { acertar, roda, Telao, zona } from "../comum/telao.js?v=4ee0696329";
import { BASE } from "../comum/gaveta.js?v=4ee0696329";
import { qr } from "../comum/qr.js?v=4ee0696329";
import { som } from "../comum/som.js?v=4ee0696329";
import { pedirCss } from "../comum/tela.js?v=4ee0696329";
import { continuar, escolhaDeTempo } from "../comum/mesa.js?v=4ee0696329";
import { atualizarElenco, elencoDeHoje } from "../comum/papeis.js?v=4ee0696329";

const { ip } = await fetch("api/endereco").then((r) => r.json()).catch(() => ({}));
const daqui = ["127.0.0.1", "localhost"].includes(location.hostname);
const origem = (daqui && ip ? `http://${ip}:${location.port}` : location.origin) + BASE;
export const fundo = (src) => h("img", { class: "fundo", src, alt: "", onerror: semCapa });

/** O CSS de cada especial, pedido enquanto a turma lê as instruções: quando a partida abre, ele já chegou. testes/arranjo.test.ts confere a lista. */
export const ESPECIAIS = ["adivinha-capa", "adivinha-desenho", "adivinha-musica", "adivinha-parar", "batata", "bingo", "bingo-faixas", "bombas", "buraco", "camera", "cartas", "cena", "cerca", "chute", "cobrinhas", "colheita", "corda", "defesa", "empurra", "espaco", "esquadrao", "evolui", "futebol", "gramado", "kart", "mimica", "monstro", "navios", "neve", "obstaculos", "patos", "piao", "poker", "ritmo", "sucata", "tanque", "teclas", "tinta", "toboga", "tripulacao", "turma", "ultimo", "vira-coisa"];
const quantos = (n) => (n < 5 ? 2.4 : 1.8);
const ficha = (p) => h("span", { class: "ficha" + (p.pronto ? " foi" : " falta"), cor: corDe(p.boneco) }, boneco(p.boneco), h("i", {}, p.nome));

export class Tv {
  /** `barra`: os botões do aparelho que é a tela principal. A página /palco não tem. */
  constructor(app, rede, porNumero, barra = null) {
    this.app = app; this.rede = rede; this.porNumero = porNumero; this.barra = barra; this.vista = this.pintor = this.sala = this.acertos = null;
    this.caber = this.caber.bind(this);
    this.vigia = new ResizeObserver(this.caber); this.vigia.observe(app);
    app.addEventListener("load", this.caber, true);
    document.fonts?.ready.then(this.caber);
  }
  /** Só o aparelho que deixa de ser a TV precisa: a página /palco é TV para sempre. */
  fechar() { this.vigia.disconnect(); this.app.removeEventListener("load", this.caber, true); this.pintor?.fechar(); this.pintor = null; this.vista = "fechada"; }
  trocar(nome, ...filhos) { this.pintor?.fechar(); this.pintor = this.acertos = null; this.vista = nome; this.app.className = "v-" + nome; this.app.replaceChildren(...filhos.filter(Boolean)); }
  /** Uma tela nova, com o fundo e as partes dela. O tamanho vem de telao.js. */
  tela(nome, src, ...partes) { const el = h("main", { class: "tp tela" }, ...partes); el.dataset.fase = nome; this.trocar(nome, fundo(src), el); return el; }
  /** Partida e fim se arrumam sozinhos (Telao). Aqui: a espera, a instrução e a página inicial. */
  caber() {
    if (this.acertos) return acertar(this.app.querySelector(".tp"), this.acertos);
    if (this.vista !== "inicio") return;
    const m = this.app.querySelector("main");
    for (let z = 1; ; z -= 0.05) { m.style.zoom = z; if (z <= 0.4 || (m.offsetHeight * z <= this.app.clientHeight && m.offsetWidth * z <= this.app.clientWidth)) return; }
  }
  pedirEspeciais() { for (const nome of ESPECIAIS) pedirCss(nome); }
  jogam() { return this.sala.pessoas.filter((p) => p.id !== this.sala.principal); }
  turma() { const { noite } = this.sala, gente = this.jogam(); return gente.length ? roda(gente, (p) => (noite[p.id] ? h("small", {}, plural(noite[p.id], "ponto", "pontos")) : null)) : h("p", { class: "vazia", "aria-hidden": "true" }, "🎈"); }
  dica() { const n = this.jogam().length; return n === 0 ? "Entre pelo celular para começar." : n < 2 ? "Chame mais gente!" : `${plural(n, "pessoa", "pessoas")} na sala. O anfitrião escolhe o jogo${this.sala.principal === this.sala.anfitriao ? "" : " no celular"}.`; }
  /** Quem já leu. Com equipes, cada uma na sua cor, com quem já entrou. */
  prontos() {
    const { times } = this.sala, gente = this.jogam(), foram = gente.filter((p) => p.pronto).length;
    const time = (nome, cor, ps, classe = "") => h("section", { class: "time " + classe, cor }, h("h2", {}, nome), h("div", {}, ps.map(ficha)));
    const soltos = times ? gente.filter((p) => !times.some((t) => t.ids.includes(p.id))) : [];
    return [!gente.length ? h("p", { class: "chamado" }, "Para começar, abra o 👑 Painel e toque em “Começar já”.") : h("p", { class: "chamado" }, h("strong", {}, `${foram} de ${gente.length}`), ` ${foram === 1 ? "pronto" : "prontos"}. ` + (times ? "Escolham a equipe no celular e toquem em “Já sei jogar!”" : "Toquem em “Já sei jogar!” no celular")),
      zona("prontos", times ? h("div", { class: "times" }, times.map((t) => time(t.nome, t.cor, gente.filter((p) => t.ids.includes(p.id)))), soltos.length > 0 && time("Sem equipe", null, soltos, "soltos")) : h("div", { class: "fichas" }, gente.map(ficha)))];
  }
  novoPintor(el, seguir = null) { return new Telao(el, { enviar: (tipo, v) => this.rede.enviar({ t: "acao", acao: { tipo, v } }), agora: () => this.rede.agora(), pessoas: () => this.sala?.pessoas ?? [], jogam: () => this.jogam(), eu: null, palco: true, barra: this.barra, seguir, nome: this.porNumero.get(this.sala.numero)?.nome ?? "" }); }

  desenhar(sala, antes) {
    this.sala = sala;
    const { app, porNumero } = this;
    if (sala.fase === "espera") {
      document.body.dataset.fundo = "";
      if (this.vista !== "espera" || !antes) {
        const endereco = daqui && !ip ? "Neste endereço, só este computador entra. Use o link da internet ou ligue com -Rede." : origem.replace(/^https?:\/\/|\/$/g, "");
        this.tela("espera", "img/festa.jpg", h("div", { class: "tp-grade tp-espera" },
          h("section", { class: "convite" }, qr(`${origem}?sala=${sala.codigo}`), h("div", { class: "convite-texto" }, h("p", {}, "Aponte a câmera ou digite"), h("p", { class: "endereco" + (endereco.length > 40 ? " longo" : "") }, endereco), h("div", { class: "letras" }, sala.codigo), this.rede.casa && h("p", { class: "endereco longo" }, "A festa está nesta tela: deixe-a aberta."))),
          h("div", { class: "marca" }, h("h1", {}, "Barros Party"), h("p", { class: "dica-espera" })), zona("gente"), this.barra && h("div", { class: "linha-barra" }, this.barra)));
      } else if (sala.pessoas.length > antes.pessoas.length) som("certo");
      app.querySelector(".z-gente .dentro").replaceChildren(this.turma()); app.querySelector(".z-gente").classList.toggle("cheia-de-gente", this.jogam().length > 14); app.querySelector(".dica-espera").textContent = this.dica();
      const n = this.jogam().length;
      this.acertos = () => [[".z-gente", 0.5, quantos(n), [2, 3, 4, 5, 6, 7, 8, 9, 10].filter((c) => c <= Math.max(2, n) && c >= n / 7)]];
      this.caber();
    } else if (sala.fase === "instrucao") {
      const j = porNumero.get(sala.numero);
      if (this.vista !== "instrucao") {
        this.tela("instrucao", capa(j.numero), h("div", { class: "tp-grade tp-instrucao" }, h("img", { class: "capa", src: capa(j.numero), alt: "", onerror: semCapa }),
          h("div", { class: "nome-do-jogo" }, h("h1", {}, j.nome), h("button", { type: "button", class: "bt ouvir", onclick: () => falar(j) }, "🔊 Ouvir")),
          zona("regras", comoJogar(j), elencoDeHoje(), h("p", { class: "tempo-mesa" })), h("footer", { class: "tp-pe" }), this.barra && h("div", { class: "linha-barra" }, this.barra)));
        this.acertos = () => [[".z-prontos", 0.62, 1.15], [".z-regras", 0.6, 1.25]];
        document.body.dataset.fundo = ""; som("dia"); this.pedirEspeciais();
      }
      atualizarElenco(app, sala.papeis);
      const t = app.querySelector(".tempo-mesa"), grade = app.querySelector(".tp-instrucao"), elenco = sala.papeis?.length > 6; t.textContent = escolhaDeTempo(sala)?.textContent ?? ""; t.hidden = !t.textContent;
      grade.classList.toggle("com-times", !!sala.times); grade.classList.toggle("com-elenco", elenco); grade.classList.toggle("sem-nome", elenco && this.jogam().length > 12);
      app.querySelector(".tp-pe").replaceChildren(...this.prontos());
      this.caber();
    } else if (sala.fase === "jogo") {
      if (this.vista !== "jogo") {
        this.pedirEspeciais(); // quem abriu a tela no meio da partida não passou pela instrução
        const el = this.tela("jogo", capa(sala.numero)), seguir = continuar((v) => this.rede.enviar({ t: "continuar", v }), () => this.pintor?.mostrar(this.sala.tela, this.sala));
        this.pintor = this.novoPintor(el, seguir);
      }
      document.body.dataset.fundo = sala.tela.fundo ?? "";
      this.pintor.mostrar(sala.tela, sala);
    } else {
      if (this.vista === "fim") return;
      document.body.dataset.fundo = "";
      const el = this.tela("fim", capa(sala.numero)), gente = this.jogam(), v = (sala.ultimo?.vencedores ?? []).map((id) => gente.find((p) => p.id === id)).filter(Boolean);
      // Se todos venceram, ou se a tela já mostra a turma toda, o quadro dos campeões não acrescenta nada.
      const campeoes = v.length && v.length < gente.length && !sala.tela.blocos.some((b) => b.t === "jogadores" && b.itens.length > 16) ? [h("div", { class: "campeoes" + (v.length > 4 ? " varios" : "") + (v.length > 9 ? " multidao" : "") }, h("h2", {}, "🏆 " + (v.length > 1 ? "Venceram" : "Venceu")), roda(v))] : [];
      this.pintor = this.novoPintor(el);
      this.pintor.mostrar(sala.tela, sala, campeoes);
      if (antes?.fase === "jogo") { confete(); som("aplauso"); }
    }
  }
}
