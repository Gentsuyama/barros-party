// 42. Espiões das Figuras: dois times, 21 figuras na mesa. Só os chefes sabem de quem é cada uma e dão pistas de uma palavra.
import { Recusa,                                                                } from "./contrato.js";
import { ALT_DESENHO, desenhoDe, FIGURAS } from "./conteudo/cartas.js";
import { contar, daIdade, DOIS_TIMES, estaoJuntos, lerEscolha, lerTexto, nomeDe, repartir, seg, timeEm } from "./util.js";

               
                                                                                                                           
                                                                                                        
                                                                                                
                                        
  

const TIMES = DOIS_TIMES.map((t) => t.nome), LETRA = ["a", "b"], TURNOS = 20, MAX = 20;
export const CONTA = { a: 8, b: 7, n: 5, x: 1 }; // 8 de quem começa, 7 do outro, 5 de ninguém e 1 armadilha

const timeDe = (e        , id        ) => (e.times[0].includes(id) ? 0 : 1);
const agentes = (e        ) => e.times[e.vez].filter((id) => id !== e.chefes[e.vez]);
export const faltam = (e        , t        ) => [...e.cores].filter((c, i) => c === LETRA[t] && !e.viradas[i]).length;
/** Parar só depois do primeiro palpite: toda pista merece uma tentativa. */
const marcaveis = (e        ) => [...e.cartas.flatMap((_, i) => (e.viradas[i] ? [] : [String(i)])), ...(e.feitos ? ["parar"] : [])];

function acabar(e        , t              , texto        ) { e.fase = "fim"; e.vencedor = t; e.texto = texto; }
function trocarVez(e        , agora        ) {
  e.vazias = e.feitos ? 0 : e.vazias + 1;
  e.vez = e.vez ? 0 : 1; e.turno++;
  if (e.vazias >= 4 || e.turno >= TURNOS) {
    const [a, b] = [faltam(e, 0), faltam(e, 1)];
    // Quem começa tem uma figura a mais para achar: vale quantas cada time já achou.
    const [fa, fb] = [CONTA.a - a, CONTA.b - b];
    return fa === fb ? acabar(e, null, `Acabou o tempo, e os dois times acharam ${fa}. Empate!`)
      : acabar(e, fa > fb ? 0 : 1, `Acabou o tempo. ${TIMES[fa > fb ? 0 : 1]} achou mais figuras: ${Math.max(fa, fb)} a ${Math.min(fa, fb)}!`);
  }
  abrirPista(e, agora);
}
function abrirPista(e        , agora        ) { e.fase = "pista"; e.prazo = agora + seg(90); e.pista = ""; e.numero = 0; e.feitos = 0; e.marcas = {}; }
function abrirPalpite(e        , agora        ) { e.fase = "palpite"; e.prazo = agora + seg(60); e.marcas = {}; }
function virar(e        , i        , agora        ) {
  e.viradas[i] = true; e.ultima = i; e.feitos++; e.fase = "virou"; e.prazo = agora + seg(4);
}
/** Depois de mostrar a figura: alguém venceu, o time continua ou a vez passa. */
function seguir(e        , agora        ) {
  const cor = e.cores[e.ultima], outro = e.vez ? 0 : 1;
  if (cor === "x") return acabar(e, outro, `${TIMES[e.vez]} caiu na armadilha. ${TIMES[outro]} venceu!`);
  for (const t of [e.vez, outro]         ) if (!faltam(e, t)) return acabar(e, t, `${TIMES[t]} achou todas as suas figuras e venceu!`);
  if (cor === LETRA[e.vez] && e.feitos <= e.numero) abrirPalpite(e, agora);
  else trocarVez(e, agora);
}
/** Vira quando mais da metade dos agentes marca a mesma; no fim do tempo, vale a mais marcada. */
function apurar(e        , noFim         , agora        ) {
  const { lider, total } = contar(e.marcas);
  if (lider !== null && (noFim || total[lider] * 2 > agentes(e).length)) {
    if (lider === "parar") trocarVez(e, agora); else virar(e, Number(lider), agora);
  } else if (noFim) trocarVez(e, agora);
}

function mesa(e        , extra                          = {})        {
  const fim = e.fase === "fim";
  return { t: "especial", nome: "cartas", dados: {
    cartas: e.cartas.map((n, i) => ({
      v: String(i), n: i + 1, src: desenhoDe(n), alt: ALT_DESENHO.get(n), cor: e.viradas[i] || fim ? e.cores[i] : undefined, virada: e.viradas[i], nova: e.fase === "virou" && e.ultima === i,
      votos: e.fase === "palpite" ? Object.keys(e.marcas).filter((id) => e.marcas[id] === String(i)) : [],
    })), ...extra } };
}
const resta = (e        )        => ({ t: "lista", itens: DOIS_TIMES.map(({ nome, cor }, i) => ({ texto: (e.fase !== "fim" && e.vez === i ? "👉 " : "") + nome, cor, extra: `${e.fase === "palpite" && e.vez === i ? `palpite ${e.feitos + 1} de ${e.numero + 1}, ` : ""}faltam ${faltam(e, i)}` })) });
const aPista = (e        ) => `${e.pista ? e.pista.toUpperCase() : "🗣️ Pista falada"}: ${e.numero}`;
const resultadoDaVirada = (e        ) => {
  const c = e.cores[e.ultima];
  return c === "x" ? "Armadilha!" : c === "n" ? "Não é de ninguém" : c === LETRA[e.vez] ? "Acertaram!" : "É do outro time!";
};

export const jogo                 = {
  numero: 42,
  times: () => DOIS_TIMES,
  minPorTime: 2,
  timeDe: (e, id) => timeEm(e.times, id),
  iniciar(js, op, s         , agora) {
    const times = repartir(js, 2, s, 2);
    const cores = s.embaralhar(Object.entries(CONTA).flatMap(([c, n]) => Array        (n).fill(c))).join("");
    const e         = {
      js, juntos: estaoJuntos(op), times, chefes: times.map((t) => t[0]), cartas: s.varios(daIdade(FIGURAS, op.idade), cores.length).map((c) => c.n), cores, viradas: [...cores].map(() => false),
      vez: 0, turno: 0, vazias: 0, fase: "pista", prazo: 0, pista: "", numero: 0, feitos: 0, marcas: {}, ultima: -1, vencedor: null, texto: "",
    };
    abrirPista(e, agora);
    return e;
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "pista" && (a.tipo === "pista" || a.tipo === "numero")) {
      if (id !== e.chefes[e.vez]) throw new Recusa("Só o chefe da vez dá a pista.");
      if (a.tipo === "pista") {
        const v = lerTexto(a, MAX);
        if (/\s/.test(v)) throw new Recusa("Só uma palavra.");
        if (/\d/.test(v)) throw new Recusa("Sem números na palavra.");
        e.pista = v;
      } else {
        if (!e.pista && !e.juntos) throw new Recusa("Escreva a palavra primeiro.");
        e.numero = Number(lerEscolha(a, quantas(e)));
        abrirPalpite(e, agora);
      }
    } else if (e.fase === "palpite" && a.tipo === "marcar") {
      if (!agentes(e).includes(id)) throw new Recusa(e.chefes.includes(id) ? "Chefe não escolhe figura." : "É a vez do outro time.");
      e.marcas[id] = lerEscolha(a, marcaveis(e));
      apurar(e, false, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "pista") trocarVez(e, agora);
    else if (e.fase === "palpite") apurar(e, true, agora);
    else seguir(e, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: "Fim de jogo", blocos: [{ t: "texto", v: e.texto }] };
    const chefe = e.chefes.includes(id), meu = timeDe(e, id) === e.vez, sou = `Você é ${chefe ? "chefe" : "agente"} do ${TIMES[timeDe(e, id)]}.`;
    const ver = mesa(e, chefe ? { chave: e.cores } : {}), base = { prazo: e.prazo, semMesa: true };
    const quem        = { t: "texto", v: sou, tom: "fraco" };
    if (e.fase === "virou") return { ...base, prazo: undefined, titulo: resultadoDaVirada(e), blocos: [quem, ver] };
    if (e.fase === "pista") {
      if (!chefe || !meu) return { ...base, titulo: meu ? "A pista vem aí" : "Vez do outro time", blocos: [quem, ver, resta(e)] };
      return { ...base, titulo: "Dê a pista", som: "tambor:" + e.turno, blocos: [quem, ver, ...(e.pista
        ? [{ t: "texto", v: `Pista: ${e.pista}. Para quantas figuras?` }, { t: "escolha", id: "numero", colunas: 3, opcoes: quantas(e).map((v) => ({ v, rotulo: v })) }]           
        : [{ t: "texto", v: `Ache uma palavra que junte figuras do ${TIMES[e.vez]}.` },
          ...(e.juntos ? [{ t: "texto", v: "Fale a palavra em voz alta e toque em quantas figuras são:" }, { t: "escolha", id: "numero", colunas: 3, opcoes: quantas(e).map((v) => ({ v, rotulo: v })) }] : []),
          { t: "entrada", id: "pista", dica: e.juntos ? "Ou escreva a palavra" : "Uma palavra só", max: MAX, botao: "Continuar" }]           )] };
    }
    if (chefe || !meu) return { ...base, titulo: aPista(e), blocos: [quem, { t: "texto", v: meu ? "Agora silêncio: nem cara, nem gesto!" : "O outro time está escolhendo." }, ver, resta(e)] };
    return { ...base, titulo: aPista(e), som: "certo:" + e.turno, blocos: [
      { t: "texto", v: "Combinem e toquem na mesma figura." },
      mesa(e, { acao: "marcar", marcada: e.marcas[id], botao: "Marcar esta" }),
      ...(e.feitos ? [{ t: "botao", id: "marcar", v: "parar", rotulo: e.marcas[id] === "parar" ? "Você pediu para parar" : "Parar por aqui", off: e.marcas[id] === "parar" }         ] : [])] };
  },
  visaoDoPalco(e) {
    if (e.fase === "fim") return { titulo: e.vencedor === null ? "Empate!" : `${TIMES[e.vencedor]} venceu!`, som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto }, mesa(e)] };
    return {
      titulo: e.fase === "pista" ? `${nomeDe(e.js, e.chefes[e.vez])} pensa na pista` : e.fase === "virou" ? resultadoDaVirada(e) : aPista(e), prazo: e.fase === "virou" ? undefined : e.prazo,
      som: e.fase === "virou" ? (e.cores[e.ultima] === "x" ? "susto:" : e.cores[e.ultima] === LETRA[e.vez] ? "certo:" : "errado:") + e.ultima : e.fase === "pista" ? "tique:" + e.turno : "tambor:" + e.turno,
      fundo: e.fase === "virou" && e.cores[e.ultima] === "x" ? "perigo" : undefined,
      blocos: [mesa(e), resta(e)],
    };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedor === null ? [] : [...e.times[e.vencedor]], texto: e.texto } : null),
  segredos: (e) => (e.fase === "fim" ? [] : [{ texto: e.cores, podem: [...e.chefes] }]),
  bot(e, id, s) {
    if (e.fase !== "palpite" || !agentes(e).includes(id)) return null;
    // Robôs concordam na maior parte das vezes: seguem quem já marcou.
    const ja = Object.values(e.marcas);
    return { tipo: "marcar", v: ja.length && s.real() < 0.7 ? s.um(ja) : s.um(marcaveis(e)) };
  },
};
function quantas(e        ) { return Array.from({ length: Math.min(6, faltam(e, e.vez)) }, (_, i) => String(i + 1)); }
