// 30. Tribunal da Família: acusação absurda, defesa com prova maluca, júri no celular.
import { Recusa,                                                  } from "./contrato.js?v=e68027fb61";
import { ACUSACOES, PROVAS } from "./conteudo/tribunal-da-familia.js?v=e68027fb61";
import { daIdade, lerEscolha, melhores, nomeDe, placar, seg, pontosDe } from "./util.js?v=e68027fb61";

               
                                                                                                                              
                                                                                        
                                                                                                                        
  

const reu = (e        ) => e.ordem[e.rodada % e.ordem.length];
const acusador = (e        ) => e.ordem[(e.rodada + Math.floor(e.ordem.length / 2)) % e.ordem.length];
const juri = (e        ) => e.ordem.filter((i) => i !== reu(e) && i !== acusador(e));
const caso = (e        ) => e.casos[e.rodada];
const acusacao = (e        )        => ({ t: "texto", v: `${nomeDe(e.js, reu(e))} ${caso(e).acusacao}!`, tom: "grande" });
const prova = (e        ) => `Prova: ${caso(e).prova}`;

function mudar(e        , fase                , segundos        , agora        ) {
  e.fase = fase; e.prazo = agora + seg(segundos); e.prontos = [];
}
function julgar(e        , agora        ) {
  const v = Object.values(e.votos);
  const sim = v.filter((x) => x === "culpado").length;
  if (!v.length) { e.culpado = false; e.sentenca = "O júri cochilou. Ninguém ganha ponto."; }
  else {
    e.culpado = sim > v.length - sim; // empate: na dúvida, inocente
    const ganha = e.culpado ? acusador(e) : reu(e);
    e.pontos[ganha] = (e.pontos[ganha] ?? 0) + 1;
    e.sentenca = `${nomeDe(e.js, reu(e))} é ${e.culpado ? "CULPADO" : "INOCENTE"}! Ponto para ${nomeDe(e.js, ganha)}.`;
  }
  mudar(e, "sentenca", 9, agora);
}
function proxima(e        , agora        ) {
  if (e.rodada + 1 < e.casos.length) { e.rodada++; e.votos = {}; mudar(e, "ler", 15, agora); return; }
  e.fase = "fim";
  e.vencedores = melhores(e.js, e.pontos);
  e.texto = e.vencedores.length
    ? `Caso encerrado! ${e.vencedores.map((i) => nomeDe(e.js, i)).join(" e ")} ${e.vencedores.length > 1 ? "convenceram" : "convenceu"} o júri mais vezes.`
    : "Caso encerrado! O júri dormiu e ninguém levou ponto.";
}

export const jogo                 = {
  numero: 30,
  iniciar(js, op, s, agora) {
    const n = js.length;
    const rodadas = n < 6 ? n * 2 : Math.min(n, 10);
    const a = s.varios(daIdade(ACUSACOES, op.idade), rodadas), p = s.varios(daIdade(PROVAS, op.idade), rodadas);
    return {
      js, ordem: s.embaralhar(js.map((j) => j.id)), casos: a.map((x, i) => ({ acusacao: x.texto, prova: p[i].texto })), rodada: 0,
      votos: {}, pontos: {}, prontos: [], sentenca: "", culpado: false, fase: "ler", prazo: agora + seg(15), vencedores: [], texto: "",
    };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "ler" && a.tipo === "pronto") {
      if (id !== reu(e) && id !== acusador(e)) throw new Recusa("Espere a sua hora.");
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length === 2) mudar(e, "acusacao", 30, agora);
    } else if (e.fase === "acusacao" && a.tipo === "falei") {
      if (id !== acusador(e)) throw new Recusa("Quem fala agora é a acusação.");
      mudar(e, "defesa", 30, agora);
    } else if (e.fase === "defesa" && a.tipo === "falei") {
      if (id !== reu(e)) throw new Recusa("Quem fala agora é a defesa.");
      mudar(e, "juri", 30, agora);
    } else if (e.fase === "juri" && a.tipo === "voto") {
      if (!juri(e).includes(id)) throw new Recusa("Só o júri vota.");
      e.votos[id] = lerEscolha(a, ["culpado", "inocente"]);
      if (juri(e).every((i) => i in e.votos)) julgar(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "ler") mudar(e, "acusacao", 30, agora);
    else if (e.fase === "acusacao") mudar(e, "defesa", 30, agora);
    else if (e.fase === "defesa") mudar(e, "juri", 30, agora);
    else if (e.fase === "juri") julgar(e, agora);
    else proxima(e, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Caso encerrado", blocos: [{ t: "texto", v: e.texto }] };
    const r = reu(e), ac = acusador(e);
    const segredo        = { t: "segredo", titulo: "Sua prova maluca", v: prova(e), ajuda: "Use esta prova na sua defesa, muito sério." };
    if (e.fase === "ler") {
      if (id === r) return { titulo: "Você é o réu!", prazo: e.prazo, som: "susto:" + e.rodada, blocos: [acusacao(e), segredo, { t: "botao", id: "pronto", rotulo: "Já vi", off: e.prontos.includes(id) }] };
      if (id === ac) return { titulo: "Você acusa!", prazo: e.prazo, blocos: [acusacao(e), { t: "texto", v: "Pense como convencer o júri." }, { t: "botao", id: "pronto", rotulo: "Estou pronto", off: e.prontos.includes(id) }] };
      return { titulo: "Você é do júri", prazo: e.prazo, blocos: [{ t: "emoji", v: "⚖️" }, { t: "texto", v: "Ouça os dois lados antes de decidir." }] };
    }
    if (e.fase === "acusacao") {
      if (id === ac) return { titulo: "Acuse!", prazo: e.prazo, blocos: [acusacao(e), { t: "botao", id: "falei", rotulo: "Já falei" }] };
      if (id === r) return { titulo: "Fique calmo", prazo: e.prazo, blocos: [segredo] };
      return { titulo: "Ouça a acusação", prazo: e.prazo, blocos: [{ t: "emoji", v: "👂" }] };
    }
    if (e.fase === "defesa") {
      if (id === r) return { titulo: "Defenda-se!", prazo: e.prazo, blocos: [{ t: "texto", v: prova(e), tom: "grande" }, { t: "botao", id: "falei", rotulo: "Já falei" }] };
      return { titulo: "Ouça a defesa", prazo: e.prazo, blocos: [{ t: "emoji", v: "👂" }] };
    }
    if (e.fase === "juri") {
      if (juri(e).includes(id)) return { titulo: "Dê o seu voto", prazo: e.prazo, blocos: [{ t: "escolha", id: "voto", marcada: e.votos[id], colunas: 2, opcoes: [
        { v: "culpado", rotulo: "Culpado", emoji: "🔨", cor: "#ff6b5e" }, { v: "inocente", rotulo: "Inocente", emoji: "😇", cor: "#5ed3b8" }] }] };
      return { titulo: "O júri decide", prazo: e.prazo, blocos: [{ t: "emoji", v: "🤞" }] };
    }
    return { titulo: e.culpado ? "Culpado!" : "Sentença", prazo: e.prazo, blocos: [{ t: "texto", v: e.sentenca }] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "Caso encerrado", som: "aplauso", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placar(e.js, e.pontos)] };
    const r = reu(e), ac = acusador(e);
    const lados        = { t: "jogadores", itens: [{ id: ac, nota: "acusa", destaque: e.fase === "acusacao" }, { id: r, nota: "réu", destaque: e.fase === "defesa" }] };
    if (e.fase === "ler") return { titulo: `Caso ${e.rodada + 1} de ${e.casos.length}`, prazo: e.prazo, som: "susto:" + e.rodada, fundo: "perigo", blocos: [acusacao(e), lados] };
    if (e.fase === "acusacao") return { titulo: `Acusa: ${nomeDe(e.js, ac)}`, prazo: e.prazo, blocos: [acusacao(e), lados] };
    if (e.fase === "defesa") return { titulo: `Defende: ${nomeDe(e.js, r)}`, prazo: e.prazo, som: "tambor:" + e.rodada, blocos: [{ t: "texto", v: prova(e), tom: "grande" }, lados] };
    if (e.fase === "juri") return { titulo: "O júri vota", prazo: e.prazo, blocos: [acusacao(e), { t: "jogadores", itens: juri(e).map((i) => ({ id: i, nota: i in e.votos ? "votou" : "pensando", apagado: !(i in e.votos) })) }] };
    return { titulo: "Sentença", prazo: e.prazo, som: "tambor:s" + e.rodada, fundo: e.culpado ? "perigo" : "festa", blocos: [
      { t: "emoji", v: e.culpado ? "🔨" : "😇" }, { t: "texto", v: e.sentenca, tom: "grande" }, placar(e.js, e.pontos)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  faltam: (e) => (e.fase === "ler" ? [acusador(e), reu(e)].filter((i) => !e.prontos.includes(i)) : e.fase === "acusacao" ? [acusador(e)] : e.fase === "defesa" ? [reu(e)] : e.fase === "juri" ? juri(e).filter((i) => !(i in e.votos)) : []),
  placar: (e) => pontosDe(e.js, e.pontos),
  segredos: (e) => (e.fase === "ler" || e.fase === "acusacao" ? [{ texto: prova(e), podem: [reu(e)] }] : []),
};
