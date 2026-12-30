import { aviso, boneco, calar, capa, comoJogar, confete, corDe, falar, h, manterAceso, plural, semCapa } from "../comum/h.js?v=02de06fb7f";
import { cabe, diverso, FILTROS, GRUPOS, ligados, passa } from "../comum/filtros.js?v=02de06fb7f";
import { BASE, gaveta, quemSimula } from "../comum/gaveta.js?v=02de06fb7f";
import { aoMudarCheia, emCheia, entrarCheia, iphone, podeCheia, sairCheia, temCheia } from "../comum/cheia.js?v=02de06fb7f";
import { Rede } from "../comum/rede.js?v=02de06fb7f";
import { qr } from "../comum/qr.js?v=02de06fb7f";
import { calarSom, estaMudo, som, somPreso } from "../comum/som.js?v=02de06fb7f";
import { Pintor } from "../comum/tela.js?v=02de06fb7f";
import { continuar, escolhaDeTempo, listaDoPlacar, tira } from "../comum/mesa.js?v=02de06fb7f";
import { Tv } from "../comum/tv.js?v=02de06fb7f";
import { atualizarElenco, elencoDeHoje, folhaDePapeis } from "../comum/papeis.js?v=02de06fb7f";

const app = document.getElementById("app");
const jogos = await fetch("api/jogos").then((r) => r.json()).catch(() => []);
const porNumero = new Map(jogos.map((j) => [j.numero, j]));
const pedida = new URLSearchParams(location.search).get("sala")?.toUpperCase().slice(0, 4) ?? "";
const eu = { nome: localStorage.getItem(gaveta("bp-nome")) ?? "", boneco: Number(localStorage.getItem(gaveta("bp-boneco")) ?? Math.floor(Math.random() * 16)) };

let tv = null, painel = null, seletor = null;
let sala = null, vista = null, pintor = null, pintorMesa = null, grupo = null, filtros = {}, filtrando = false, folha = null, tantoFaz = false, abrirAjustes = null, seguir = null, seguirPainel = null;
const enviar = (t, dados = {}) => rede.enviar({ t, ...dados });

const rede = new Rede(gaveta("bp-lugar"), (m) => {
  if (m.t === "ligou") { document.body.classList.remove("sem-rede"); if (!m.voltando && !sala) inicio(); }
  else if (m.t === "caiu") document.body.classList.add("sem-rede");
  else if (m.t === "recusa") { aviso(m.v); for (const p of [pintor, tv?.pintor, painel?.pintor]) p?.recusou(); }
  else if (m.t === "fora" || m.t === "outro") { sala = null; fecharFolha(); desligarTv(); inicio(m.t === "outro" ? "Você abriu a festa em outro aparelho." : m.v ?? ""); }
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
    h("button", { class: "bt fraco", onclick: () => trocar("catalogo", cabeca("Os jogos", () => inicio()), listaDeJogos(false)) }, `Ver os ${jogos.filter((j) => !diverso(j)).length} jogos`));
  if (pedida && !recado) ficha("entrar");
}

function ficha(como) {
  const codigo = h("input", { class: "codigo", maxLength: 4, value: pedida, placeholder: "ABCD", autocomplete: "off", autocapitalize: "characters", spellcheck: false, "aria-label": "Código da sala", oninput: (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ""); } });
  const nome = h("input", { maxLength: 12, value: eu.nome, placeholder: "Seu nome", autocomplete: "nickname", "aria-label": "Seu nome" });
  const bonecos = h("div", { class: "bonecos" }, Array.from({ length: 16 }, (_, i) =>
    h("button", { type: "button", "aria-label": "Boneco " + (i + 1), class: i === eu.boneco ? "sim" : "", cor: corDe(i), onclick: (e) => { eu.boneco = i; for (const x of bonecos.children) x.classList.toggle("sim", x === e.currentTarget); } }, boneco(i))));
  trocar("ficha", cabeca(como === "criar" ? "Nova sala" : "Entrar", () => inicio(" ")),
    h("form", { onsubmit: (e) => {
      e.preventDefault();
      eu.nome = nome.value.trim();
      if (como === "entrar" && codigo.value.length !== 4) { aviso("Digite as 4 letras da sala."); return codigo.focus(); }
      if (!eu.nome) { aviso("Escreva seu nome."); return nome.focus(); }
      for (const k of ["nome", "boneco"]) localStorage.setItem(gaveta("bp-" + k), eu[k]);
      manterAceso();
      enviar(como, { codigo: codigo.value, ...eu });
    } },
    como === "entrar" && h("label", {}, h("span", {}, "Código da sala"), codigo),
    h("label", {}, h("span", {}, "Seu nome"), nome),
    h("div", { class: "campo" }, h("span", {}, "Seu boneco"), bonecos),
    h("button", { class: "bt forte grande" }, como === "criar" ? "Criar a sala" : "Entrar na festa")));
}
const cabeca = (titulo, voltar) => h("header", { class: "cabeca" }, h("button", { class: "voltar", "aria-label": "Voltar", onclick: voltar }, "‹"), h("h2", {}, titulo));

// ---------- dentro da sala ----------
const mando = () => sala.eu === sala.anfitriao;
const pessoa = (id) => sala.pessoas.find((p) => p.id === id);
const jogam = () => sala.pessoas.filter((p) => p.id !== sala.principal); // a pessoa da tela principal não joga

function desenhar(antes) {
  if (antes?.fase !== sala.fase) { calar(); fecharFolha(); }
  vestir(sala.tela?.equipe);
  if (sala.principal === sala.eu) return ligarTv(antes);
  desligarTv();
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
    sala.fase !== "espera" && botaoPapeis(),
    h("button", { "aria-label": "Som", onclick: (e) => { calarSom(!estaMudo()); e.currentTarget.textContent = estaMudo() ? "🔇" : "🔊"; } }, estaMudo() ? "🔇" : "🔊"),
    sala.fase !== "espera" && h("button", { "aria-label": "Como jogar", class: "ajuda", onclick: () => abrirFolha(j.nome, h("img", { class: "capa", src: capa(j.numero), alt: "", onerror: semCapa }), comoJogar(j), ouvir(j)) }, "?"),
    temCheia() && h("button", { class: "bt-cheia", "aria-label": "Tela cheia", onclick: trocarCheia }, "⛶"),
    h("button", { "aria-label": "Menu", onclick: menu }, "☰"));
}
/** Entra e sai da tela cheia. No iPhone, que não deixa o site pedir, ensina o caminho. */
function trocarCheia() {
  if (podeCheia()) { emCheia() ? sairCheia() : entrarCheia(); return fecharFolha(); }
  abrirFolha("⛶ Tela cheia no iPhone", h("p", {}, "O iPhone só abre em tela cheia pela Tela de Início:"), h("ol", { class: "passos-cheia" }, h("li", {}, "Toque em Compartilhar (o quadrado com a seta para cima)."), h("li", {}, "Escolha “Adicionar à Tela de Início”."), h("li", {}, "Abra o Barros Party pelo ícone novo e entre com as letras ", h("b", {}, sala?.codigo ?? "da sala"), ".")));
}
const pintarCheia = () => document.documentElement.classList.toggle("em-cheia", emCheia());
aoMudarCheia(pintarCheia);
/** Os papéis da partida, abertos só por toque. Com a folha aberta, ela acompanha o elenco enquanto o anfitrião monta. */
let papeisAbertos = "";
const botaoPapeis = () => h("button", { class: "botao-papeis", hidden: !sala.papeis?.length, onclick: () => { papeisAbertos = JSON.stringify(sala.papeis); abrirFolha("🎭 Papéis", folhaDePapeis(sala.papeis)); } }, "🎭", h("small", {}, "Papéis"));
function papeisDaVez() {
  app.querySelector(".botao-papeis").hidden = !sala.papeis?.length;
  const lista = folha?.querySelector(".papeis"), nova = JSON.stringify(sala.papeis);
  if (lista && sala.papeis?.length && nova !== papeisAbertos) { papeisAbertos = nova; lista.replaceWith(folhaDePapeis(sala.papeis)); }
}
const ouvir = (j) => h("button", { class: "bt", onclick: () => falar(j) }, "🔊 Ouvir");

function menu() {
  const outros = sala.pessoas.filter((p) => p.id !== sala.eu);
  const barrados = rede.casa ? rede.ws.barrados() : [];
  abrirFolha("Sala " + sala.codigo,
    temCheia() && h("button", { class: "bt", onclick: trocarCheia }, emCheia() ? "✕ Sair da tela cheia" : "⛶ Tela cheia"),
    barrados.length > 0 && h("section", { class: "barrados" }, h("h3", {}, "📵 Tentaram entrar e não conseguiram"), h("ul", {}, barrados.map((b) => h("li", {}, h("b", {}, b.nome), ` às ${b.hora}`))), h("p", {}, "Peça para desligarem os dados móveis e a VPN e entrarem no mesmo Wi-Fi deste aparelho. Wi-Fi de visitante costuma bloquear.")),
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
  const esta = folha = h("dialog", { class: "folha", onclose: () => { calar(); esta.remove(); if (folha === esta) folha = null; }, onclick: (e) => { if (e.target === esta) esta.close(); } }, // fechar avisa depois: pode já haver outra aberta
    h("div", { class: "miolo" }, h("header", {}, h("h2", {}, titulo), h("button", { "aria-label": "Fechar", onclick: () => esta.close() }, "✕")), ...filhos.flat().filter(Boolean)));
  document.body.append(folha);
  folha.showModal();
}
function fecharFolha() { folha?.close(); }

const segmento = (nome, valor, opcoes) => h("div", { class: "segmento", role: "group", "aria-label": nome }, opcoes.map(([v, r]) => h("button", { class: v === valor ? "sim" : "", onclick: () => enviar(nome, { v }) }, r)));
const MODOS = [["festa", "📺 Com TV"], ["so-celulares", "📱 Só celulares"], ["a-distancia", "🌎 À distância"]];

const convite = () => `${location.origin}${BASE}?sala=${sala.codigo}`;
function espera() {
  const rolagem = scrollY, igual = vista === "espera";
  semPerder(() => trocar("espera", barra(),
    h("div", { class: "roda" }, sala.pessoas.map((p) => h("figure", { class: p.fora ? "apagado" : "", cor: corDe(p.boneco) }, boneco(p.boneco), h("figcaption", {}, p.id === sala.anfitriao ? "👑 " : "", p.id === sala.principal ? "📺 " : "", p.nome, sala.noite[p.id] ? h("small", {}, plural(sala.noite[p.id], "ponto", "pontos")) : null)))),
    mando() ? ajustes() : h("section", { class: "aguarde" }, h("p", { class: "recado" }, `${pessoa(sala.anfitriao)?.nome ?? "O anfitrião"} está escolhendo o jogo.`), botaoDaTela())));
  if (igual) scrollTo(0, rolagem);
}
/** O que só o anfitrião vê na sala. Quando ele mesmo é a tela principal, isto abre por cima dela. */
function ajustes() {
  return h("section", { class: "ajustes" },
    h("p", { class: "convite" }, "Convide com o código ", h("b", {}, sala.codigo), " ", navigator.share && h("button", { class: "bt mini", onclick: () => navigator.share({ title: "Barros Party", text: `Entre na festa! Sala ${sala.codigo}`, url: convite() }).catch(() => {}) }, "Compartilhar"), " ", h("button", { class: "bt mini", onclick: () => abrirFolha("Aponte a câmera aqui", qr(convite())) }, "Mostrar QR")),
    seletorDaTela(),
    rede.casa && sala.palcos === 0 && qr(convite()),
    rede.casa && h("p", { class: "recado" }, "📱 A sala está neste aparelho. Deixe a tela acesa e não feche esta página."),
    segmento("modo", sala.modo, MODOS),
    sala.modo === "festa" && sala.palcos === 0 && h("p", { class: "recado" }, "Falta a tela principal. Escolha um aparelho acima, ou abra ", h("b", {}, `${location.host}${BASE}palco`), ` na TV ou no notebook e digite ${sala.codigo}.`),
    h("label", { class: "chave" }, h("input", { type: "checkbox", checked: sala.treino, onchange: (e) => enviar("treino", { v: e.target.checked }) }), "Treino (não vale ponto)"),
    sala.fila.length > 0 && h("div", { class: "fila" }, h("b", {}, "Sequência da noite"), h("div", {}, sala.fila.map((n, i) => h("button", { class: "ficha-jogo", "aria-label": "Tirar " + porNumero.get(n).nome, onclick: () => enviar("fila", { v: sala.fila.filter((_, k) => k !== i) }) }, porNumero.get(n).nome + " ✕"))), h("button", { class: "bt forte", onclick: () => enviar("proximo") }, "Começar a sequência")),
    listaDeJogos(true));
}

/** Nada é trancado: o modo se acerta no próprio botão. Só o número de pessoas impede de verdade. */
function acerto(j) {
  const n = jogam().length;
  const modo = j.modos.includes(sala.modo) ? null : j.modos[0];
  const gente = n < j.min && !j.telaLivre ? (j.min - n === 1 ? "falta 1 pessoa" : `faltam ${j.min - n} pessoas`) : !cabe(j, n) ? `até ${j.max} pessoas` : null;
  return { modo, gente, semTv: modo === "festa" && sala.palcos === 0, troca: modo && MODOS.find(([m]) => m === modo)[1] };
}
function acertar(j, a) {
  if (a.modo) enviar("modo", { v: a.modo });
  if (!a.gente && !a.semTv) enviar("jogo", { v: j.numero });
  fecharFolha();
  if (a.semTv) { scrollTo(0, 0); aviso("Agora escolha a tela principal."); }
}

/** Grupos (o assunto) e filtros (a turma e os aparelhos). As escolhas ficam guardadas enquanto a sala se redesenha. */
function listaDeJogos(joga) {
  const aqui = joga ? jogam().length : 0, caixa = h("div", { class: "jogos" }), abas = h("div", { class: "abas" }), painel = h("div", { class: "filtros", id: "filtros" }), conta = h("p", { class: "conta", role: "status" });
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
  return h("div", {}, entradaDiversos(joga), abas, abrir, painel, conta, caixa);
}
/** Para brincar ao vivo. Na sala, um toque já abre a ferramenta: as regras ficam no "?". O Bingo é jogo comum: abre a ficha, com a engrenagem e quantas pessoas faltam. */
function entradaDiversos(joga) {
  const tres = jogos.filter(diverso);
  if (!tres.length) return null;
  return h("button", { class: "diversos", onclick: () => abrirFolha("👨‍👩‍👧 Diversos/Família", h("p", {}, "O app monta, e vocês brincam ao vivo."),
    tres.map((j) => h("button", { class: "ferramenta", onclick: () => { if (joga && j.ajustes) detalhe(j, joga); else if (joga) { enviar("jogo", { v: j.numero }); fecharFolha(); } else abrirFolha(j.nome, h("img", { class: "capa", src: capa(j.numero), alt: "", onerror: semCapa }), comoJogar(j), ouvir(j)); } },
      h("img", { src: capa(j.numero), alt: "", onerror: semCapa }), h("span", {}, h("b", {}, j.nome), h("small", {}, j.objetivo))))) },
    h("span", { class: "emoji" }, "👨‍👩‍👧"), h("span", {}, h("b", {}, "Diversos/Família"), h("small", {}, "Bingo, palavras, desenhos e músicas, para brincar ao vivo")));
}
function detalhe(j, joga) {
  const a = joga && acerto(j);
  abrirFolha(j.nome, h("img", { class: "capa", src: capa(j.numero), alt: "" }),
    h("p", { class: "dados" }, `${j.min} a ${j.max} pessoas · ${j.minutos} min`), comoJogar(j),
    h("div", { class: "linha" }, ouvir(j), a && !a.modo && h("button", { class: "bt", onclick: () => { enviar("fila", { v: [...sala.fila, j.numero] }); fecharFolha(); aviso("Entrou na sequência."); } }, "+ Sequência")),
    a?.gente && h("p", { class: "recado" }, "👥 Para jogar: " + a.gente + "."),
    a?.troca && !a.gente && h("button", { class: "bt forte grande", onclick: () => acertar(j, a) }, a.semTv ? `Mudar para ${a.troca}` : `Mudar para ${a.troca} e jogar`),
    joga && !a.gente && !a.troca && h("div", { class: "iniciar" },
      j.ajustes && h("button", { class: "bt engrenagem", "aria-label": "Ajustar o jogo antes de começar", onclick: () => { abrirAjustes = j.numero; enviar("jogo", { v: j.numero }); fecharFolha(); } }, h("span", { "aria-hidden": "true" }, "⚙️"), "Ajustar"),
      h("button", { class: "bt forte grande", onclick: () => { abrirAjustes = null; enviar("jogo", { v: j.numero }); fecharFolha(); } }, "Jogar agora")));
}

function instrucao() {
  const j = porNumero.get(sala.numero), pronto = pessoa(sala.eu)?.pronto;
  if (vista === "instrucao") {
    app.querySelector(".sei").disabled = pronto;
    app.querySelector(".sei").textContent = rotuloSei(pronto);
    app.querySelector(".quantos").textContent = quantosProntos();
    // O jogo pode mudar o número de times nas opções (ou ficar sem times): aí o botão nasce de novo.
    const et = app.querySelector(".escolha-time"), nt = sala.times?.length ?? 0;
    if ((et?.quantos ?? 0) === nt) et?.pintar(); else { et?.remove(); if (nt) app.querySelector(".pe").prepend(escolhaDeTime()); }
    trocarTempo(app);
    elencoNaInstrucao();
    if (sala.telaLivre && mando()) seletorDaTela();
    return;
  }
  trocar("instrucao", barra(), h("img", { class: "capa", src: capa(j.numero), alt: "" }), h("h1", {}, j.nome), elencoDeHoje(), tempoDoJogo() ?? "", sala.telaLivre && (mando() ? seletorDaTela() : botaoDaTela()), botaoDeAjustes(), folhaDeAjustes(j), comoJogar(j), h("p", { class: "quantos" }, quantosProntos()),
    h("div", { class: "pe" }, sala.times && escolhaDeTime(), h("div", { class: "linha" }, ouvir(j), mando() && h("button", { class: "bt", onclick: () => enviar("comecar") }, "Começar já")),
      h("button", { class: "bt forte grande sei", disabled: pronto, onclick: () => { som("certo"); enviar("sei"); } }, rotuloSei(pronto))));
  elencoNaInstrucao();
  if (abrirAjustes === sala.numero && sala.preparo) app.querySelector(".do-jogo").showModal();
  abrirAjustes = null;
}
/** A engrenagem do jogo: modos e opções moram numa folha própria. No botão fica escrito o que está valendo. */
const botaoDeAjustes = () => h("button", { type: "button", class: "bt engrenagem larga", hidden: true, "aria-haspopup": "dialog", onclick: () => app.querySelector(".do-jogo").showModal() }, h("span", { "aria-hidden": "true" }, "⚙️"), h("span", {}, h("b", {}, "Ajustar o jogo"), h("small")));
const folhaDeAjustes = (j) => h("dialog", { class: "folha do-jogo", "aria-label": "Ajustes do jogo", onclick: (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); } },
  h("div", { class: "miolo" }, h("header", {}, h("h2", {}, "⚙️ " + j.nome), h("button", { type: "button", "aria-label": "Fechar os ajustes", onclick: (e) => e.currentTarget.closest("dialog").close() }, "✕")),
    h("main", { class: "mexer" }), h("button", { type: "button", class: "bt forte grande", onclick: (e) => e.currentTarget.closest("dialog").close() }, "Salvar e voltar")));
/** O que está valendo agora, em poucas palavras: os rótulos dos botões e a opção marcada de cada lista. */
const oQueVale = (t) => (t.blocos ?? []).flatMap((b) => (b.t === "botao" && !b.off ? [b.rotulo] : b.t === "escolha" ? (b.opcoes ?? []).filter((o) => [b.marcada].flat().includes(o.v)).map((o) => [o.emoji, o.rotulo].filter(Boolean).join(" ")) : [])).join(" · ");
const rotuloSei = (pronto) => (pronto ? "Esperando os outros..." : sala.preparo && sala.papeis?.length ? "Jogar com este elenco" : "Já sei jogar!");
/** O elenco já vem sorteado. Todos veem; o anfitrião pode sortear outro ou trocar alguém, sem precisar. */
function elencoNaInstrucao() {
  atualizarElenco(app, sala.papeis);
  papeisDaVez();
  const el = app.querySelector(".mexer"), botao = app.querySelector(".engrenagem");
  botao.hidden = !sala.preparo;
  if (!sala.preparo) { app.querySelector(".do-jogo").close(); pintor?.fechar(); pintor = null; return; }
  botao.querySelector("small").textContent = sala.papeis?.length ? "Trocar os personagens ou sortear outros" : oQueVale(sala.preparo) || "Modos e opções";
  pintor ??= novoPintor(el, false, "preparo");
  pintor.mostrar(sala.preparo);
}
function trocarTempo(onde) {
  const t = tempoDoJogo(), velho = onde.querySelector(".tempo-mesa");
  if (t && velho && velho.outerHTML !== t.outerHTML) velho.replaceWith(t);
}
const novoContinuar = () => continuar((passo) => enviar("continuar", { v: passo }));
const tempoDoJogo = () => escolhaDeTempo(sala, mando() && ((v) => enviar("semTempo", { v })));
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
  return Object.assign(h("div", { class: "escolha-time" }, botao, lista), { pintar, quantos: sala.times.length });
}
const quantosProntos = () => `${jogam().filter((p) => p.pronto).length} de ${jogam().length} prontos`;

function novoPintor(el, palco, t = "acao") {
  return new Pintor(el, { enviar: (tipo, v) => enviar(t, { acao: { tipo, v } }), agora: () => rede.agora(), pessoas: () => sala?.pessoas ?? [], eu: sala.eu, palco });
}
const verPlacar = () => abrirFolha("Placar", listaDoPlacar(sala));
/** Embaixo de cada ferramenta: a tela principal e, para o anfitrião, a saída para outro jogo. */
function peDeFerramenta() {
  const pe = app.querySelector(".pe-ferramenta"), livre = sala.ferramenta || sala.telaLivre, chave = `${sala.ferramenta} ${sala.telaLivre} ${!sala.palcos} ${mando()}`;
  if (livre && mando()) seletorDaTela();
  if (pe.dataset.chave === chave) return;
  pe.dataset.chave = chave;
  pe.hidden = !livre;
  if (sala.telaLivre) app.querySelector(sala.palcos ? ".tela" : ".linha-mesa")[sala.palcos ? "after" : "before"](pe); // sem TV, a escolha fica no alto, onde se vê
  pe.classList.toggle("no-alto", !!sala.telaLivre && !sala.palcos);
  pe.replaceChildren(...(!livre ? [] : sala.telaLivre ? [mando() ? seletorDaTela() : botaoDaTela()] : mando() ? [seletorDaTela(), h("button", { class: "bt fraco", onclick: () => enviar("parar") }, "Escolher outro jogo")] : [botaoDaTela()]));
}
function partida() {
  if (vista !== "partida" || vista.numero !== undefined) {
    const el = h("main", { class: "tela" }), mesa = h("section", { class: "mesa" });
    seguir = novoContinuar();
    trocar("partida", barra(), h("div", { class: "linha-mesa" }, h("div", { class: "lugar-tira" }), seguir.botao, seguir.caixa), mesa, el, h("footer", { class: "pe-ferramenta", hidden: true }));
    pintor = novoPintor(el, false);
    pintorMesa = novoPintor(mesa, false);
  }
  document.body.dataset.fundo = sala.tela.fundo ?? sala.mesa?.fundo ?? "";
  app.querySelector(".minha-equipe").textContent = sala.tela.equipe?.nome ?? "";
  seguir.pintar(sala); seguir.botao.hidden = !mando();
  const t = tira(sala, verPlacar), lugar = app.querySelector(".lugar-tira");
  lugar.hidden = !t;
  if (t && lugar.firstChild?.outerHTML !== t.outerHTML) lugar.replaceChildren(t);
  if (folha?.open) folha.querySelector(".placar-todo")?.replaceWith(listaDoPlacar(sala));
  papeisDaVez();
  pintor.mostrar(sala.tela);
  peDeFerramenta();
  pintorMesa.el.hidden = !sala.mesa;
  // Na mesma tela, título e relógio só uma vez.
  if (sala.mesa) pintorMesa.mostrar({ ...sala.mesa, titulo: sala.mesa.titulo === sala.tela.titulo ? undefined : sala.mesa.titulo, prazo: sala.tela.prazo ? undefined : sala.mesa.prazo });
}

const depoisDoJogo = () => h("div", { class: "pe" }, sala.fila.length > 0 && h("button", { class: "bt forte grande", onclick: () => enviar("proximo") }, "Próximo: " + porNumero.get(sala.fila[0]).nome),
  h("div", { class: "linha" }, h("button", { class: "bt", onclick: () => enviar("jogo", { v: sala.numero }) }, "Jogar de novo"), h("button", { class: "bt" + (sala.fila.length ? "" : " forte"), onclick: () => enviar("parar") }, "Escolher outro")));
function fim(antes) {
  if (vista === "fim" && antes?.fase === "fim") { if (antes.anfitriao === sala.anfitriao && antes.fila.length === sala.fila.length) return; }
  const u = sala.ultimo, venci = u.vencedores.includes(sala.eu);
  document.body.dataset.fundo = "";
  const ordem = jogam().sort((a, b) => (sala.noite[b.id] ?? 0) - (sala.noite[a.id] ?? 0));
  const final = h("div", { class: "final" });
  trocar("fim", barra(), h("h1", {}, venci ? "Você venceu! 🏆" : "Fim de jogo"), final,
    h("ul", { class: "noite" }, h("h2", {}, "Placar da noite"), ordem.map((p) => h("li", {}, boneco(p.boneco), h("span", {}, p.nome), u.ganhos[p.id] && h("small", {}, "+" + u.ganhos[p.id]), h("b", {}, String(sala.noite[p.id] ?? 0))))),
    mando() ? depoisDoJogo()
      : h("p", { class: "recado" }, "O anfitrião escolhe o próximo."));
  pintor = novoPintor(final, false);
  pintor.mostrar(sala.mesa ? { blocos: sala.mesa.blocos } : { ...sala.tela, titulo: undefined });
  if (venci && antes?.fase === "jogo") { confete(); som("aplauso"); }
}

// ---------- tela principal: um aparelho da sala no lugar da TV ----------
const telaCheia = () => { manterAceso(); entrarCheia(); };
const virarTela = (id) => { if (id === sala.eu) telaCheia(); enviar("principal", { v: id }); };
const botaoDaTela = () => h("button", { class: "bt", onclick: () => virarTela(sala.eu) }, "📺 Usar este aparelho como tela principal");

/** Lista do anfitrião: qual aparelho é a tela principal. Uma só, que muda de lugar com a tela: aberta, ela continua aberta quando a sala se redesenha. */
function seletorDaTela() { seletor ??= criarSeletor(); seletor.pintar(); return seletor; }
function criarSeletor() {
  const abre = (v) => { lista.hidden = !v; botao.setAttribute("aria-expanded", String(v)); if (v) lista.scrollIntoView({ block: "nearest" }); };
  const nome = h("span"), botao = h("button", { type: "button", class: "bt botao-time", "aria-expanded": "false", "aria-controls": "lista-tela", onclick: () => abre(lista.hidden) }, nome, h("i", { "aria-hidden": "true" }, "▾"));
  const lista = h("div", { id: "lista-tela", role: "group", "aria-label": "Tela principal", hidden: true, onkeydown: (e) => { if (e.key === "Escape") { e.preventDefault(); abre(false); botao.focus(); } } });
  const linha = (v, rotulo, nota, cara, fora) => {
    const sim = v === sala.principal, e = h("button", { type: "button", class: "linha-time tanto" + (fora ? " apagado" : ""), disabled: fora || v === undefined, "aria-pressed": v === undefined ? null : String(sim), onclick: () => { abre(false); if (!sim) virarTela(v); } },
      cara, h("b", {}, rotulo), h("small", {}, [sim && "✓", nota].filter(Boolean).join(" ")));
    e.dataset.v = String(v);
    return e;
  };
  let chave = "";
  const pintar = () => {
    const dono = pessoa(sala.principal), naTv = sala.palcos - (dono && !dono.fora ? 1 : 0) > 0, nova = JSON.stringify([sala.principal, naTv, sala.eu, sala.pessoas.map((p) => [p.id, p.nome, p.boneco, p.fora])]);
    if (nova === chave) return;
    chave = nova;
    nome.textContent = "📺 Tela principal: " + (dono ? dono.nome + (dono.fora ? " (caiu)" : "") : naTv ? "TV" : "nenhuma");
    const foco = lista.contains(document.activeElement) ? document.activeElement.dataset.v : null, r = lista.scrollTop;
    lista.replaceChildren(linha(null, "Nenhuma", "todos jogam"), ...(naTv ? [linha(undefined, "TV aberta em /palco", "já está ligada")] : []),
      ...sala.pessoas.map((p) => linha(p.id, p.nome, p.fora ? "caiu" : p.id === sala.eu ? "este aparelho" : "", boneco(p.boneco), p.fora)));
    lista.scrollTop = r;
    if (foco !== null) [...lista.children].find((x) => x.dataset.v === foco)?.focus({ preventScroll: true });
  };
  return Object.assign(h("div", { class: "escolha-time" }, botao, lista), { pintar, lista });
}
/** Redesenha em volta da lista sem perder o dedo nem a rolagem dela. */
function semPerder(refazer) {
  const foco = document.activeElement, r = seletor?.lista.scrollTop ?? 0;
  refazer();
  if (seletor) seletor.lista.scrollTop = r;
  if (foco !== document.activeElement && seletor?.contains(foco)) foco.focus({ preventScroll: true });
}

/** Este aparelho é a TV: a mesma tela e o mesmo CSS de /palco, com uma barra pequena embaixo. */
function ligarTv(antes) {
  if (!tv) {
    trocar("tv");
    document.body.classList.replace("celular", "palco"); document.body.classList.add("tv-daqui");
    document.getElementById("css-tv").media = "all";
    tv = new Tv(app, rede, porNumero, h("div", { class: "barra-tela" })); // os botões deste aparelho entram na linha dos botões do jogo
    manterAceso();
    antes = null;
  }
  peDaTv(); // antes da tela: ela se mede com os botões já no lugar
  tv.desenhar(sala, antes);
  if (antes && antes.fase !== sala.fase) { if (sala.ferramenta && mando()) abrirPainel(); else fecharPainel(); }
  pintarPainel();
}
function desligarTv() {
  if (!tv) return;
  fecharPainel(); tv.fechar(); tv = null; vista = null;
  document.body.classList.replace("palco", "celular"); document.body.classList.remove("tv-daqui"); document.body.dataset.fundo = "";
  document.getElementById("css-tv").media = "not all";
}
function peDaTv() {
  if (!tv) return;
  const livre = sala.ferramenta || sala.telaLivre || sala.fase === "espera" || sala.fase === "fim", preso = somPreso() && !estaMudo(), cheia = emCheia() || !podeCheia();
  const chave = JSON.stringify([livre, preso, cheia, estaMudo(), mando(), sala.fase, sala.ferramenta, !!sala.tela?.blocos.some((b) => b.sortear || b.id === "controle" || b.nome === "adivinha-parar")]);
  if (tv.barra.dataset.chave === chave) return;
  tv.barra.dataset.chave = chave;
  tv.barra.replaceChildren(...[
    mando() && h("button", { class: "bt mini forte", onclick: abrirPainel }, sala.fase === "espera" ? "👑 Escolher o jogo" : sala.ferramenta ? "👑 Opções" : "👑 Painel"),
    mando() && sala.ferramenta && sala.fase === "jogo" && !sala.tela.blocos.some((b) => b.sortear || b.id === "controle" || b.nome === "adivinha-parar") && h("button", { class: "bt mini", onclick: () => enviar("acao", { acao: { tipo: "sortear" } }) }, "🎲 Sortear"),
    preso ? h("button", { class: "bt mini", onclick: telaCheia }, "🔇 ", h("span", { class: "longo" }, "Toque para "), "ligar o som") : h("button", { class: "bt mini", "aria-label": "Som", onclick: () => { calarSom(!estaMudo()); peDaTv(); } }, estaMudo() ? "🔇" : "🔊"),
    !cheia && h("button", { class: "bt mini", "aria-label": "Tela cheia", onclick: telaCheia }, "⛶"),
    livre && h("button", { class: "bt mini", "aria-label": "Deixar de ser a TV", onclick: () => enviar("principal", { v: null }) }, h("span", { class: "longo" }, "Deixar de ser a TV"), h("span", { class: "curto" }, "✕")),
  ].filter(Boolean));
  tv.caber(); tv.pintor?.caber();
}
for (const e of ["pointerup", "fullscreenchange"]) document.addEventListener(e, () => setTimeout(peDaTv, 300)); // o som acabou de ser liberado, ou a tela mudou de tamanho

function abrirPainel() {
  if (painel) return;
  const corpo = h("div", { class: "corpo-painel" }), dlg = h("dialog", { class: "folha", onclose: () => { painel?.pintor?.fechar(); painel = null; dlg.remove(); }, onclick: (e) => { if (e.target === dlg) dlg.close(); } },
    h("div", { class: "miolo" }, h("header", {}, h("h2", {}, "👑 Anfitrião"), h("button", { "aria-label": "Fechar", onclick: () => dlg.close() }, "✕")), corpo));
  painel = { dlg, corpo, pintor: null };
  document.body.append(dlg);
  pintarPainel();
  dlg.showModal();
}
function fecharPainel() { painel?.dlg.close(); }
function pintarPainel() {
  if (!painel) return;
  if (!mando()) return fecharPainel();
  const { corpo, dlg } = painel, parar = (rotulo) => h("button", { class: "bt", onclick: () => enviar("parar") }, rotulo);
  if (sala.fase === "jogo" && sala.ferramenta) {
    if (!painel.pintor) {
      const el = h("div");
      corpo.replaceChildren(el, seletorDaTela(), parar("Escolher outro jogo"));
      painel.pintor = new Pintor(el, { enviar: (tipo, v) => { enviar("acao", { acao: { tipo, v } }); if (tipo === "sortear") fecharPainel(); }, agora: () => rede.agora(), pessoas: () => sala?.pessoas ?? [], eu: sala.eu, palco: false });
    }
    seletorDaTela();
    return painel.pintor.mostrar(sala.painel);
  }
  if (sala.fase === "instrucao" && sala.preparo) { // o anfitrião é a TV: o elenco se mexe por aqui
    if (!painel.pintor) {
      const el = h("div", { class: "mexer" });
      corpo.replaceChildren(h("p", {}, porNumero.get(sala.numero).nome), h("button", { class: "bt forte grande", onclick: () => enviar("comecar") }, sala.papeis?.length ? "Jogar com este elenco" : "Começar já"), tempoDoJogo() ?? "", sala.telaLivre ? seletorDaTela() : "", el, parar("Parar este jogo"));
      painel.pintor = novoPintor(el, false, "preparo");
    }
    trocarTempo(corpo); if (sala.telaLivre) seletorDaTela();
    return painel.pintor.mostrar(sala.preparo);
  }
  painel.pintor?.fechar(); painel.pintor = null;
  if (sala.fase === "jogo") { seguirPainel ??= novoContinuar(); seguirPainel.pintar(sala); } else seguirPainel = null;
  const r = dlg.scrollTop;
  semPerder(() => corpo.replaceChildren(...(sala.fase === "espera" ? [ajustes()] : sala.fase === "fim" ? [seletorDaTela(), depoisDoJogo()]
    : [h("p", {}, porNumero.get(sala.numero).nome), sala.fase === "instrucao" && h("button", { class: "bt forte grande", onclick: () => enviar("comecar") }, "Começar já"), sala.fase === "instrucao" && tempoDoJogo(),
      seguirPainel?.botao, seguirPainel?.caixa, sala.fase === "jogo" && sala.placar?.length && listaDoPlacar(sala), sala.telaLivre && seletorDaTela(), parar("Parar este jogo")].filter(Boolean))));
  dlg.scrollTop = r;
}
