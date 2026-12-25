// Papéis com habilidade: a folha com todos os papéis da partida e a explicação do seu papel, na carta secreta.
import { h } from "./h.js";

// Os lados mais comuns têm cor fixa; os outros recebem uma cor pela ordem em que aparecem na lista.
const FIXAS = [[/lobo|alcateia|culpad|ladr|vampir|impostor|vil/i, "#ff8a80"], [/aldeia|cidade|morador|equipe|grupo|turma/i, "#5ed3b8"], [/sozinh|solit/i, "#c9a8ff"]];
const LIVRES = ["#ffc83d", "#4aa8ff", "#ff9f1c", "#ff8fcf", "#3fd6d0"];
export function coresDosLados(papeis) {
  const cores = {}; let k = 0;
  for (const { lado } of papeis) cores[lado] ??= FIXAS.find(([r]) => r.test(lado))?.[1] ?? LIVRES[k++ % LIVRES.length];
  return cores;
}

/** Todos os papéis, juntos por lado. É igual para todo mundo: não marca o papel de quem abriu. */
export function folhaDePapeis(papeis) {
  const cores = coresDosLados(papeis), lados = [...new Set(papeis.map((p) => p.lado))];
  return h("div", { class: "papeis" }, h("p", { class: "dados" }, "Esta lista é igual para todos. Pode abrir sem medo."),
    lados.map((l) => h("section", { cor: cores[l] }, h("h3", {}, l), papeis.filter((p) => p.lado === l).map((p) =>
      h("article", { class: p.quantos === 0 ? "apagado" : "" }, h("span", { class: "emoji", "aria-hidden": "true" }, p.emoji),
        h("div", {}, h("h4", {}, p.nome, p.quantos > 1 && h("small", {}, `são ${p.quantos}`), p.quantos === 0 && h("small", {}, "fora")), h("p", {}, p.faz), h("p", { class: "vence" }, h("b", {}, "Ganha: "), p.vence)))))));
}

/** O que vai no verso da carta secreta: nome, o que faz, como ganha e o recado do jogo (`ajuda`). */
export function versoDoPapel(b) {
  const p = b.papel;
  return h("span", { class: "carta-verso explica", cor: coresDosLados([p])[p.lado] },
    h("strong", {}, `${p.emoji} ${b.v}`), h("em", {}, p.lado), h("span", {}, h("b", {}, "O que faz: "), p.faz), h("span", {}, h("b", {}, "Como ganha: "), p.vence), b.ajuda && h("span", { class: "recado-secreto" }, b.ajuda));
}

/** O verso abre acima ou abaixo da carta, onde há mais espaço: o dedo que segura não tapa a leitura, e a carta tem o mesmo tamanho para todos. */
export function encaixar(carta) {
  const v = carta.querySelector(".explica"), r = carta.getBoundingClientRect(), alto = v.offsetHeight, m = 8;
  const y = r.top > innerHeight - r.bottom ? r.top - alto - m : r.bottom + m;
  v.style.top = Math.max(m, Math.min(innerHeight - alto - m, y)) + "px";
}
