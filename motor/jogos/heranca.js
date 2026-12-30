// 6. Herança: objetivos secretos, documentos que mudam de mão (troca ou roubo) e votação final da partilha.
import { Recusa,                                                                } from "./contrato.js?v=54c78d4f9d";
import { DOCUMENTOS, NOME_CATEGORIA, TESTAMENTO,                                } from "./conteudo/heranca.js?v=54c78d4f9d";
import { contar, daIdade, explicar, lerEscolha, nomeDe, quemFalta, seg } from "./util.js?v=54c78d4f9d";

                                                                                                 
                                                                           
               
                                                                                                        
                                                                                                          
                                                                                                                 
                                                                                                                     
                                                                                                                       
                                                                                      
  

const RODADAS = 4, MAX_ROUBOS = 2;

/** Os objetivos possíveis: texto para o dono e a conferência no fim. */
const OBJETIVOS                                                                                                             = {
  imoveis: { texto: () => "terminar com 2 imóveis ou mais", ok: (e, id) => quantos(e, id, "imovel") >= 2 },
  veiculos: { texto: () => "terminar com 2 veículos ou mais", ok: (e, id) => quantos(e, id, "veiculo") >= 2 },
  bichos: { texto: () => "ficar com um bicho e nenhum imóvel", ok: (e, id) => quantos(e, id, "bicho") >= 1 && quantos(e, id, "imovel") === 0 },
  testamento: { texto: () => `terminar com o ${TESTAMENTO.toLowerCase()}`, ok: (e, id) => e.maos[id].some((d) => e.docs[d].nome === TESTAMENTO) },
  documento: { texto: (e, o) => `terminar com o documento "${e.docs[o.doc ].nome}"`, ok: (e, id, o) => e.maos[id].includes(o.doc ) },
  entregar: { texto: (e, o) => `fazer ${nomeDe(e.js, o.alvo )} terminar com "${e.docs[o.doc ].nome}"`, ok: (e, _id, o) => e.maos[o.alvo ].includes(o.doc ) },
  semImovel: { texto: (e, o) => `deixar ${nomeDe(e.js, o.alvo )} sem nenhum imóvel`, ok: (e, _id, o) => quantos(e, o.alvo , "imovel") === 0 },
  poucos: { texto: () => "terminar com 2 documentos ou menos", ok: (e, id) => e.maos[id].length <= 2 },
  muitos: { texto: () => "terminar com 4 documentos ou mais", ok: (e, id) => e.maos[id].length >= 4 },
  variado: { texto: () => "terminar com documentos de 4 tipos diferentes", ok: (e, id) => new Set(e.maos[id].map((d) => e.docs[d].cat)).size >= 4 },
  par: { texto: (_e, o) => `ter um ${NOME_CATEGORIA[o.cat ]} e um ${NOME_CATEGORIA[o.cat2 ]}`, ok: (e, id, o) => quantos(e, id, o.cat ) >= 1 && quantos(e, id, o.cat2 ) >= 1 },
  rico: { texto: () => "juntar documentos que somem 18 pontos de valor", ok: (e, id) => soma(e, id) >= 18 },
  modesto: { texto: () => "terminar com algum documento, somando no máximo 9 pontos", ok: (e, id) => e.maos[id].length > 0 && soma(e, id) <= 9 },
  trocador: { texto: () => "fazer 2 trocas aceitas", ok: (e, id) => (e.trocas[id] ?? 0) >= 2 },
  intocado: { texto: () => "não ser roubado nem uma vez", ok: (e, id) => !e.roubado[id] },
  maoLeve: { texto: () => "roubar 2 vezes e terminar com 3 documentos ou mais", ok: (e, id) => (e.roubos[id] ?? 0) >= 2 && e.maos[id].length >= 3 },
  herdeiro: { texto: () => "ser escolhido como herdeiro de tudo na votação final", ok: (e, id) => e.decisao === id },
  padrinho: { texto: (e, o) => `fazer de ${nomeDe(e.js, o.alvo )} o herdeiro de tudo na votação`, ok: (e, _id, o) => e.decisao === o.alvo },
  igual: { texto: () => "fazer a votação final dividir tudo em partes iguais", ok: (e) => e.decisao === "igual" },
  doar: { texto: () => "fazer a votação final doar tudo para o abrigo de gatos", ok: (e) => e.decisao === "doar" },
  cadaUm: { texto: () => "fazer cada um ficar com o que tem na votação final", ok: (e) => e.decisao === "cada" },
};

const quantos = (e        , id        , cat           ) => e.maos[id].filter((d) => e.docs[d].cat === cat).length;
const soma = (e        , id        ) => e.maos[id].reduce((t, d) => t + e.docs[d].valor, 0);
const textoObjetivo = (e        , id        ) => `Seu objetivo: ${OBJETIVOS[e.objetivos[id].tipo].texto(e, e.objetivos[id])}.`;
const rotuloDoc = (e        , d        ) => `${e.docs[d].emoji} ${e.docs[d].nome}`;
const item = (e        , d        ) => ({ texto: rotuloDoc(e, d), extra: `${NOME_CATEGORIA[e.docs[d].cat]}, ${e.docs[d].valor}` });

function recado(e        , id        , texto        ) { e.recados[id] = [texto, ...(e.recados[id] ?? [])].slice(0, 3); }
function noticia(e        , texto        ) { e.jornal = [texto, ...e.jornal].slice(0, 4); }

function novaRodada(e        , s         , agora        ) {
  e.rodada++; e.fase = "rodada"; e.prazo = agora + seg(330); e.prontos = [];
  e.propostas = {}; e.rascunho = {}; e.roubouNaRodada = []; e.roubadoNaRodada = []; e.pares = {};
  const fila = s.embaralhar(e.js.map((j) => j.id));
  for (let i = 0; i + 1 < fila.length; i += 2) { e.pares[fila[i]] = fila[i + 1]; e.pares[fila[i + 1]] = fila[i]; }
}
function avancar(e        , s         , agora        ) {
  e.prontos = [];
  if (e.fase === "ler") novaRodada(e, s, agora);
  else if (e.fase === "rodada" && e.rodada < RODADAS) novaRodada(e, s, agora);
  else if (e.fase === "rodada") { e.fase = "conversa"; e.prazo = agora + seg(180); e.propostas = {}; }
  else if (e.fase === "conversa") { e.fase = "votar"; e.prazo = agora + seg(90); }
}

const rotuloDecisao = (e        , v        ) =>
  v === "igual" ? "dividir em partes iguais" : v === "doar" ? "doar tudo para o abrigo de gatos" : v === "cada" ? "cada um fica com o que tem" : `tudo para ${nomeDe(e.js, v)}`;

function apurar(e        , s         ) {
  // quem segura o rascunho do testamento vota com peso 2
  const votos                         = { ...e.votos };
  const dono = e.js.find((j) => e.maos[j.id].some((d) => e.docs[d].nome === TESTAMENTO))?.id;
  if (dono && e.votos[dono]) votos["testamento"] = e.votos[dono];
  const { mais } = contar(votos);
  e.decisao = mais.length ? s.um(mais) : "doar";
  e.vencedores = e.js.map((j) => j.id).filter((id) => OBJETIVOS[e.objetivos[id].tipo].ok(e, id, e.objetivos[id]));
  e.fase = "fim";
  e.texto = `Decisão: ${rotuloDecisao(e, e.decisao)}. ${e.vencedores.length ? `Cumpriram o objetivo: ${e.vencedores.map((i) => nomeDe(e.js, i)).join(", ")}.` : "Ninguém cumpriu o objetivo. O tio riria."}`;
}

function sortearObjetivos(js           , docs             , maos                          , s         )                           {
  const tipos = s.varios(Object.keys(OBJETIVOS), js.length);
  const emJogo = Object.values(maos).flat();
  const cats = [...new Set(emJogo.map((d) => docs[d].cat))];
  return Object.fromEntries(js.map((j, i)                     => {
    const tipo = tipos[i];
    const outros = js.filter((x) => x.id !== j.id);
    // para tirar imóvel, o alvo precisa ter um
    const comImovel = outros.filter((x) => maos[x.id].some((d) => docs[d].cat === "imovel"));
    const alvo = s.um(tipo === "semImovel" && comImovel.length ? comImovel : outros).id;
    // documentos que a pessoa (ou o alvo) ainda não tem, para o objetivo não vir pronto
    const fora = emJogo.filter((d) => !maos[tipo === "entregar" ? alvo : j.id].includes(d));
    const [cat, cat2] = s.varios(cats, 2);
    return [j.id, { tipo, alvo, doc: s.um(fora), cat, cat2 }];
  }));
}

/** O que fazer agora. Nada aqui fala do objetivo de ninguém. */
function fazer(e        , id               )                {
  const tv = id === null, li = !tv && e.prontos.includes(id), resta = RODADAS - e.rodada;
  if (e.fase === "ler") return li ? { agora: "Espere os outros lerem.", porque: `Serão ${RODADAS} rodadas de conversa e troca, e uma votação no fim.` }
    : { agora: tv ? "Leiam no celular o objetivo secreto." : "Segure o dedo na carta e leia seu objetivo.", porque: "Vence quem cumprir o próprio objetivo. Cada um tem um diferente." };
  if (e.fase === "rodada") {
    const depois = resta > 1 ? `Depois desta, faltam ${resta} rodadas.` : resta === 1 ? "Depois desta, falta 1 rodada." : "Esta é a última rodada de trocas.";
    if (!tv && Object.values(e.propostas).some((p) => p.para === id)) return { agora: "Chegou uma proposta: aceite ou recuse.", porque: "Aceitar troca os papéis na hora. Recusar não muda nada." };
    if (li) return { agora: "Você encerrou. Espere os outros.", porque: "Ainda dá para conversar e trocar até todos encerrarem." };
    return { agora: tv ? "Conversem em particular, troquem ou roubem papéis." : "Converse, troque ou roube papéis.", porque: `Só conta o que cada um tiver no fim. ${depois}` };
  }
  if (e.fase === "conversa") return li ? { agora: "Espere os outros para votar.", porque: "Aproveite para combinar mais um voto." }
    : { agora: tv ? "Combinem os votos: quem fica com a herança?" : "Combine votos: quem fica com a herança?", porque: "Acabaram as trocas. Quem tem o rascunho do testamento vota em dobro." };
  if (e.fase === "votar") return !tv && id in e.votos ? { agora: "Voto feito. Espere os outros.", porque: "Dá para mudar até todos votarem." }
    : { agora: tv ? "Votem no celular: como dividir a herança?" : "Vote: como dividir a herança?", porque: "Ganha a mais votada. Ela só ajuda quem tem objetivo de votação. Empate é sorteio." };
}

export const jogo                 = explicar({
  numero: 6,
  iniciar(js, op, s, agora) {
    const todos = daIdade(DOCUMENTOS, op.idade);
    const testamento = todos.find((d) => d.nome === TESTAMENTO) ;
    const docs = s.embaralhar([testamento, ...s.varios(todos.filter((d) => d !== testamento), js.length * 3 - 1)]);
    const maos = Object.fromEntries(js.map((j, i) => [j.id, [i * 3, i * 3 + 1, i * 3 + 2]]));
    return {
      js, docs, maos, objetivos: sortearObjetivos(js, docs, maos, s), fase: "ler", rodada: 0, prazo: agora + seg(60), prontos: [],
      rascunho: {}, propostas: {}, pares: {}, roubos: {}, roubouNaRodada: [], roubadoNaRodada: [], roubado: {}, trocas: {},
      recados: {}, jornal: [], votos: {}, decisao: "", vencedores: [], texto: "",
    };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id)) throw new Recusa("Você não está no jogo.");
    const outros = e.js.map((j) => j.id).filter((x) => x !== id);
    const marcarPronto = () => {
      if (!e.prontos.includes(id)) e.prontos.push(id);
      if (e.prontos.length === e.js.length) avancar(e, s, agora);
    };
    if ((e.fase === "ler" || e.fase === "rodada" || e.fase === "conversa") && a.tipo === "pronto") return marcarPronto();
    if (e.fase === "votar" && a.tipo === "voto") {
      e.votos[id] = lerEscolha(a, ["igual", "doar", "cada", ...e.js.map((j) => j.id)]);
      if (Object.keys(e.votos).length === e.js.length) apurar(e, s);
      return;
    }
    if (e.fase !== "rodada") throw new Recusa("Agora não dá.");
    if (a.tipo === "para" || a.tipo === "dou" || a.tipo === "quero") {
      const validas = a.tipo === "para" ? outros
        : a.tipo === "dou" ? ["nada", ...e.maos[id].map(String)]
        : ["nada", ...Object.values(e.maos).flat().filter((d) => !e.maos[id].includes(d)).map(String)];
      const v = lerEscolha(a, validas);
      (e.rascunho[id] ??= {})[a.tipo] = v;
    } else if (a.tipo === "propor") {
      const r = e.rascunho[id];
      if (!r?.para || r.dou === undefined || r.quero === undefined) throw new Recusa("Escolha a pessoa, o que dá e o que pede.");
      if (r.dou === "nada" && r.quero === "nada") throw new Recusa("A proposta está vazia.");
      const num = (v        ) => (v === "nada" ? null : Number(v));
      const p = { para: r.para, dou: num(r.dou), quero: num(r.quero) };
      if (p.dou !== null && !e.maos[id].includes(p.dou)) throw new Recusa("Você não tem mais esse papel.");
      e.propostas[id] = p;
      delete e.rascunho[id];
    } else if (a.tipo === "aceitar" || a.tipo === "recusar") {
      const de = lerEscolha(a, outros);
      const p = e.propostas[de];
      if (!p || p.para !== id) throw new Recusa("Essa proposta sumiu.");
      if (a.tipo === "recusar") {
        delete e.propostas[de];
        recado(e, de, `${nomeDe(e.js, id)} recusou sua proposta.`);
        return;
      }
      if (p.quero !== null && !e.maos[id].includes(p.quero)) throw new Recusa("Você não tem o que foi pedido.");
      if (p.dou !== null && !e.maos[de].includes(p.dou)) throw new Recusa("O papel oferecido já sumiu.");
      if (p.dou !== null) { e.maos[de] = e.maos[de].filter((d) => d !== p.dou); e.maos[id].push(p.dou); }
      if (p.quero !== null) { e.maos[id] = e.maos[id].filter((d) => d !== p.quero); e.maos[de].push(p.quero); }
      delete e.propostas[de];
      if (p.dou !== null && p.quero !== null) { e.trocas[de] = (e.trocas[de] ?? 0) + 1; e.trocas[id] = (e.trocas[id] ?? 0) + 1; }
      recado(e, de, `${nomeDe(e.js, id)} aceitou sua proposta!`);
      noticia(e, `🤝 ${nomeDe(e.js, de)} e ${nomeDe(e.js, id)} fecharam um acordo.`);
    } else if (a.tipo === "roubar") {
      const alvo = lerEscolha(a, outros);
      if ((e.roubos[id] ?? 0) >= MAX_ROUBOS) throw new Recusa("Você já usou seus roubos.");
      if (e.roubouNaRodada.includes(id)) throw new Recusa("Só um roubo por rodada.");
      if (e.roubadoNaRodada.includes(alvo)) throw new Recusa("Essa pessoa já está de olho na pasta.");
      if (!e.maos[alvo].length) throw new Recusa("Não há nada para pegar ali.");
      const d = s.um(e.maos[alvo]);
      e.maos[alvo] = e.maos[alvo].filter((x) => x !== d);
      e.maos[id].push(d);
      e.roubos[id] = (e.roubos[id] ?? 0) + 1;
      e.roubado[alvo] = (e.roubado[alvo] ?? 0) + 1;
      e.roubouNaRodada.push(id); e.roubadoNaRodada.push(alvo);
      recado(e, alvo, `Sumiu da sua pasta: ${e.docs[d].nome}!`);
      recado(e, id, `Você pegou: ${e.docs[d].nome}.`);
      noticia(e, `🕵️ Sumiu um papel de ${nomeDe(e.js, alvo)}.`);
    } else throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "votar") apurar(e, s);
    else avancar(e, s, agora);
  },
  visaoDoJogador(e, id)       {
    if (e.fase === "fim") {
      const venceu = e.vencedores.includes(id);
      return { titulo: venceu ? "Você conseguiu!" : "Não foi dessa vez", blocos: [{ t: "texto", v: textoObjetivo(e, id), tom: venceu ? "bom" : "ruim" }, { t: "texto", v: e.texto }] };
    }
    const carta        = { t: "segredo", titulo: "Objetivo secreto", v: textoObjetivo(e, id), ajuda: "Só você sabe. Minta à vontade sobre ele." };
    const pasta        = e.maos[id].length ? { t: "lista", itens: e.maos[id].map((d) => item(e, d)) } : { t: "texto", v: "Sua pasta está vazia.", tom: "fraco" };
    const pronto = (rotulo        , nota         )        => ({ t: "botao", id: "pronto", rotulo, ...(nota && { nota }), off: e.prontos.includes(id) });
    if (e.fase === "ler") return { titulo: "O tio rico sumiu", prazo: e.prazo, blocos: [carta, pronto("Já li"), { t: "texto", v: "Estes papéis são seus. Trocar e roubar muda esta lista:" }, pasta] };
    if (e.fase === "conversa") return { titulo: "Última conversa", prazo: e.prazo, blocos: [pronto("Pronto para votar"), carta, pasta] };
    if (e.fase === "votar") return {
      titulo: "Como dividir?", prazo: e.prazo, blocos: [
        { t: "escolha", id: "voto", marcada: e.votos[id], opcoes: [
          { v: "igual", rotulo: "Partes iguais", emoji: "⚖️" }, { v: "doar", rotulo: "Doar ao abrigo de gatos", emoji: "🐈" }, { v: "cada", rotulo: "Cada um com o que tem", emoji: "📁" },
          ...e.js.map((j) => ({ v: j.id, rotulo: `Tudo para ${j.nome}`, jogador: j.id })),
        ] },
        carta, pasta,
      ],
    };
    const blocos          = [];
    for (const [de, p] of Object.entries(e.propostas)) { // a resposta que alguém espera vem antes de tudo
      if (p.para !== id) continue;
      const pode = p.quero === null || e.maos[id].includes(p.quero);
      blocos.push(
        { t: "texto", v: `${nomeDe(e.js, de)} dá ${p.dou === null ? "nada" : rotuloDoc(e, p.dou)} e pede ${p.quero === null ? "nada" : rotuloDoc(e, p.quero)}.`, tom: "grande" },
        { t: "botao", id: "aceitar", v: de, rotulo: pode ? "Aceitar" : "Você não tem o pedido", nota: pode ? "Os papéis mudam de mão agora" : undefined, off: !pode },
        { t: "botao", id: "recusar", v: de, rotulo: "Recusar", nota: "Nada muda. A pessoa fica sabendo" },
      );
    }
    blocos.push(carta);
    if (e.pares[id]) blocos.push({ t: "texto", v: `Dica: chame ${nomeDe(e.js, e.pares[id])} num canto e faça um acordo.` });
    for (const r of e.recados[id] ?? []) blocos.push({ t: "texto", v: r, tom: "alerta" });
    blocos.push(pasta);
    const r = e.rascunho[id] ?? {};
    const minha = e.propostas[id];
    blocos.push(
      { t: "texto", v: minha ? `Proposta enviada a ${nomeDe(e.js, minha.para)}. Nova troca:` : "Propor troca com:" },
      { t: "escolha", id: "para", colunas: 2, marcada: r.para, opcoes: e.js.filter((j) => j.id !== id).map((j) => ({ v: j.id, rotulo: j.nome, jogador: j.id })) },
      { t: "texto", v: "Eu dou:" },
      { t: "escolha", id: "dou", marcada: r.dou, opcoes: [...e.maos[id].map((d) => ({ v: String(d), rotulo: rotuloDoc(e, d) })), { v: "nada", rotulo: "Nada" }] },
      { t: "texto", v: "Eu peço:" },
      { t: "escolha", id: "quero", marcada: r.quero, opcoes: [
        ...Object.values(e.maos).flat().filter((d) => !e.maos[id].includes(d)).sort((x, y) => x - y).map((d) => ({ v: String(d), rotulo: rotuloDoc(e, d) })),
        { v: "nada", rotulo: "Nada" },
      ] },
      { t: "botao", id: "propor", rotulo: "Enviar proposta", nota: "Só troca se a pessoa aceitar" },
    );
    if ((e.roubos[id] ?? 0) < MAX_ROUBOS && !e.roubouNaRodada.includes(id)) blocos.push(
      { t: "texto", v: `Roubar um papel de alguém (${MAX_ROUBOS - (e.roubos[id] ?? 0) > 1 ? `restam ${MAX_ROUBOS - (e.roubos[id] ?? 0)}` : "resta 1"}). Vem um por sorteio. A pessoa vê o que sumiu, mas não quem pegou.`, tom: "alerta" },
      { t: "escolha", id: "roubar", colunas: 2, opcoes: e.js.filter((j) => j.id !== id).map((j) => ({ v: j.id, rotulo: j.nome, jogador: j.id, off: !e.maos[j.id].length || e.roubadoNaRodada.includes(j.id) })) },
    );
    blocos.push(pronto("Encerrar minha rodada", "Quando todos encerrarem, a rodada passa"));
    return { titulo: `Rodada ${e.rodada} de ${RODADAS}`, prazo: e.prazo, blocos };
  },
  visaoDoPalco(e)       {
    const pastas        = { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, nota: `${e.maos[j.id].length} ${e.maos[j.id].length === 1 ? "papel" : "papéis"}` })) };
    if (e.fase === "ler") return { titulo: "A herança do tio", prazo: e.prazo, fundo: "noite", blocos: [{ t: "emoji", v: "🎩📜" }, quemFalta(e.js, (i) => e.prontos.includes(i))] };
    if (e.fase === "rodada") return {
      titulo: `Rodada ${e.rodada} de ${RODADAS}`, prazo: e.prazo, som: "tique:" + e.rodada, blocos: [
        { t: "lista", itens: e.jornal.length ? e.jornal.map((texto) => ({ texto })) : [{ texto: "Ninguém mexeu em nada. Ainda." }] },
        pastas,
      ],
    };
    if (e.fase === "conversa") return { titulo: "Última conversa", prazo: e.prazo, blocos: [{ t: "emoji", v: "🗣️" }, pastas] };
    if (e.fase === "votar") return { titulo: "Votação da herança", prazo: e.prazo, fundo: "perigo", blocos: [quemFalta(e.js, (i) => i in e.votos)] };
    return {
      titulo: "Testamento aberto", som: "fim", fundo: "festa", blocos: [
        { t: "texto", v: e.texto, tom: "grande" },
        { t: "lista", itens: e.js.map((j) => ({ texto: `${j.nome}: ${textoObjetivo(e, j.id).replace("Seu objetivo: ", "")}`, jogador: j.id, extra: e.vencedores.includes(j.id) ? "✅" : "❌" })) },
      ],
    };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    return e.js.map((j) => ({ texto: textoObjetivo(e, j.id), podem: [j.id] }));
  },
}, fazer);
