// 32. Rápido no Dedo: desafios curtos, cada vez mais rápidos. Três erros e você vira palpiteiro.
import { Recusa,                                                                            } from "./contrato.js?v=02de06fb7f";
import { lerEscolha, nomeDe, seg } from "./util.js?v=02de06fb7f";

                                                                        
               
                                                                                                            
                                                                                                       
                                                                                                            
  

const LIMITE = 45, SEM_TEMPO = 15; // sem tempo só se perde vida errando: são menos rodadas
const BICHOS                     = [["🐱", "gato"], ["🐶", "cachorro"], ["🐸", "sapo"], ["🐮", "boi"], ["🐷", "porco"], ["🐵", "macaco"], ["🦁", "leão"], ["🐔", "galo"], ["🐟", "peixe"], ["🐰", "coelho"], ["🐘", "elefante"], ["🦆", "pato"]];
const CORES                     = [["AZUL", "#4aa8ff"], ["VERMELHO", "#ff5a52"], ["VERDE", "#48c774"], ["ROXO", "#b48cff"], ["ROSA", "#ff8ad0"], ["LARANJA", "#ff9f43"]];
const PARES                     = [["🍎", "🍅"], ["🌝", "🌚"], ["😀", "😃"], ["🐝", "🐞"], ["🍊", "🍋"], ["⭐", "🌟"], ["🐶", "🐺"], ["🍩", "🍪"], ["🌲", "🌳"], ["⚽", "🏀"]];

const op = (rotulos          )          => rotulos.map((rotulo, i) => ({ v: String(i), rotulo }));
// Só a figura, bem grande.
const figuras = (emojis          )          => emojis.map((emoji, i) => ({ v: String(i), rotulo: "", emoji }));

function criar(s         , rodada        , semTempo = false)          {
  // A primeira rodada nunca é de "não toque": começa fácil. Sem tempo não há "não toque": ninguém saberia quando parar de esperar.
  const tipo = rodada === 0 ? "bicho" : s.um(["bicho", semTempo ? "conta" : "bicho", semTempo ? "intruso" : "nao", "conta", "cor", "maior", "intruso"]);
  if (tipo === "bicho" || tipo === "nao") {
    const bs = s.varios(BICHOS, 9), alvo = s.int(0, 8);
    const opcoes = figuras(bs.map((b) => b[0]));
    if (tipo === "nao") return { ordem: s.um([`NÃO toque no ${bs[alvo][1]}! Não toque em nada.`, "NÃO toque em nada!", `O ${bs[alvo][1]} está dormindo. NÃO toque!`]), opcoes, certa: null };
    return { ordem: `Toque no ${bs[alvo][1].toUpperCase()}!`, opcoes, certa: String(alvo) };
  }
  if (tipo === "conta") {
    const a = s.int(2, 9), b = s.int(1, 9), menos = s.real() < 0.4 && a > b;
    const r = menos ? a - b : a + b;
    const opcoes = s.embaralhar([r, r + 1, r + 2, r > 2 ? r - 2 : r + 3]);
    return { ordem: `Quanto é ${a} ${menos ? "menos" : "mais"} ${b}?`, opcoes: op(opcoes.map(String)), certa: String(opcoes.indexOf(r)) };
  }
  if (tipo === "cor") {
    const cores = s.varios(CORES, 4), alvo = s.int(0, 3), pintado = s.real() < 0.5;
    // Cada botão tem a cor de um nome e o nome de outra cor.
    const opcoes = op(cores.map((_, i) => cores[(i + 1) % 4][0])).map((o, i) => ({ ...o, cor: cores[i][1] }));
    const nome = cores[alvo][0];
    return pintado
      ? { ordem: `Toque no botão PINTADO de ${nome}`, opcoes, certa: String(alvo) }
      : { ordem: `Toque onde está ESCRITO ${nome}`, opcoes, certa: String((alvo + 3) % 4) };
  }
  if (tipo === "maior") {
    const base = s.int(10, 60), ns = s.embaralhar([base, base + s.int(1, 5), base + s.int(6, 12), base + s.int(13, 30)]);
    const menor = s.real() < 0.35;
    const alvo = menor ? Math.min(...ns) : Math.max(...ns);
    return { ordem: `Toque no ${menor ? "MENOR" : "MAIOR"} número!`, opcoes: op(ns.map(String)), certa: String(ns.indexOf(alvo)) };
  }
  const par = s.um(PARES), [comum, outro] = s.real() < 0.5 ? par : [par[1], par[0]], alvo = s.int(0, 8);
  return { ordem: "Toque no que é diferente!", opcoes: figuras(Array.from({ length: 9 }, (_, i) => (i === alvo ? outro : comum))), certa: String(alvo) };
}

const vivos = (e        ) => e.js.map((j) => j.id).filter((i) => (e.erros[i] ?? 0) < 3);
const vidas = (e        , id        ) => "❤️".repeat(Math.max(0, 3 - (e.erros[id] ?? 0))) || "fora";
const lista = (e        )        => ({ t: "jogadores", itens: e.js.map((j) => ({ id: j.id, nota: vidas(e, j.id), apagado: (e.erros[j.id] ?? 0) >= 3 })) });

function abrir(e        , s         , agora        ) {
  e.d = criar(s, e.rodada, e.semTempo); e.respostas = {}; e.errou = []; e.saiu = []; e.fase = "desafio";
  e.prazo = agora + seg(Math.max(3, 8 - e.rodada * 0.25));
}
function fechar(e        , agora        ) {
  for (const id of vivos(e)) {
    const r = e.respostas[id];
    const certo = e.d.certa === null ? r === undefined : r === e.d.certa;
    if (!certo) { e.erros[id] = (e.erros[id] ?? 0) + 1; e.errou.push(id); if (e.erros[id] >= 3) e.saiu.push(id); }
    else if (r !== undefined) e.acertos[id] = (e.acertos[id] ?? 0) + 1;
  }
  e.fase = "entre"; e.prazo = agora + seg(3);
}
function acabar(e        ) {
  e.fase = "fim";
  let finalistas = vivos(e);
  if (finalistas.length > 1) { // acabou o fôlego: vence quem errou menos
    const menos = Math.min(...finalistas.map((i) => e.erros[i] ?? 0));
    finalistas = finalistas.filter((i) => (e.erros[i] ?? 0) === menos);
  } else if (!finalistas.length) { // os últimos saíram juntos
    const mais = Math.max(0, ...e.saiu.map((i) => e.acertos[i] ?? 0));
    finalistas = mais ? e.saiu.filter((i) => (e.acertos[i] ?? 0) === mais) : [];
  }
  e.vencedores = finalistas;
  if (!finalistas.length) { e.texto = "Ninguém sobrou! Os dedos tiraram uma soneca."; return; }
  const bons = Object.keys(e.palpites).filter((i) => finalistas.includes(e.palpites[i]));
  e.texto = `${finalistas.map((i) => nomeDe(e.js, i)).join(" e ")} ${finalistas.length > 1 ? "têm os dedos mais rápidos" : "tem o dedo mais rápido"} da casa!`
    + (bons.length ? ` Acertou o palpite: ${bons.map((i) => nomeDe(e.js, i)).join(", ")}.` : "");
}

export const jogo                 = {
  numero: 32,
  iniciar(js, op, s, agora) {
    const e         = {
      js, rodada: 0, d: { ordem: "", opcoes: [], certa: null }, erros: {}, acertos: {}, respostas: {}, palpites: {}, errou: [], saiu: [],
      fase: "desafio", prazo: 0, vencedores: [], texto: "", semTempo: op.semTempo,
    };
    abrir(e, s, agora);
    return e;
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "desafio" && a.tipo === "t" + e.rodada) {
      if (!vivos(e).includes(id)) throw new Recusa("Você saiu. Dê o seu palpite.");
      if (id in e.respostas) throw new Recusa("Já foi.");
      e.respostas[id] = lerEscolha(a, e.d.opcoes.map((o) => o.v));
      if (vivos(e).every((i) => i in e.respostas)) fechar(e, agora);
    } else if (e.fase !== "fim" && a.tipo === "palpite") {
      if (vivos(e).includes(id)) throw new Recusa("Você ainda está jogando.");
      e.palpites[id] = lerEscolha(a, vivos(e));
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "desafio") fechar(e, agora);
    else if (vivos(e).length <= 1 || e.rodada + 1 >= (e.semTempo ? SEM_TEMPO : LIMITE)) acabar(e);
    else { e.rodada++; abrir(e, s, agora); }
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Fim de jogo", blocos: [{ t: "texto", v: e.texto }] };
    if (!vivos(e).includes(id) && !(e.fase === "entre" && e.saiu.includes(id))) return { titulo: "Quem vai vencer?", blocos: [
      { t: "escolha", id: "palpite", marcada: e.palpites[id], colunas: 2, opcoes: vivos(e).length
        ? vivos(e).map((i) => ({ v: i, rotulo: nomeDe(e.js, i), jogador: i }))
        : [{ v: "-", rotulo: "Ninguém sobrou", off: true }] },
      { t: "texto", v: "Você saiu, mas pode torcer." }] };
    if (e.fase === "entre") {
      const errou = e.errou.includes(id);
      return { titulo: errou ? (e.saiu.includes(id) ? "Você saiu!" : "Ops!") : "Boa!", prazo: e.prazo, som: (errou ? "errado:" : "certo:") + e.rodada, blocos: [
        { t: "emoji", v: errou ? "💥" : "🎯" }, { t: "texto", v: `Vidas: ${vidas(e, id)}`, tom: "grande" }] };
    }
    const r = e.respostas[id];
    return { titulo: `Vidas: ${vidas(e, id)}`, prazo: e.prazo, blocos: [
      { t: "texto", v: e.d.ordem, tom: "grande" },
      { t: "escolha", id: "t" + e.rodada, marcada: r, colunas: e.d.opcoes.length === 9 ? 3 : 2, opcoes: e.d.opcoes.map((o) => ({ ...o, off: r !== undefined && r !== o.v })) }] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "Fim de jogo", som: "aplauso", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, lista(e)] };
    if (e.fase === "entre") return { titulo: e.errou.length ? "Teve erro!" : "Todos acertaram!", prazo: e.prazo, som: "tambor:" + e.rodada, blocos: [
      { t: "texto", v: e.saiu.length ? `Saiu: ${e.saiu.map((i) => nomeDe(e.js, i)).join(", ")}` : e.errou.length ? `Erraram: ${e.errou.map((i) => nomeDe(e.js, i)).join(", ")}` : "Ninguém perdeu vida." }, lista(e)] };
    return { titulo: `Rodada ${e.rodada + 1}${e.semTempo ? ` de ${SEM_TEMPO}` : ""}`, prazo: e.prazo, som: "tique:" + e.rodada, blocos: [{ t: "texto", v: e.d.ordem, tom: "grande" }, lista(e)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  relogioCorre: (e) => e.fase === "entre", // três segundos de respiro entre dois cartões
  faltam: (e) => (e.fase === "desafio" && e.d.certa !== null ? vivos(e).filter((i) => !(i in e.respostas)) : []),
  segredos: () => [],
};
