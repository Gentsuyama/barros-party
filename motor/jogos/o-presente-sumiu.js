// 19. O Presente Sumiu: cada celular tem pistas diferentes; juntas, elas apontam uma única resposta.
import { Recusa, Sorteio,                                                  } from "./contrato.js?v=4ee0696329";
import { HORARIOS, LUGARES, SUSPEITOS,           } from "./conteudo/o-presente-sumiu.js?v=4ee0696329";
import { contar, daIdade, explicar, lerEscolha, quemFalta, seg } from "./util.js?v=4ee0696329";

/** Uma pista diz que os valores juntos são impossíveis: um valor (não foi X) ou um par (se foi X, não foi Y). */
                                                     // [categoria, valor]
                                                                        

const CAT = ["quem", "onde", "quando"]         ;
const maiuscula = (s        ) => s[0].toUpperCase() + s.slice(1);

function frase(itens          , nao                    )         {
  const [[c, v], outro] = nao;
  const f = itens[c][v].frase;
  if (!outro) return c === 0 ? `Quem pegou não foi ${f}.` : `O presente não sumiu ${f}.`;
  const g = itens[outro[0]][outro[1]].frase;
  return c === 0 ? `Se foi ${f}, não foi ${g}.` : `Se sumiu ${f}, não foi ${g}.`;
}
const sobram = (k        , pistas         ) => {
  let n = 0;
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) for (let c = 0; c < k; c++) {
    const t = [a, b, c];
    if (!pistas.some((p) => p.nao.every(([cat, v]) => t[cat] === v))) n++;
  }
  return n;
};

/** Monta um caso com solução única: juntando tudo sobra uma resposta, e sozinho ninguém resolve. */
export function montarCaso(n        , idade             , s         )       {
  const k = n <= 4 ? 4 : 5;
  const itens = [SUSPEITOS, LUGARES, HORARIOS].map((l) => s.varios(daIdade(l, idade), k));
  const resposta = [s.int(0, k - 1), s.int(0, k - 1), s.int(0, k - 1)];
  const nova = (nao                    )        => ({ nao, t: frase(itens, nao) });
  const errados = (c        ) => [...Array(k).keys()].filter((v) => v !== resposta[c]);
  const simples = [0, 1, 2].flatMap((c) => s.varios(errados(c), k - 2).map((v) => nova([[c, v]])));
  const pares          = [];
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) for (let x = 0; x < k; x++) for (let y = 0; y < k; y++) {
    if (x !== resposta[a] || y !== resposta[b]) pares.push(nova([[a, x], [b, y]]));
  }
  // Junta pistas que eliminam algo até sobrar uma resposta, e tira as que sobraram à toa.
  let usadas          = [];
  let resto = k ** 3;
  for (const p of [...simples, ...s.embaralhar(pares)]) {
    const r = sobram(k, [...usadas, p]);
    if (r < resto) { usadas.push(p); resto = r; }
    if (resto === 1) break;
  }
  for (const p of s.embaralhar(usadas)) {
    const sem = usadas.filter((x) => x !== p);
    if (sobram(k, sem) === 1) usadas = sem;
  }
  // Todo mundo tem pelo menos duas pistas; as extras são verdadeiras e repetem o cerco.
  const extras = s.embaralhar(pares.filter((p) => !usadas.some((u) => u.t === p.t)));
  const maos            = Array.from({ length: n }, () => []);
  s.embaralhar(usadas).forEach((p, i) => maos[i % n].push(p));
  for (const mao of maos) {
    for (let i = 0; mao.length < 2 && i < extras.length; i++) {
      if (sobram(k, [...mao, extras[i]]) > 1) mao.push(...extras.splice(i--, 1));
    }
  }
  return { itens, resposta, pistas: maos.map((m) => s.embaralhar(m).map((p) => p.t)) };
}

                      
                                                                                                                                  
                                                                                                                             
  

const TENTATIVAS = 2;

function mudar(e        , fase                , prazo        ) {
  e.fase = fase; e.prazo = prazo; e.prontos = [];
}
const investigar = (e        , agora        ) => mudar(e, "investigar", Math.max(e.fim, agora + seg(60)));
const contaResposta = (e        ) => `Foi ${e.itens[0][e.resposta[0]].frase}, ${e.itens[1][e.resposta[1]].frase}, ${e.itens[2][e.resposta[2]].frase}.`;

function julgar(e        , agora        ) {
  e.tentativas++;
  const certo = CAT.every((c, i) => {
    const votos = Object.fromEntries(Object.entries(e.palpites).filter(([, p]) => c in p).map(([id, p]) => [id, p[c]]));
    return contar(votos).lider === String(e.resposta[i]);
  });
  if (certo || e.tentativas >= TENTATIVAS || agora >= e.fim) {
    e.fase = "fim";
    e.vencedores = certo ? e.js.map((j) => j.id) : [];
    e.texto = certo ? `Caso resolvido! ${contaResposta(e)}` : `O presente continua sumido. ${contaResposta(e)}`;
  } else {
    e.anuncio = "Não foi isso. Resta uma chance!";
    e.palpites = {};
    investigar(e, agora);
  }
}
const quadro = (e        , c        )        => ({
  t: "lista", itens: e.itens[c].map((x, v) => ({ texto: `${x.emoji} ${x.nome}`, riscado: e.riscados.includes(`${c}-${v}`) })),
});
const escolhaDoQuadro = (e        )        => ({
  t: "escolha", id: "riscar", colunas: 3, marcada: e.riscados,
  opcoes: e.itens.flatMap((l, c) => l.map((x, v) => ({ v: `${c}-${v}`, rotulo: x.nome, emoji: e.riscados.includes(`${c}-${v}`) ? "❌" : x.emoji }))),
});

function fazer(e        , id               )                {
  const tv = id === null, foi = !tv && e.prontos.includes(id);
  if (e.fase === "ler") return foi ? { agora: "Espere os outros lerem.", porque: "Depois, cada um conta as suas pistas em voz alta." }
    : { agora: tv ? "Segurem o dedo na carta do celular e leiam as pistas." : "Segure o dedo na carta e leia suas pistas.", porque: "Cada um tem pistas diferentes. Só juntando todas dá para descobrir." };
  if (e.fase === "investigar") return foi ? { agora: "Continue ajudando até a acusação começar.", porque: "Ela começa quando mais da metade tocar em Vamos acusar." }
    : { agora: tv ? "Contem as pistas e risquem o que é impossível." : "Conte suas pistas e risque o que não pode ser.", porque: `O risco aparece para todos. No fim sobra um de cada: quem, onde e quando.${e.tentativas ? " Resta 1 chance!" : ""}` };
  if (e.fase === "acusar") return !tv && Object.keys(e.palpites[id] ?? {}).length === 3 ? { agora: "Acusação feita. Espere os outros.", porque: "Dá para mudar até todos marcarem." }
    : { agora: tv ? "Combinem e marquem quem, onde e quando." : "Marque quem pegou, onde e quando.", porque: `Vale o mais votado em cada um. ${e.tentativas ? "É a última chance!" : "Vocês têm 2 chances no jogo."}` };
}

export const jogo                 = explicar({
  numero: 19,
  iniciar(js, op, s, agora) {
    return {
      ...montarCaso(js.length, op.idade, s), js, fase: "ler", prazo: agora + seg(45), fim: agora + seg(14 * 60), prontos: [], riscados: [],
      palpites: {}, tentativas: 0, anuncio: "", vencedores: [], texto: "",
    };
  },
  agir(e, id, a, _s, agora) {
    if (!e.js.some((j) => j.id === id) || e.fase === "fim") throw new Recusa("Agora não dá.");
    if (e.fase === "ler" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length === e.js.length) investigar(e, agora);
    } else if (e.fase === "investigar" && a.tipo === "riscar") {
      const v = lerEscolha(a, e.itens.flatMap((l, c) => l.map((_, i) => `${c}-${i}`)));
      e.riscados = e.riscados.includes(v) ? e.riscados.filter((x) => x !== v) : [...e.riscados, v];
    } else if (e.fase === "investigar" && a.tipo === "acusar") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length * 2 > e.js.length) mudar(e, "acusar", agora + seg(75));
    } else if (e.fase === "acusar" && (CAT                     ).includes(a.tipo)) {
      const c = (CAT                     ).indexOf(a.tipo);
      const v = lerEscolha(a, e.itens[c].map((_, i) => String(i)));
      (e.palpites[id] ??= {})[a.tipo] = v;
      if (e.js.every((j) => Object.keys(e.palpites[j.id] ?? {}).length === 3)) julgar(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "ler") investigar(e, agora);
    else if (e.fase === "investigar") mudar(e, "acusar", agora + seg(75));
    else julgar(e, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") return { titulo: e.vencedores.length ? "Vocês venceram!" : "Sumiu de vez", blocos: [{ t: "texto", v: e.texto }] };
    const i = e.js.findIndex((j) => j.id === id);
    const pistas        = { t: "segredo", titulo: "Suas pistas", v: e.pistas[i].join(" "), ajuda: "Conte em voz alta. Não mostre a tela." };
    if (e.fase === "ler") return { titulo: "Leia suas pistas", prazo: e.prazo, blocos: [pistas, { t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) }] };
    if (e.fase === "investigar") return { titulo: "Investiguem!", prazo: e.prazo, blocos: [pistas, escolhaDoQuadro(e), { t: "botao", id: "acusar", rotulo: "Vamos acusar", nota: "Começa quando mais da metade tocar", off: e.prontos.includes(id) }] };
    const meu = e.palpites[id] ?? {};
    const titulos = ["Quem pegou?", "Onde foi?", "Quando foi?"];
    return { titulo: "Acusação", prazo: e.prazo, fundo: "perigo", blocos: [
      ...CAT.flatMap((c, n)          => [{ t: "texto", v: titulos[n] }, { t: "escolha", id: c, colunas: 2, marcada: meu[c], opcoes: e.itens[n].map((x, v) => ({ v: String(v), rotulo: x.nome, emoji: x.emoji })) }]),
      pistas] };
  },
  visaoDoPalco(e) {
    if (e.fase === "ler") return { titulo: "O presente sumiu!", prazo: e.prazo, fundo: "festa", blocos: [{ t: "emoji", v: "🎁" }, { t: "texto", v: "Quem pegou, onde e quando?", tom: "grande" }, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "investigar") return { titulo: "Quadro de pistas", prazo: e.prazo, som: e.tentativas ? "errado:" + e.tentativas : undefined, blocos: [...(e.anuncio ? [{ t: "texto"         , v: e.anuncio, tom: "alerta"          }] : []), quadro(e, 0), quadro(e, 1), quadro(e, 2)] };
    if (e.fase === "acusar") return { titulo: "Façam a acusação!", prazo: e.prazo, fundo: "perigo", som: "tambor:" + e.tentativas, blocos: [quemFalta(e.js, (i) => Object.keys(e.palpites[i] ?? {}).length === 3)] };
    return { titulo: e.vencedores.length ? "Caso resolvido!" : "Não foi dessa vez", som: "fim", fundo: "festa", blocos: [{ t: "emoji", v: "🎁" }, { t: "texto", v: e.texto, tom: "grande" }] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    return e.pistas.flatMap((mao, i) => mao.map((t) => ({ texto: t, podem: [e.js[i].id] })));
  },
}, fazer);
