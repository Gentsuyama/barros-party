// 42. Espiões das Figuras: dois times, 20 figuras numa grade de 5 por 4. O chefe dá uma palavra e quantos chutes o time tem.
import { Recusa,                                                                            } from "./contrato.js?v=f77ef1637f";
import { ALT_DESENHO, desenhoDe, FIGURAS } from "./conteudo/cartas.js?v=f77ef1637f";
import { contar, daIdade, DOIS_TIMES, estaoJuntos, explicar, lerEscolha, lerTexto, nomeDe, repartir, seg, timeEm } from "./util.js?v=f77ef1637f";

               
                                                                                                                           
                                                                                                        
                                                                                                                  
                                        
  

const TIMES = DOIS_TIMES.map((t) => t.nome), LETRA = ["a", "b"], TURNOS = 20, MAX = 20, COLUNAS = 5;
export const CONTA = { a: 8, b: 7, n: 4, x: 1 }; // 8 de quem começa, 7 do outro, 4 de ninguém e 1 armadilha: 20, para fechar a grade

const timeDe = (e        , id        ) => (e.times[0].includes(id) ? 0 : 1);
const agentes = (e        ) => e.times[e.vez].filter((id) => id !== e.chefes[e.vez]);
export const faltam = (e        , t        ) => [...e.cores].filter((c, i) => c === LETRA[t] && !e.viradas[i]).length;
/** Passar só depois do primeiro chute: toda dica merece uma tentativa. */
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
function abrirPista(e        , agora        ) { e.fase = "pista"; e.prazo = agora + seg(90); e.pista = ""; e.falada = false; e.numero = 0; e.feitos = 0; e.marcas = {}; }
function abrirPalpite(e        , agora        ) { e.fase = "palpite"; e.prazo = agora + seg(60); e.marcas = {}; }
function virar(e        , i        , agora        ) {
  e.viradas[i] = true; e.ultima = i; e.feitos++; e.fase = "virou"; e.prazo = agora + seg(4);
}
/** Depois de mostrar a figura: alguém venceu, o time continua ou a vez passa. */
function seguir(e        , agora        ) {
  const cor = e.cores[e.ultima], outro = e.vez ? 0 : 1;
  if (cor === "x") return acabar(e, outro, `${TIMES[e.vez]} caiu na armadilha. ${TIMES[outro]} venceu!`);
  for (const t of [e.vez, outro]         ) if (!faltam(e, t)) return acabar(e, t, `${TIMES[t]} achou todas as suas figuras e venceu!`);
  if (cor === LETRA[e.vez] && e.feitos < e.numero) abrirPalpite(e, agora);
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
    })), colunas: COLUNAS, ...extra } };
}
const resta = (e        )        => ({ t: "lista", itens: DOIS_TIMES.map(({ nome, cor }, i) => ({ texto: (e.fase !== "fim" && e.vez === i ? "👉 " : "") + nome, cor, extra: `${e.fase === "palpite" && e.vez === i ? `chute ${e.feitos + 1} de ${e.numero}, ` : ""}faltam ${faltam(e, i)}` })) });
const chutes = (n        ) => `${n} ${n === 1 ? "chute" : "chutes"}`;
const aPista = (e        ) => `${e.pista ? e.pista.toUpperCase() : "🗣️ Dica falada"}: ${chutes(e.numero)}`;
/** Em que passo a vez está e, na hora de chutar, quantos chutes já foram e quantos restam. */
const passos = (e        )        => ({ t: "trilha", 
  passos: Array.from({ length: e.numero }, (_, i) => ({ rotulo: "", estado: i < e.feitos ? (i === e.feitos - 1 && e.fase === "virou" && e.cores[e.ultima] !== LETRA[e.vez] ? "ruim" : "bom") : i === e.feitos && e.fase === "palpite" ? "agora" : "vem" })) });
const resultadoDaVirada = (e        ) => {
  const c = e.cores[e.ultima];
  return c === "x" ? "Armadilha!" : c === "n" ? "Não é de ninguém" : c === LETRA[e.vez] ? "Acertaram!" : "É do outro time!";
};

const PAPEIS          = [
  { nome: "Agente", emoji: "🔎", lado: "Seu time", faz: "Ouve a dica do chefe, combina com o time e chuta uma figura por vez.", vence: "Vence o time que achar primeiro todas as suas figuras." },
  { nome: "Chefe", emoji: "🗝️", lado: "Seu time", faz: "É o único do time que vê de quem é cada figura. Diz uma palavra e quantos chutes o time tem. Depois, silêncio.", vence: "Vence o time que achar primeiro todas as suas figuras.", quantos: 2 },
];
function fazer(e        , id               )                {
  if (e.fase === "fim") return;
  const tv = id === null, chefe = !tv && e.chefes.includes(id), meu = !tv && timeDe(e, id) === e.vez, C = nomeDe(e.js, e.chefes[e.vez]), T = TIMES[e.vez], cor = e.fase === "virou" ? e.cores[e.ultima] : "";
  if (e.fase === "virou") return { agora: cor === "x" ? "Era a armadilha! O time que tocou nela perde." : cor === LETRA[e.vez] ? `Essa figura é do ${T}!` : cor === "n" ? "Essa figura não é de ninguém." : `Essa figura é do ${TIMES[e.vez ? 0 : 1]}!`,
    porque: cor === "x" ? undefined : cor !== LETRA[e.vez] ? "Errou, passa a vez." : e.feitos < e.numero ? `Acertou! ${e.numero - e.feitos === 1 ? "Resta" : "Restam"} ${chutes(e.numero - e.feitos)}: o time chuta de novo ou passa a vez.` : "Acabaram os chutes desta dica." };
  if (e.fase === "pista") return chefe && meu ? e.pista || e.falada ? { agora: "Agora diga quantos chutes seu time tem.", porque: "É o número de figuras que combinam com a sua palavra." }
      : { agora: "Dê UMA palavra que lembre figuras do seu time.", porque: "Depois você escolhe quantos chutes o time terá. Fuja da armadilha ✖." }
    : { agora: tv ? `${C} procura uma palavra que junte figuras.` : `Espere a dica de ${C}.`, porque: tv ? `Só os chefes sabem de quem é cada figura. É a vez do ${T}.` : meu ? "Vai ser uma palavra e quantos chutes seu time tem." : chefe ? "Já vá pensando na sua próxima dica." : "É a vez do outro time. Veja o que eles vão tentar." };
  if (tv) return { agora: `${T}: chute ${e.feitos + 1} de ${e.numero}. Toquem na mesma figura.`, porque: `${e.feitos ? "Podem chutar ou passar a vez. " : ""}Errou, passa a vez. Na armadilha, perde o jogo.` };
  if (chefe || !meu) return meu ? { agora: "Fique em silêncio: nem cara, nem gesto!", porque: `Seu time está no chute ${e.feitos + 1} de ${e.numero}.` } : { agora: `O outro time está no chute ${e.feitos + 1} de ${e.numero}.`, porque: "Se eles errarem, a vez é do seu time." };
  return { agora: `Chute ${e.feitos + 1} de ${e.numero}: ${agentes(e).length > 1 ? "combinem e toquem na mesma figura" : "toque numa figura"}.`, porque: e.feitos ? "Chutem mais uma ou passem a vez. Se errar, a vez passa." : "Acertou, chutam de novo. Errou, passa a vez. Na armadilha, perdem o jogo." };
}

export const jogo                 = explicar({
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
    if (e.fase === "pista" && (a.tipo === "pista" || a.tipo === "numero" || a.tipo === "falar")) {
      if (id !== e.chefes[e.vez]) throw new Recusa("Só o chefe da vez dá a dica.");
      if (a.tipo === "pista") {
        const v = lerTexto(a, MAX);
        if (/\s/.test(v)) throw new Recusa("Só uma palavra.");
        if (/\d/.test(v)) throw new Recusa("Sem números na palavra.");
        e.pista = v;
      } else if (a.tipo === "falar") {
        if (!e.juntos) throw new Recusa("De longe, escreva a palavra.");
        e.falada = true;
      } else {
        if (!e.pista && !e.falada) throw new Recusa("Escreva a palavra primeiro.");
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
    if (e.fase === "virou") return { ...base, prazo: undefined, titulo: resultadoDaVirada(e), blocos: [passos(e), ver, resta(e)] };
    if (e.fase === "pista") {
      if (!chefe || !meu) return { ...base, titulo: meu ? "A dica vem aí" : "Vez do outro time", blocos: [quem, ver, resta(e)] };
      return { ...base, titulo: e.pista ? `Sua dica: ${e.pista.toUpperCase()}` : e.falada ? "Quantos chutes?" : "Você é o chefe", som: "tambor:" + e.turno, blocos: e.pista || e.falada
        ? [{ t: "escolha", id: "numero", colunas: 3, opcoes: quantas(e).map((v) => ({ v, rotulo: chutes(+v) })) }, ver, resta(e)]
        : [ver, { t: "entrada", id: "pista", dica: "Escreva uma palavra", max: MAX, botao: "Pronto" }, ...(e.juntos ? [{ t: "botao", id: "falar", rotulo: "Já falei em voz alta", nota: "Pula a escrita e escolhe os chutes" }         ] : []), resta(e)] };
    }
    if (chefe || !meu) return { ...base, titulo: aPista(e), blocos: [passos(e), quem, ver, resta(e)] };
    return { ...base, titulo: aPista(e), som: "certo:" + e.turno, blocos: [
      passos(e), mesa(e, { acao: "marcar", marcada: e.marcas[id], botao: "Chutar esta" }),
      { t: "botao", id: "marcar", v: "parar", rotulo: e.marcas[id] === "parar" ? "Você quer passar" : "Passar a vez", nota: e.feitos ? "Guarda os acertos e não arrisca mais" : "Só depois do primeiro chute", off: !e.feitos || e.marcas[id] === "parar" }, resta(e)] };
  },
  visaoDoPalco(e) {
    if (e.fase === "fim") return { titulo: e.vencedor === null ? "Empate!" : `${TIMES[e.vencedor]} venceu!`, som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto }, mesa(e)] };
    return {
      titulo: e.fase === "pista" ? `${nomeDe(e.js, e.chefes[e.vez])} pensa na dica` : e.fase === "virou" ? resultadoDaVirada(e) : aPista(e), prazo: e.fase === "virou" ? undefined : e.prazo,
      som: e.fase === "virou" ? (e.cores[e.ultima] === "x" ? "susto:" : e.cores[e.ultima] === LETRA[e.vez] ? "certo:" : "errado:") + e.ultima : e.fase === "pista" ? "tique:" + e.turno : "tambor:" + e.turno,
      fundo: e.fase === "virou" && e.cores[e.ultima] === "x" ? "perigo" : undefined,
      blocos: [mesa(e), resta(e)],
    };
  },
  papeis: () => PAPEIS,
  // Sem `placar`: quantas figuras faltam para cada time já está em todas as telas.
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedor === null ? [] : [...e.times[e.vencedor]], texto: e.texto } : null),
  segredos: (e) => (e.fase === "fim" ? [] : [{ texto: e.cores, podem: [...e.chefes] }]),
  bot(e, id, s) {
    if (e.fase !== "palpite" || !agentes(e).includes(id)) return null;
    // Robôs concordam na maior parte das vezes: seguem quem já marcou.
    const ja = Object.values(e.marcas);
    return { tipo: "marcar", v: ja.length && s.real() < 0.7 ? s.um(ja) : s.um(marcaveis(e)) };
  },
}, fazer, (e, id) => (e.fase === "fim" ? undefined : PAPEIS[e.chefes.includes(id) ? 1 : 0]));
function quantas(e        ) { return Array.from({ length: Math.min(6, faltam(e, e.vez)) }, (_, i) => String(i + 1)); }
