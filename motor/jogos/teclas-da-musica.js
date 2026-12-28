// 46. Teclas da Música: as teclas caem no ritmo de uma música de verdade, e cada um toca no seu celular.
// O aparelho do DJ ouve o trecho, escreve as teclas e manda; aqui ficam as fases, a conferência e os pontos.
import { Recusa,                                                                          } from "./contrato.js?v=76cacd76d3";
import { limparTexto, melhores, nomeDe, placar, seg, pontosDe } from "./util.js?v=76cacd76d3";

                                                            
                                       // ms, pista 0..3, nível 1..3
                                                            
               
                                                                                                                                                
                                                                                 
                                                                                                                                                                       
  
const ESCOLHER = 90, CARREGAR = 40, CONTAGEM = 4000, NOTA = 20, MAX_TECLAS = 260;
const inteiro = (v         , a        , b        )              => Number.isInteger(v) && (v          ) >= a && (v          ) <= b;

function lerTeclas(v         )          {
  let antes = -1;
  const bom = Array.isArray(v) && v.length >= 8 && v.length <= MAX_TECLAS && v.every((x) => {
    const ok = Array.isArray(x) && x.length === 3 && inteiro(x[0], 0, 31_000) && x[0] > antes && inteiro(x[1], 0, 3) && inteiro(x[2], 1, 3);
    if (ok) antes = x[0];
    return ok;
  });
  if (!bom) throw new Recusa("Não consegui ouvir essa música. Escolha outra.");
  return (v           ).map(([a, b, c]) => [a, b, c]);
}
function escolher(e        , agora        ) {
  e.fase = "escolher"; e.de = agora; e.prazo = agora + seg(ESCOLHER); e.musica = null; e.teclas = [];
}
function comecar(e        , agora        ) {
  e.fase = "tocar"; e.de = agora; e.t0 = agora + CONTAGEM; e.prazo = e.t0 + e.teclas.at(-1) [0] + 2500;
  e.anda = Object.fromEntries(e.js.map((j) => [j.id, { pts: 0, combo: 0, melhor: 0 }]));
}
function acabar(e        ) {
  e.fase = "fim"; e.vencedores = melhores(e.js, e.pontos);
  const n = e.vencedores.map((i) => nomeDe(e.js, i)).join(" e ");
  e.texto = !e.vencedores.length ? "Ninguém tocou desta vez. Mais uma?" : e.js.length === 1 ? `${n} fez ${e.pontos[e.vencedores[0]]} pontos!`
    : e.vencedores.length > 1 ? `Empate! ${n}, com ${e.pontos[e.vencedores[0]]} pontos.` : `${n} venceu com ${e.pontos[e.vencedores[0]]} pontos!`;
}
function proxima(e        , agora        ) {
  if (e.rodada >= e.total) return acabar(e);
  e.rodada++; e.dj = (e.dj + 1) % e.js.length;
  escolher(e, agora);
}
/** Quem deixa o som sair sem a pessoa pedir: a TV na festa, só o DJ quando há só celulares, e todos à distância. */
const soa = (e        , id               ) => (e.op.modo === "festa" ? id === null : e.op.modo === "so-celulares" ? id === e.js[e.dj].id : id !== null);

function especial(e        , id               )        {
  const base = { fase: e.fase, rodada: e.rodada, total: e.total, dj: e.js[e.dj].id, musica: e.musica, som: soa(e, id), prazo: e.prazo };
  if (e.fase === "escolher") return { t: "especial", nome: "teclas", dados: { ...base, tocadas: e.tocadas } };
  // O placar ao vivo só vai para a tela grande; cada celular já sabe o que tocou.
  return { t: "especial", nome: "teclas", dados: { ...base, teclas: e.teclas, t0: e.t0, nivel: id ? e.nivel[id] : 2, pronto: id ? e.pronto.includes(id) : false, ...(id ? {} : { anda: e.anda, prontos: e.pronto.length, gente: e.js.length }) } };
}
const resumo = (e        )        => ({ t: "lista", itens: [...e.js].sort((a, b) => (e.anda[b.id]?.pts ?? 0) - (e.anda[a.id]?.pts ?? 0)).map((j) => ({ texto: j.nome, jogador: j.id, extra: `+${e.anda[j.id]?.pts ?? 0} · total ${e.pontos[j.id]}` })) });

export const jogo                 = {
  numero: 46,
  iniciar(js, op, s, agora) {
    const e = { js, op, rodada: 1, total: 1, // uma música por partida; quem quer outra toca em jogar de novo
       dj: s.int(0, js.length - 1), faltas: 0, t0: 0, pronto: [], anda: {}, tocadas: [], texto: "", vencedores: [],
      nivel: Object.fromEntries(js.map((j) => [j.id, j.faixa === 8 ? 1 : 2])), pontos: Object.fromEntries(js.map((j) => [j.id, 0])) }                     ;
    escolher(e, agora);
    return e;
  },
  agir(e, id, a      , _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Só quem joga.");
    if (a.tipo === "musica") {
      if (e.fase !== "escolher") throw new Recusa("A música já foi escolhida.");
      if (e.js[e.dj].id !== id) throw new Recusa("Quem escolhe é o DJ da vez.");
      const v = a.v                                  ;
      if (typeof v !== "object" || !v || !inteiro(v.id, 1, 1e15) || typeof v.nome !== "string" || typeof v.artista !== "string") throw new Recusa("Escolha uma música.");
      const teclas = lerTeclas(v.teclas), musica = { id: v.id, nome: limparTexto(v.nome, 80), artista: limparTexto(v.artista, 80) };
      Object.assign(e, { musica, teclas, fase: "carregar", de: agora, prazo: agora + seg(CARREGAR), pronto: [], faltas: 0, anda: {} });
      e.tocadas.push(musica.id);
      return;
    }
    if (a.tipo === "nivel") {
      if (e.fase !== "carregar" || e.pronto.includes(id)) throw new Recusa("Agora não dá para trocar.");
      if (!inteiro(a.v, 1, 3)) throw new Recusa("Escolha fácil, normal ou difícil.");
      e.nivel[id] = a.v;
      return;
    }
    if (a.tipo === "pronto") {
      if (e.fase !== "carregar") throw new Recusa("Agora não.");
      if (!e.pronto.includes(id)) e.pronto.push(id);
      if (e.pronto.length === e.js.length) comecar(e, agora);
      return;
    }
    if (a.tipo === "toque") { // o que já tocou até aqui: pontos de 0 a 1000, sequência e melhor sequência
      const v = a.v             ;
      if (!Array.isArray(v) || v.length !== 3 || !inteiro(v[0], 0, 1000) || !inteiro(v[1], 0, MAX_TECLAS) || !inteiro(v[2], 0, MAX_TECLAS)) throw new Recusa("Placar inválido.");
      if (e.fase !== "tocar") return; // chegou depois do fim: não é erro de ninguém
      const x = e.anda[id];
      // Ninguém passa do que a música já deu até agora (com folga para o relógio).
      const teto = Math.ceil((1000 * e.teclas.filter((t) => t[2] <= e.nivel[id] && e.t0 + t[0] <= agora + 600).length) / Math.max(1, e.teclas.filter((t) => t[2] <= e.nivel[id]).length));
      e.anda[id] = { pts: Math.max(x.pts, Math.min(teto, v[0])), combo: v[1], melhor: Math.max(x.melhor, v[2]) };
      return;
    }
    if (a.tipo === "proxima") {
      if (e.fase !== "nota") throw new Recusa("Agora não.");
      return proxima(e, agora);
    }
    throw new Recusa("Ação desconhecida.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "escolher") {
      if (++e.faltas >= Math.max(2, e.js.length)) return acabar(e); // ninguém escolheu nada
      e.dj = (e.dj + 1) % e.js.length;
      return escolher(e, agora);
    }
    if (e.fase === "carregar") return comecar(e, agora);
    if (e.fase === "tocar") {
      for (const j of e.js) e.pontos[j.id] += e.anda[j.id].pts;
      e.fase = "nota"; e.de = agora; e.prazo = agora + seg(NOTA);
      return;
    }
    proxima(e, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Fim do show!", semMesa: true, blocos: [{ t: "texto", v: e.texto }, placar(e.js, e.pontos)] };
    if (e.fase === "nota") {
      const x = e.anda[id];
      return { titulo: x.pts >= 900 ? "Que show!" : x.pts >= 600 ? "Mandou bem!" : "Boa!", prazo: e.prazo, som: `aplauso:${e.rodada}`, semMesa: true, blocos: [
        { t: "texto", v: `+${x.pts} pontos. Maior sequência: ${x.melhor}`, tom: "grande" }, resumo(e), { t: "botao", id: "proxima", rotulo: e.rodada < e.total ? "Próxima música" : "Ver quem venceu" }] };
    }
    const dj = e.js[e.dj];
    if (e.fase === "escolher" && dj.id !== id) return { titulo: `Música ${e.rodada} de ${e.total}`, prazo: e.prazo, semMesa: true, blocos: [{ t: "emoji", v: "🎧" }, { t: "texto", v: `${dj.nome} é DJ e está escolhendo a música.`, tom: "grande" }, { t: "texto", v: "Peça a sua preferida!" }] };
    return { titulo: e.fase === "escolher" ? "Você é DJ! Escolha a música" : e.fase === "carregar" ? "Prepare os dedos" : undefined, prazo: e.fase === "tocar" ? undefined : e.prazo, semMesa: true, blocos: [especial(e, id)] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "fim") return { titulo: "Fim do show!", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placar(e.js, e.pontos)] };
    if (e.fase === "nota") return { titulo: `${e.musica .nome}`, prazo: e.prazo, fundo: "festa", som: `aplauso:${e.rodada}`, blocos: [resumo(e)] };
    if (e.fase === "escolher") return { titulo: `Música ${e.rodada} de ${e.total}`, prazo: e.prazo, fundo: "festa", blocos: [{ t: "emoji", v: "🎧" }, { t: "texto", v: `${e.js[e.dj].nome} é DJ e está escolhendo a música.`, tom: "grande" }] };
    return { titulo: e.fase === "carregar" ? "Preparem os dedos" : undefined, prazo: e.fase === "carregar" ? e.prazo : undefined, fundo: "festa", blocos: [especial(e, null)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  relogioCorre: (e) => e.fase === "tocar", // a música toca; o resto espera a turma
  faltam: (e) => (e.fase === "escolher" ? [e.js[e.dj].id] : e.fase === "carregar" ? e.js.filter((j) => !e.pronto.includes(j.id)).map((j) => j.id) : e.fase === "tocar" ? e.js.map((j) => j.id) : []),
  placar: (e) => pontosDe(e.js, e.pontos),
  segredos: () => [],
  bot(e, id, s, agora) {
    if (!e.js.some((j) => j.id === id)) return null; // a TV só mostra
    if (e.fase === "escolher") return e.js[e.dj].id !== id ? null : { tipo: "musica", v: { id: 1440881708, nome: "Música de teste", artista: "Robô", teclas: Array.from({ length: 60 }, (_, i) => [400 + i * 450, s.int(0, 3), 1 + (i % 3)]) } };
    if (e.fase === "carregar") return e.pronto.includes(id) ? null : { tipo: "pronto" };
    if (e.fase === "tocar" && agora > e.t0) return { tipo: "toque", v: [s.int(0, 1000), s.int(0, 30), s.int(0, 40)] };
    return null;
  },
};
