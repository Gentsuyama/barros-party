import { aviso, boneco, calar, capa, comoJogar, confete, corDe, falar, h, manterAceso, plural } from "../comum/h.js";
import { cabe, FILTROS, GRUPOS, idadeDe, ligados, passa } from "../comum/filtros.js";
import { BASE, gaveta, quemSimula } from "../comum/gaveta.js";
import { Rede } from "../comum/rede.js";
import { qr } from "../comum/qr.js";
import { calarSom, estaMudo, som } from "../comum/som.js";
import { Pintor } from "../comum/tela.js";
import { folhaDePapeis } from "../comum/papeis.js";

const app = document.getElementById("app");
const jogos = await fetch("api/jogos").then((r) => r.json()).catch(() => []);
const porNumero = new Map(jogos.map((j) => [j.numero, j]));
const pedida = new URLSearchParams(location.search).get("sala")?.toUpperCase().slice(0, 4) ?? "";
const eu = { nome: localStorage.getItem(gaveta("bp-nome")) ?? "", faixa: Number(localStorage.getItem(gaveta("bp-faixa"))) || 0, boneco: Number(localStorage.getItem(gaveta("bp-boneco")) ?? Math.floor(Math.random() * 16)) };

let sala = null, vista = null, pintor = null, pintorMesa = null, grupo = null, filtros = {}, filtrando = false, folha = null, tantoFaz = false;
const enviar = (t, dados = {}) => rede.enviar({ t, ...dados });

const rede = new Rede(gaveta("bp-lugar"), (m) => {
  if (m.t === "ligou") { document.body.classList.remove("sem-rede"); if (!m.voltando && !sala) inicio(); }
  else if (m.t === "caiu") document.body.classList.add("sem-rede");
  else if (m.t === "recusa") { aviso(m.v); pintor?.recusou(); }
  else if (m.t === "fora" || m.t === "outro") { sala = null; fecharFolha(); inicio(m.t === "outro" ? "Você abriu a festa em outro aparelho." : m.v ?? ""); }
  else if (m.t === "sala") { const antes = sala; sala = m; desenhar(antes); }
});

function trocar(nome, ...filhos) {
  pintor?.fechar(); pintorMesa?.fechar(); pintor = pintorMesa = null;
  vista = nome;
  app.className = "v-" + nome;
  app.replaceChildren(...filhos);
  scrollTo(0, 0);
}

// ---------- fora da sala ----------
function inicio(recado = "") {
  vestir(null);
  trocar("inicio",
    h("img", { class: "capa-inicio", src: "img/festa.jpg", alt: "" }),
    h("h1", {}, "Barros Party"),
    h("p", { class: "sub" }, "Jogos de festa para a família inteira"),
    recado && h("p", { class: "recado" }, recado),
    h("button", { class: "bt forte grande", onclick: () => ficha("entrar") }, "Entrar numa sala"),
    h("button", { class: "bt grande", onclick: () => ficha("criar") }, "Criar uma sala"),
    h("a", { class: "bt fraco", href: "palco" }, "📺 Usar esta tela como TV"),
    h("button", { class: "bt fraco", onclick: () => trocar("catalogo", cabeca("Os jogos", () => inicio()), listaDeJogos(false)) }, `Ver os ${jogos.length} jogos`));
  if (pedida && !recado) ficha("entrar");
}

function ficha(como) {
  const codigo = h("input", { class: "codigo", maxLength: 4, value: pedida, placeholder: "ABCD", autocomplete: "off", autocapitalize: "characters", spellcheck: false, "aria-label": "Código da sala", oninput: (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ""); } });
  const nome = h("input", { maxLength: 12, value: eu.nome, placeholder: "Seu nome", autocomplete: "nickname", "aria-label": "Seu nome" });
  const faixas = h("div", { class: "opcoes col3" }, [[8, "Até 11"], [12, "12 a 15"], [16, "16 ou mais"]].map(([v, r]) =>
    h("button", { type: "button", class: "opcao" + (eu.faixa === v ? " marcada" : ""), onclick: (e) => { eu.faixa = v; for (const x of faixas.children) x.classList.toggle("marcada", x === e.currentTarget); } }, r)));
  const bonecos = h("div", { class: "bonecos" }, Array.from({ length: 16 }, (_, i) =>
    h("button", { type: "button", "aria-label": "Boneco " + (i + 1), class: i === eu.boneco ? "sim" : "", cor: corDe(i), onclick: (e) => { eu.boneco = i; for (const x of bonecos.children) x.classList.toggle("sim", x === e.currentTarget); } }, boneco(i))));
  trocar("ficha", cabeca(como === "criar" ? "Nova sala" : "Entrar", () => inicio(" ")),
    h("form", { onsubmit: (e) => {
      e.preventDefault();
      eu.nome = nome.value.trim();
      if (como === "entrar" && codigo.value.length !== 4) { aviso("Digite as 4 letras da sala."); return codigo.focus(); }
      if (!eu.nome) { aviso("Escreva seu nome."); return nome.focus(); }
      if (!eu.faixa) return aviso("Escolha sua idade.");
      for (const k of ["nome", "faixa", "boneco"]) localStorage.setItem(gaveta("bp-" + k), eu[k]);
      manterAceso();
      enviar(como, { codigo: codigo.value, ...eu });
    } },
    como === "entrar" && h("label", {}, h("span", {}, "Código da sala"), codigo),
    h("label", {}, h("span", {}, "Seu nome"), nome),
    h("div", { class: "campo" }, h("span", {}, "Sua idade"), faixas),
    h("div", { class: "campo" }, h("span", {}, "Seu boneco"), bonecos),
    h("button", { class: "bt forte grande" }, como === "criar" ? "Criar a sala" : "Entrar na festa")));
}
const cabeca = (titulo, voltar) => h("header", { class: "cabeca" }, h("button", { class: "voltar", "aria-label": "Voltar", onclick: voltar }, "‹"), h("h2", {}, titulo));

// ---------- dentro da sala ----------
const mando = () => sala.eu === sala.anfitriao;
const pessoa = (id) => sala.pessoas.find((p) => p.id === id);

function desenhar(antes) {
  if (antes?.fase !== sala.fase) { calar(); fecharFolha(); }
  vestir(sala.tela?.equipe);
  if (sala.fase === "espera") espera();
  else if (sala.fase === "instrucao") instrucao();
  else if (sala.fase === "jogo") partida();
  else fim(antes);
}

/** A cor da equipe veste o celular durante o jogo: a barra do alto vira a faixa da equipe e a tela ganha um contorno. */
function vestir(equipe) {
  document.body.classList.toggle("em-equipe", !!equipe);
  if (equipe) document.body.style.setProperty("--equipe", equipe.cor);
}

function barra() {
  const j = porNumero.get(sala.numero);
  return h("header", { class: "barra" },
    boneco(pessoa(sala.eu)?.boneco), h("b", {}, pessoa(sala.eu)?.nome ?? "", h("strong", { class: "minha-equipe" }, sala.tela?.equipe?.nome ?? "")),
    h("span", { class: "codigo-mini" }, sala.codigo),
    h("button", { "aria-label": "Som", onclick: (e) => { calarSom(!estaMudo()); e.currentTarget.textContent = estaMudo() ? "🔇" : "🔊"; } }, estaMudo() ? "🔇" : "🔊"),
    sala.fase !== "espera" && h("button", { "aria-label": "Como jogar", class: "ajuda", onclick: () => abrirFolha(j.nome, h("img", { class: "capa", src: capa(j.numero), alt: "" }), comoJogar(j), ouvir(j)) }, "?"),
    h("button", { "aria-label": "Menu", onclick: menu }, "☰"));
}
/** Os papéis da partida, abertos só por toque. Com a folha aberta, ela acompanha o elenco enquanto o anfitrião monta. */
let papeisAbertos = "";
const botaoPapeis = () => h("button", { class: "bt mini botao-papeis", hidden: !sala.papeis?.length, onclick: () => { papeisAbertos = JSON.stringify(sala.papeis); abrirFolha("🎭 Papéis", folhaDePapeis(sala.papeis)); } }, "🎭 Papéis");
function papeisDaVez() {
  app.querySelector(".botao-papeis").hidden = !sala.papeis?.length;
  const lista = folha?.querySelector(".papeis"), nova = JSON.stringify(sala.papeis);
  if (lista && sala.papeis?.length && nova !== papeisAbertos) { papeisAbertos = nova; lista.replaceWith(folhaDePapeis(sala.papeis)); }
}
const ouvir = (j) => h("button", { class: "bt", onclick: () => falar(j) }, "🔊 Ouvir");

function menu() {
  const outros = sala.pessoas.filter((p) => p.id !== sala.eu);
  abrirFolha("Sala " + sala.codigo,
    mando() && sala.fase !== "espera" && h("button", { class: "bt grande", onclick: () => { enviar("parar"); fecharFolha(); } }, "Parar este jogo"),
    mando() && sala.fase !== "jogo" && sala.fase !== "instrucao" && outros.map((p) => h("div", { class: "linha-pessoa" }, boneco(p.boneco), h("b", {}, p.nome),
      h("button", { class: "bt mini", onclick: () => { enviar("passar", { v: p.id }); fecharFolha(); } }, "Tornar anfitrião"),
      h("button", { class: "bt mini perigo", onclick: () => { enviar("expulsar", { v: p.id }); fecharFolha(); } }, "Tirar"))),
    mando() && Object.keys(sala.noite).length > 0 && sala.fase === "espera" && h("button", { class: "bt", onclick: () => { enviar("zerar"); fecharFolha(); } }, "Zerar o placar da noite"),
    rede.casa && h("p", { class: "recado" }, "A sala está neste aparelho. Se você sair, a festa acaba para todos."),
    h("button", { class: "bt perigo", onclick: sair }, rede.casa ? "Fechar a sala para todos" : "Sair da sala"));
}
async function sair() {
  if (rede.casa) await rede.ws.encerrar(); else enviar("sair");
  rede.lugar = null; sala = null;
  setTimeout(() => { location.href = BASE + (quemSimula ? "?simulador=" + quemSimula : ""); }, 250); // dá tempo de o aviso chegar à sala
}

function abrirFolha(titulo, ...filhos) {
  fecharFolha();
  folha = h("dialog", { class: "folha", onclose: () => { calar(); folha?.remove(); folha = null; }, onclick: (e) => { if (e.target === folha) folha.close(); } },
    h("div", { class: "miolo" }, h("header", {}, h("h2", {}, titulo), h("button", { "aria-label": "Fechar", onclick: () => folha.close() }, "✕")), ...filhos.flat().filter(Boolean)));
  document.body.append(folha);
  folha.showModal();
}
function fecharFolha() { folha?.close(); }

const segmento = (nome, valor, opcoes) => h("div", { class: "segmento", role: "group", "aria-label": nome }, opcoes.map(([v, r]) => h("button", { class: v === valor ? "sim" : "", onclick: () => enviar(nome, { v }) }, r)));
const MODOS = [["festa", "📺 Com TV"], ["so-celulares", "📱 Só celulares"], ["a-distancia", "🌎 À distância"]];

const convite = () => `${location.origin}${BASE}?sala=${sala.codigo}`;
function espera() {
  const rolagem = scrollY, igual = vista === "espera";
  trocar("espera", barra(),
    h("div", { class: "roda" }, sala.pessoas.map((p) => h("figure", { class: p.fora ? "apagado" : "", cor: corDe(p.boneco) }, boneco(p.boneco), h("figcaption", {}, p.id === sala.anfitriao ? "👑 " : "", p.nome, sala.noite[p.id] ? h("small", {}, plural(sala.noite[p.id], "ponto", "pontos")) : null)))),
    mando()
      ? h("section", { class: "ajustes" },
        h("p", { class: "convite" }, "Convide com o código ", h("b", {}, sala.codigo), " ", navigator.share && h("button", { class: "bt mini", onclick: () => navigator.share({ title: "Barros Party", text: `Entre na festa! Sala ${sala.codigo}`, url: convite() }).catch(() => {}) }, "Compartilhar"), " ", h("button", { class: "bt mini", onclick: () => abrirFolha("Aponte a câmera aqui", qr(convite())) }, "Mostrar QR")),
        rede.casa && sala.palcos === 0 && qr(convite()),
        rede.casa && h("p", { class: "recado" }, "📱 A sala está neste aparelho. Deixe a tela acesa e não feche esta página."),
        segmento("modo", sala.modo, MODOS),
        sala.modo === "festa" && sala.palcos === 0 && h("p", { class: "recado" }, "Abra ", h("b", {}, `${location.host}${BASE}palco`), ` na TV ou no notebook e digite ${sala.codigo}.`),
        segmento("idade", sala.idade, [[8, "8+"], [12, "12+"], [16, "16+"]]),
        h("label", { class: "chave" }, h("input", { type: "checkbox", checked: sala.treino, onchange: (e) => enviar("treino", { v: e.target.checked }) }), "Treino (não vale ponto)"),
        sala.fila.length > 0 && h("div", { class: "fila" }, h("b", {}, "Sequência da noite"), h("div", {}, sala.fila.map((n, i) => h("button", { class: "ficha-jogo", "aria-label": "Tirar " + porNumero.get(n).nome, onclick: () => enviar("fila", { v: sala.fila.filter((_, k) => k !== i) }) }, porNumero.get(n).nome + " ✕"))), h("button", { class: "bt forte", onclick: () => enviar("proximo") }, "Começar a sequência")),
        listaDeJogos(true))
      : h("p", { class: "recado" }, `${pessoa(sala.anfitriao)?.nome ?? "O anfitrião"} está escolhendo o jogo.`));
  if (igual) scrollTo(0, rolagem);
}

/** Nada é trancado: idade e modo se acertam no próprio botão. Só o número de pessoas impede de verdade. */
function acerto(j) {
  const n = sala.pessoas.length, minima = idadeDe(j) || 8;
  const idade = minima > sala.idade ? minima : null;
  const modo = j.modos.includes(sala.modo) ? null : j.modos[0];
  const gente = n < j.min ? (j.min - n === 1 ? "falta 1 pessoa" : `faltam ${j.min - n} pessoas`) : !cabe(j, n) ? `até ${j.max} pessoas` : null;
  return { idade, modo, gente, semTv: modo === "festa" && sala.palcos === 0, troca: [idade && `${idade}+`, modo && MODOS.find(([m]) => m === modo)[1]].filter(Boolean).join(" · ") };
}
function acertar(j, a) {
  if (a.idade) enviar("idade", { v: a.idade });
  if (a.modo) enviar("modo", { v: a.modo });
  if (!a.gente && !a.semTv) enviar("jogo", { v: j.numero });
  fecharFolha();
  if (a.semTv) { scrollTo(0, 0); aviso("Agora abra o palco na TV ou no notebook."); }
}

/** Grupos (o assunto) e filtros (a turma e os aparelhos). As escolhas ficam guardadas enquanto a sala se redesenha. */
function listaDeJogos(joga) {
  const aqui = joga ? sala.pessoas.length : 0, caixa = h("div", { class: "jogos" }), abas = h("div", { class: "abas" }), painel = h("div", { class: "filtros", id: "filtros" }), conta = h("p", { class: "conta", role: "status" });
  const abrir = h("button", { class: "bt filtrar", "aria-controls": "filtros", onclick: () => { filtrando = !filtrando; pinta(); } });
  const limpar = () => { filtros = {}; grupo = null; pinta(); };
  const escolha = (rotulo, sim, aoTocar) => h("button", { class: sim ? "sim" : "", "aria-pressed": String(!!sim), onclick: aoTocar }, rotulo);
  const pinta = () => {
    const nao = (j) => (joga ? acerto(j).gente : null), passam = jogos.filter((j) => passa(j, filtros, aqui)), n = ligados(filtros);
    const quantos = (g) => passam.filter((j) => !g || j.grupos.includes(g)).length;
    abas.replaceChildren(...[[null, "Todos", "🎉"], ...GRUPOS].filter(([g]) => !g || g === grupo || quantos(g)).map(([g, r, em]) => escolha([`${em} ${r} `, h("small", {}, String(quantos(g)))], g === grupo, () => { grupo = g === grupo ? null : g; pinta(); })));
    abrir.textContent = `🔎 ${filtrando ? "Fechar os filtros" : "Filtrar"}${n ? ` (${n})` : ""}`;
    abrir.setAttribute("aria-expanded", String(filtrando));
    painel.hidden = !filtrando;
    painel.replaceChildren(...FILTROS.map(([k, pergunta, opcoes]) => h("div", { role: "group", "aria-label": pergunta }, h("b", {}, pergunta),
      h("div", {}, [...(k === "gente" && joga ? [["aqui", `Nós ${aqui}`]] : []), ...opcoes].map(([v, r]) => escolha(r, filtros[k] === v, () => { filtros = { ...filtros, [k]: filtros[k] === v ? null : v }; pinta(); }))))));
    const lista = passam.filter((j) => !grupo || j.grupos.includes(grupo)).sort((a, b) => !!nao(a) - !!nao(b) || a.numero - b.numero);
    conta.replaceChildren(...(n || grupo ? [lista.length ? plural(lista.length, "jogo", "jogos") : "Nenhum jogo assim.", h("button", { class: "bt mini", onclick: limpar }, "Limpar")] : []));
    conta.hidden = !n && !grupo;
    caixa.replaceChildren(...lista.map((j) =>
      h("button", { class: "jogo" + (nao(j) ? " nao" : ""), onclick: () => detalhe(j, joga) }, h("img", { src: capa(j.numero), alt: "", loading: "lazy" }),
        h("b", {}, j.nome), h("small", {}, nao(j) ? "👥 " + nao(j) : (joga && acerto(j).troca) || `${j.min} a ${j.max} · ${j.minutos} min`), joga && sala.jogados.includes(j.numero) && h("i", {}, "✓"))));
  };
  pinta();
  return h("div", {}, abas, abrir, painel, conta, caixa);
}
function detalhe(j, joga) {
  const a = joga && acerto(j);
  abrirFolha(j.nome, h("img", { class: "capa", src: capa(j.numero), alt: "" }),
    h("p", { class: "dados" }, `${j.min} a ${j.max} pessoas · ${j.idades.join(", ")} · ${j.minutos} min`), comoJogar(j),
    h("div", { class: "linha" }, ouvir(j), a && !a.modo && h("button", { class: "bt", onclick: () => { if (a.idade) enviar("idade", { v: a.idade }); enviar("fila", { v: [...sala.fila, j.numero] }); fecharFolha(); aviso("Entrou na sequência."); } }, "+ Sequência")),
    a?.gente && h("p", { class: "recado" }, "👥 Para jogar: " + a.gente + "."),
    a?.troca && !a.gente && h("button", { class: "bt forte grande", onclick: () => acertar(j, a) }, a.semTv ? `Mudar para ${a.troca}` : `Mudar para ${a.troca} e jogar`),
    joga && !a.gente && !a.troca && h("button", { class: "bt forte grande", onclick: () => { enviar("jogo", { v: j.numero }); fecharFolha(); } }, "Jogar agora"));
}

function instrucao() {
  const j = porNumero.get(sala.numero), pronto = pessoa(sala.eu)?.pronto;
  if (vista === "instrucao") {
    app.querySelector(".sei").disabled = pronto;
    app.querySelector(".sei").textContent = pronto ? "Esperando os outros..." : "Já sei jogar!";
    app.querySelector(".quantos").textContent = quantosProntos();
    app.querySelector(".escolha-time")?.pintar();
    return;
  }
  trocar("instrucao", barra(), h("img", { class: "capa", src: capa(j.numero), alt: "" }), h("h1", {}, j.nome), comoJogar(j), h("p", { class: "quantos" }, quantosProntos()),
    h("div", { class: "pe" }, sala.times && escolhaDeTime(), h("div", { class: "linha" }, ouvir(j), mando() && h("button", { class: "bt", onclick: () => enviar("comecar") }, "Começar já")),
      h("button", { class: "bt forte grande sei", disabled: pronto, onclick: () => { som("certo"); enviar("sei"); } }, pronto ? "Esperando os outros..." : "Já sei jogar!")));
}
/** Botão que abre a lista de equipes, cada linha na cor da equipe. As linhas são feitas uma vez só e repintadas: a lista aberta não pisca nem fecha. */
function escolhaDeTime() {
  const minha = () => sala.times.findIndex((t) => t.ids.includes(sala.eu));
  let antes = minha();
  tantoFaz = false;
  const abre = (v) => { lista.hidden = !v; botao.setAttribute("aria-expanded", String(v)); if (v) lista.scrollIntoView({ block: "nearest" }); };
  const escolher = (v) => { tantoFaz = v === null; som("certo"); enviar("time", { v }); abre(false); botao.focus({ preventScroll: true }); pintar(); };
  const nome = h("span"), botao = h("button", { type: "button", class: "bt grande botao-time", "aria-expanded": "false", "aria-controls": "lista-times", onclick: () => abre(lista.hidden) }, nome, h("i", { "aria-hidden": "true" }, "▾"));
  const linhas = sala.times.map((t, i) => { const nota = h("small"), gente = h("span", { class: "gente" }); return { nota, gente, el: h("button", { type: "button", class: "linha-time", cor: t.cor, onclick: () => escolher(i) }, h("b", {}, t.nome), nota, gente) }; });
  const tanto = h("button", { type: "button", class: "linha-time tanto", onclick: () => escolher(null) }, h("b", {}, "Tanto faz"), h("small", {}, "o jogo escolhe"));
  const lista = h("div", { id: "lista-times", role: "group", "aria-label": "Equipes", hidden: true, onkeydown: (e) => { if (e.key === "Escape") { abre(false); botao.focus(); } } }, linhas.map((l) => l.el), tanto);
  function pintar() {
    const eu = minha(), t = sala.times[eu];
    if (antes >= 0 && eu < 0 && !tantoFaz) aviso("Saiu gente da sala. Escolha sua equipe de novo.");
    antes = eu;
    nome.textContent = t ? "Você é do " + t.nome : tantoFaz ? "Tanto faz: o jogo escolhe" : "Escolha sua equipe";
    botao.classList.toggle("escolhido", !!t);
    if (t) botao.style.setProperty("--cor", t.cor);
    sala.times.forEach((x, i) => {
      const { el, nota, gente } = linhas[i], fechada = x.cheio && i !== eu;
      el.disabled = fechada; el.setAttribute("aria-pressed", String(i === eu));
      nota.textContent = i === eu ? "✓ sua equipe" : fechada ? "🔒 cheia" : "";
      const quem = x.ids.join();
      if (gente.dataset.quem !== quem) { gente.dataset.quem = quem; gente.replaceChildren(...x.ids.map((id) => boneco(pessoa(id)?.boneco))); gente.setAttribute("aria-label", x.ids.map((id) => pessoa(id)?.nome).join(", ")); }
    });
    tanto.setAttribute("aria-pressed", String(tantoFaz && !t));
  }
  pintar();
  return Object.assign(h("div", { class: "escolha-time" }, botao, lista), { pintar });
}
const quantosProntos = () => `${sala.pessoas.filter((p) => p.pronto).length} de ${sala.pessoas.length} prontos`;

function novoPintor(el, palco) {
  return new Pintor(el, { enviar: (tipo, v) => enviar("acao", { acao: { tipo, v } }), agora: () => rede.agora(), pessoas: () => sala?.pessoas ?? [], eu: sala.eu, palco });
}
function partida() {
  if (vista !== "partida" || vista.numero !== undefined) {
    const el = h("main", { class: "tela" }), mesa = h("section", { class: "mesa" });
    trocar("partida", barra(), botaoPapeis(), mesa, el);
    pintor = novoPintor(el, false);
    pintorMesa = novoPintor(mesa, false);
  }
  document.body.dataset.fundo = sala.tela.fundo ?? sala.mesa?.fundo ?? "";
  app.querySelector(".minha-equipe").textContent = sala.tela.equipe?.nome ?? "";
  papeisDaVez();
  pintor.mostrar(sala.tela);
  pintorMesa.el.hidden = !sala.mesa;
  // Na mesma tela, título e relógio só uma vez.
  if (sala.mesa) pintorMesa.mostrar({ ...sala.mesa, titulo: sala.mesa.titulo === sala.tela.titulo ? undefined : sala.mesa.titulo, prazo: sala.tela.prazo ? undefined : sala.mesa.prazo });
}

function fim(antes) {
  if (vista === "fim" && antes?.fase === "fim") { if (antes.anfitriao === sala.anfitriao && antes.fila.length === sala.fila.length) return; }
  const u = sala.ultimo, j = porNumero.get(sala.numero), venci = u.vencedores.includes(sala.eu);
  document.body.dataset.fundo = "";
  const ordem = [...sala.pessoas].sort((a, b) => (sala.noite[b.id] ?? 0) - (sala.noite[a.id] ?? 0));
  const final = h("div", { class: "final" });
  trocar("fim", barra(), botaoPapeis(), h("h1", {}, venci ? "Você venceu! 🏆" : "Fim de jogo"), final,
    h("ul", { class: "noite" }, h("h2", {}, "Placar da noite"), ordem.map((p) => h("li", {}, boneco(p.boneco), h("span", {}, p.nome), u.ganhos[p.id] && h("small", {}, "+" + u.ganhos[p.id]), h("b", {}, String(sala.noite[p.id] ?? 0))))),
    mando() ? h("div", { class: "pe" }, sala.fila.length > 0 && h("button", { class: "bt forte grande", onclick: () => enviar("proximo") }, "Próximo: " + porNumero.get(sala.fila[0]).nome),
      h("div", { class: "linha" }, h("button", { class: "bt", onclick: () => enviar("jogo", { v: j.numero }) }, "Jogar de novo"), h("button", { class: "bt" + (sala.fila.length ? "" : " forte"), onclick: () => enviar("parar") }, "Escolher outro")))
      : h("p", { class: "recado" }, "O anfitrião escolhe o próximo."));
  pintor = novoPintor(final, false);
  pintor.mostrar(sala.mesa ? { blocos: sala.mesa.blocos } : { ...sala.tela, titulo: undefined });
  if (venci && antes?.fase === "jogo") { confete(); som("aplauso"); }
}
