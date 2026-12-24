// 44. Duelo de Rabiscos: um de cada grupo desenha ao mesmo tempo, mesmo tema e palavras diferentes. Sem relógio:
// quem desenha toca em "Acertou!" quando o seu grupo adivinha, e a rodada acaba quando os dois terminam.
import { Recusa,                                                                 } from "./contrato.js";
import { TEMAS } from "./conteudo/duelo-de-rabiscos.js";
import { daIdade, lerDesenho, lerEscolha, nomeDe, normal, seg } from "./util.js";

                                                                                                                                
               
                                                                                                                    
                                                                                                                           
                                                                                                                            
  

const TIMES = ["Time Amarelo", "Time Coral"], CORES = ["#ffc83d", "#ff6b5e"], TROCAS = 3, MAX_NUMEROS = 6000;
const SUMIU = seg(60);        // sem mexer no papel por este tempo, o grupo pode trocar quem desenha
const ABANDONO = seg(10 * 60); // o jogo não tem relógio; isto só fecha a sala que todo mundo largou

const timeDe = (e        , id        ) => (e.times[0].includes(id) ? 0 : 1);
const temaDe = (id        ) => TEMAS.find((t) => t.id === id) ;
const cheios = (e        ) => e.times.every((t) => t.length >= 2);
const proximo = (e        , t        ) => e.times[t][e.vez[t] % e.times[t].length];
const papelDe = (e        , t        ) => `papel${t}-${e.papel}-${e.lados[t].trocas}-${e.vez[t]}`;
const placar = (e        )        => ({ t: "lista", itens: TIMES.map((texto, i) => ({ texto, extra: String(e.pontos[i]) })) });

/** Uma palavra do tema que ainda não saiu, e que não entrega a do outro grupo. */
function sortear(e        , t        , s         ) {
  const todas = temaDe(e.tema).palavras.map((p) => p.toUpperCase()), outra = normal(e.lados[1 - t]?.palavra ?? "");
  const boa = (p        ) => !outra || (!normal(p).includes(outra) && !outra.includes(normal(p)));
  const novas = todas.filter((p) => !e.usadas.includes(p) && boa(p));
  const p = s.um(novas.length ? novas : todas.filter((x) => boa(x) && x !== e.lados[t]?.palavra));
  e.usadas.push(p);
  return p;
}
function rodar(e        , agora        , s         ) {
  e.rodada++; e.papel++; e.fase = "desenhar"; e.desde = agora; e.ordem = []; e.ganhou = [0, 0]; e.lados = [];
  e.tema = e.escolhido === "sortear" ? e.temas[(e.rodada - 1) % e.temas.length] : e.escolhido;
  for (const t of [0, 1]) e.lados[t] = { quem: proximo(e, t), palavra: sortear(e, t, s), tracos: [], trocas: 0, mexeu: agora, fim: "" };
}
function comecar(e        , agora        , s         ) {
  const maior = Math.max(...e.times.map((t) => t.length));
  e.total = maior * Math.ceil(5 / maior); // todo mundo desenha a mesma quantidade no grupo maior
  rodar(e, agora, s);
}
function fechar(e        , agora        ) {
  if (e.lados.some((l) => !l.fim)) return;
  e.ordem.forEach((t, i) => { e.ganhou[t] = i ? 1 : 2; e.pontos[t] += e.ganhou[t]; });
  e.vez = e.vez.map((v) => v + 1);
  e.fase = "ver"; e.desde = agora;
}
function acabar(e        ) {
  e.fase = "fim";
  const [a, b] = e.pontos;
  if (a === b) { e.texto = a ? `Empate em ${a} a ${b}! Dois grupos de artistas.` : "Ninguém pontuou. Mas saíram uns desenhos ótimos!"; return; }
  const v = a > b ? 0 : 1;
  e.vencedores = [...e.times[v]];
  e.texto = `${TIMES[v]} venceu por ${Math.max(a, b)} a ${Math.min(a, b)}!`;
}

const desenho = (e        , t        , agora        )        => {
  const l = e.lados[t], nome = nomeDe(e.js, l.quem);
  const nota = e.fase === "ver" ? (e.ganhou[t] ? `+${e.ganhou[t]}` : "não foi") : l.fim === "acertou" ? "✅ Acertou!" : l.fim ? "Desistiu" : `${nome} desenha`;
  return { t: "desenho", tracos: l.tracos, par: true, cor: CORES[t], rotulo: e.fase === "ver" ? l.palavra : `${TIMES[t]}: ${e.pontos[t]}`, nota };
};
const oTema = (e        ) => `${temaDe(e.tema).emoji} ${temaDe(e.tema).nome}`;

export const jogo                 = {
  numero: 44,
  iniciar(js, op, s, agora) {
    const ids = s.embaralhar(js.map((j) => j.id));
    return {
      js, semTv: op.modo !== "festa", times: [ids.filter((_, i) => i % 2 === 0), ids.filter((_, i) => i % 2 === 1)], vez: [0, 0],
      temas: s.embaralhar(daIdade(TEMAS, op.idade).map((t) => t.id)), escolhido: "sortear", tema: "", fase: "montar", desde: agora, ultima: agora,
      rodada: 0, total: 0, papel: 0, lados: [], ordem: [], ganhou: [0, 0], pontos: [0, 0], usadas: [], vencedores: [], texto: "",
    };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    const t = timeDe(e, id), l = e.lados[t], meu = l?.quem === id;
    if (e.fase === "montar") {
      if (a.tipo === "tema") e.escolhido = lerEscolha(a, ["sortear", ...e.temas]);
      else if (a.tipo === "mudar") {
        e.times[t] = e.times[t].filter((x) => x !== id);
        e.times[1 - t].push(id);
      } else if (a.tipo === "comecar") {
        if (!cheios(e)) throw new Recusa("Cada grupo precisa de pelo menos 2 pessoas.");
        comecar(e, agora, s);
      } else throw new Recusa("Agora não dá.");
    } else if (e.fase === "desenhar") {
      if (a.tipo === "sumiu") {
        if (meu || l.fim || agora < l.mexeu + SUMIU) throw new Recusa("Quem desenha ainda está desenhando.");
        e.vez[t]++;
        Object.assign(l, { quem: proximo(e, t), palavra: sortear(e, t, s), tracos: [], mexeu: agora });
      } else if (!meu) throw new Recusa("Só quem desenha mexe aqui.");
      else if (a.tipo === "voltar") {
        if (l.fim === "") throw new Recusa("Você ainda está desenhando.");
        l.fim = ""; l.mexeu = agora; e.ordem = e.ordem.filter((x) => x !== t);
      } else if (l.fim) throw new Recusa("Você já terminou esta rodada.");
      else if (a.tipo === papelDe(e, t)) {
        const v = Array.isArray(a.v) && !a.v.length ? [] : lerDesenho(a); // vazio: apagou tudo
        if (v.reduce((n, x) => n + x.p.length, 0) > MAX_NUMEROS) throw new Recusa("O papel encheu.");
        l.tracos = v; l.mexeu = agora;
      } else if (a.tipo === "acertou") { l.fim = "acertou"; e.ordem.push(t); fechar(e, agora); }
      else if (a.tipo === "trocar") {
        if (l.trocas >= TROCAS) throw new Recusa("As trocas acabaram.");
        l.trocas++; l.palavra = sortear(e, t, s); l.tracos = []; l.mexeu = agora;
      } else if (a.tipo === "desistir") {
        if (l.trocas < TROCAS && !e.lados[1 - t].fim) throw new Recusa("Troque a palavra primeiro.");
        l.fim = "desistiu"; fechar(e, agora);
      } else throw new Recusa("Agora não dá.");
    } else if (e.fase === "ver" && a.tipo === "seguir") {
      if (agora < e.desde + 1500) throw new Recusa("Calma, vejam os desenhos!");
      if (e.rodada < e.total) rodar(e, agora, s); else acabar(e);
    } else throw new Recusa("Agora não dá.");
    e.ultima = agora;
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.ultima + ABANDONO) return;
    if (e.fase === "montar" && cheios(e)) { e.ultima = agora; return comecar(e, agora, s); }
    acabar(e);
  },
  visaoDoJogador(e, id, agora) {
    const t = timeDe(e, id);
    if (e.fase === "montar") return { titulo: `Você é do ${TIMES[t]}`, semMesa: true, blocos: [
      ...TIMES.map((nome, i)        => ({ t: "texto", v: `${nome}: ${e.times[i].map((x) => nomeDe(e.js, x)).join(", ") || "ninguém"}`, tom: i === t ? "normal" : "fraco" })),
      { t: "botao", id: "mudar", rotulo: `Mudar para o ${TIMES[1 - t]}`, cor: CORES[1 - t] },
      { t: "texto", v: "Tema das palavras:" },
      { t: "escolha", id: "tema", colunas: 2, marcada: e.escolhido, opcoes: [{ v: "sortear", rotulo: "Sortear", emoji: "🎲" }, ...TEMAS.filter((x) => e.temas.includes(x.id)).map((x) => ({ v: x.id, rotulo: x.nome, emoji: x.emoji }))] },
      { t: "botao", id: "comecar", rotulo: cheios(e) ? "Começar" : "Faltam pessoas em um grupo", off: !cheios(e) }] };
    if (e.fase === "desenhar") {
      const l = e.lados[t], outro = e.lados[1 - t], vejo          = e.semTv ? [desenho(e, t, agora), desenho(e, 1 - t, agora)] : [];
      if (l.quem === id && !l.fim) return { titulo: l.palavra, semMesa: true, som: `tambor:${papelDe(e, t)}`, blocos: [
        { t: "desenhar", id: papelDe(e, t), aoVivo: true, tracos: l.tracos },
        { t: "botao", id: "acertou", rotulo: "✅ Acertou!" },
        { t: "texto", v: `Tema: ${oTema(e)}. Sem letras, números nem fala.${outro.fim === "acertou" ? " O outro grupo já acertou: ainda vale 1 ponto." : ""}`, tom: "fraco" },
        ...(l.trocas < TROCAS ? [{ t: "botao", id: "trocar", rotulo: `🔄 Trocar a palavra (${TROCAS - l.trocas})`, cor: "#8fa3c4" }         ] : []),
        ...(l.trocas >= TROCAS || outro.fim ? [{ t: "botao", id: "desistir", rotulo: "Desistir desta palavra", cor: "#8fa3c4" }         ] : [])] };
      if (l.quem === id) return { titulo: l.fim === "acertou" ? "Boa!" : "Tudo bem!", semMesa: true, blocos: [
        { t: "texto", v: `Agora falta o ${TIMES[1 - t]} terminar.` }, { t: "botao", id: "voltar", rotulo: "Foi sem querer, voltar a desenhar", cor: "#8fa3c4" }, ...vejo] };
      return { titulo: l.fim === "acertou" ? "Vocês acertaram!" : l.fim ? "Fica para a próxima" : "O que é?", semMesa: true, blocos: [
        { t: "texto", v: l.fim ? `Agora falta o ${TIMES[1 - t]} terminar.` : `${nomeDe(e.js, l.quem)} desenha para o seu grupo. ${e.semTv ? "Falem" : "Olhem a tela grande e falem"} os palpites em voz alta!` },
        { t: "texto", v: `Tema: ${oTema(e)}. Você é do ${TIMES[t]}.`, tom: "fraco" },
        ...(!l.fim && agora >= l.mexeu + SUMIU ? [{ t: "botao", id: "sumiu", rotulo: `${nomeDe(e.js, l.quem)} sumiu? Trocar quem desenha`, cor: "#8fa3c4" }         ] : []), ...vejo] };
    }
    if (e.fase === "ver") {
      const acaba = e.rodada >= e.total;
      return { titulo: e.ganhou[t] ? `+${e.ganhou[t]} para o seu grupo!` : "Não foi desta vez", semMesa: true, blocos: [
        { t: "texto", v: `As palavras eram ${e.lados[0].palavra} e ${e.lados[1].palavra}.` }, placar(e),
        ...(acaba ? [] : [{ t: "texto", v: `Agora desenham ${nomeDe(e.js, proximo(e, 0))} e ${nomeDe(e.js, proximo(e, 1))}.`, tom: "fraco" }         ]),
        { t: "botao", id: "seguir", rotulo: acaba ? "Ver quem venceu" : "Próxima rodada" }, ...(e.semTv ? [desenho(e, 0, agora), desenho(e, 1, agora)] : [])] };
    }
    return { titulo: "Fim de jogo", blocos: [{ t: "texto", v: e.texto }] };
  },
  visaoDoPalco(e, agora) {
    if (e.fase === "montar") return { titulo: "Montem os dois grupos", blocos: [
      ...[0, 1].flatMap((t)          => [{ t: "texto", v: TIMES[t], tom: "grande" }, ...(e.times[t].length ? [{ t: "jogadores", itens: e.times[t].map((id) => ({ id })) }         ] : [{ t: "texto", v: "Ninguém ainda", tom: "fraco" }         ])]),
      { t: "texto", v: `Tema: ${e.escolhido === "sortear" ? "🎲 Sorteado a cada rodada" : `${temaDe(e.escolhido).emoji} ${temaDe(e.escolhido).nome}`}. Mudem de grupo e de tema pelo celular.` }] };
    if (e.fase === "desenhar") return { titulo: `Tema: ${oTema(e)}`, som: e.ordem.length ? `certo:${e.papel}-${e.ordem[0]}` : `tique:${e.papel}`, blocos: [
      desenho(e, 0, agora), desenho(e, 1, agora), { t: "texto", v: `Rodada ${e.rodada} de ${e.total}. Quem acertar primeiro ganha 2 pontos.`, tom: "fraco" }] };
    if (e.fase === "ver") return { titulo: e.ordem.length ? `${TIMES[e.ordem[0]]} acertou primeiro!` : "Ninguém acertou", som: (e.ordem.length ? "aplauso:" : "errado:") + e.papel, fundo: e.ordem.length ? "festa" : undefined, blocos: [
      desenho(e, 0, agora), desenho(e, 1, agora),
      { t: "texto", v: `${TIMES[0]} ${e.pontos[0]} x ${e.pontos[1]} ${TIMES[1]}. ${e.rodada < e.total ? `Agora desenham ${nomeDe(e.js, proximo(e, 0))} e ${nomeDe(e.js, proximo(e, 1))}.` : "Foi a última rodada!"}` }] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placar(e)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  segredos: (e) => (e.fase === "desenhar" ? e.lados.map((l) => ({ texto: l.palavra, podem: [l.quem] })) : []),
};
