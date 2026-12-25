// A TV da festa: espera com QR, instrução, partida e fim. Usada pela página /palco e pelo aparelho que vira dispositivo principal na sala.
import { boneco, capa, comoJogar, confete, corDe, falar, h, plural, semCapa } from "../comum/h.js";
import { BASE } from "../comum/gaveta.js";
import { qr } from "../comum/qr.js";
import { som } from "../comum/som.js";
import { Pintor } from "../comum/tela.js";
import { continuar, escolhaDeTempo, rodape } from "../comum/mesa.js";
import { atualizarElenco, elencoDeHoje } from "../comum/papeis.js";

const { ip } = await fetch("api/endereco").then((r) => r.json()).catch(() => ({}));
const daqui = ["127.0.0.1", "localhost"].includes(location.hostname);
const origem = (daqui && ip ? `http://${ip}:${location.port}` : location.origin) + BASE;
export const fundo = (src) => h("img", { class: "fundo", src, alt: "", onerror: semCapa });

export class Tv {
  constructor(app, rede, porNumero) {
    this.app = app; this.rede = rede; this.porNumero = porNumero; this.vista = this.pintor = this.sala = null;
    this.caber = this.caber.bind(this);
    addEventListener("resize", this.caber);
    app.addEventListener("load", this.caber, true);
    document.fonts?.ready.then(this.caber);
    this.vigia = new MutationObserver(this.caber); this.vigia.observe(app, { childList: true, subtree: true });
  }
  /** Só o aparelho que deixa de ser a TV precisa: a página /palco é TV para sempre. */
  fechar() { this.vigia.disconnect(); removeEventListener("resize", this.caber); this.app.removeEventListener("load", this.caber, true); this.pintor?.fechar(); this.pintor = null; this.vista = "fechada"; }
  trocar(nome, ...filhos) { this.pintor?.fechar(); this.pintor = null; this.vista = nome; this.app.className = "v-" + nome; this.app.replaceChildren(...filhos.filter(Boolean)); }
  /** Fora da partida (lá o Pintor cuida): encolhe tudo até caber, sem rolar. */
  caber() {
    if (this.vista === "jogo" || this.vista === "fechada") return;
    const partes = [...this.app.children].filter((x) => !x.classList.contains("fundo"));
    for (let z = 1; ; z -= 0.05) {
      for (const x of partes) x.style.zoom = z;
      if (z <= 0.4 || document.documentElement.scrollHeight <= innerHeight + 1) return;
    }
  }
  jogam() { return this.sala.pessoas.filter((p) => p.id !== this.sala.principal); }
  roda() { const { noite } = this.sala; return h("div", { class: "roda" }, this.jogam().map((p) => h("figure", { class: p.fora ? "apagado" : "", cor: corDe(p.boneco) }, boneco(p.boneco), h("figcaption", {}, p.nome, noite[p.id] ? h("small", {}, plural(noite[p.id], "ponto", "pontos")) : null)))); }
  dica() { const n = this.jogam().length; return n === 0 ? "Aponte a câmera do celular para o QR ou digite o código." : n < 2 ? "Chame mais gente!" : `${plural(n, "pessoa", "pessoas")} na sala. O anfitrião escolhe o jogo${this.sala.principal === this.sala.anfitriao ? "" : " no celular"}.`; }
  /** As equipes se formando antes do jogo: cada uma na sua cor, com quem já entrou. */
  formando() {
    const { times } = this.sala, gente = this.jogam(), caras = (ps) => ps.map((p) => h("figure", { class: p.pronto ? "" : "apagado" }, boneco(p.boneco), h("figcaption", {}, p.nome)));
    const soltos = gente.filter((p) => !times.some((t) => t.ids.includes(p.id))), el = this.app.querySelector(".prontos");
    el.classList.add("times");
    el.replaceChildren(...times.map((t) => h("section", { class: "time", cor: t.cor }, h("h2", {}, t.nome), h("div", {}, caras(gente.filter((p) => t.ids.includes(p.id)))))),
      ...(soltos.length ? [h("section", { class: "time soltos" }, h("h2", {}, "Sem equipe"), h("div", {}, caras(soltos)))] : []), h("span", {}, "Escolham a equipe no celular e toquem em “Já sei jogar!”"));
  }
  novoPintor(el) { return new Pintor(el, { enviar: (tipo, v) => this.rede.enviar({ t: "acao", acao: { tipo, v } }), agora: () => this.rede.agora(), pessoas: () => this.sala?.pessoas ?? [], eu: null, palco: true }); }

  desenhar(sala, antes) {
    this.sala = sala;
    const { app, porNumero } = this;
    if (sala.fase === "espera") {
      document.body.dataset.fundo = "";
      if (this.vista === "espera" && antes) { const r = app.querySelector(".roda"); if (sala.pessoas.length > antes.pessoas.length) som("certo"); r.replaceWith(this.roda()); app.querySelector(".dica-espera").textContent = this.dica(); return; }
      this.trocar("espera", fundo("img/festa.jpg"), h("section", { class: "entrada" }, qr(`${origem}?sala=${sala.codigo}`), h("p", {}, daqui && !ip ? "Neste endereço, só este computador entra. Use o link da internet ou ligue com -Rede." : origem.replace(/^https?:\/\/|\/$/g, "")), h("div", { class: "letras" }, sala.codigo), this.rede.casa && h("p", {}, "A festa está nesta tela: deixe-a aberta.")),
        h("main", {}, h("h1", {}, "Barros Party"), this.roda(), h("p", { class: "dica-espera" }, this.dica())));
    } else if (sala.fase === "instrucao") {
      const j = porNumero.get(sala.numero);
      if (this.vista !== "instrucao") {
        this.trocar("instrucao", fundo(capa(j.numero)), h("img", { class: "capa", src: capa(j.numero), alt: "", onerror: semCapa }), h("main", {}, h("h1", {}, j.nome), h("p", { class: "tempo-mesa" }), comoJogar(j), elencoDeHoje(), h("button", { class: "bt", onclick: () => falar(j) }, "🔊 Ouvir")), h("div", { class: "prontos" }));
        som("dia");
      }
      atualizarElenco(app, sala.papeis);
      const t = app.querySelector(".tempo-mesa"); t.textContent = escolhaDeTempo(sala)?.textContent ?? ""; t.hidden = !t.textContent;
      if (sala.times) this.formando(); else app.querySelector(".prontos").replaceChildren(...this.jogam().map((p) => boneco(p.boneco, p.pronto ? "" : "apagado")), h("span", {}, "Toquem em “Já sei jogar!” no celular"));
    } else if (sala.fase === "jogo") {
      if (this.vista !== "jogo") {
        const el = h("main", { class: "tela" });
        this.seguir = continuar((v) => this.rede.enviar({ t: "continuar", v }));
        this.trocar("jogo", fundo(capa(sala.numero)), h("header", { class: "faixa" }, h("b", {}, porNumero.get(sala.numero).nome), h("span", {}, sala.codigo), this.seguir.caixa, this.seguir.botao), el, h("footer", { class: "placar-palco" }));
        this.pintor = this.novoPintor(el);
      }
      document.body.dataset.fundo = sala.tela.fundo ?? "";
      this.seguir.pintar(sala);
      const pe = app.querySelector(".placar-palco"); pe.replaceChildren(...rodape(sala)); pe.hidden = !pe.firstChild; // antes da tela: ela encolhe até caber com ele
      this.pintor.mostrar(sala.tela);
    } else {
      if (this.vista === "fim") return;
      const u = sala.ultimo, el = h("main", { class: "tela" });
      document.body.dataset.fundo = "";
      const ordem = this.jogam().sort((a, b) => (sala.noite[b.id] ?? 0) - (sala.noite[a.id] ?? 0));
      this.trocar("fim", fundo(capa(sala.numero)), el, h("aside", {}, u.vencedores.length > 0 && h("div", { class: "campeoes" }, h("h2", {}, "🏆 " + (u.vencedores.length > 1 ? "Venceram" : "Venceu")), h("div", { class: "roda" }, u.vencedores.map((id) => { const p = sala.pessoas.find((x) => x.id === id); return p && h("figure", { cor: corDe(p.boneco) }, boneco(p.boneco, "", p.equipe), h("figcaption", {}, p.nome)); }))),
        h("ul", { class: "noite" }, h("h2", {}, "Placar da noite"), ordem.slice(0, 8).map((p) => h("li", {}, boneco(p.boneco), h("span", {}, p.nome), h("b", {}, String(sala.noite[p.id] ?? 0)))))));
      this.pintor = this.novoPintor(el);
      this.pintor.mostrar(sala.tela);
      if (antes?.fase === "jogo") { confete(); som("aplauso"); }
    }
  }
}
