import { aviso, boneco, capa, comoJogar, confete, corDe, falar, h, manterAceso, plural } from "../comum/h.js";
import { BASE, gaveta } from "../comum/gaveta.js";
import { Rede } from "../comum/rede.js";
import { qr } from "../comum/qr.js";
import { som } from "../comum/som.js";
import { Pintor } from "../comum/tela.js";

const app = document.getElementById("app");
const jogos = await fetch("api/jogos").then((r) => r.json()).catch(() => []);
const porNumero = new Map(jogos.map((j) => [j.numero, j]));
const { ip } = await fetch("api/endereco").then((r) => r.json()).catch(() => ({}));
const pedida = new URLSearchParams(location.search).get("sala")?.toUpperCase();
const daqui = ["127.0.0.1", "localhost"].includes(location.hostname);
const origem = (daqui && ip ? `http://${ip}:${location.port}` : location.origin) + BASE;

let sala = null, vista = null, pintor = null;
const rede = new Rede(gaveta("bp-palco"), (m) => {
  if (m.t === "ligou") { document.body.classList.remove("sem-rede"); if (!m.voltando && !sala) pedida ? rede.enviar({ t: "palco", codigo: pedida }) : inicio(); }
  else if (m.t === "caiu") document.body.classList.add("sem-rede");
  else if (m.t === "recusa") { aviso(m.v); pintor?.recusou(); if (!sala && !vista) inicio(); }
  else if (m.t === "fora") { sala = null; inicio(); if (m.v) aviso(m.v); }
  else if (m.t === "sala") { const antes = sala; sala = m; desenhar(antes); }
});

function trocar(nome, ...filhos) { pintor?.fechar(); pintor = null; vista = nome; app.className = "v-" + nome; app.replaceChildren(...filhos.filter(Boolean)); }
/** Fora da partida (lá o Pintor cuida): encolhe tudo até caber, sem rolar. */
function caber() {
  if (vista === "jogo") return;
  const partes = [...app.children].filter((x) => !x.classList.contains("fundo"));
  for (let z = 1; ; z -= 0.05) {
    for (const x of partes) x.style.zoom = z;
    if (z <= 0.4 || document.documentElement.scrollHeight <= innerHeight + 1) return;
  }
}
addEventListener("resize", caber);
app.addEventListener("load", caber, true);
document.fonts?.ready.then(caber);
new MutationObserver(caber).observe(app, { childList: true, subtree: true });
const fundo = (src) => h("img", { class: "fundo", src, alt: "" });

function inicio() {
  const c = h("input", { class: "codigo", maxLength: 4, placeholder: "ABCD", autocomplete: "off", "aria-label": "Código da sala" });
  trocar("inicio", fundo("img/festa.jpg"), h("main", {}, h("h1", {}, "Barros Party"),
    h("button", { class: "bt forte grande", onclick: () => { manterAceso(); rede.enviar({ t: "criar", palco: true }); } }, "Começar a festa"),
    h("form", { onsubmit: (e) => { e.preventDefault(); manterAceso(); if (c.value) rede.enviar({ t: "palco", codigo: c.value }); } }, h("span", {}, "Já tem sala?"), c, h("button", { class: "bt" }, "Mostrar aqui"))));
}

const roda = () => h("div", { class: "roda" }, sala.pessoas.map((p) => h("figure", { class: p.fora ? "apagado" : "", cor: corDe(p.boneco) }, boneco(p.boneco), h("figcaption", {}, p.nome, sala.noite[p.id] ? h("small", {}, plural(sala.noite[p.id], "ponto", "pontos")) : null))));

function desenhar(antes) {
  if (sala.fase === "espera") {
    if (vista === "espera" && antes) { const r = app.querySelector(".roda"); if (sala.pessoas.length > antes.pessoas.length) som("certo"); r.replaceWith(roda()); app.querySelector(".dica-espera").textContent = dica(); return; }
    trocar("espera", fundo("img/festa.jpg"), h("section", { class: "entrada" }, qr(`${origem}?sala=${sala.codigo}`), h("p", {}, daqui && !ip ? "Neste endereço, só este computador entra. Use o link da internet ou ligue com -Rede." : origem.replace(/^https?:\/\/|\/$/g, "")), h("div", { class: "letras" }, sala.codigo), rede.casa && h("p", {}, "A festa está nesta tela: deixe-a aberta.")),
      h("main", {}, h("h1", {}, "Barros Party"), roda(), h("p", { class: "dica-espera" }, dica())));
  } else if (sala.fase === "instrucao") {
    const j = porNumero.get(sala.numero);
    if (vista !== "instrucao") {
      trocar("instrucao", fundo(capa(j.numero)), h("img", { class: "capa", src: capa(j.numero), alt: "" }), h("main", {}, h("h1", {}, j.nome), comoJogar(j), h("button", { class: "bt", onclick: () => falar(j) }, "🔊 Ouvir")), h("div", { class: "prontos" }));
      som("dia");
    }
    if (sala.times) formando(); else app.querySelector(".prontos").replaceChildren(...sala.pessoas.map((p) => boneco(p.boneco, p.pronto ? "" : "apagado")), h("span", {}, "Toquem em “Já sei jogar!” no celular"));
  } else if (sala.fase === "jogo") {
    if (vista !== "jogo") {
      const el = h("main", { class: "tela" });
      trocar("jogo", fundo(capa(sala.numero)), h("header", { class: "faixa" }, h("b", {}, porNumero.get(sala.numero).nome), h("span", {}, sala.codigo)), el);
      pintor = novoPintor(el);
    }
    document.body.dataset.fundo = sala.tela.fundo ?? "";
    pintor.mostrar(sala.tela);
  } else {
    if (vista === "fim") return;
    const u = sala.ultimo, el = h("main", { class: "tela" });
    document.body.dataset.fundo = "";
    const ordem = [...sala.pessoas].sort((a, b) => (sala.noite[b.id] ?? 0) - (sala.noite[a.id] ?? 0));
    trocar("fim", fundo(capa(sala.numero)), el, h("aside", {}, u.vencedores.length > 0 && h("div", { class: "campeoes" }, h("h2", {}, "🏆 " + (u.vencedores.length > 1 ? "Venceram" : "Venceu")), h("div", { class: "roda" }, u.vencedores.map((id) => { const p = sala.pessoas.find((x) => x.id === id); return p && h("figure", { cor: corDe(p.boneco) }, boneco(p.boneco, "", p.equipe), h("figcaption", {}, p.nome)); }))),
      h("ul", { class: "noite" }, h("h2", {}, "Placar da noite"), ordem.slice(0, 8).map((p) => h("li", {}, boneco(p.boneco), h("span", {}, p.nome), h("b", {}, String(sala.noite[p.id] ?? 0)))))));
    pintor = novoPintor(el);
    pintor.mostrar(sala.tela);
    if (antes?.fase === "jogo") { confete(); som("aplauso"); }
  }
}
/** As equipes se formando antes do jogo: cada uma na sua cor, com quem já entrou. */
function formando() {
  const caras = (ps) => ps.map((p) => h("figure", { class: p.pronto ? "" : "apagado" }, boneco(p.boneco), h("figcaption", {}, p.nome)));
  const soltos = sala.pessoas.filter((p) => !sala.times.some((t) => t.ids.includes(p.id)));
  const el = app.querySelector(".prontos");
  el.classList.add("times");
  el.replaceChildren(...sala.times.map((t) => h("section", { class: "time", cor: t.cor }, h("h2", {}, t.nome), h("div", {}, caras(sala.pessoas.filter((p) => t.ids.includes(p.id)))))),
    ...(soltos.length ? [h("section", { class: "time soltos" }, h("h2", {}, "Sem equipe"), h("div", {}, caras(soltos)))] : []), h("span", {}, "Escolham a equipe no celular e toquem em “Já sei jogar!”"));
}
const dica = () => (sala.pessoas.length === 0 ? "Aponte a câmera do celular para o QR ou digite o código." : sala.pessoas.length < 2 ? "Chame mais gente!" : `${plural(sala.pessoas.length, "pessoa", "pessoas")} na sala. O anfitrião escolhe o jogo no celular.`);
const novoPintor = (el) => new Pintor(el, { enviar: (tipo, v) => rede.enviar({ t: "acao", acao: { tipo, v } }), agora: () => rede.agora(), pessoas: () => sala?.pessoas ?? [], eu: null, palco: true });
