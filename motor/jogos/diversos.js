// Diversos/Família: ferramentas para montar a brincadeira (47, 48 e 49). A turma joga ao vivo; aqui só se sorteia, mostra, conta o tempo e desenha.
// Por isso não há fases nem fim: o anfitrião muda as opções e sorteia de novo quando quiser. O sorteio que está valendo (`rodada`) não muda com as opções.
import { PALCO, Recusa,                                                                                       } from "./contrato.js?v=54c78d4f9d";
import { TEMAS } from "./conteudo/duelo-de-rabiscos.js?v=54c78d4f9d";
import { daIdade, EQUIPES, lerAoVivo, lerEscolha, normal, seg } from "./util.js?v=54c78d4f9d";

                                           // na tela principal, tudo com uma pessoa, ou uma pessoa por time
                                                                
/** `cartas`: uma por time; no desenho com um só desenhista, uma para todos os times. */
                                                                                                                                                                                              
                      
                                                                    
                                                                                                                                           
                                                                                      
                                                                                                                                                                                    
  
/** O pedaço do estado que o placar e a escolha de pessoas usam: os jogos 50 e 51 (adivinha.ts) também têm. */
                                                                                                                                                                                    
/** O que muda de uma ferramenta para a outra. */
                                                                                                                                                                           

export const TEMPOS                     = [[0, "Sem tempo"], [15, "15 segundos"], [30, "30 segundos"], [60, "1 minuto"], [120, "2 minutos"], [300, "5 minutos"]];
const MAX_TIMES = EQUIPES.length, CINZA = "#8fa3c4", FOLGA = seg(2); // quem tocou em "Acertou!" bem na hora em que o tempo acabou não perde
const LIVRE = "livre";

const temaDe = (id        ) => TEMAS.find((t) => t.id === id);
const nomeTema = (id        ) => { const t = temaDe(id); return t ? `${t.emoji} ${t.nome}` : "✏️ Desenho livre"; };
const timeDe = (quantos        , t        ) => (quantos === 1 ? "Todos juntos" : EQUIPES[t].nome);
export const joga = (e                    , id        ) => e.js.some((j) => j.id === id);
export const nome = (e                    , id        ) => e.js.find((j) => j.id === id)?.nome ?? (id ? "Quem saiu" : "ninguém");

/** Quem pode receber palavra ou papel. Primeiro quem está ligado; o anfitrião por último. */
export const livres = (e                                           ) => e.js.map((j) => j.id)
  .sort((a, b) => Number(e.fora.includes(a)) - Number(e.fora.includes(b)) || Number(a === e.anfitriao) - Number(b === e.anfitriao));
/** A pessoa de cada time: a que o anfitrião escolheu ou, se ele não escolheu, a próxima livre. Com menos celulares que times, alguém fica com mais de uma palavra; papel de desenho é um só por pessoa. */
export function pessoas(e           , tipo                       )           {
  const todos = livres(e);
  if (e.onde === "um") return [todos.includes(e.um) ? e.um : todos[0] ?? ""];
  const fixos = Array.from({ length: e.times }, (_, t) => (todos.includes(e.cada[t]) ? e.cada[t] : "")), resto = todos.filter((x) => !fixos.includes(x));
  return fixos.map((x, t) => x || resto.shift() || (tipo.desenha ? "" : todos[t % (todos.length || 1)] ?? ""));
}

/** Uma palavra do tema que ainda não saiu e que não é igual nem está dentro da de outro time. Acabou o tema? Ele recomeça. */
function palavraNova(e        , tema        , outras          , s         )         {
  const todas = temaDe(tema) .palavras.map((p) => p.toUpperCase()), ja = outras.map(normal);
  const boas = todas.filter((p) => { const n = normal(p); return !ja.some((o) => o.includes(n) || n.includes(o)); });
  if (todas.every((p) => e.usadas.includes(normal(p)))) e.usadas = e.usadas.filter((u) => ja.includes(u) || !todas.some((p) => normal(p) === u));
  const novas = boas.filter((p) => !e.usadas.includes(normal(p))), p = s.um(novas.length ? novas : boas);
  if (!e.usadas.includes(normal(p))) e.usadas.push(normal(p));
  return p;
}
function sortear(e        , tipo      , s         , agora        ) {
  const quem = e.onde === "tela" ? Array        (e.times).fill("") : pessoas(e, tipo);
  if (e.onde !== "tela" && !quem.some(Boolean)) throw new Recusa("Falta um celular na sala para receber a palavra.");
  if (e.onde === "um" && !tipo.desenha) while (quem.length < e.times) quem.push(quem[0]);
  const outros = e.temas.filter((t) => t !== e.rodada?.tema), tema = e.tema === "sortear" ? s.um(outros) : e.tema, palavras           = [];
  const cartas = quem.map((id)        => {
    const serve = tema !== LIVRE && (id !== "" || e.onde === "tela"), palavra = serve ? palavraNova(e, tema, palavras, s) : "";
    if (palavra) palavras.push(palavra);
    return { quem: id, palavra, tracos: [] };
  });
  e.rodada = { vez: ++e.vez, onde: e.onde, times: e.times, tema, cartas, desde: agora, prazo: e.segundos ? agora + seg(e.segundos) : 0, acabou: false, acertos: [] };
  e.menu = ""; e.opcoes = false;
}

// ---------- o que está valendo ----------
const papelUnico = (r        , tipo      ) => !!tipo.desenha && r.onde === "um";
const cartaDo = (r        , tipo      , time        ) => r.cartas[papelUnico(r, tipo) ? 0 : time];
const lugar = (r        , time        ) => r.acertos.findIndex((a) => a.time === time) + 1; // 0 = ainda não acertou
/** Todo mundo que tinha palavra já acertou (com um papel só, basta um time). */
const completa = (r        , tipo      ) => r.acertos.length > 0 && (papelUnico(r, tipo) || r.cartas.every((c, t) => !c.quem || lugar(r, t) > 0));
const meusTimes = (r        , tipo      , id        ) => Array.from({ length: r.times }, (_, t) => t).filter((t) => id && cartaDo(r, tipo, t).quem === id);
const aberta = (r        , agora        ) => !r.acabou || agora < r.prazo + FOLGA;
const papelId = (r        , i        ) => `papel-${r.vez}-${i}`;
const relogio = (r        , tipo      ) => (r.prazo && !r.acabou && !completa(r, tipo) ? r.prazo : undefined);

                                              
/** Só os pontos, em placas baixinhas. */
export const faixaDePontos = (e           , n        )         => ({ t: "placas", faixa: true, itens: Array.from({ length: n }, (_, t) => ({ nome: timeDe(n, t), cor: EQUIPES[t].cor, texto: "", pontos: e.pontos[t] })) });
function placas(e        , tipo      )         {
  const r = e.rodada, n = r?.times ?? e.times;
  return { t: "placas", itens: Array.from({ length: n }, (_, t) => {
    const base = { nome: n === 1 ? "" : EQUIPES[t].nome, cor: EQUIPES[t].cor, pontos: e.placar ? e.pontos[t] : undefined };
    if (!r) return { ...base, texto: n === 1 ? "Todos juntos" : "" };
    if (r.onde === "tela") return { ...base, texto: r.cartas[t].palavra };
    const l = lugar(r, t);
    if (l) return { ...base, texto: n === 1 ? "✅ Acertou!" : `✅ ${l}º`, destaque: l === 1 };
    return { ...base, texto: papelUnico(r, tipo) ? "" : nome(e, r.cartas[t].quem) };
  }) };
}
function desenhos(e        , tipo      )          {
  const r = e.rodada ;
  if (papelUnico(r, tipo)) {
    const c = r.cartas[0], fim = r.acertos.length > 0 && c.palavra;
    return [{ t: "desenho", tracos: c.tracos, cor: "#cdd6ee", rotulo: fim ? `Era ${c.palavra}` : `${nome(e, c.quem)} desenha` }, ...(r.times > 1 ? [placas(e, tipo)] : [])];
  }
  return r.cartas.flatMap((c, t)          => {
    if (!c.quem) return [];
    const l = lugar(r, t), titulo = r.times === 1 ? nome(e, c.quem) : EQUIPES[t].nome;
    return [{ t: "desenho", par: true, time: t, tracos: c.tracos, cor: EQUIPES[t].cor, rotulo: l && c.palavra ? c.palavra : titulo, nota: l ? `✅ ${r.times === 1 ? "Acertou!" : l + "º"}` : r.times === 1 ? "" : nome(e, c.quem) }];
  });
}
/** O que todos podem ver: vai na tela principal e no celular de quem só assiste. O placar está sempre junto, nas placas ou numa faixa. */
const miolo = (e        , tipo      )          => { const b = semPlacar(e, tipo); 
  if (!e.placar || b.some((x) => x.t === "placas")) return b;
  // Um desenho por time: os pontos vão dentro do quadro. A faixa fica só com os times que estão sem desenho.
  const faixa = faixaDePontos(e, e.rodada .times), tem = (t        ) => b.some((x) => x.t === "desenho" && x.time === t);
  return [...b.map((x) => (x.t === "desenho" && x.time !== undefined ? { ...x, pontos: e.pontos[x.time] } : x)), { ...faixa, itens: faixa.itens.map((i, time) => ({ ...i, time })).filter((i) => !tem(i.time)) }];
};
/** Liga os botões de ponto: na tela principal e no celular do anfitrião. */
export const comBotoes = (e           , blocos         , sortear         )          => blocos.map((b) => (!e.placar ? b : b.t === "placas" ? { ...b, mexe: true, desfaz: e.ajustes.length > 0, zera: e.pontos.some(Boolean), sortear } : b.t === "desenho" && b.pontos !== undefined ? { ...b, mexe: true } : b));
const semPlacar = (e        , tipo      )          => {
  const r = e.rodada ;
  if (tipo.desenha) return desenhos(e, tipo);
  return !tipo.acerta && r.onde === "um" ? [{ t: "emoji", v: "📱" }, { t: "texto", v: `${nome(e, r.cartas[0].quem)} está com ${r.times === 1 ? "a palavra" : "as palavras"}.`, tom: "grande" }] : [placas(e, tipo)];
};

function telaPrincipal(e        , tipo      )       {
  const r = e.rodada;
  if (!r) return { titulo: tipo.nome, blocos: [{ t: "emoji", v: tipo.emoji }, placas(e, tipo), { t: "texto", v: `${joga(e, e.anfitriao) ? nome(e, e.anfitriao) : "O anfitrião"} escolhe as opções e toca em ${e.tema === LIVRE ? "Começar" : "Sortear"}.` }] };
  const primeiro = r.acertos[0], pronta = completa(r, tipo);
  if (r.acabou && !pronta) return { titulo: "⏰ Tempo!", fundo: "perigo", som: `fim:${r.vez}`, blocos: miolo(e, tipo) };
  if (primeiro) return { titulo: r.times === 1 ? "🏆 Acertou!" : `🏆 ${EQUIPES[primeiro.time].nome} acertou${papelUnico(r, tipo) ? "" : " primeiro"}!`, prazo: relogio(r, tipo), fundo: "festa", som: `aplauso:${r.vez}-${r.acertos.length}`, confete: `${r.vez}-${r.acertos.length}`, blocos: miolo(e, tipo) };
  return { titulo: tipo.desenha && r.tema !== LIVRE ? `O que é? ${nomeTema(r.tema)}` : nomeTema(r.tema), prazo: relogio(r, tipo), som: `tambor:${r.vez}`, blocos: miolo(e, tipo) };
}

/** A parte de quem está com palavra ou papel. */
function minhaParte(e        , tipo      , id        , agora        )                                             {
  const r = e.rodada, meus = r ? meusTimes(r, tipo, id) : [];
  if (!r || r.onde === "tela" || !meus.length) return null;
  const pronta = completa(r, tipo), faltam = pronta ? [] : meus.filter((t) => !lugar(r, t)), pode = tipo.acerta && aberta(r, agora) && faltam.length > 0, blocos          = [];
  const i = papelUnico(r, tipo) ? 0 : meus[0], carta = r.cartas[i], desenhando = !!tipo.desenha && !r.acabou && faltam.length > 0;
  if (desenhando) blocos.push({ t: "desenhar", id: papelId(r, i), aoVivo: true, tracos: carta.tracos });
  else if (!tipo.desenha) blocos.push({ t: "segredo", titulo: meus.length > 1 ? "Suas palavras" : r.times === 1 ? "Sua palavra" : `Palavra do ${EQUIPES[meus[0]].nome}`,
    v: meus.length > 1 ? meus.map((t) => `${EQUIPES[t].nome.slice(5)}: ${r.cartas[t].palavra}`).join("\n") : carta.palavra, ajuda: `Tema: ${nomeTema(r.tema)}` });
  if (pode && faltam.length === 1) blocos.push({ t: "botao", id: "acertou", v: String(faltam[0]), rotulo: meus.length > 1 ? `✅ ${EQUIPES[faltam[0]].nome} acertou!` : "✅ Acertou!", cor: r.times > 1 ? EQUIPES[faltam[0]].cor : undefined });
  else if (pode) blocos.push({ t: "texto", v: "Quem acertou?" }, { t: "escolha", id: "acertou", colunas: 2, opcoes: faltam.map((t) => ({ v: String(t), rotulo: `✅ ${EQUIPES[t].nome}`, cor: EQUIPES[t].cor })) });
  if (r.acertos.some((a) => a.quem === id)) blocos.push({ t: "botao", id: "desfazer", rotulo: "Foi sem querer, desfazer", cor: CINZA });
  const titulo = r.acabou && !pronta ? "⏰ Tempo!" : tipo.acerta && !faltam.length ? "Boa! ✅" : tipo.desenha ? carta.palavra || "Desenhe o que quiser" : meus.length > 1 ? "As palavras estão com você" : "A palavra está com você";
  return { titulo, blocos: desenhando || !tipo.acerta ? [...blocos, ...(e.placar ? [faixaDePontos(e, r.times)] : [])] : [...blocos, ...miolo(e, tipo)] };
}

// ---------- o painel do anfitrião ----------
const verbo = (e        ) => (e.tema === LIVRE ? (e.rodada ? "✏️ Papel novo" : "✏️ Começar") : e.rodada ? "🎲 Sortear de novo" : "🎲 Sortear");
function painel(e        , tipo      )       {
  const voltar        = { t: "botao", id: "abrir", v: "", rotulo: "‹ Voltar", cor: CINZA };
  const gente = (id        , marcada        , titulo        )       => ({ titulo, semMesa: true, blocos: [
    { t: "escolha", id, colunas: 2, marcada, opcoes: e.js.map((j) => ({ v: j.id, jogador: j.id, rotulo: j.nome + (e.fora.includes(j.id) ? " (saiu)" : "") })) }, voltar] });
  const quem = e.onde === "tela" ? [] : pessoas(e, tipo), onde = tipo.ondes.find((o) => o.v === e.onde) ;
  if (e.menu === "times") return { titulo: "Quantos times?", semMesa: true, blocos: [{ t: "escolha", id: "times", colunas: 2, marcada: String(e.times), opcoes: Array.from({ length: MAX_TIMES }, (_, i) => ({ v: String(i + 1), rotulo: i ? `${i + 1} times` : "Todos juntos" })) }, voltar] };
  if (e.menu === "onde") return { titulo: tipo.desenha ? "Quem desenha?" : "Onde ficam as palavras?", semMesa: true, blocos: [{ t: "escolha", id: "onde", colunas: 1, marcada: e.onde, opcoes: tipo.ondes }, voltar] };
  if (e.menu === "tema") return { titulo: "Qual é o tema?", semMesa: true, blocos: [{ t: "escolha", id: "tema", colunas: 2, marcada: e.tema, opcoes: [{ v: "sortear", rotulo: "Sortear", emoji: "🎲" }, ...(tipo.desenha ? [{ v: LIVRE, rotulo: "Livre, sem palavra", emoji: "✏️" }] : []), ...TEMAS.filter((t) => e.temas.includes(t.id)).map((t) => ({ v: t.id, rotulo: t.nome, emoji: t.emoji }))] }, voltar] };
  if (e.menu === "tempo") return { titulo: "Quanto tempo?", semMesa: true, blocos: [{ t: "escolha", id: "tempo", colunas: 2, marcada: String(e.segundos), opcoes: TEMPOS.map(([v, rotulo]) => ({ v: String(v), rotulo })) }, voltar] };
  if (e.menu === "placar") return { titulo: "Contar pontos?", semMesa: true, blocos: [{ t: "escolha", id: "placar", colunas: 1, marcada: e.placar ? "sim" : "nao", opcoes: [{ v: "sim", rotulo: "Com pontos", emoji: "🏆" }, { v: "nao", rotulo: "Sem pontos", emoji: "🎈" }] }, voltar] };
  if (e.menu === "quem" && e.onde === "um") return gente("quem", quem[0], tipo.quem);
  if (e.menu.startsWith("quem") && e.onde === "cada" && Number(e.menu.slice(4)) < e.times) { const t = Number(e.menu.slice(4)); return gente(e.menu, quem[t], e.times === 1 ? tipo.quem : `${tipo.quem.replace("?", "")} no ${EQUIPES[t].nome}?`); }
  const linhas = [
    { v: "times", emoji: "👥", rotulo: e.times === 1 ? "Todos juntos" : `${e.times} times` },
    { v: "onde", emoji: onde.emoji, rotulo: onde.rotulo },
    ...(e.onde === "um" ? [{ v: "quem", emoji: "👤", rotulo: `${tipo.quem} ${nome(e, quem[0])}` }] : []),
    { v: "tema", emoji: "💡", rotulo: `Tema: ${e.tema === "sortear" ? "sorteado" : e.tema === LIVRE ? "livre, sem palavra" : temaDe(e.tema) .nome}` },
    { v: "tempo", emoji: "⏱️", rotulo: TEMPOS.find(([v]) => v === e.segundos) [1] },
    { v: "placar", emoji: "🏆", rotulo: e.placar ? "Com pontos" : "Sem pontos" },
  ];
  return { titulo: e.rodada ? "Mudar as opções" : tipo.nome, semMesa: true, blocos: [
    { t: "botao", id: "sortear", rotulo: verbo(e) },
    { t: "texto", v: e.rodada ? "As mudanças valem no próximo sorteio." : "Toque em uma opção para mudar.", tom: "fraco" },
    { t: "escolha", id: "abrir", colunas: 1, opcoes: linhas },
    ...(e.onde === "cada" ? [{ t: "texto", v: tipo.quem }, { t: "escolha", id: "abrir", colunas: 2, opcoes: quem.map((id, t) => ({ v: "quem" + t, cor: EQUIPES[t].cor, rotulo: e.times === 1 ? nome(e, id) : `${EQUIPES[t].nome.slice(5)}: ${nome(e, id)}` })) }]            : []),
    ...(e.placar ? comBotoes(e, [faixaDePontos(e, e.times)]) : []),
    ...(e.rodada && joga(e, e.anfitriao) ? [{ t: "botao", id: "opcoes", v: "nao", rotulo: "‹ Voltar", cor: CINZA }         ] : [])] };
}

/** Os pontos na mão: na tela principal e no painel do anfitrião. Devolve false se a ação não é de pontos. */
export function pontuar(e           , a      )          {
  if (!["ponto", "desfazerPonto", "zerar"].includes(a.tipo)) return false;
  if (!e.placar) throw new Recusa("O placar está desligado.");
  if (a.tipo === "zerar") { e.pontos = e.pontos.map(() => 0); e.ajustes = []; return true; }
  if (a.tipo === "desfazerPonto") {
    const x = e.ajustes.pop();
    if (!x) throw new Recusa("Não há ajuste para desfazer.");
    e.pontos[x.time] = Math.max(0, e.pontos[x.time] - x.mais);
    return true;
  }
  const n = Math.max(e.times, e.rodada?.times ?? 0), v = lerEscolha(a, EQUIPES.slice(0, n).flatMap((_, t) => ["+" + t, "-" + t])), time = Number(v[1]), mais = v[0] === "+" ? 1 : -1;
  if (e.pontos[time] + mais < 0) throw new Recusa("Esse time já está no zero.");
  e.pontos[time] += mais;
  e.ajustes = [...e.ajustes, { time, mais }].slice(-20);
  return true;
}
function mandar(e        , tipo      , a      , s         , agora        ) {
  if (a.tipo === "sortear") return sortear(e, tipo, s, agora);
  if (a.tipo === "opcoes") { e.opcoes = lerEscolha(a, ["sim", "nao"]) === "sim"; e.menu = ""; return; }
  if (a.tipo === "abrir") { e.menu = lerEscolha(a, ["", "times", "onde", "tema", "tempo", "placar", "quem", ...EQUIPES.map((_, t) => "quem" + t)]); return; }
  if (a.tipo === "times") { e.times = Number(lerEscolha(a, EQUIPES.map((_, t) => String(t + 1)))); e.ajustes = []; }
  else if (a.tipo === "placar") e.placar = lerEscolha(a, ["sim", "nao"]) === "sim";
  else if (a.tipo === "onde") {
    e.onde = lerEscolha(a, tipo.ondes.map((o) => o.v))        ;
    if (e.onde === "um") { e.menu = "quem"; return; } // escolhe a pessoa logo em seguida
  } else if (a.tipo === "tema") e.tema = lerEscolha(a, ["sortear", ...(tipo.desenha ? [LIVRE] : []), ...e.temas]);
  else if (a.tipo === "tempo") e.segundos = Number(lerEscolha(a, TEMPOS.map(([v]) => String(v))));
  else if (a.tipo === "quem") e.um = lerEscolha(a, livres(e));
  else if (/^quem[0-7]$/.test(a.tipo)) {
    const id = lerEscolha(a, livres(e)), t = Number(a.tipo.slice(4));
    if (tipo.desenha) e.cada = e.cada.map((x) => (x === id ? "" : x)); // um papel por pessoa
    e.cada[t] = id;
  } else throw new Recusa("Agora não dá.");
  e.menu = "";
}

export const ferramenta = (tipo      )                 => ({
  numero: tipo.numero,
  ferramenta: true,
  iniciar: (js) => ({
    js, fora: [], anfitriao: js[0]?.id ?? "", temas: daIdade(TEMAS, 12).map((t) => t.id),
    times: 2, onde: tipo.ondes[0].v, um: "", cada: EQUIPES.map(() => ""), tema: "sortear", segundos: 0,
    menu: "", opcoes: false, usadas: [], vez: 0, rodada: null, placar: true, pontos: EQUIPES.map(() => 0), ajustes: [],
  }),
  turma(e, { js, fora, anfitriao }) {
    if (e.anfitriao !== anfitriao) e.menu = ""; // o novo anfitrião começa pelo painel inteiro
    e.js = js; e.fora = fora; e.anfitriao = anfitriao;
  },
  agir(e, id, a, s, agora) {
    if (id === PALCO) { // a tela principal só mexe nos pontos, sorteia e muda o tempo
      if (pontuar(e, a)) return;
      if (a.tipo !== "sortear" && a.tipo !== "tempo") throw new Recusa("Isso é com o anfitrião.");
      return mandar(e, tipo, a, s, agora);
    }
    if (!joga(e, id) && id !== e.anfitriao) throw new Recusa("Você não está no jogo.");
    const r = e.rodada;
    if (a.tipo.startsWith("papel-")) { // traço atrasado, do papel anterior ou de depois do tempo: some sem reclamar
      const i = r ? r.cartas.findIndex((c, k) => c.quem === id && papelId(r, k) === a.tipo) : -1;
      if (!r || !tipo.desenha || i < 0 || !aberta(r, agora) || completa(r, tipo)) return;
      r.cartas[i].tracos = lerAoVivo(a, r.cartas[i].tracos);
      return;
    }
    if (a.tipo === "acertou" && tipo.acerta) {
      if (!r) throw new Recusa("Agora não dá.");
      const t = Number(lerEscolha(a, meusTimes(r, tipo, id).map(String)));
      if (!aberta(r, agora)) throw new Recusa("O tempo já acabou.");
      if (lugar(r, t) || completa(r, tipo)) throw new Recusa("Esse acerto já foi marcado.");
      r.acertos.push({ time: t, quem: id, em: agora });
      e.pontos[t]++;
      return;
    }
    if (a.tipo === "desfazer" && tipo.acerta) {
      const k = r?.acertos.findLastIndex((x) => x.quem === id) ?? -1;
      if (!r || k < 0) throw new Recusa("Não há acerto para desfazer.");
      const [x] = r.acertos.splice(k, 1);
      e.pontos[x.time] = Math.max(0, e.pontos[x.time] - 1);
      return;
    }
    if (id !== e.anfitriao) throw new Recusa("Só o anfitrião pode fazer isso.");
    if (!pontuar(e, a)) mandar(e, tipo, a, s, agora);
  },
  tempo(e, agora) {
    const r = e.rodada;
    if (r && r.prazo && !r.acabou && agora >= r.prazo && !completa(r, tipo)) r.acabou = true;
  },
  visaoDoJogador(e, id, agora) {
    const manda = id === e.anfitriao, r = e.rodada;
    if (manda && (!r || e.opcoes || e.menu || !joga(e, id))) return painel(e, tipo);
    const minha = minhaParte(e, tipo, id, agora), geral = telaPrincipal(e, tipo);
    const tela       = minha ? { ...geral, ...minha } : geral;
    if (manda) tela.blocos = comBotoes(e, tela.blocos);
    return { ...tela, confete: undefined, semMesa: true, blocos: [...tela.blocos, ...(manda ? [
      { t: "botao", id: "sortear", rotulo: verbo(e) }, { t: "botao", id: "opcoes", v: "sim", rotulo: "⚙️ Mudar as opções", cor: CINZA }]            : [])] };
  },
  visaoDoPalco(e) { const t = telaPrincipal(e, tipo); return { ...t, blocos: comBotoes(e, t.blocos, verbo(e)) }; },
  resultado: () => null,
  segredos(e) {
    const r = e.rodada;
    if (!r || r.onde === "tela") return [];
    // No desenho, a palavra que o time acertou aparece para todos; nas Palavras Escondidas, nunca.
    return r.cartas.filter((c, t) => c.palavra && !(tipo.desenha && (papelUnico(r, tipo) ? r.acertos.length : lugar(r, t)))).map((c) => ({ texto: c.palavra, podem: [c.quem] }));
  },
});
