// 22. Agente Duplo: dois times com senha; ache o seu time na conversa sem o agente duplo ser marcado... ou sendo ele.
import { Recusa,                                       } from "./contrato.js";
import { SENHAS } from "./conteudo/agente-duplo.js";
import { daIdade, escolhaDeJogador, lerEscolha, nomeDe, quemFalta, seg } from "./util.js";

               
                                                                                                                      
                                                                                                                  
                                      
  

const RODADAS = 5;
const TIMES = ["Time Azul", "Time Laranja"];
const DUPLO = "Você é o AGENTE DUPLO";

function mudar(e        , fase                , segundos        , agora        ) {
  e.fase = fase; e.prazo = agora + seg(segundos); e.prontos = [];
}
const conversar = (e        , agora        ) => { e.rodada++; e.marcas = {}; mudar(e, "conversa", 160, agora); };
const acertos = (e        , t        ) => e.times[t].filter((i) => e.times[t].includes(e.marcas[i])).length;
const nomes = (e        , ids          ) => ids.map((i) => nomeDe(e.js, i)).join(", ");

function acabar(e        , vencedores          , frase        ) {
  e.fase = "fim"; e.vencedores = vencedores;
  e.texto = `${frase} Azul: ${nomes(e, e.times[0])}. Laranja: ${nomes(e, e.times[1])}. Duplo: ${nomeDe(e.js, e.duplo)}.`;
}
function conferir(e        , agora        ) {
  // O duplo vence se pelo menos 2 de cada time o marcarem na mesma rodada.
  if (e.times.every((t) => t.filter((i) => e.marcas[i] === e.duplo).length >= 2)) return acabar(e, [e.duplo], "O agente duplo enganou os dois times!");
  const achados = [0, 1].filter((t) => acertos(e, t) === e.times[t].length);
  if (achados.length) return acabar(e, achados.flatMap((t) => e.times[t]), `${achados.map((t) => TIMES[t]).join(" e ")} se encontrou!`);
  if (e.rodada >= RODADAS) {
    // Ninguém fechou o time: ganha quem chegou mais perto.
    const nota = [0, 1].map((t) => acertos(e, t) / e.times[t].length);
    if (nota[0] === nota[1]) return acabar(e, [], "Empate: ninguém se encontrou.");
    const t = nota[0] > nota[1] ? 0 : 1;
    return acabar(e, e.times[t], `O ${TIMES[t]} chegou mais perto!`);
  }
  e.anuncio = "Nenhum time se encontrou ainda. Conversem mais!";
  mudar(e, "balanco", 10, agora);
}

function carta(e        , id        )        {
  if (id === e.duplo) return { t: "segredo", titulo: "Sua missão", v: DUPLO, ajuda: `Senhas: ${e.senhas[0]} e ${e.senhas[1]}. Faça os dois times marcarem você.` };
  const t = e.times[0].includes(id) ? 0 : 1;
  return { t: "segredo", titulo: "Sua senha", v: e.senhas[t], ajuda: `Você é do ${TIMES[t]}, com ${e.times[t].length} pessoas. Solte a senha numa frase.` };
}

export const jogo                 = {
  numero: 22,
  iniciar(js, op, s, agora) {
    const ids = s.embaralhar(js.map((j) => j.id));
    const resto = ids.slice(1);
    const meio = Math.ceil(resto.length / 2);
    const [a, b] = s.varios(daIdade(SENHAS, op.idade), 2);
    return {
      js, duplo: ids[0], times: [resto.slice(0, meio), resto.slice(meio)], senhas: [a.v, b.v], marcas: {}, rodada: 0,
      fase: "ler", prazo: agora + seg(30), prontos: [], anuncio: "", vencedores: [], texto: "",
    };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id) || e.fase === "fim") throw new Recusa("Agora não dá.");
    if (e.fase === "ler" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length === e.js.length) conversar(e, agora);
    } else if (e.fase === "conversa" && a.tipo === "marca") {
      e.marcas[id] = lerEscolha(a, e.js.map((j) => j.id).filter((i) => i !== id));
    } else if (e.fase === "conversa" && a.tipo === "fechar") {
      if (!e.marcas[id]) throw new Recusa("Marque alguém antes.");
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length === e.js.length) conferir(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "conversa") conferir(e, agora);
    else conversar(e, agora);
  },
  visaoDoJogador(e, id) {
    const c = carta(e, id);
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Não foi dessa vez", blocos: [{ t: "texto", v: e.texto }] };
    if (e.fase === "ler") return { titulo: "Leia em segredo", prazo: e.prazo, blocos: [c, { t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) }] };
    if (e.fase === "balanco") return { titulo: "Ainda não!", prazo: e.prazo, blocos: [{ t: "texto", v: e.anuncio }, c] };
    return { titulo: "Quem é do seu time?", prazo: e.prazo, blocos: [c, escolhaDeJogador("marca", e.js.filter((j) => j.id !== id), e.marcas[id]), { t: "botao", id: "fechar", rotulo: "Fechar minha marca", off: !e.marcas[id] || e.prontos.includes(id) }] };
  },
  visaoDoPalco(e) {
    if (e.fase === "ler") return { titulo: "Agente Duplo", prazo: e.prazo, blocos: [{ t: "emoji", v: "🕵️" }, { t: "texto", v: "Vejam a senha no celular.", tom: "grande" }, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "conversa") return { titulo: `Rodada ${e.rodada} de ${RODADAS}`, prazo: e.prazo, som: "tique:" + e.rodada, blocos: [{ t: "texto", v: "Conversem e soltem a senha.", tom: "grande" }, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "balanco") return { titulo: "Ainda não!", prazo: e.prazo, som: "errado:" + e.rodada, blocos: [{ t: "texto", v: e.anuncio, tom: "grande" }] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, nota: j.id === e.duplo ? "duplo" : e.times[0].includes(j.id) ? "azul" : "laranja", destaque: e.vencedores.includes(j.id) })) }] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    return [
      { texto: DUPLO, podem: [e.duplo] },
      ...[0, 1].map((t) => ({ texto: e.senhas[t], podem: [...e.times[t], e.duplo] })),
    ];
  },
};
