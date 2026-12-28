// 24. Bomba na Roda: diga uma palavra e passe. O pavio é secreto e não aparece em nenhuma tela.
import { Recusa,                                                                } from "./contrato.js?v=2917761bb5";
import { TEMAS } from "./conteudo/bomba-na-roda.js?v=2917761bb5";
import { daIdade, lerEscolha, nomeDe, seg } from "./util.js?v=2917761bb5";

               
                                                                                                                      
                                                                                                                               
                                                                                                                                                                                            
  

const FRASE_ACEL = "Você é o ACELERADOR secreto";
const FRASE_COMUM = "Você não tem poder nenhum nesta roda";
const T_BUM = 10, T_MIN_NA_MAO = 1.5;

const vivos = (e        ) => e.js.filter((j) => e.vidas[j.id] > 0);
const tema = (e        ) => e.temas[e.rodada % e.temas.length];
const alvos = (e        ) => vivos(e).filter((j) => j.id !== e.com && (j.id !== e.de || vivos(e).length === 2));
/** Quantas pessoas precisam reclamar para a bomba voltar: a maioria, sem contar quem mandou. */
const precisa = (e        ) => Math.floor((vivos(e).length - 1) / 2) + 1;
/** Com 2 na roda não há juiz: quem recebeu devolveria sempre. */
const podeReclamar = (e        , id        ) => !!e.de && id !== e.de && vivos(e).length > 2;

function rodada(e        , com        , s         , agora        ) {
  e.fase = "bomba"; e.com = com; e.de = null; e.desde = agora; e.contra = []; e.palpites = {};
  e.estoura = agora + seg(s.int(25, 65));
}
function estourar(e        , agora        ) {
  e.vidas[e.com]--;
  for (const [quem, alvo] of Object.entries(e.palpites)) if (alvo === e.com) e.acertos[quem] = (e.acertos[quem] ?? 0) + 1;
  e.fase = "bum"; e.prazo = agora + seg(T_BUM);
}
function seguir(e        , s         , agora        ) {
  const resto = vivos(e);
  if (resto.length > 1) {
    e.rodada++;
    return rodada(e, e.vidas[e.com] > 0 ? e.com : s.um(resto).id, s, agora);
  }
  e.fase = "fim";
  e.vencedores = resto.map((j) => j.id);
  e.texto = `${resto[0].nome} sobreviveu à bomba depois de ${e.rodada + 1} estouros!`;
}

const roda = (e        )        => ({
  t: "jogadores",
  itens: e.js.map((j) => ({ id: j.id, nota: e.vidas[j.id] > 0 ? "❤️".repeat(e.vidas[j.id]) : "fora", apagado: e.vidas[j.id] <= 0, destaque: j.id === e.com && e.fase !== "fim" })),
});

export const jogo                 = {
  numero: 24,
  iniciar(js, op, s, agora) {
    const vidas = js.length <= 4 ? 3 : js.length <= 7 ? 2 : 1;
    const e         = {
      js, temas: s.embaralhar(daIdade(TEMAS, op.idade).map((t) => t.tema)), rodada: 0, vidas: Object.fromEntries(js.map((j) => [j.id, vidas])),
      acelerador: s.um(js).id, sopros: [], fase: "bomba", prazo: 0, estoura: 0, com: "", de: null, desde: 0, passes: 0,
      contra: [], palpites: {}, acertos: {}, vencedores: [], texto: "", semTempo: op.semTempo,
    };
    rodada(e, s.um(js).id, s, agora);
    return e;
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase !== "bomba") throw new Recusa("Agora não dá.");
    if (a.tipo === "passar") {
      if (id !== e.com) throw new Recusa("A bomba não está com você.");
      const alvo = lerEscolha(a, alvos(e).map((j) => j.id));
      if (!e.semTempo && agora - e.desde < seg(T_MIN_NA_MAO)) throw new Recusa("Diga a palavra primeiro.");
      e.de = id; e.com = alvo; e.desde = agora; e.passes++; e.contra = [];
    } else if (a.tipo === "naovaleu") {
      if (!e.de || !podeReclamar(e, id)) throw new Recusa("Não há passe para contestar.");
      if (e.contra.includes(id)) throw new Recusa("Você já reclamou.");
      e.contra.push(id);
      // a maioria decidiu: a bomba volta para quem repetiu
      if (e.contra.length >= precisa(e) && e.semTempo) { e.com = e.de; estourar(e, agora); } // sem pavio, errar é que estoura
      else if (e.contra.length >= precisa(e)) { e.com = e.de; e.de = null; e.desde = agora; e.passes++; e.contra = []; }
    } else if (a.tipo === "naosei" && e.semTempo) {
      if (id !== e.com) throw new Recusa("A bomba não está com você.");
      estourar(e, agora);
    } else if (a.tipo === "soprar" && !e.semTempo) {
      // o botão é igual para todo mundo; só o do acelerador faz efeito
      if (e.sopros.includes(id)) throw new Recusa("Você já soprou.");
      e.sopros.push(id);
      if (id === e.acelerador) e.estoura = Math.min(e.estoura, agora + Math.max(seg(3), Math.floor((e.estoura - agora) / 3)));
    } else if (a.tipo === "palpite") {
      if (e.vidas[id] > 0) throw new Recusa("Só quem saiu dá palpite.");
      if (id in e.palpites) throw new Recusa("Você já deu seu palpite.");
      e.palpites[id] = lerEscolha(a, vivos(e).map((j) => j.id));
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "bomba" && agora >= e.estoura) estourar(e, agora);
    else if (e.fase === "bum" && agora >= e.prazo) seguir(e, s, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Bum! Fim de jogo", blocos: [{ t: "texto", v: e.texto }, ...(e.acertos[id] ? [{ t: "texto"         , v: `Seus palpites certos: ${e.acertos[id]}` }] : [])] };
    const eu = e.vidas[id];
    // Sem pavio não há o que soprar: o acelerador fica de fora desta partida.
    const carta               = e.semTempo ? null : {
      t: "segredo", titulo: "Seu papel", v: id === e.acelerador ? FRASE_ACEL : FRASE_COMUM,
      ajuda: id === e.acelerador ? "Toque em Soprar o pavio para ele queimar bem mais rápido. Uma vez só." : "Soprar o pavio não muda nada para você. Mas faça suspense.",
    };
    if (e.fase === "bum") return {
      titulo: id === e.com ? "BUM! Foi em você" : "BUM!", prazo: e.prazo, fundo: "perigo", som: "susto:" + e.rodada,
      blocos: [{ t: "emoji", v: "💥" }, { t: "texto", v: eu > 0 ? `Suas vidas: ${eu}` : "Você saiu, mas ainda dá palpite e reclama." }, ...(carta ? [carta] : [])],
    };
    const poder          = !carta ? [] : [{ t: "botao", id: "soprar", rotulo: "Soprar o pavio", off: e.sopros.includes(id) }, carta];
    const reclamar          = podeReclamar(e, id) ? [{ t: "botao", id: "naovaleu", rotulo: "Não valeu! Repetiu", off: e.contra.includes(id) }] : [];
    if (id === e.com) return {
      titulo: "A bomba é sua!", som: "tique:" + e.passes, fundo: "perigo", blocos: [
        { t: "texto", v: `Diga em voz alta: ${tema(e)}`, tom: "grande" },
        { t: "texto", v: "Depois, mande para:" },
        { t: "escolha", id: "passar", colunas: 2, opcoes: alvos(e).map((j) => ({ v: j.id, rotulo: j.nome, jogador: j.id })) },
        ...(e.semTempo ? [{ t: "botao", id: "naosei", rotulo: "Não sei outra palavra", cor: "#8fa3c4" }         ] : []), ...reclamar, ...poder,
      ],
    };
    const blocos          = [{ t: "texto", v: `Tema: ${tema(e)}` }, { t: "texto", v: `Bomba com ${nomeDe(e.js, e.com)}.` }, ...reclamar];
    if (eu <= 0) blocos.push(
      { t: "texto", v: "Quem vai explodir?" },
      { t: "escolha", id: "palpite", colunas: 2, marcada: e.palpites[id], opcoes: vivos(e).map((j) => ({ v: j.id, rotulo: j.nome, jogador: j.id, off: id in e.palpites })) },
    );
    blocos.push(...poder);
    return { titulo: eu > 0 ? "Fique de olho" : "Você é da torcida", blocos };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "Fim da roda", som: "fim", fundo: "festa", blocos: [{ t: "emoji", v: "🏆" }, { t: "texto", v: e.texto, tom: "grande" }, roda(e)] };
    if (e.fase === "bum") return { titulo: "BUM!", prazo: e.prazo, fundo: "perigo", som: "susto:" + e.rodada, blocos: [{ t: "emoji", v: "💥" }, { t: "texto", v: `Estourou com ${nomeDe(e.js, e.com)}!`, tom: "grande" }, roda(e)] };
    return {
      titulo: `Bomba com ${nomeDe(e.js, e.com)}`, som: "tique:" + e.passes, fundo: "noite", blocos: [
        { t: "emoji", v: "💣" },
        { t: "texto", v: tema(e), tom: "grande" },
        { t: "texto", v: e.semTempo ? "Sem pavio: a bomba estoura com quem repetir ou não souber." : "Não vale repetir palavra." },
        roda(e),
      ],
    };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  espera: (e) => (e.fase === "bum" ? e.prazo : e.semTempo ? e.estoura : null), // com tempo, a hora do estouro é segredo
  faltam: (e) => (e.fase === "bomba" ? [e.com] : []),
  segredos(e) {
    if (e.fase === "fim" || e.semTempo) return [];
    return [
      { texto: FRASE_ACEL, podem: [e.acelerador] },
      { texto: FRASE_COMUM, podem: e.js.map((j) => j.id).filter((i) => i !== e.acelerador) },
    ];
  },
};
