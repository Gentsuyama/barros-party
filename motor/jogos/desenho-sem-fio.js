// 8. Desenho sem Fio: frase vira desenho, que vira frase. No fim o palco mostra cada corrente e o grupo vota.
import { Recusa,                                                                } from "./contrato.js?v=33adc944dd";
import { FRASES } from "./conteudo/desenho-sem-fio.js?v=33adc944dd";
import { contar, daIdade, lerDesenho, lerEscolha, lerTexto, nomeDe, quemFalta, seg } from "./util.js?v=33adc944dd";

                                                                      
               
                                                                                                                     
                                                                                                              
                                                                                                                    
  

const MAX = 60;
const passosDe = (n        ) => (n < 5 ? 3 : n === 7 || n === 8 ? 7 : 5);

/** Quem trabalha em cada corrente neste passo. */
const daVez = (e        , c        ) => e.ordem[(c + e.passo) % e.ordem.length];
const correnteDe = (e        , id        ) => (e.ordem.indexOf(id) - e.passo + e.ordem.length * e.passos) % e.ordem.length;
const ultimo = (c       ) => c[c.length - 1];
const vaiDesenhar = (e        , c        ) => e.passo > 0 && ultimo(e.correntes[c]).texto !== undefined;

function comecarPasso(e        , agora        ) {
  e.fase = "criar"; e.feitos = {};
  e.prazo = agora + seg(e.correntes.some((_, c) => vaiDesenhar(e, c)) ? 90 : 45);
}
function novaRodada(e        , s         , agora        ) {
  e.ordem = s.embaralhar(e.ordem); e.passo = 0; e.correntes = e.ordem.map(() => []);
  e.votoDesenho = {}; e.votoConfusao = {};
  comecarPasso(e, agora);
}
function fecharPasso(e        , s         , agora        ) {
  e.correntes.forEach((corrente, c) => {
    const feito = e.feitos[daVez(e, c)];
    if (feito) corrente.push(feito);
    // Sem entrega, a corrente segue com o último elo. A primeira frase vem da reserva.
    else if (e.passo === 0) corrente.push({ autor: null, texto: s.um(e.reservas) });
  });
  e.passo++;
  if (e.passo < e.passos) comecarPasso(e, agora);
  else { e.fase = "mostrar"; e.c = 0; e.i = 0; e.feitos = {}; e.prazo = agora + seg(6); }
}
const desenhos = (e        ) => e.correntes.flatMap((corrente, c) => corrente.flatMap((elo, i) => {
  if (!elo.tracos) return [];
  const pedido = corrente.slice(0, i).reverse().find((x) => x.texto !== undefined) .texto ;
  return [{ v: `${c}.${i}`, autor: elo.autor , pedido }];
}));
const confusoes = (e        ) => e.correntes.map((corrente, c) => {
  const textos = corrente.filter((x) => x.texto !== undefined);
  return { v: String(c), comeco: textos[0].texto , fim: ultimo(textos).texto , donos: corrente.map((x) => x.autor) };
});
const desenhosPara = (e        , id        ) => desenhos(e).filter((d) => d.autor !== id);

function abrirVotos(e        , agora        ) {
  e.fase = "votar"; e.prazo = agora + seg(45);
}
const votouTudo = (e        , id        ) => id in e.votoConfusao && (id in e.votoDesenho || !desenhosPara(e, id).length);

function fecharVotos(e        , s         , agora        ) {
  const d = contar(e.votoDesenho).mais, k = contar(e.votoConfusao).mais;
  const artistas = [...new Set(desenhos(e).filter((x) => d.includes(x.v)).map((x) => nomeDe(e.js, x.autor)))];
  if (artistas.length) e.resumo.push(`Melhor desenho: ${artistas.join(" e ")}.`);
  const conf = confusoes(e).find((x) => x.v === k[0]);
  if (conf) e.resumo.push(`Maior confusão: "${conf.comeco}" virou "${conf.fim}".`);
  e.rodada++;
  if (e.rodada < e.rodadas) novaRodada(e, s, agora);
  else e.fase = "fim";
}
function proximoElo(e        , agora        ) {
  if (++e.i >= e.correntes[e.c].length) { e.i = 0; e.c++; }
  if (e.c >= e.correntes.length) abrirVotos(e, agora);
  else e.prazo = agora + seg(6);
}
const textoFim = (e        ) => (e.resumo.length ? e.resumo.slice(-2).join(" ") : "Todo mundo ganhou uma boa risada!");
const curto = (t        ) => ([...t].length > 34 ? [...t].slice(0, 33).join("") + "…" : t);

export const jogo                 = {
  numero: 8,
  iniciar(js, op, s, agora) {
    const e         = {
      js, reservas: daIdade(FRASES, op.idade).map((f) => f.frase), ordem: js.map((j) => j.id), rodada: 0, rodadas: js.length === 4 ? 3 : js.length <= 6 ? 2 : 1,
      passos: passosDe(js.length), passo: 0, fase: "criar", prazo: 0, correntes: [], feitos: {}, c: 0, i: 0, votoDesenho: {}, votoConfusao: {}, resumo: [],
    };
    novaRodada(e, s, agora);
    return e;
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "criar") {
      if (Object.hasOwn(e.feitos, id)) throw new Recusa("Você já enviou.");
      const desenha = vaiDesenhar(e, correnteDe(e, id));
      if (a.tipo === "desenho" && desenha) e.feitos[id] = { autor: id, tracos: lerDesenho(a) };
      else if (a.tipo === "frase" && !desenha) e.feitos[id] = { autor: id, texto: lerTexto(a, MAX) };
      else throw new Recusa("Agora não dá.");
      if (Object.keys(e.feitos).length === e.js.length) fecharPasso(e, s, agora);
    } else if (e.fase === "mostrar" && a.tipo === "proximo") {
      if (e.ordem[e.c] !== id) throw new Recusa("Só quem começou a corrente passa.");
      proximoElo(e, agora);
    } else if (e.fase === "votar" && (a.tipo === "desenho" || a.tipo === "confusao")) {
      if (a.tipo === "desenho") e.votoDesenho[id] = lerEscolha(a, desenhosPara(e, id).map((d) => d.v));
      else e.votoConfusao[id] = lerEscolha(a, confusoes(e).map((d) => d.v));
      if (e.js.every((j) => votouTudo(e, j.id))) fecharVotos(e, s, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "criar") fecharPasso(e, s, agora);
    else if (e.fase === "mostrar") proximoElo(e, agora);
    else fecharVotos(e, s, agora);
  },
  visaoDoJogador(e, id) {
    if (e.fase === "criar") {
      if (Object.hasOwn(e.feitos, id)) return { titulo: "Enviado!", prazo: e.prazo, blocos: [{ t: "texto", v: "Esperando os outros..." }] };
      if (e.passo === 0) return { titulo: "Escreva uma frase", prazo: e.prazo, blocos: [
        { t: "texto", v: "Alguém vai desenhar o que você escrever." }, { t: "entrada", id: "frase", dica: "Um gato de chapéu...", max: MAX, botao: "Enviar" }] };
      const c = correnteDe(e, id), antes = ultimo(e.correntes[c]);
      if (vaiDesenhar(e, c)) return { titulo: "Desenhe isto", prazo: e.prazo, blocos: [{ t: "texto", v: antes.texto , tom: "grande" }, { t: "desenhar", id: "desenho", botao: "Enviar" }] };
      return { titulo: "O que é isto?", prazo: e.prazo, blocos: [{ t: "desenho", tracos: antes.tracos  }, { t: "entrada", id: "frase", dica: "Eu vejo...", max: MAX, botao: "Enviar" }] };
    }
    if (e.fase === "mostrar") {
      const meu = e.ordem[e.c] === id;
      return { titulo: meu ? "Sua corrente!" : "Olhe a tela", blocos: meu
        ? [{ t: "texto", v: "Toque para passar adiante." }, { t: "botao", id: "proximo", rotulo: "Próximo" }]
        : [{ t: "texto", v: `Corrente de ${nomeDe(e.js, e.ordem[e.c])}` }] };
    }
    if (e.fase === "votar") {
      const ds = desenhosPara(e, id);
      const blocos                 = [
        { t: "texto", v: "Maior confusão:" },
        { t: "escolha", id: "confusao", colunas: 1, marcada: e.votoConfusao[id], opcoes: confusoes(e).map((x) => ({ v: x.v, rotulo: `${curto(x.comeco)} → ${curto(x.fim)}` })) },
      ];
      if (ds.length) blocos.push({ t: "texto", v: "Melhor desenho:" },
        { t: "escolha", id: "desenho", colunas: 1, marcada: e.votoDesenho[id], opcoes: ds.map((d) => ({ v: d.v, rotulo: `${nomeDe(e.js, d.autor)}: ${curto(d.pedido)}`, jogador: d.autor })) });
      return { titulo: "Hora de votar", prazo: e.prazo, blocos };
    }
    return { titulo: "Fim!", blocos: [{ t: "texto", v: textoFim(e) }] };
  },
  visaoDoPalco(e) {
    if (e.fase === "criar") return {
      titulo: e.passo === 0 ? "Escrevam uma frase" : "Passou adiante!", prazo: e.prazo, som: "tique:" + e.rodada + "." + e.passo,
      blocos: [{ t: "barra", valor: e.passo + 1, max: e.passos, rotulo: `Passo ${e.passo + 1} de ${e.passos}` }, quemFalta(e.js, (i) => Object.hasOwn(e.feitos, i))],
    };
    if (e.fase === "mostrar") {
      const corrente = e.correntes[e.c], elo = corrente[e.i];
      const quem = elo.autor ? nomeDe(e.js, elo.autor) : "O app";
      return {
        titulo: `Corrente de ${nomeDe(e.js, e.ordem[e.c])}`, som: (e.i ? "certo:" : "tambor:") + `${e.rodada}.${e.c}.${e.i}`, fundo: "festa",
        blocos: [
          { t: "texto", v: `${quem} ${elo.tracos ? "desenhou" : e.i ? "entendeu" : "escreveu"}:` },
          elo.tracos ? { t: "desenho", tracos: elo.tracos } : { t: "texto", v: elo.texto , tom: "grande" },
          { t: "barra", valor: e.i + 1, max: corrente.length },
        ],
      };
    }
    if (e.fase === "votar") return { titulo: "Votem no celular", prazo: e.prazo, blocos: [{ t: "texto", v: "Qual foi o melhor desenho? E a maior confusão?" }, quemFalta(e.js, (i) => votouTudo(e, i))] };
    return { titulo: "Fim!", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: textoFim(e), tom: "grande" }] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.js.map((j) => j.id), texto: textoFim(e) } : null),
  faltam: (e) => (e.fase === "criar" ? e.js.filter((j) => !Object.hasOwn(e.feitos, j.id)).map((j) => j.id) : e.fase === "votar" ? e.js.filter((j) => !votouTudo(e, j.id)).map((j) => j.id) : []),
  segredos(e) {
    if (e.fase !== "criar") return [];
    // Só textos que não se repetem dentro de outro, para não confundir a conferência.
    const textos = [...e.correntes.flat(), ...Object.values(e.feitos)].flatMap((x) => (x.texto === undefined ? [] : [x.texto]));
    return e.correntes.flatMap((corrente, c) => {
      const antes = e.passo > 0 ? ultimo(corrente).texto : undefined;
      return antes !== undefined && textos.filter((t) => t.includes(antes)).length === 1 ? [{ texto: antes, podem: [daVez(e, c)] }] : [];
    });
  },
};
