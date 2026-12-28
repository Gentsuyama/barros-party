// 21. Duas Verdades e uma Mentira: cada um escreve três histórias e os outros caçam a inventada.
import { Recusa,                                                                } from "./contrato.js?v=4dcc2e86f7";
import { SUGESTOES } from "./conteudo/duas-verdades.js?v=4dcc2e86f7";
import { daIdade, estaoJuntos, lerEscolha, limparTexto, melhores, nomeDe, normal, placar, quemFalta, seg, pontosDe } from "./util.js?v=4dcc2e86f7";

                                                                        
               
                                                                                                                               
                                                                                                                        
                                                                                                     
  

const T_ESCREVER = 120, T_VOTAR = 50, T_CONTAR = 90, T_REVELAR = 10;

const autor = (e        ) => e.fila[e.vez];
const fraseSecreta = (e        , id        ) => `${nomeDe(e.js, id)}, sua mentira é: ${e.historias[id].frases[e.historias[id].mentira]}.`;
const FALADAS = ["A primeira história", "A segunda história", "A terceira história"];
const votantes = (e        ) => e.js.filter((j) => j.id !== autor(e));
/** Três sugestões por pessoa; o botão mostra as próximas. */
function ideias(e        , id        )           {
  const i = e.js.findIndex((j) => j.id === id) + (e.vistas[id] ?? 0) * e.js.length + e.volta * 5;
  return [0, 1, 2].map((k) => e.sugestoes[(i * 3 + k) % e.sugestoes.length]);
}

function escrever(e        , agora        ) {
  e.fase = "escrever"; e.prazo = agora + seg(T_ESCREVER); e.historias = {}; e.fila = []; e.vez = 0; e.votos = {};
}
function votar(e        , agora        ) { e.fase = "votar"; e.prazo = agora + seg(e.historias[autor(e)].falada ? T_CONTAR : T_VOTAR); e.votos = {}; }
function acabar(e        ) {
  e.fase = "fim";
  e.vencedores = melhores(e.js, e.pontos);
  e.texto = e.vencedores.length
    ? `${e.vencedores.map((i) => nomeDe(e.js, i)).join(" e ")} ${e.vencedores.length > 1 ? "venceram" : "venceu"} com ${e.pontos[e.vencedores[0]]} ${e.pontos[e.vencedores[0]] === 1 ? "ponto" : "pontos"}!`
    : "Ninguém pontuou. As histórias ficaram guardadas.";
}
function proximaVolta(e        , agora        ) {
  e.volta++;
  if (e.volta >= e.voltas) acabar(e); else escrever(e, agora);
}
function fimDaEscrita(e        , s         , agora        ) {
  e.fila = s.embaralhar(Object.keys(e.historias));
  if (e.fila.length) votar(e, agora); else proximaVolta(e, agora);
}
function revelar(e        , agora        ) {
  const h = e.historias[autor(e)];
  for (const [quem, v] of Object.entries(e.votos)) {
    const alvo = Number(v) === h.mentira ? quem : autor(e);
    e.pontos[alvo] = (e.pontos[alvo] ?? 0) + 1;
  }
  e.fase = "revelar"; e.prazo = agora + seg(T_REVELAR);
}

export const jogo                 = {
  numero: 21,
  iniciar(js, op, s, agora) {
    return {
      js, juntos: estaoJuntos(op), fase: "escrever", prazo: agora + seg(T_ESCREVER), volta: 0, voltas: js.length <= 5 ? 2 : 1,
      sugestoes: s.embaralhar(daIdade(SUGESTOES, op.idade).map((x) => x.texto)), vistas: {}, historias: {}, fila: [], vez: 0,
      votos: {}, pontos: {}, vencedores: [], texto: "",
    };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "escrever" && a.tipo === "ideias") {
      e.vistas[id] = (e.vistas[id] ?? 0) + 1;
    } else if (e.fase === "escrever" && a.tipo === "historias") {
      if (e.historias[id]) throw new Recusa("Você já mandou as suas.");
      const v = a.v                                  ;
      const textos = ["v1", "v2", "m"].map((k) => {
        const t = v && typeof v === "object" ? v[k] : null;
        if (typeof t !== "string") throw new Recusa("Preencha as três.");
        return limparTexto(t, 80);
      });
      if (new Set(textos.map(normal)).size !== 3) throw new Recusa("Escreva três coisas diferentes.");
      const frases = s.embaralhar(textos);
      e.historias[id] = { frases, mentira: frases.indexOf(textos[2]) };
      if (Object.keys(e.historias).length === e.js.length) fimDaEscrita(e, s, agora);
    } else if (e.fase === "escrever" && a.tipo === "falar" && e.juntos) {
      if (e.historias[id]) throw new Recusa("Você já mandou as suas.");
      e.historias[id] = { frases: FALADAS, mentira: Number(lerEscolha(a, ["0", "1", "2"])), falada: true };
      if (Object.keys(e.historias).length === e.js.length) fimDaEscrita(e, s, agora);
    } else if (e.fase === "votar" && a.tipo === "voto") {
      if (id === autor(e)) throw new Recusa("A história é sua!");
      e.votos[id] = lerEscolha(a, ["0", "1", "2"]);
      if (Object.keys(e.votos).length === votantes(e).length) revelar(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "escrever") fimDaEscrita(e, s, agora);
    else if (e.fase === "votar") revelar(e, agora);
    else if (e.vez + 1 < e.fila.length) { e.vez++; votar(e, agora); }
    else proximaVolta(e, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "escrever") {
      if (e.historias[id]) return { titulo: "Enviado!", prazo: e.prazo, blocos: [{ t: "texto", v: "Espere os outros. Faça cara de anjo." }, { t: "segredo", titulo: "Sua mentira", v: fraseSecreta(e, id) }] };
      return {
        titulo: e.juntos ? "Pense em três histórias" : "Escreva sobre você", prazo: e.prazo, blocos: [
          ...(e.juntos ? [
            { t: "texto", v: "Duas verdades e uma mentira sobre você. Para contar em voz alta, só marque qual será a mentira:" },
            { t: "escolha", id: "falar", colunas: 3, opcoes: ["1ª", "2ª", "3ª"].map((rotulo, i) => ({ v: String(i), rotulo })) },
            { t: "texto", v: "Ou escreva as três:" }]            : []),
          { t: "campos", id: "historias", max: 80, botao: "Enviar", campos: [{ k: "v1", rotulo: "Verdade 1" }, { k: "v2", rotulo: "Verdade 2" }, { k: "m", rotulo: "Mentira" }] },
          { t: "texto", v: "Sem ideia? Fale sobre:" },
          { t: "lista", itens: ideias(e, id).map((texto) => ({ texto })) },
          { t: "botao", id: "ideias", rotulo: "Outras ideias" },
        ],
      };
    }
    if (e.fase === "votar") {
      const h = e.historias[autor(e)];
      if (id === autor(e)) return { titulo: h.falada ? "Conte as três, nessa ordem!" : "Leia em voz alta!", prazo: e.prazo, som: "tambor:" + e.volta + e.vez, blocos: [{ t: "lista", itens: h.frases.map((texto, i) => ({ texto: `${i + 1}. ${texto}` })) }, { t: "segredo", titulo: "Sua mentira", v: fraseSecreta(e, id), ajuda: "Conte as três com a mesma cara." }] };
      return { titulo: "Qual é a mentira?", prazo: e.prazo, blocos: [{ t: "texto", v: `Sobre ${nomeDe(e.js, autor(e))}:` }, { t: "escolha", id: "voto", marcada: e.votos[id], opcoes: h.frases.map((t, i) => ({ v: String(i), rotulo: t })) }] };
    }
    if (e.fase === "revelar") {
      const certa = e.historias[autor(e)].mentira;
      const enganados = Object.values(e.votos).filter((v) => Number(v) !== certa).length;
      const msg = id === autor(e) ? `Você enganou ${enganados}.` : !(id in e.votos) ? "Você não votou." : Number(e.votos[id]) === certa ? "Você acertou!" : "Você caiu!";
      return { titulo: "Revelação", prazo: e.prazo, som: msg.includes("acertou") ? "certo:" + e.vez : "errado:" + e.vez, blocos: [{ t: "texto", v: msg, tom: "grande" }] };
    }
    return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Fim de jogo", blocos: [{ t: "texto", v: e.texto }, placar(e.js, e.pontos)] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "escrever") return { titulo: "Duas verdades, uma mentira", prazo: e.prazo, blocos: [{ t: "texto", v: e.juntos ? "Pensem nas histórias, sem ninguém ver o celular." : "Escrevam no celular, sem ninguém ver.", tom: "grande" }, quemFalta(e.js, (i) => i in e.historias)] };
    if (e.fase === "votar" || e.fase === "revelar") {
      const h = e.historias[autor(e)];
      const rev = e.fase === "revelar";
      const frases        = { t: "lista", itens: h.frases.map((t, i) => ({
        texto: `${i + 1}. ${t}`,
        tom: rev ? (i === h.mentira ? ("ruim"         ) : ("bom"         )) : undefined,
        extra: rev ? `${i === h.mentira ? "MENTIRA" : "verdade"} · ${Object.values(e.votos).filter((v) => Number(v) === i).length} 🗳️` : undefined,
      })) };
      return {
        titulo: rev ? "A mentira era..." : `E aí, ${nomeDe(e.js, autor(e))}?`, prazo: e.prazo, som: (rev ? "aplauso:" : "tambor:") + e.volta + e.vez,
        blocos: [frases, rev ? placar(e.js, e.pontos) : quemFalta(votantes(e), (i) => i in e.votos)],
      };
    }
    return { titulo: "Fim das histórias", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placar(e.js, e.pontos)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  placar: (e) => pontosDe(e.js, e.pontos),
  segredos(e) {
    const ids = e.fase === "escrever" ? Object.keys(e.historias) : e.fase === "votar" ? [autor(e)] : [];
    return ids.map((i) => ({ texto: fraseSecreta(e, i), podem: [i] }));
  },
};
