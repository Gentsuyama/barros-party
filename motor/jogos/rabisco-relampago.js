// 41. Rabisco Relâmpago: duas equipes; um desenha ao vivo e o time adivinha digitando. No fim do tempo vale roubo.
import { Recusa,                                                   } from "./contrato.js?v=54c78d4f9d";
import { DESENHOS } from "./conteudo/rabisco-relampago.js?v=54c78d4f9d";
import { iguais } from "./dica-repetida.js?v=54c78d4f9d";
import { daIdade, DOIS_TIMES, lerAoVivo, lerEscolha, lerTexto, estaoJuntos, nomeDe, normal, placarDosTimes, repartir, seg, timeEm, pontosDosTimes } from "./util.js?v=54c78d4f9d";

                                                 
                                                               
               
                                                                                                        
                                                                          
                                                                                             
                                                                                                                      
  

const TIMES = DOIS_TIMES.map((t) => t.nome), NIVEIS = ["Fácil", "Médio", "Difícil"], MAX = 40;
const PEQUENAS = new Set(["o", "a", "os", "as", "um", "uma", "de", "do", "da", "dos", "das", "no", "na", "em", "e", "com"]);

const vez = (e        ) => e.turno % 2;
const timeDe = (e        , id        ) => (e.times[0].includes(id) ? 0 : 1);
const artista = (e        ) => { const t = e.times[vez(e)]; return t[Math.floor(e.turno / 2) % t.length]; };
/** Cada turno usa a próxima carta de cada nível. */
const opcoes = (e        ) => e.baralhos.map((b) => b[e.turno % b.length]);
const palavra = (e        ) => opcoes(e)[e.nivel];
const pts = (n        ) => `${n + 1} ${n ? "pontos" : "ponto"}`;
const placarTimes = (e        ) => placarDosTimes(e.pontos);

const partes = (s        ) => normal(s).split(" ").filter((p) => p && !PEQUENAS.has(p));
/** Letras trocadas, a mais ou a menos entre duas palavras. */
function distancia(a        , b        )         {
  let linha = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nova = [i];
    for (let j = 1; j <= b.length; j++) nova[j] = Math.min(linha[j] + 1, nova[j - 1] + 1, linha[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    linha = nova;
  }
  return linha[b.length];
}
/** "certo" aceita artigo, plural, "acho que é um gato" e uma letra errada em palavra comprida. */
export function conferirPalpite(palpite        , certa        )                            {
  const p = partes(palpite), c = partes(certa), pj = p.join(""), cj = c.join("");
  for (let i = 0; i + c.length <= p.length; i++) if (c.every((x, k) => iguais(x, p[i + k]))) return "certo";
  const d = distancia(pj, cj);
  if (d === 0 || (d === 1 && cj.length >= 7)) return "certo";
  return (d <= 2 && cj.length >= 6) || (c.length > 1 && c.some((x) => x.length > 3 && p.some((y) => iguais(x, y)))) ? "quase" : "nao";
}

const ultimo = (e        ) => { const p = e.palpites.at(-1); return p ? `${nomeDe(e.js, p.quem)}: “${p.texto}”` : ""; };

function abrir(e        , agora        ) {
  e.fase = "escolher"; e.prazo = agora + seg(15); e.tracos = []; e.palpites = []; e.acertou = null; e.falado = null; e.nivel = 0;
}
function desenhar(e        , nivel        , agora        ) {
  e.nivel = nivel; e.fase = "desenhar"; e.roubo = agora + seg(55); e.prazo = agora + seg(75);
}
const timeQueAcertou = (e        ) => (e.acertou ? timeDe(e, e.acertou) : e.falado ?? null);
function ver(e        , quem               , agora        , falado                = null) {
  e.acertou = quem; e.falado = falado;
  const t = timeQueAcertou(e);
  if (t !== null) e.pontos[t] += e.nivel + 1;
  e.fase = "ver"; e.prazo = agora + seg(8);
}
function seguir(e        , agora        ) {
  if (++e.turno < e.turnos) return abrir(e, agora);
  e.fase = "fim";
  const [a, b] = e.pontos;
  if (a === b) { e.texto = a ? `Empate em ${a} a ${b}! Dois times de artistas.` : "Ninguém acertou nenhum desenho. Isso também é arte!"; return; }
  const v = a > b ? 0 : 1;
  e.vencedores = [...e.times[v]];
  e.texto = `${TIMES[v]} venceu por ${Math.max(a, b)} a ${Math.min(a, b)}!`;
}

export const jogo                 = {
  numero: 41,
  times: () => DOIS_TIMES,
  minPorTime: 2,
  timeDe: (e, id) => timeEm(e.times, id),
  iniciar(js, op, s, agora) {
    const lista = daIdade(DESENHOS, op.idade);
    const e         = {
      js, juntos: estaoJuntos(op), falado: null, times: repartir(js, 2, s, 2),
      baralhos: [1, 2, 3].map((n) => s.varios(lista.filter((d) => d.nivel === n), 16).map((d) => ({ palavra: d.palavra.toUpperCase(), tipo: d.tipo }))),
      turno: 0, turnos: Math.max(8, 2 * Math.ceil(js.length / 2)), fase: "escolher", prazo: 0, roubo: 0, nivel: 0,
      tracos: [], palpites: [], acertou: null, pontos: [0, 0], vencedores: [], texto: "",
    };
    abrir(e, agora);
    return e;
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    const desenha = id === artista(e);
    if (e.fase === "escolher" && a.tipo === "nivel") {
      if (!desenha) throw new Recusa("Só quem desenha escolhe.");
      desenhar(e, Number(lerEscolha(a, ["0", "1", "2"])), agora);
    } else if (e.fase === "desenhar" && a.tipo === "desenho") {
      if (!desenha) throw new Recusa("Só quem desenha mexe no papel.");
      e.tracos = lerAoVivo(a, e.tracos);
    } else if (e.fase === "desenhar" && a.tipo === "falaram" && e.juntos) {
      if (!desenha) throw new Recusa("Quem desenha avisa.");
      const t = Number(lerEscolha(a, ["0", "1"]));
      if (t !== vez(e) && agora < e.roubo) throw new Recusa("Ainda não vale roubo.");
      ver(e, null, agora, t);
    } else if (e.fase === "desenhar" && a.tipo === "palpite") {
      if (desenha) throw new Recusa("Quem desenha não fala.");
      if (timeDe(e, id) !== vez(e) && agora < e.roubo) throw new Recusa("Espere a hora do roubo.");
      const texto = lerTexto(a, MAX), r = conferirPalpite(texto, palavra(e).palavra);
      e.palpites = [...e.palpites, { quem: id, texto, quase: r === "quase" }].slice(-5);
      if (r === "certo") ver(e, id, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "escolher") desenhar(e, 0, agora);
    else if (e.fase === "desenhar") ver(e, null, agora);
    else seguir(e, agora);
  },
  visaoDoJogador(e, id, agora) {
    const quem = artista(e), meu = timeDe(e, id) === vez(e);
    if (e.fase === "escolher") return id === quem
      ? { titulo: "Você desenha!", prazo: e.prazo, som: "tambor:" + e.turno, blocos: [
        { t: "texto", v: "Escolha em segredo. Mais difícil vale mais." },
        { t: "escolha", id: "nivel", colunas: 1, opcoes: opcoes(e).map((o, i) => ({ v: String(i), rotulo: `${o.palavra} (${pts(i)})` })) }] }
      : { titulo: meu ? "Prepare-se!" : "Vez do outro time", prazo: e.prazo, blocos: [
        { t: "texto", v: `Você é do ${TIMES[timeDe(e, id)]}.`, tom: "fraco" },
        { t: "texto", v: meu ? `${nomeDe(e.js, quem)} vai desenhar para vocês.` : "Olhe bem: depois dá para roubar." }] };
    if (e.fase === "desenhar") {
      // O desenho aparece ao vivo em todo celular, com ou sem TV, logo abaixo do campo de palpite.
      const papel          = [{ t: "desenho", tracos: e.tracos }, { t: "texto", v: `${palavra(e).tipo}, vale ${pts(e.nivel)}. ${ultimo(e)}`, tom: "fraco" }];
      if (id === quem) return { titulo: palavra(e).palavra, prazo: e.prazo, semMesa: true, blocos: [
        { t: "desenhar", id: "desenho", aoVivo: true, tracos: e.tracos },
        { t: "texto", v: e.juntos ? "Sem letras, números nem fala. Alguém falou a palavra certa? Avise:" : "Sem letras, números nem fala.", tom: "fraco" },
        ...(e.juntos ? [vez(e), ...(agora >= e.roubo ? [1 - vez(e)] : [])].map((t)        => ({ t: "botao", id: "falaram", v: String(t), rotulo: `🗣️ ${TIMES[t]} acertou`, cor: DOIS_TIMES[t].cor })) : [])] };
      if (!meu && agora < e.roubo) return { titulo: "Prepare o roubo", prazo: e.roubo, semMesa: true, blocos: [{ t: "texto", v: "Já sabe o que é? Guarde segredo e espere a sua hora." }, ...papel] };
      return { titulo: meu ? "O que é?" : "Vale roubo!", prazo: meu && agora < e.roubo ? e.roubo : e.prazo, semMesa: true, som: agora < e.roubo ? undefined : "tambor:r" + e.turno, blocos: [
        { t: "entrada", id: "palpite", dica: e.juntos ? "Fale ou escreva" : "Seu palpite", max: MAX, botao: "Enviar", rapida: true },
        ...(e.palpites.at(-1)?.quase && e.palpites.at(-1) .quem === id ? [{ t: "texto", v: "Quase! Está bem perto.", tom: "alerta" }         ] : []), ...papel] };
    }
    if (e.fase === "ver") return { titulo: timeQueAcertou(e) !== null ? (timeQueAcertou(e) === timeDe(e, id) ? "Ponto do seu time!" : "Ponto deles") : "Ninguém acertou",
      blocos: [{ t: "texto", v: `Era ${palavra(e).palavra}.` }] };
    return { titulo: "Fim de jogo", blocos: [{ t: "texto", v: e.texto }] };
  },
  visaoDoPalco(e, agora) {
    const quem = artista(e), nome = nomeDe(e.js, quem);
    if (e.fase === "escolher") return { titulo: `Vez do ${TIMES[vez(e)]}`, prazo: e.prazo, som: "tique:" + e.turno, blocos: [
      { t: "jogadores", itens: [{ id: quem, nota: "desenha", destaque: true }] }, placarTimes(e),
      { t: "texto", v: `Desenho ${e.turno + 1} de ${e.turnos}`, tom: "fraco" }] };
    if (e.fase === "desenhar") {
      const rouba = agora >= e.roubo;
      return { titulo: rouba ? "Vale roubo!" : `${nome} desenha`, prazo: rouba ? e.prazo : e.roubo, fundo: rouba ? "perigo" : undefined, som: rouba ? "susto:" + e.turno : undefined, blocos: [
        { t: "desenho", tracos: e.tracos },
        { t: "lista", itens: [
          { texto: palavra(e).tipo, extra: `${NIVEIS[e.nivel]}, ${pts(e.nivel)}` },
          rouba ? { texto: "Todos podem adivinhar", tom: "alerta" } : { texto: `${TIMES[vez(e)]} adivinha`, cor: DOIS_TIMES[vez(e)].cor },
          ...e.palpites.slice(-3).map((p) => ({ texto: p.texto, jogador: p.quem, extra: p.quase ? "quase!" : undefined }))] }] };
    }
    if (e.fase === "ver") return { titulo: timeQueAcertou(e) !== null ? `Era ${palavra(e).palavra}!` : `Ninguém acertou: ${palavra(e).palavra}`, som: (timeQueAcertou(e) !== null ? "aplauso:" : "errado:") + e.turno, fundo: timeQueAcertou(e) !== null ? "festa" : undefined, blocos: [
      { t: "desenho", tracos: e.tracos },
      { t: "lista", itens: [
        e.acertou ? { texto: `${nomeDe(e.js, e.acertou)} acertou!`, jogador: e.acertou, extra: "+" + (e.nivel + 1), tom: "bom" } : timeQueAcertou(e) !== null ? { texto: `${TIMES[timeQueAcertou(e) ]} acertou!`, extra: "+" + (e.nivel + 1), tom: "bom" } : { texto: "Ninguém acertou desta vez." },
        ...DOIS_TIMES.map((t, i) => ({ texto: t.nome, extra: String(e.pontos[i]), cor: t.cor }))] }] };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, placarTimes(e)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  espera: (e, agora) => (e.fase === "desenhar" && agora < e.roubo ? e.roubo : e.prazo), // primeiro abre o roubo, depois encerra
  faltam: (e) => (e.fase === "escolher" || e.fase === "desenhar" ? [artista(e)] : []),
  placar: (e) => pontosDosTimes(e.pontos),
  segredos(e) {
    const podem = [artista(e)];
    if (e.fase === "escolher") return opcoes(e).map((o) => ({ texto: o.palavra, podem }));
    return e.fase === "desenhar" ? [{ texto: palavra(e).palavra, podem }] : [];
  },
};
