// 26. Stop: letra sorteada, seis temas. Quem completa tudo dá STOP; o grupo recusa o que não vale.
import { Recusa,                                                    } from "./contrato.js?v=02de06fb7f";
import { LETRAS, TEMAS } from "./conteudo/stop.js?v=02de06fb7f";
import { daIdade, lerEscolhas, limparTexto, melhores, nomeDe, normal, placar, quemFalta, seg, pontosDe } from "./util.js?v=02de06fb7f";

               
                                                                                                                                 
                                                                                                                                  
                                                                                                                                      
  

const RODADAS = 6, TEMAS_POR_RODADA = 6, MAX = 25, ESCREVER = 90, FOLGA = 10;

const letra = (e        ) => e.letras[e.rodada];
const temas = (e        ) => e.temas[e.rodada];
const comeca = (e        , texto        ) => normal(texto).startsWith(letra(e).toLowerCase());
/** Mesma resposta: sem acento, espaço nem "s" do fim. */
export const chave = (s        ) => normal(s).replace(/ /g, "").replace(/(..)s$/, "$1");

                                                                           
/** As respostas com a letra certa, juntando as iguais. */
function unicas(e        )          {
  const m = new Map               ();
  temas(e).forEach((_, i) => {
    for (const j of e.js) {
      const texto = e.respostas[j.id]?.[i];
      if (!texto || !comeca(e, texto)) continue;
      const v = `${i}|${chave(texto)}`;
      const u = m.get(v);
      if (u) u.autores.push(j.id);
      else m.set(v, { v, tema: i, texto, autores: [j.id] });
    }
  });
  return [...m.values()];
}
const completo = (e        , id        ) => !!e.respostas[id]?.every((x) => x && comeca(e, x));
const alheias = (e        , id        ) => e.lista.filter((u) => !u.autores.includes(id));
const juizes = (e        ) => e.js.filter((j) => alheias(e, j.id).length);

function julgar(e        , agora        ) {
  e.lista = unicas(e); // calculada uma vez: as telas só consultam
  if (!e.lista.length || !juizes(e).length) return pontuar(e, agora);
  e.fase = "julgar"; e.prazo = agora + seg(45); e.votos = {};
}
function pontuar(e        , agora        ) {
  e.ganhos = {}; e.recusadas = [];
  for (const u of e.lista) {
    const contra = Object.values(e.votos).filter((l) => l.includes(u.v)).length;
    // Cai com mais da metade de quem não escreveu essa resposta.
    if (contra * 2 > e.js.length - u.autores.length) { e.recusadas.push(u.v); continue; }
    for (const id of u.autores) e.ganhos[id] = (e.ganhos[id] ?? 0) + (u.autores.length === 1 ? 10 : 5);
  }
  for (const [id, n] of Object.entries(e.ganhos)) e.pontos[id] = (e.pontos[id] ?? 0) + n;
  e.fase = "ver"; e.prazo = agora + seg(20);
}
function seguir(e        , agora        ) {
  if (e.rodada + 1 >= RODADAS) { e.fase = "fim"; return; }
  e.rodada++; e.fase = "escrever"; e.prazo = agora + seg(ESCREVER);
  e.respostas = {}; e.lista = []; e.parou = null; e.votos = {}; e.recusadas = []; e.ganhos = {};
}
const textoFim = (e        ) => {
  const v = melhores(e.js, e.pontos);
  if (!v.length) return "Ninguém pontuou. As letras venceram!";
  return `${v.map((i) => nomeDe(e.js, i)).join(" e ")} ${v.length > 1 ? "venceram" : "venceu"} o Stop com ${e.pontos[v[0]]} pontos!`;
};

export const jogo                 = {
  numero: 26,
  iniciar(js, op, s         , agora) {
    const lista = daIdade(TEMAS, op.idade).map((t) => t.tema);
    return {
      js, letras: s.varios(LETRAS, RODADAS), temas: Array.from({ length: RODADAS }, () => s.varios(lista, TEMAS_POR_RODADA)),
      rodada: 0, fase: "escrever", prazo: agora + seg(ESCREVER), respostas: {}, lista: [], parou: null, votos: {}, recusadas: [], pontos: {}, ganhos: {}, semTempo: op.semTempo,
    };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "escrever" && a.tipo === "respostas") {
      const v = a.v                           ;
      if (!v || typeof v !== "object" || Array.isArray(v)) throw new Recusa("Escreva alguma coisa.");
      const lista = temas(e).map((_, i) => {
        const x = Object.hasOwn(v, "t" + i) ? v["t" + i] : "";
        if (typeof x !== "string") throw new Recusa("Resposta inválida.");
        return x.trim() ? limparTexto(x, MAX) : "";
      });
      if (!lista.some(Boolean)) throw new Recusa("Escreva alguma coisa.");
      e.respostas[id] = lista;
      if (e.semTempo) return; // as respostas chegam enquanto a pessoa digita: completar não é gritar
      if (e.parou === null && lista.every((x) => x && comeca(e, x))) {
        e.parou = id;
        e.prazo = Math.min(e.prazo, agora + seg(FOLGA));
      }
      // Passa na hora quando todos completaram tudo.
      if (e.js.every((j) => e.respostas[j.id]?.every((x) => x && comeca(e, x)))) julgar(e, agora);
    } else if (e.fase === "escrever" && a.tipo === "stop" && e.semTempo) {
      if (!completo(e, id)) throw new Recusa(`Complete os ${TEMAS_POR_RODADA} temas com a letra ${letra(e)}.`);
      e.parou = id;
      julgar(e, agora);
    } else if (e.fase === "julgar" && a.tipo === "recusar") {
      const validas = alheias(e, id).map((u) => u.v);
      if (!validas.length) throw new Recusa("Nada para julgar.");
      e.votos[id] = lerEscolhas(a, validas, 0, validas.length);
      if (juizes(e).every((j) => Object.hasOwn(e.votos, j.id))) pontuar(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "escrever") julgar(e, agora);
    else if (e.fase === "julgar") pontuar(e, agora);
    else seguir(e, agora);
  },
  visaoDoJogador(e, id) {
    if (e.fase === "escrever") {
      const minhas = e.respostas[id];
      const blocos                 = [];
      if (e.parou !== null && e.parou !== id) blocos.push({ t: "texto", v: `${nomeDe(e.js, e.parou)} deu STOP! Envie já.`, tom: "alerta" });
      if (minhas && (!e.semTempo || minhas.some((x) => x && !comeca(e, x)))) {
        const erradas = minhas.filter((x) => x && !comeca(e, x));
        if (!e.semTempo) blocos.push({ t: "texto", v: `Salvo: ${minhas.filter(Boolean).join(", ")}`, tom: "bom" });
        if (erradas.length) blocos.push({ t: "texto", v: `Não começa com ${letra(e)}: ${erradas.join(", ")}`, tom: "ruim" });
      }
      blocos.push({ t: "campos", id: "respostas", max: MAX, botao: e.semTempo ? "" : "STOP", parcial: true, campos: temas(e).map((rotulo, i) => ({ k: "t" + i, rotulo })) });
      if (e.semTempo) blocos.push({ t: "botao", id: "stop", rotulo: completo(e, id) ? "✋ STOP!" : `Complete os ${TEMAS_POR_RODADA} para dar STOP`, off: !completo(e, id) });
      return { titulo: `Letra ${letra(e)}`, prazo: e.prazo, som: e.parou === null ? undefined : "susto:" + e.rodada, blocos };
    }
    if (e.fase === "julgar") {
      const lista = alheias(e, id);
      if (!lista.length) return { titulo: "Aguarde", prazo: e.prazo, blocos: [{ t: "texto", v: "O grupo está julgando." }] };
      return { titulo: "Alguma não vale?", prazo: e.prazo, blocos: [
        { t: "texto", v: `Marque o que NÃO vale. Letra ${letra(e)}.` },
        { t: "escolha", id: "recusar", colunas: 1, min: 0, max: lista.length, botao: "Pronto", marcada: e.votos[id] ?? [],
          opcoes: lista.map((u) => ({ v: u.v, rotulo: `${temas(e)[u.tema]}: ${u.texto}` })) }] };
    }
    if (e.fase === "ver") return { titulo: `+${e.ganhos[id] ?? 0} pontos`, som: "certo:" + e.rodada, blocos: [{ t: "texto", v: `Total: ${e.pontos[id] ?? 0}` }] };
    return { titulo: "Fim de jogo", blocos: [{ t: "texto", v: textoFim(e) }, placar(e.js, e.pontos)] };
  },
  visaoDoPalco(e) {
    const num = `Rodada ${e.rodada + 1} de ${RODADAS}`;
    if (e.fase === "escrever") return { titulo: `Letra ${letra(e)}`, prazo: e.prazo, som: (e.parou === null ? "tambor:" : "susto:") + e.rodada, blocos: [
      { t: "texto", v: e.parou === null ? `${num}. ${e.semTempo ? "Quem completar tudo grita STOP!" : "Preencham no celular!"}` : `STOP de ${nomeDe(e.js, e.parou)}!`, tom: e.parou === null ? "normal" : "alerta" },
      { t: "texto", v: temas(e).join(" · "), tom: "grande" },
      quemFalta(e.js, (i) => Object.hasOwn(e.respostas, i))] };
    if (e.fase === "julgar") return { titulo: "Vale ou não vale?", prazo: e.prazo, blocos: [
      { t: "texto", v: "Conversem e marquem no celular o que não vale." }, quemFalta(juizes(e), (i) => Object.hasOwn(e.votos, i))] };
    if (e.fase === "ver") {
      const fora = e.lista.filter((u) => e.recusadas.includes(u.v));
      return { titulo: "Placar", som: "aplauso:" + e.rodada, blocos: [
        { t: "texto", v: fora.length ? `Não valeu: ${fora.map((u) => u.texto).join(", ")}` : "Nenhuma resposta recusada.", tom: fora.length ? "ruim" : "bom" },
        placar(e.js, e.pontos)] };
    }
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: textoFim(e), tom: "grande" }, placar(e.js, e.pontos)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: melhores(e.js, e.pontos), texto: textoFim(e), pontos: e.pontos } : null),
  faltam: (e) => (e.fase === "escrever" ? e.js.filter((j) => !completo(e, j.id)) : e.fase === "julgar" ? juizes(e).filter((j) => !Object.hasOwn(e.votos, j.id)) : []).map((j) => j.id),
  placar: (e) => pontosDe(e.js, e.pontos),
  segredos(e) {
    if (e.fase !== "escrever") return [];
    const todas = Object.values(e.respostas).flat().filter(Boolean);
    const publico = temas(e).join(" · ");
    return Object.entries(e.respostas).flatMap(([id, l]) => l
      .filter((x) => x.length > 3 && !publico.includes(x) && todas.filter((t) => t.includes(x)).length === 1)
      .map((texto) => ({ texto, podem: [id] })));
  },
};
