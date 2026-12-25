// O que a sala mostra em volta do jogo, no celular e na TV: a escolha de tempo, o "Continuar" e o placar.
import { boneco, h, plural } from "../comum/h.js";

/** "Com tempo / sem tempo", na instrução. Quem abriu a sala escolhe; os outros veem a escolha. */
export function escolhaDeTempo(sala, escolher) {
  if (!sala.tempo) return null;
  if (sala.tempo === "nunca") return h("p", { class: "tempo-mesa" }, "⏱️ Este jogo não tem contagem de tempo.");
  if (!escolher) return h("p", { class: "tempo-mesa" }, sala.semTempo ? "⏱️ Jogo sem tempo" : "⏱️ Jogo com tempo");
  return h("div", { class: "segmento tempo-mesa", role: "group", "aria-label": "Tempo" }, [[false, "⏱️ Com tempo"], [true, "Sem tempo"]].map(([v, r]) =>
    h("button", { type: "button", class: v === !!sala.semTempo ? "sim" : "", "aria-pressed": String(v === !!sala.semTempo), onclick: () => escolher(v) }, r)));
}

const juntar = (ns) => (ns.length > 1 ? ns.slice(0, -1).join(", ") + " e " + ns.at(-1) : ns[0]);
/** O aviso antes de pular quem ainda não agiu. `faltam` null = pode haver alguém, e dizer quem entregaria segredo. */
function pergunta(sala, faltam) {
  if (!faltam) return "Ainda falta gente. Continuar mesmo assim?";
  const nomes = faltam.map((id) => (id === sala.eu ? "você" : sala.pessoas.find((p) => p.id === id)?.nome)).filter(Boolean);
  if (!nomes.length) return "";
  return `${nomes.length > 1 ? "Faltam" : "Falta"} ${nomes.length > 3 ? nomes.length + " pessoas" : juntar(nomes)}. Continuar mesmo assim?`;
}

/** O botão fica sempre no mesmo lugar; quando não há o que pular, ele só some, sem mexer no resto. A pergunta abre na página, embaixo dele. */
export function continuar(enviar) {
  let sala = null, perguntou = null;
  const botao = h("button", { type: "button", class: "bt-continuar", onclick: () => {
    const c = sala.continuar;
    if (!c) return;
    if (!pergunta(sala, c.faltam)) return enviar(c.passo);
    perguntou = perguntou === null ? c.passo : null; pintar(sala);
  } }, "Continuar ▶");
  const texto = h("span");
  const caixa = h("div", { class: "pergunta", role: "group", "aria-label": "Continuar", hidden: true }, texto,
    h("button", { type: "button", class: "bt forte", onclick: () => { const c = sala.continuar; perguntou = null; pintar(sala); if (c) enviar(c.passo); } }, "Sim, continuar"),
    h("button", { type: "button", class: "bt", onclick: () => { perguntou = null; pintar(sala); botao.focus({ preventScroll: true }); } }, "Esperar"));
  function pintar(s) {
    sala = s;
    const c = sala.continuar;
    // O jogo já tem o "Continuar" de cada pessoa nesta tela? Então este, que vale para a sala, muda de nome.
    botao.textContent = sala.tela?.blocos.some((b) => b.t === "botao" && /^Continuar/.test(b.rotulo)) ? "Seguir com todos ▶" : "Continuar ▶";
    botao.classList.toggle("some", !c); botao.disabled = !c;
    if (!c || c.passo !== perguntou) perguntou = null; // a fase andou: a pergunta já não vale
    const t = perguntou === null ? "" : pergunta(sala, c.faltam) || "Todos já foram. Continuar?";
    if (texto.textContent !== t) texto.textContent = t;
    caixa.hidden = !t; botao.setAttribute("aria-expanded", String(!!t));
  }
  return { botao, caixa, pintar };
}

// ---------- placar ----------
const emOrdem = (placar) => [...placar].sort((a, b) => b.pontos - a.pontos);
const lugarDe = (placar, x) => 1 + placar.filter((o) => o.pontos > x.pontos).length;
const mais = (x) => (x.mais ? h("em", {}, (x.mais > 0 ? "+" : "") + x.mais) : null);
const caraDe = (sala, x) => { const p = x.jogador && sala.pessoas.find((q) => q.id === x.jogador); return p ? boneco(p.boneco) : null; };
const chip = (sala, x, minha) => h("span", { class: "chip-ponto" + (x.cor ? " da-equipe" : "") + (minha ? " minha" : ""), cor: x.cor }, caraDe(sala, x), h("i", {}, x.nome), h("b", {}, String(x.pontos)), mais(x));

/** A tira do celular: a sua posição e quem vai na frente (ou as equipes). Tocar abre a lista toda. */
export function tira(sala, abrir) {
  const ps = sala.placar;
  if (!ps?.length) return null;
  const eu = ps.find((x) => x.jogador === sala.eu), frente = emOrdem(ps).filter((x) => x !== eu && x.pontos > 0).slice(0, 2), alguem = ps.some((x) => x.pontos);
  return h("button", { type: "button", class: "tira" + (ps[0].cor ? " equipes" : ""), "aria-label": "Ver o placar", onclick: abrir },
    ps[0].jogador ? [eu && h("span", { class: "chip-ponto minha" }, alguem && h("i", {}, lugarDe(ps, eu) + "º"), h("b", {}, plural(eu.pontos, "ponto", "pontos")), mais(eu)), ...frente.map((x) => h("span", { class: "chip-ponto", title: x.nome }, caraDe(sala, x), h("b", {}, String(x.pontos))))]
      : ps.map((x) => chip(sala, { ...x, nome: x.nome.replace(/^Time /, "") }, x.cor && x.nome === sala.tela?.equipe?.nome))); // a tira é estreita: a cor já diz que é equipe
}
export const listaDoPlacar = (sala) => h("ul", { class: "noite placar-todo" }, emOrdem(sala.placar ?? []).map((x) => h("li", { class: x.jogador === sala.eu ? "minha" : "", cor: x.cor }, h("small", {}, sala.placar.length > 1 ? lugarDe(sala.placar, x) + "º" : ""), caraDe(sala, x) ?? (x.cor && h("i", { class: "cor-equipe" })), h("span", {}, x.nome), mais(x), h("b", {}, String(x.pontos)))));

/** O jogo já está mostrando estes mesmos pontos na TV? Então o rodapé não repete. */
export function jaMostra(tela, placar) {
  const linhas = tela.blocos.flatMap((b) => (b.t === "lista" ? b.itens.map((i) => `${i.texto} ${i.extra ?? ""}`) : [b.rotulo ?? "", b.t === "texto" ? b.v : ""]));
  return placar.every((x) => linhas.some((l) => l.includes(x.nome) && l.replace(x.nome, " ").match(/\d+/g)?.includes(String(x.pontos))));
}
/** O rodapé da TV. */
export function rodape(sala, cabem = 10) {
  const ps = sala.placar;
  if (!ps?.length || jaMostra(sala.tela, ps)) return [];
  const o = emOrdem(ps);
  return [...o.slice(0, cabem).map((x) => chip(sala, x)), o.length > cabem ? h("span", { class: "chip-ponto" }, `e mais ${o.length - cabem}`) : ""];
}
