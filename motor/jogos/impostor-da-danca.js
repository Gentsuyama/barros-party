// 16. Impostor da Dança: todos sabem que dança fazer, menos um. Dançam de 3 a 4 por vez; no fim, o voto.
import { PALCO, Recusa,                                     } from "./contrato.js?v=02de06fb7f";
import { abrirTurno, acabar, calibrar, fabricar, mudar,           } from "./camera.js?v=02de06fb7f";
import { DANCAS } from "./conteudo/impostor-da-danca.js?v=02de06fb7f";
import { daIdade, escolhaDeJogador, lerEscolha, nomeDe, quemFalta } from "./util.js?v=02de06fb7f";

                                                                                                                                                                                                         

const DISFARCE = "DISFARCE!";

/** De 3 a 4 por vez. Com 5 pessoas não dá para dividir: uma sorteada dança de novo. */
export function dividir(ids          , s         )             {
  const fila = s.embaralhar(ids);
  if (fila.length === 5) fila.push(s.um(fila.slice(0, 3)));
  const n = Math.ceil(fila.length / 4);
  return Array.from({ length: n }, (_, g) => fila.filter((_, i) => i % n === g)).map((g) => [...new Set(g)]);
}
function montarGrupos(ids          , s         )             {
  const voltas = ids.length === 4 ? 6 : ids.length <= 8 ? 4 : 3;
  return Array.from({ length: voltas }, () => {
    let g            ;
    do g = dividir(ids, s); while (g.some((x) => x.length < 3)); // com 5, a repetida pode cair no mesmo grupo
    return g;
  }).flat();
}
function ler(e        , agora        ) {
  e.rodada++; e.prontos = [];
  abrirTurno(e.cam, e.grupos[e.vez]);
  mudar(e, "ler", 15, agora);
}
function apurar(e        ) {
  // O voto do impostor não conta (e ninguém é avisado). Vence quem convenceu a maioria.
  const votos = Object.entries(e.votos).filter(([quem]) => quem !== e.impostor);
  const certos = votos.filter(([, em]) => em === e.impostor).length;
  const grupo = certos > 0 && certos * 2 >= votos.length;
  const nome = nomeDe(e.js, e.impostor);
  const animado = Object.keys(e.animo).sort((a, b) => e.animo[b][0] / e.animo[b][1] - e.animo[a][0] / e.animo[a][1])[0];
  acabar(e, e.js.map((j) => j.id).filter((id) => (id === e.impostor) !== grupo),
    (grupo ? `Pegaram! ${nome} só copiava os passos.` : `${nome} enganou a maioria: dançou sem saber nada!`) + (animado ? ` Prêmio pé de valsa: ${nomeDe(e.js, animado)}.` : ""));
}

export const jogo = fabricar        ({
  numero: 16, cena: "danca", detector: "corpo", soPalco: true, medida: { n: 1, max: 100 },
  novo(js, op, s) {
    const ids = js.map((j) => j.id), grupos = montarGrupos(ids, s);
    return { impostor: s.um(ids), grupos, dancas: s.varios(daIdade(DANCAS, op.idade).map((d) => DANCAS.indexOf(d)), grupos.length), vez: 0, prontos: [], votos: {}, animo: {}, semente: s.int(1, 9999) };
  },
  abrir: (e, agora) => ler(e, agora),
  comecar: (e, agora) => mudar(e, "danca", e.js.length === 4 ? 30 : 25, agora),
  receber(e, m) {
    if (e.fase === "danca") for (const { id, n: [v] } of m) { const a = (e.animo[id] ??= [0, 0]); a[0] += v; a[1]++; }
  },
  agir(e, id, a, agora) {
    if (id === PALCO) return false;
    if (e.fase === "ler" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length === e.js.length) calibrar(e, agora);
      return true;
    }
    if (e.fase === "votar" && a.tipo === "voto") {
      const v = lerEscolha(a, e.js.map((j) => j.id).filter((x) => x !== id));
      e.votos[id] = v;
      if (Object.keys(e.votos).length === e.js.length) apurar(e);
      return true;
    }
    if (a.tipo === "pronto" || a.tipo === "voto") throw new Recusa("Agora não dá.");
    return false;
  },
  passar(e, agora) {
    if (e.fase === "ler") return calibrar(e, agora);
    if (e.fase === "danca") {
      if (++e.vez < e.grupos.length) return ler(e, agora);
      return mudar(e, "votar", 75, agora);
    }
    apurar(e);
  },
  para: (e) => e.fase === "ler" || e.fase === "votar",
  faltam: (e) => (e.fase === "ler" ? e.js.filter((j) => !e.prontos.includes(j.id)).map((j) => j.id) : e.fase === "votar" ? e.js.filter((j) => !(j.id in e.votos)).map((j) => j.id) : null),
  placar: () => undefined, // aqui não há pontos, só o voto
  titulo: (e) => (e.fase === "ler" ? "Leiam o celular em segredo" : e.fase === "danca" ? "Quem está copiando?" : "Quem é o impostor?"),
  som: (e) => (e.fase === "danca" ? `tambor:${e.rodada}` : e.fase === "ler" ? `tique:${e.rodada}` : undefined),
  fundo: (e) => (e.fase === "danca" ? "festa" : e.fase === "votar" ? "perigo" : undefined),
  dados: (e) => ({ total: e.grupos.length, semente: e.semente + e.rodada, prontos: e.fase === "ler" ? e.prontos.length : 0, gente: e.js.length }),
  // Igual para todos por fora: só o texto escondido muda.
  celular(e, id)       {
    if (e.fase === "votar") return { titulo: "Quem é o impostor?", prazo: e.prazo, blocos: [escolhaDeJogador("voto", e.js.filter((j) => j.id !== id), e.votos[id])] };
    const carta        = { t: "segredo", titulo: "Instrução secreta", v: id === e.impostor ? DISFARCE : DANCAS[e.dancas[e.vez]].v, ajuda: id === e.impostor ? "Você é o IMPOSTOR. Espere um segundo e copie." : "Dance assim, sem falar o que é." };
    const dentro = e.cam.lugares.includes(id);
    const aviso = dentro ? `Você dança agora, na marca ${e.cam.lugares.indexOf(id) + 1}.` : "Agora você só observa quem está copiando.";
    const blocos          = [{ t: "texto", v: aviso }, carta];
    if (e.fase === "ler") blocos.push({ t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) });
    if (e.fase === "calibrar" && e.cam.demora) blocos.push({ t: "botao", id: "pular", rotulo: "Pular este jogo" });
    if (e.fase === "danca" && !dentro) blocos.push({ t: "botao", id: "torcer", rotulo: "👏 Torcer" });
    return { titulo: dentro ? "Vai dançar!" : "Olho vivo!", prazo: e.prazo, blocos };
  },
  palco: (e) => (e.fase === "votar" ? { titulo: "Quem é o impostor?", prazo: e.prazo, fundo: "perigo", som: "susto", blocos: [{ t: "texto", v: "Conversem e votem no celular.", tom: "grande" }, quemFalta(e.js, (i) => i in e.votos)] } : null),
  segredos(e) {
    if (e.fase === "votar") return [{ texto: "Você é o IMPOSTOR", podem: [e.impostor] }];
    return [
      { texto: DANCAS[e.dancas[e.vez]].v, podem: e.js.map((j) => j.id).filter((i) => i !== e.impostor) },
      { texto: DISFARCE, podem: [e.impostor] }, { texto: "Você é o IMPOSTOR", podem: [e.impostor] },
    ];
  },
});
