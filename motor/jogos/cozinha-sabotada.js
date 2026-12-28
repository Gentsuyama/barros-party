// 4. Cozinha Sabotada: ordens gritadas entre os celulares, um sabotador escondido e votação no meio e no fim.
import { Recusa,                                                                            } from "./contrato.js?v=2917761bb5";
import { PRATOS,            } from "./conteudo/cozinha-sabotada.js?v=2917761bb5";
import { contar, daIdade, explicar, lerEscolha, nomeDe, quemFalta, seg } from "./util.js?v=2917761bb5";

                                                                                                    
                                                                
               
                                                                                                    
                                                                                                       
                                                                                                                                     
                                                                                                     
                                                                     
                                                                                    
  

const FRASE_SAB = "Você é o SABOTADOR";
const FRASE_COZ = "Você é cozinheiro de verdade";
const FOGOS = ["baixo", "médio", "alto"];
const META = 65; // qualidade mínima, de 0 a 100
const T_TURNO = 200, T_ORDEM = 15, T_PAUSA = 2, T_TRAVA = 3, T_PROVA = 25;
const MAX_SABOTAGENS = 4;

const qualidade = (e        ) => (e.feitos + e.estragos ? Math.round((100 * e.feitos) / (e.feitos + e.estragos)) : 100);
const Maiuscula = (t        ) => t[0].toUpperCase() + t.slice(1);

function estragar(e        , prato        , peso        ) {
  e.estragos += peso; e.baques++;
  e.diario = [`${e.pratos[prato].emoji} Deu ruim: ${e.pratos[prato].prato}!`, ...e.diario].slice(0, 4);
}

/** Uma sabotagem pesa tanto quanto há gente na mesa, mas desconta aos poucos: a nota não dá um salto que a denuncie. */
function sabotar(e        , prato        , agora        ) {
  estragar(e, prato, 1);
  e.divida += e.js.length - 1; e.cobrar = agora + seg(3);
}

function novaOrdem(e        , quem        , s         , agora        ) {
  const usados = new Set(Object.values(e.ordens).map((o) => o?.controle));
  const livres = e.controles.filter((c) => !usados.has(c.id));
  // quase sempre a ordem é do controle de outra pessoa
  const deOutro = livres.filter((c) => c.dono !== quem);
  const c = s.um(s.real() < 0.85 && deOutro.length ? deOutro : livres);
  const valor = c.tipo === "fogo" ? s.um(FOGOS.filter((f) => f !== e.fogos[c.id])) : "";
  e.ordens[quem] = { controle: c.id, valor, prazo: agora + seg(T_ORDEM) };
}

function cozinhar(e        , s         , agora        ) {
  e.turno++; e.fase = "cozinhar"; e.prazo = agora + seg(T_TURNO); e.prontos = []; e.sabotagens = 0; e.pendentes = []; e.divida = 0;
  e.ordens = {}; e.trava = {}; e.prova = {}; e.espera = {};
  for (const j of e.js) novaOrdem(e, j.id, s, agora);
}
function fimDoTurno(e        , agora        ) {
  // o que o sabotador já fez vale, mesmo que o aviso ainda não tenha saído
  for (const p of e.pendentes) sabotar(e, p.prato, agora);
  e.estragos += e.divida;
  e.divida = 0; e.pendentes = []; e.ordens = {};
  e.fase = "votar"; e.votos = {}; e.prazo = agora + seg(60);
}

function apurar(e        , agora        ) {
  const { lider, total } = contar(e.votos);
  const acusado = lider && lider !== "ninguem" && (e.turno === 1 ? total[lider] * 2 > e.js.length : total[lider] * 2 >= e.js.length) ? lider : null;
  const nomeSab = nomeDe(e.js, e.sab);
  if (acusado === e.sab) return acabar(e, true, `Pegaram o sabotador! Era ${nomeSab}. A cozinha está salva.`);
  if (e.turno === 1) {
    e.fase = "meio"; e.prazo = agora + seg(12);
    e.aviso = acusado ? `${nomeDe(e.js, acusado)} não é o sabotador!` : "Ninguém foi acusado. O sabotador continua solto.";
    return;
  }
  const q = qualidade(e);
  if (q >= META) acabar(e, true, `O jantar saiu com nota ${q}! ${nomeSab} sabotou, mas não deu conta.`);
  else acabar(e, false, `O jantar falhou com nota ${q}. ${nomeSab} era o sabotador e venceu!`);
}
function acabar(e        , grupo         , texto        ) {
  e.fase = "fim"; e.texto = texto;
  e.vencedores = e.js.map((j) => j.id).filter((id) => (id !== e.sab) === grupo);
}

function cumpriu(e        , controle        , valor        , agora        )          {
  for (const [quem, o] of Object.entries(e.ordens)) {
    if (o && o.controle === controle && o.valor === valor) {
      e.ordens[quem] = null; e.espera[quem] = agora + seg(T_PAUSA); e.feitos++;
      return true;
    }
  }
  return false;
}

const barraJantar = (e        )        => ({ t: "barra", valor: qualidade(e), max: 100, rotulo: `Jantar: nota ${qualidade(e)} (precisa de ${META})`, cor: qualidade(e) >= META ? "#2e9e5b" : "#d8483b" });
const equipes = (e        )        => ({
  t: "lista",
  itens: e.pratos.map((p, i) => ({ texto: `${p.emoji} ${Maiuscula(p.prato)}`, extra: [...new Set(e.controles.filter((c) => c.prato === i).map((c) => nomeDe(e.js, c.dono)))].join(" e ") })),
});

const papeis = (n        )          => [
  { nome: "Cozinheiro", emoji: "🧑‍🍳", lado: "Cozinha", faz: "Grita as ordens, cumpre as dos outros e procura quem estraga.", vence: `A cozinha vence se pegar o sabotador, ou se o jantar terminar com nota ${META} ou mais.`, quantos: n - 1 },
  { nome: "Sabotador", emoji: "🧂", lado: "Sabotador", faz: `Estraga um prato quando toca em Provar a comida, até ${MAX_SABOTAGENS} vezes por turno. O estrago aparece um pouco depois.`, vence: `Vence se não for pego e o jantar terminar com nota menor que ${META}.`, quantos: 1 },
];
/** O que fazer agora. O mesmo para cozinheiro e sabotador. */
function fazer(e        , id               )                {
  const tv = id === null;
  if (e.fase === "ler") return !tv && e.prontos.includes(id)
    ? { agora: "Espere os outros lerem.", porque: "Logo começam as ordens. Prepare a voz!" }
    : { agora: tv ? "Segurem o dedo na carta do celular e leiam o papel." : "Segure o dedo na carta e leia seu papel.", porque: "Um de vocês é o sabotador e vai estragar pratos escondido." };
  if (e.fase === "cozinhar") return tv
    ? { agora: "Gritem as ordens e cumpram as dos outros.", porque: `Ordem feita a tempo sobe a nota. Ordem perdida e sabotagem descem. O jantar precisa de ${META}.` }
    : { agora: "Grite a sua ordem. Ouviu uma que é sua? Toque no botão.", porque: "Ordem perdida baixa a nota do jantar." };
  if (e.fase === "votar") return !tv && id in e.votos
    ? { agora: "Voto feito. Espere os outros.", porque: "Dá para mudar até todos votarem." }
    : { agora: tv ? "Conversem e votem: quem está estragando?" : "Vote em quem você acha que é o sabotador.", porque: e.turno === 1
      ? "Se mais da metade acertar, vocês vencem já. Se errar, ainda tem o 2º turno."
      : `Última chance: metade dos votos já pega. Se ele escapar, vale a nota: ${META} ou mais salva.` };
  if (e.fase === "meio") return { agora: tv ? "Preparem-se: vem aí o 2º e último turno." : "Prepare-se: vem aí o 2º e último turno.", porque: `O sabotador ainda está aqui. A nota do jantar continua de onde parou: ${qualidade(e)}.` };
}

export const jogo                 = explicar({
  numero: 4,
  iniciar(js, op, s, agora) {
    const pratos = s.varios(daIdade(PRATOS, op.idade), js.length);
    const roda = s.embaralhar(js.map((j) => j.id));
    const controles             = [];
    const fogos                         = {};
    // cada pessoa cuida de um prato e ajuda no prato de quem está ao lado
    roda.forEach((dono, i) => {
      const k = (i + 1) % roda.length, p = pratos[i], outro = pratos[k];
      controles.push(
        { id: `m${i}`, dono, prato: i, tipo: "botao", rotulo: `Mexer ${p.prato}` },
        { id: `c${i}`, dono, prato: i, tipo: "botao", rotulo: `Cortar ${p.cortar}` },
        { id: `t${i}`, dono, prato: k, tipo: "botao", rotulo: `Temperar ${outro.prato}` },
        { id: `f${i}`, dono, prato: i, tipo: "fogo", rotulo: p.fogo },
      );
      fogos[`f${i}`] = "médio";
    });
    return {
      js, sab: s.um(js).id, pratos, controles, fogos, fase: "ler", turno: 0, prazo: agora + seg(30), prontos: [],
      ordens: {}, espera: {}, trava: {}, prova: {}, sabotagens: 0, pendentes: [], divida: 0, cobrar: 0, feitos: 0, estragos: 0, diario: [], baques: 0,
      votos: {}, aviso: "", vencedores: [], texto: "",
    };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    if (e.fase === "ler" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length === e.js.length) cozinhar(e, s, agora);
    } else if (e.fase === "cozinhar" && a.tipo === "provar") {
      if (agora < (e.prova[id] ?? 0)) throw new Recusa("Espere um pouco para provar de novo.");
      e.prova[id] = agora + seg(T_PROVA);
      if (id === e.sab && e.sabotagens < MAX_SABOTAGENS) {
        e.sabotagens++;
        const meus = [...new Set(e.controles.filter((c) => c.dono === id).map((c) => c.prato))];
        e.pendentes.push({ quando: agora + seg(s.int(3, 10)), prato: s.um(meus) });
      }
    } else if (e.fase === "cozinhar") {
      const c = e.controles.find((x) => x.id === a.tipo && x.dono === id);
      if (!c) throw new Recusa("Esse controle não é seu.");
      if (agora < (e.trava[id] ?? 0)) throw new Recusa("Calma! Espere um instante.");
      const valor = c.tipo === "fogo" ? lerEscolha(a, FOGOS) : "";
      if (c.tipo === "fogo") {
        if (e.fogos[c.id] === valor) throw new Recusa("O fogo já está assim.");
        e.fogos[c.id] = valor;
      }
      // mexer sem ordem trava um pouco: não adianta apertar tudo
      if (!cumpriu(e, c.id, valor, agora)) e.trava[id] = agora + seg(T_TRAVA);
    } else if (e.fase === "votar" && a.tipo === "voto") {
      e.votos[id] = lerEscolha(a, [...e.js.map((j) => j.id).filter((x) => x !== id), "ninguem"]);
      if (Object.keys(e.votos).length === e.js.length) apurar(e, agora);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "fim") return;
    if (e.fase === "cozinhar") {
      if (agora >= e.prazo) return fimDoTurno(e, agora);
      for (const p of e.pendentes.filter((x) => agora >= x.quando)) sabotar(e, p.prato, agora);
      e.pendentes = e.pendentes.filter((x) => agora < x.quando);
      if (e.divida > 0 && agora >= e.cobrar) { e.divida--; e.estragos++; e.cobrar = agora + seg(3); }
      for (const j of e.js) {
        const o = e.ordens[j.id];
        if (o) {
          if (agora < o.prazo) continue;
          estragar(e, e.controles.find((c) => c.id === o.controle) .prato, 1);
          e.ordens[j.id] = null; e.espera[j.id] = agora + seg(T_PAUSA);
        } else if (agora >= (e.espera[j.id] ?? 0)) novaOrdem(e, j.id, s, agora);
      }
      return;
    }
    if (agora < e.prazo) return;
    if (e.fase === "votar") apurar(e, agora);
    else cozinhar(e, s, agora); // "ler" e "meio"
  },
  visaoDoJogador(e, id, agora)       {
    const sab = id === e.sab;
    const carta        = {
      t: "segredo", titulo: "Seu papel", v: sab ? FRASE_SAB : FRASE_COZ,
      ajuda: sab
        ? "Para os outros, esse botão não faz nada. Ninguém sabe que foi você."
        : "Para você, Provar a comida não muda nada.",
    };
    if (e.fase === "ler") return { titulo: "Leia em segredo", prazo: e.prazo, blocos: [carta, { t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) }] };
    if (e.fase === "cozinhar") {
      const o = e.ordens[id];
      const c = o && e.controles.find((x) => x.id === o.controle) ;
      const travado = agora < (e.trava[id] ?? 0);
      const blocos          = [
        c && o
          ? { t: "texto", v: `📣 ${c.tipo === "fogo" ? `${c.rotulo} no ${o.valor}` : c.rotulo}!`, tom: "grande" }
          : { t: "texto", v: "Próxima ordem chegando...", tom: "fraco" },
      ];
      if (o) blocos.push({ t: "barra", valor: Math.max(0, Math.ceil((o.prazo - agora) / 1000)), max: T_ORDEM });
      for (const x of e.controles.filter((k) => k.dono === id)) {
        if (x.tipo === "botao") blocos.push({ t: "botao", id: x.id, rotulo: x.rotulo, off: travado });
        else blocos.push(
          { t: "texto", v: x.rotulo + (travado ? " (espere)" : "") },
          { t: "escolha", id: x.id, colunas: 3, marcada: e.fogos[x.id], opcoes: FOGOS.map((f) => ({ v: f, rotulo: Maiuscula(f), off: travado || e.fogos[x.id] === f })) },
        );
      }
      blocos.push({ t: "botao", id: "provar", rotulo: "Provar a comida", nota: "Só estraga se for o sabotador", off: agora < (e.prova[id] ?? 0) }, carta);
      return { titulo: `Cozinha, turno ${e.turno}`, prazo: e.prazo, som: "errado:" + e.baques, blocos };
    }
    if (e.fase === "votar") return {
      titulo: "Quem sabota?", prazo: e.prazo, blocos: [
        { t: "escolha", id: "voto", colunas: 2, marcada: e.votos[id], opcoes: [...e.js.filter((j) => j.id !== id).map((j) => ({ v: j.id, rotulo: j.nome, jogador: j.id })), { v: "ninguem", rotulo: "Não sei", nota: "Não acusa ninguém" }] },
        carta,
      ],
    };
    if (e.fase === "meio") return { titulo: "De volta ao fogão", prazo: e.prazo, blocos: [{ t: "texto", v: e.aviso }, carta] };
    return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Não foi dessa vez", blocos: [{ t: "texto", v: e.texto }] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "ler") return { titulo: "Cozinha Sabotada", prazo: e.prazo, blocos: [equipes(e), quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "cozinhar") return {
      titulo: `Turno ${e.turno} de 2`, prazo: e.prazo, som: "errado:" + e.baques, fundo: qualidade(e) >= META ? "dia" : "perigo", blocos: [
        barraJantar(e),
        { t: "lista", itens: e.diario.length ? e.diario.map((texto) => ({ texto, tom: "ruim"          })) : [{ texto: "Tudo cheirando bem.", tom: "bom"          }] },
        equipes(e),
      ],
    };
    if (e.fase === "votar") return { titulo: "Quem está sabotando?", prazo: e.prazo, fundo: "perigo", blocos: [barraJantar(e), equipes(e), quemFalta(e.js, (i) => i in e.votos)] };
    if (e.fase === "meio") return { titulo: "Intervalo", prazo: e.prazo, blocos: [{ t: "emoji", v: "🧑‍🍳" }, { t: "texto", v: e.aviso, tom: "grande" }, barraJantar(e)] };
    return { titulo: "Jantar encerrado", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, barraJantar(e), { t: "jogadores", itens: [{ id: e.sab, nota: "sabotador", destaque: true }] }] };
  },
  papeis: (e) => papeis(e.js.length),
  relogioCorre: (e) => e.fase === "cozinhar", // as ordens vencem: aqui a pressa é o jogo
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    return [
      { texto: FRASE_SAB, podem: [e.sab] },
      { texto: FRASE_COZ, podem: e.js.map((j) => j.id).filter((i) => i !== e.sab) },
    ];
  },
}, fazer, (e, id) => papeis(e.js.length)[id === e.sab ? 1 : 0]);
