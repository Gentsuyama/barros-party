// "Aperte PARAR e adivinhe" (50 e 51): algo se revela aos poucos na tela principal, alguém para, fala a resposta em voz alta, e o anfitrião revela.
// É ferramenta de Diversos/Família: times, placar e quem tem o botão vêm de diversos.ts. Nenhuma etapa obriga a esperar: de qualquer fase dá para ir adiante.
// O segredo é o nome. Até o "Ver resposta" ele não sai daqui, nem para o anfitrião, que também joga; só a tela principal recebe o número da música ou o código do vídeo, para tocar.
import { PALCO, Recusa,                                                                                       } from "./contrato.js?v=4ee0696329";
import { comBotoes, faixaDePontos, joga, livres, nome, pessoas, pontuar, TEMPOS } from "./diversos.js?v=4ee0696329";
import { EQUIPES, lerEscolha, seg } from "./util.js?v=4ee0696329";

                                                                                // vídeo: o código no YouTube e o segundo em que ele começa
/** carregando: a tela principal ainda não está tocando (abrindo, anúncio, falta o toque que liga o som), e o tempo não anda. */
                                                                                         
                                                                                                                                                                                                                                  
                                                     // a música inteira com o vídeo pequeno no canto, só os 30 segundos da Apple, ou o vídeo grande
                      
                                                                     
                                                                                                                                                                                         
                                                 
                                                                                      
                                                                               
                                                                                                                                                                                     
  
                    
                                                                                                                                                     
                                                                                                                                                               
  

const CINZA = "#8fa3c4", CLARO = "#cdd6ee", VELOCIDADES                     = [[60, "Devagar"], [35, "Normal"], [18, "Rápido"]];
const ONDES          = [{ v: "todos", rotulo: "Todo mundo", emoji: "🙌" }, { v: "cada", rotulo: "Uma pessoa de cada time", emoji: "👥" }, { v: "um", rotulo: "Uma pessoa só", emoji: "☝️" }];
const JEITOS          = [{ v: "inteira", rotulo: "Música inteira", emoji: "🎵" }, { v: "trecho", rotulo: "Só o trecho (30 s)", emoji: "⏱️" }, { v: "grande", rotulo: "Vídeo grande", emoji: "📺" }];
const MINHAS        = { v: "minhas", rotulo: "Minhas músicas", emoji: "📁" }, MAX_NOME = 80, MAX_PULOS = 3;

const gasto = (r        , agora        ) => r.ouvido + (r.fase === "valendo" ? Math.max(0, agora - r.desde) : 0);
const quemPara = (e        ) => (e.onde === "todos" ? [] : pessoas(e, {}));
const timeDele = (e        , id        ) => (e.times === 1 ? 0 : e.meus[id] < e.times ? e.meus[id] : -1);
/** Os botões PARAR de alguém: um por time que a pessoa representa. Time -1 = a pessoa não disse o time. */
function botoesDe(e        , id        )           {
  if (e.onde === "cada") return quemPara(e).flatMap((x, t) => (x === id ? [t] : []));
  if (!joga(e, id) || (e.onde === "um" && quemPara(e)[0] !== id)) return [];
  return [timeDele(e, id)];
}
const ficha = (r        ) => `${r.vez}-${r.toques}`; // o toque atrasado, de antes da última parada, não vale
const revelou = (r        ) => r.fase === "revelada";

// ---------- sortear ----------
function escolher(e        , tipo      , s         )                           {
  let chaves          ;
  if (e.estilo === "minhas") {
    if (!e.minhas) throw new Recusa("Escolha suas músicas na tela principal primeiro.");
    chaves = Array.from({ length: e.minhas }, (_, i) => "m:" + i);
  } else chaves = tipo.chaves(e.estilo, tipo.musica && e.jeito !== "trecho" && !e.semYoutube);
  let novas = chaves.filter((c) => !e.usadas.includes(c));
  if (!novas.length && tipo.musica && tipo.estilos.some((x) => x.v === e.estilo)) { chaves = tipo.chaves(e.estilo, false); novas = chaves.filter((c) => !e.usadas.includes(c)); } // acabaram as que têm vídeo: seguem as que só têm o trecho, antes de repetir
  if (!novas.length) { e.usadas = e.usadas.filter((u) => !chaves.includes(u)); novas = chaves.filter((c) => c !== e.rodada?.chave); } // acabou a lista: ela recomeça
  const chave = s.um(novas.length ? novas : chaves);
  e.usadas.push(chave);
  if (chave.startsWith("m:")) return { chave, nome: "", artista: "" };
  return { chave, ...tipo.item(chave) };
}
function sortear(e        , tipo      , s         , agora        ) {
  const x = escolher(e, tipo, s);
  e.rodada = { ...x, vez: ++e.vez, fase: tipo.musica ? "carregando" : "valendo", comVideo: !!x.video && e.jeito !== "trecho" && !e.semYoutube, semVideo: false, ouvido: 0, desde: agora, dura: seg(e.segundos), toques: 0, quem: "", time: -1, quieta: false };
  e.menu = ""; e.opcoes = false;
}
/** Os traços até agora, com o último cortado no ponto em que a mão está. Entre um traço e outro a mão leva um tempinho para levantar. */
export function ate(tracos            , parte        )             {
  if (parte >= 1) return tracos;
  const longe = (t          , i        ) => Math.hypot(t[i + 2] - t[i], t[i + 3] - t[i + 1]), LEVANTA = 90;
  const tudo = tracos.reduce((n, t) => { for (let i = 0; i + 3 < t.length; i += 2) n += longe(t, i); return n + LEVANTA; }, 0), fora             = [];
  let falta = tudo * parte;
  for (const t of tracos) {
    if (falta <= 0) break;
    const novo = t.slice(0, 2);
    fora.push(novo);
    for (let i = 0; i + 3 < t.length && falta > 0; i += 2) {
      const d = longe(t, i), k = d ? Math.min(1, falta / d) : 1;
      novo.push(Math.round(t[i] + (t[i + 2] - t[i]) * k), Math.round(t[i + 1] + (t[i + 3] - t[i + 1]) * k));
      falta -= d;
    }
    falta -= LEVANTA;
  }
  return fora;
}

// ---------- telas ----------
const escolha = (id        , opcoes         , marcada         , colunas            = 2)        => ({ t: "escolha", id, colunas, marcada, opcoes });
/** O que a tela principal precisa para tocar ou desenhar. Vem sempre primeiro e com o mesmo nome: a peça não pode ser refeita no meio da música. */
function peca(e        , tipo      , agora        )        {
  const r = e.rodada;
  if (!tipo.musica) {
    const parte = !r ? 0 : revelou(r) ? 1 : gasto(r, agora) / r.dura;
    return { t: "especial", nome: "adivinha-desenho", dados: { vez: r?.vez ?? 0, corre: r?.fase === "valendo" && parte < 1, inteiro: parte >= 1, tracos: r ? ate(tipo.tracos (r.chave, r.vez), parte) : [] } };
  }
  const mostra = r && revelou(r) ? { nome: r.nome, artista: r.artista } : {};
  return { t: "especial", nome: "adivinha-musica", dados: {
    vez: r?.vez ?? 0, fase: r?.fase ?? "", chave: r?.chave ?? "", video: r?.video && !r.semVideo && (r.comVideo || revelou(r)) ? r.video : null, grande: e.jeito === "grande", quieta: !!r?.quieta, volta: r?.toques ?? 0,
    tocador: e.tocador, minhas: e.estilo === "minhas" ? e.minhas : null, ...mostra } };
}
function controles(r        , tipo      )          {
  const outra = { v: "sortear", rotulo: tipo.outra, emoji: "⏭️" }, revelar = { v: "revelar", rotulo: "Ver resposta", emoji: "👀" };
  if (r.fase === "carregando") return [...(r.comVideo && r.chave.startsWith("a:") ? [{ v: "trecho", rotulo: "Tocar só o trecho", emoji: "⏱️" }] : []), outra];
  if (r.fase === "falhou") return [outra];
  if (r.fase === "valendo") return [{ v: "pausar", rotulo: "Parar", emoji: "✋" }]; // primeiro para, depois vê a resposta
  if (r.fase === "revelada") return [outra, ...(tipo.musica ? [{ v: "quieta", rotulo: r.quieta ? "Ligar o som" : "Parar o som", emoji: r.quieta ? "🔊" : "🔇" }] : [])];
  return [{ v: "continuar", rotulo: r.fase === "tempo" ? "Tocar mais" : "Continuar", emoji: "▶️" }, revelar];
}
/** Quem já tem o PARAR grande na tela não precisa de outro. */
const comControles = (blocos         , r        , tipo      , colunas        )          => (r.fase === "valendo" && blocos.some((b) => b.t === "especial" && b.nome === "adivinha-parar") ? [] : [escolha("controle", controles(r, tipo).map((c) => (colunas === 2 ? { ...c, emoji: undefined } : c)), undefined, colunas)]);
/** O toque que parou não vale para o botão que nasce embaixo do dedo. */
const FOLGA = 800;
const placaDeQuem = (e        , r        )        => ({ t: "placas", itens: [{ nome: r.time >= 0 && e.times > 1 ? EQUIPES[r.time].nome : "", cor: r.time >= 0 && e.times > 1 ? EQUIPES[r.time].cor : CLARO, texto: r.quem === PALCO ? "Parou!" : nome(e, r.quem) }] });
const parar = (r        , times          , e        )        => ({ t: "especial", nome: "adivinha-parar", dados: { ficha: ficha(r), botoes: times.map((t) => ({ time: t, nome: t >= 0 && e.times > 1 ? EQUIPES[t].nome : "", cor: t >= 0 && e.times > 1 ? EQUIPES[t].cor : "#ff5a4f" })) } });

function titulo(e        , tipo      )         {
  const r = e.rodada;
  if (!r) return tipo.nome;
  if (r.fase === "carregando" && !e.tocador) return "🔊 Falta ligar o som";
  if (r.fase === "carregando") return r.comVideo ? "🙈 Olhos fechados!" : "Abrindo a música...";
  if (r.fase === "valendo") return tipo.pergunta;
  if (r.fase === "parada") return "✋ Parou! Pode falar.";
  if (r.fase === "tempo") return "⏰ Tempo!";
  return r.fase === "falhou" ? "Essa música não abriu" : tipo.revelada;
}
const revelado = (r        )          => [...(r.chave.startsWith("a:") ? [{ t: "especial", nome: "adivinha-capa", dados: { id: Number(r.chave.slice(2)) } }         ] : []), { t: "texto", v: r.nome || "...", tom: "grande" }, ...(r.artista ? [{ t: "texto", v: r.artista }         ] : [])];

function telaPrincipal(e        , tipo      , agora        )       {
  const r = e.rodada, blocos          = [peca(e, tipo, agora)], pontos = e.placar ? comBotoes(e, [faixaDePontos(e, e.times)]) : [];
  if (!r) return { titulo: tipo.nome, blocos: [...blocos, { t: "texto", v: `${joga(e, e.anfitriao) ? nome(e, e.anfitriao) : "O anfitrião"} escolhe as opções. Depois, é só começar.` }, escolha("controle", [{ v: "sortear", rotulo: tipo.comecar, emoji: "▶️" }], undefined, 1), ...pontos] };
  if (r.fase === "carregando" && r.comVideo && e.tocador) blocos.push({ t: "texto", v: "O vídeo está abrindo. Quando a música tocar, podem olhar." });
  if (r.fase === "valendo") blocos.push(...(e.js.length ? [{ t: "texto", v: e.onde === "todos" ? "Sabe? Toque em PARAR no celular!" : "Quem sabe avisa quem tem o botão PARAR!" }         ] : [parar(r, [-1], e)]));
  if (r.fase === "parada") blocos.push(placaDeQuem(e, r));
  if (r.fase === "falhou") blocos.push({ t: "texto", v: "Confira a internet ou toque outra." });
  if (revelou(r)) blocos.push(...revelado(r));
  return { titulo: titulo(e, tipo), prazo: r.fase === "valendo" && r.dura && gasto(r, agora) < r.dura ? r.desde + r.dura - r.ouvido : undefined, fundo: revelou(r) ? "festa" : r.fase === "tempo" ? "perigo" : undefined,
    // Na música, o silêncio é o aviso: nenhum som por cima. O confete cobriria o vídeo, então só no desenho.
    som: tipo.musica ? undefined : revelou(r) ? `fim:${r.vez}` : r.fase === "parada" ? `susto:${ficha(r)}` : `tambor:${r.vez}`, confete: !tipo.musica && revelou(r) ? String(r.vez) : undefined,
    blocos: [...blocos, ...comControles(blocos, r, tipo), ...pontos] };
}

function celular(e        , tipo      , id        , agora        )       {
  const r = e.rodada, manda = id === e.anfitriao, meus = botoesDe(e, id), blocos          = [];
  if (!e.temTela && (!tipo.musica || manda)) blocos.push(peca(e, tipo, agora));
  if (!r) blocos.push({ t: "emoji", v: tipo.emoji }, { t: "texto", v: `${nome(e, e.anfitriao)} está escolhendo as opções.` });
  else if (r.fase === "valendo") blocos.push(meus.length ? parar(r, meus, e) : { t: "texto", v: `Sabe? Avise ${quemPara(e).filter((x, i, l) => x && l.indexOf(x) === i).map((x) => nome(e, x)).join(" ou ") || "o anfitrião"}!`, tom: "grande" });
  else if (r.fase === "carregando") blocos.push({ t: "texto", v: !e.tocador ? (e.temTela ? "Toque na tela principal para ligar o som." : manda ? "Toque no botão do som, aqui em cima." : `O som sai no aparelho de ${nome(e, e.anfitriao)}.`) : r.comVideo ? "O vídeo está abrindo. A música já vem!" : "A música já vem!" });
  else if (r.fase === "parada") blocos.push(placaDeQuem(e, r));
  else if (r.fase === "tempo") blocos.push({ t: "texto", v: "Alguém arrisca? Fale em voz alta!" });
  else if (r.fase === "falhou") blocos.push({ t: "texto", v: "Confira a internet ou toque outra." });
  else if (revelou(r)) blocos.push(...revelado(r));
  if (manda && r?.semVideo && !revelou(r)) blocos.push({ t: "texto", v: r.fase === "falhou" ? "O vídeo não abriu neste aparelho." : "O vídeo não abriu: está tocando só o trecho de 30 segundos.", tom: "fraco" });
  if (manda && r) blocos.push(...comControles(blocos, r, tipo, controles(r, tipo).length > 1 ? 2 : 1));
  if (e.placar) { const f = faixaDePontos(e, e.times); blocos.push(...(manda && r && r.fase !== "valendo" ? comBotoes(e, [f]) : [f])); }
  if (e.onde === "todos" && e.times > 1 && joga(e, id) && r?.fase !== "valendo") {
    const t = timeDele(e, id);
    if (t < 0) blocos.push({ t: "texto", v: "Qual é o seu time?" }, escolha("meuTime", EQUIPES.slice(0, e.times).map((x, i) => ({ v: String(i), rotulo: x.nome.slice(5), cor: x.cor })), undefined, 2));
    else blocos.push({ t: "botao", id: "meuTime", v: "trocar", rotulo: `Você é do ${EQUIPES[t].nome}. Trocar`, cor: EQUIPES[t].cor });
  }
  if (manda && r) blocos.push({ t: "botao", id: "opcoes", v: "sim", rotulo: "⚙️ Mudar as opções", cor: CINZA });
  return { titulo: r ? titulo(e, tipo) : tipo.nome, prazo: r ? telaPrincipal(e, tipo, agora).prazo : undefined, fundo: r && revelou(r) ? "festa" : undefined, semMesa: true, blocos };
}

// ---------- o painel do anfitrião ----------
function painel(e        , tipo      , agora        )       {
  // Sem tela principal, quem toca é este aparelho: a peça do som continua aqui, mesmo com o painel aberto.
  const som = !e.temTela && tipo.musica ? [peca(e, tipo, agora)] : [], voltar        = { t: "botao", id: "abrir", v: "", rotulo: "‹ Voltar", cor: CINZA };
  const folha = (t        , ...blocos         )       => ({ titulo: t, semMesa: true, blocos: [...som, ...blocos, voltar] }), quem = quemPara(e), onde = ONDES.find((o) => o.v === e.onde) ;
  const gente = (id        , marcada        , t        ) => folha(t, escolha(id, e.js.map((j) => ({ v: j.id, jogador: j.id, rotulo: j.nome + (e.fora.includes(j.id) ? " (saiu)" : "") })), marcada));
  if (e.menu === "times") return folha("Quantos times?", escolha("times", EQUIPES.map((_, i) => ({ v: String(i + 1), rotulo: i ? `${i + 1} times` : "Todos juntos" })), String(e.times)));
  if (e.menu === "onde") return folha("Quem tem o botão PARAR?", escolha("onde", ONDES, e.onde, 1));
  if (e.menu === "tempo") return folha(tipo.musica ? "Quanto tempo?" : "Que velocidade?", escolha("tempo", (tipo.musica ? TEMPOS : VELOCIDADES).map(([v, rotulo]) => ({ v: String(v), rotulo: tipo.musica ? rotulo : `${rotulo} (${v} s)` })), String(e.segundos)));
  if (e.menu === "placar") return folha("Contar pontos?", escolha("placar", [{ v: "sim", rotulo: "Com pontos", emoji: "🏆" }, { v: "nao", rotulo: "Sem pontos", emoji: "🎈" }], e.placar ? "sim" : "nao", 1));
  if (e.menu === "estilo") return folha(tipo.musica ? "Que estilo de música?" : "Qual é o tema?", escolha("estilo", tipo.estilos, e.estilo));
  if (tipo.musica && e.menu === "mais") return folha("Mais opções", { t: "texto", v: "Como a música toca?" }, escolha("jeito", JEITOS, e.jeito, 1), { t: "texto", v: "Ou as suas músicas" }, escolha("extra", [MINHAS], e.estilo, 1));
  if (e.menu === "quem" && e.onde === "um") return gente("quem", quem[0], "Quem tem o botão?");
  if (/^quem[0-7]$/.test(e.menu) && e.onde === "cada" && Number(e.menu[4]) < e.times) return gente(e.menu, quem[Number(e.menu[4])], e.times === 1 ? "Quem tem o botão?" : `Quem para pelo ${EQUIPES[Number(e.menu[4])].nome}?`);
  const estilo = [...tipo.estilos, MINHAS].find((x) => x.v === e.estilo) , tempo = (tipo.musica ? TEMPOS : VELOCIDADES).find(([v]) => v === e.segundos) [1];
  const linhas          = [
    { v: "estilo", emoji: estilo.emoji, rotulo: `${tipo.musica ? "Estilo" : "Tema"}: ${estilo.rotulo}` },
    { v: "times", emoji: "👥", rotulo: e.times === 1 ? "Todos juntos" : `${e.times} times` },
    { v: "onde", emoji: "✋", rotulo: `PARAR: ${onde.rotulo.toLowerCase()}` },
    ...(e.onde === "um" ? [{ v: "quem", emoji: "👤", rotulo: `Quem tem o botão? ${nome(e, quem[0])}` }] : []),
    { v: "tempo", emoji: "⏱️", rotulo: tipo.musica ? tempo : `Velocidade: ${tempo.toLowerCase()}` },
    { v: "placar", emoji: "🏆", rotulo: e.placar ? "Com pontos" : "Sem pontos" },
    ...(tipo.musica ? [{ v: "mais", emoji: "➕", rotulo: `Mais opções: ${JEITOS.find((x) => x.v === e.jeito) .rotulo.toLowerCase()}` }] : []),
  ];
  const nota = e.estilo === "minhas" ? (e.minhas ? `${e.minhas} ${e.minhas === 1 ? "música escolhida" : "músicas escolhidas"} na tela principal.` : `Agora escolha os arquivos ${e.temTela ? "na tela principal" : "aqui em cima"}.`)
    : e.semYoutube && e.jeito !== "trecho" ? "O YouTube não abriu: tocam só os trechos de 30 segundos." : e.rodada ? "As mudanças valem na próxima." : "Toque em uma opção para mudar.";
  return { titulo: e.rodada ? "Mudar as opções" : tipo.nome, semMesa: true, blocos: [...som,
    { t: "botao", id: "sortear", rotulo: e.rodada ? `⏭️ ${tipo.outra}` : `▶️ ${tipo.comecar}` }, { t: "texto", v: nota, tom: "fraco" }, escolha("abrir", linhas, undefined, 1),
    ...(e.onde === "cada" ? [{ t: "texto", v: "Quem tem o botão?" }         , escolha("abrir", quem.map((id, t) => ({ v: "quem" + t, cor: EQUIPES[t].cor, rotulo: e.times === 1 ? nome(e, id) : `${EQUIPES[t].nome.slice(5)}: ${nome(e, id)}` })))] : []),
    ...(e.placar ? comBotoes(e, [faixaDePontos(e, e.times)]) : []),
    ...(tipo.credito ? [{ t: "texto", v: tipo.credito, tom: "fraco" }         ] : []),
    ...(e.rodada && joga(e, e.anfitriao) ? [{ t: "botao", id: "opcoes", v: "nao", rotulo: "‹ Voltar", cor: CINZA }         ] : [])] };
}
const MENUS = ["", "times", "onde", "tempo", "placar", "estilo", "mais", "quem", ...EQUIPES.map((_, t) => "quem" + t)];

function mandar(e        , tipo      , a      ) {
  if (a.tipo === "opcoes") { e.opcoes = lerEscolha(a, ["sim", "nao"]) === "sim"; e.menu = ""; return; }
  if (a.tipo === "abrir") { e.menu = lerEscolha(a, MENUS); return; }
  if (a.tipo === "times") { e.times = Number(lerEscolha(a, EQUIPES.map((_, t) => String(t + 1)))); e.ajustes = []; if (e.rodada && e.rodada.time >= e.times) e.rodada.time = -1; }
  else if (a.tipo === "placar") e.placar = lerEscolha(a, ["sim", "nao"]) === "sim";
  else if (a.tipo === "onde") { e.onde = lerEscolha(a, ONDES.map((o) => o.v)); if (e.onde === "um") { e.menu = "quem"; return; } }
  else if (a.tipo === "estilo") e.estilo = lerEscolha(a, tipo.estilos.map((x) => x.v));
  else if (a.tipo === "tempo") e.segundos = Number(lerEscolha(a, (tipo.musica ? TEMPOS : VELOCIDADES).map(([v]) => String(v))));
  else if (a.tipo === "quem") e.um = lerEscolha(a, livres(e));
  else if (/^quem[0-7]$/.test(a.tipo)) e.cada[Number(a.tipo[4])] = lerEscolha(a, livres(e));
  else if (tipo.musica && a.tipo === "jeito") e.jeito = lerEscolha(a, JEITOS.map((x) => x.v))         ;
  else if (tipo.musica && a.tipo === "extra") e.estilo = lerEscolha(a, ["minhas"]);
  else throw new Recusa("Agora não dá.");
  e.menu = "";
}
/** Parar, ver a resposta, continuar, próxima: no celular do anfitrião e na tela principal. */
function parou(r        , tipo      , quem        , time        , agora        ) { r.ouvido = tipo.musica ? gasto(r, agora) : Math.min(r.dura, gasto(r, agora)); r.fase = "parada"; r.quem = quem; r.time = time; r.parouEm = agora; }
function controlar(e        , tipo      , id        , a      , s         , agora        ) {
  const r = e.rodada, v = a.tipo === "sortear" ? "sortear" : lerEscolha(a, ["sortear", "pausar", "revelar", "continuar", "quieta", "trecho"]);
  if (v === "sortear") return sortear(e, tipo, s, agora);
  if (!r) throw new Recusa("Agora não dá.");
  if (!controles(r, tipo).some((c) => c.v === v)) return; // dois toques seguidos, ou a tela mudou debaixo do dedo
  if (r.fase === "parada" && agora - (r.parouEm ?? 0) < FOLGA) return;
  if (v === "pausar") parou(r, tipo, id, -1, agora);
  else if (v === "revelar") { r.ouvido = gasto(r, agora); r.fase = "revelada"; }
  else if (v === "quieta") r.quieta = !r.quieta;
  else if (v === "trecho") { r.comVideo = false; r.ouvido = 0; r.toques++; }
  else { // continuar: o vídeo precisa abrir de novo; o resto segue na hora
    if (r.fase === "tempo") r.ouvido = 0;
    r.fase = tipo.musica && r.comVideo ? "carregando" : "valendo"; r.desde = agora; r.toques++; r.quem = ""; r.time = -1;
  }
}
/** O que o aparelho que toca conta: ligou o som, começou, falhou. Fora de hora, some sem reclamar. Devolve false se a ação não é dele. */
function tocadorDiz(e        , tipo      , a      , s         , agora        )          {
  const r = e.rodada, v = a.v       , texto = (x         ) => (typeof x === "string" ? x.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_NOME) : "");
  if (a.tipo === "tocador") { if (typeof v !== "string" || !/^[a-z0-9]{6,20}$/.test(v)) throw new Recusa("Aparelho inválido."); if (e.tocador !== v) { e.tocador = v; e.minhas = 0; e.semYoutube = false; e.pulos = 0; } return true; }
  if (a.tipo === "minhas") { if (!Number.isInteger(v) || v < 0 || v > 2000) throw new Recusa("Valor fora do limite."); if (v < e.minhas) e.usadas = e.usadas.filter((u) => !u.startsWith("m:")); e.minhas = v; return true; }
  if (a.tipo === "nomeMinha") { if (r && v?.vez === r.vez && r.chave.startsWith("m:") && revelou(r) && !r.nome) { r.nome = texto(v.nome) || "Sem nome"; r.artista = texto(v.artista); } return true; }
  if (!["comecou", "espera", "falhou", "semVideo", "acabou"].includes(a.tipo)) return false;
  if (!r || v !== r.vez) return true;
  if (a.tipo === "comecou" && r.fase === "carregando") { if (r.comVideo) e.pulos = 0; r.fase = "valendo"; r.desde = agora; }
  else if (a.tipo === "espera" && r.fase === "valendo") { r.ouvido = gasto(r, agora); r.fase = "carregando"; }
  else if (a.tipo === "acabou" && r.fase === "valendo") { r.ouvido = gasto(r, agora); r.fase = "tempo"; }
  else if (a.tipo === "semVideo" && !r.semVideo) {
    r.semVideo = true; r.comVideo = false;
    if (++e.pulos >= MAX_PULOS) e.semYoutube = true;
    if (!r.chave.startsWith("v:") || revelou(r)) return true;
    // Esta só existe em vídeo: sai outra no lugar, sem ninguém notar. O menu aberto do anfitrião fica como está.
    const { menu, opcoes } = e; sortear(e, tipo, s, agora); e.menu = menu; e.opcoes = opcoes;
  }
  else if (a.tipo === "falhou" && r.fase === "carregando") r.fase = "falhou";
  return true;
}

export const adivinha = (tipo      )                 => ({
  numero: tipo.numero,
  ferramenta: true,
  iniciar: (js, op) => ({
    js, fora: [], anfitriao: js[0]?.id ?? "", temTela: false, times: 2, onde: "todos", um: "", cada: EQUIPES.map(() => ""), meus: {},
    estilo: tipo.estilos[0].v, segundos: tipo.musica ? 0 : 35, jeito: "inteira", menu: "", opcoes: false, usadas: op.jaUsadas ?? [], vez: 0, rodada: null, placar: true, pontos: EQUIPES.map(() => 0), ajustes: [],
    tocador: "", minhas: 0, pulos: 0, semYoutube: false,
  }),
  turma(e, { js, fora, anfitriao, temTela }) {
    if (e.anfitriao !== anfitriao) e.menu = "";
    // Quem tocava saiu de cena: o outro aparelho liga o som dele, e a música espera por isso.
    if (e.temTela !== !!temTela || (!temTela && e.anfitriao !== anfitriao)) { e.tocador = ""; e.minhas = 0; if (tipo.musica && e.rodada?.fase === "valendo") e.rodada.fase = "carregando"; }
    e.js = js; e.fora = fora; e.anfitriao = anfitriao; e.temTela = !!temTela;
  },
  agir(e, id, a, s, agora) {
    const palco = id === PALCO, manda = id === e.anfitriao, r = e.rodada;
    if (!palco && !manda && !joga(e, id)) throw new Recusa("Você não está no jogo.");
    if (a.tipo === "parar") {
      const v = a.v       ;
      if (!r || typeof v?.ficha !== "string" || !Number.isInteger(v.time)) throw new Recusa("Agora não dá.");
      const sozinha = !e.js.length && (palco || manda); // só há a tela principal: o botão fica nela
      if (!sozinha && !botoesDe(e, id).includes(v.time)) throw new Recusa("O botão PARAR está com outra pessoa.");
      if (r.fase !== "valendo" || v.ficha !== ficha(r)) return; // alguém parou antes: a tela já mostra quem
      parou(r, tipo, sozinha ? PALCO : id, v.time, agora);
      return;
    }
    if (a.tipo === "meuTime" && joga(e, id)) {
      const v = lerEscolha(a, ["trocar", ...EQUIPES.slice(0, e.times).map((_, t) => String(t))]);
      if (v === "trocar") delete e.meus[id]; else e.meus[id] = Number(v);
      return;
    }
    if (!palco && !manda) throw new Recusa("Só o anfitrião pode fazer isso.");
    if ((tipo.musica && tocadorDiz(e, tipo, a, s, agora)) || pontuar(e, a)) return;
    if (a.tipo === "controle" || a.tipo === "sortear") return controlar(e, tipo, id, a, s, agora);
    if (palco) throw new Recusa("Isso é com o anfitrião.");
    mandar(e, tipo, a);
  },
  tempo(e, agora) {
    const r = e.rodada;
    if (tipo.musica && r?.fase === "valendo" && r.dura && gasto(r, agora) >= r.dura) { r.ouvido = r.dura; r.fase = "tempo"; } // o desenho pronto continua valendo: ainda dá para parar e falar
  },
  visaoDoJogador: (e, id, agora) => (id === e.anfitriao && (!e.rodada || e.opcoes || e.menu || !joga(e, id)) ? painel(e, tipo, agora) : celular(e, tipo, id, agora)),
  visaoDoPalco: (e, agora) => telaPrincipal(e, tipo, agora),
  resultado: () => null,
  lembrar: (e) => e.usadas.filter((u) => !u.startsWith("m:")).slice(-1500),
  segredos(e) {
    const r = e.rodada, toca = [PALCO, ...(e.temTela ? [] : [e.anfitriao])];
    if (!r || revelou(r)) return [];
    return [...(r.nome ? [{ texto: r.nome, podem: []            , exato: true }] : []), ...(tipo.musica ? [{ texto: r.chave, podem: toca, exato: true }] : []), ...(r.video ? [{ texto: r.video[0], podem: r.comVideo ? toca : [] }] : [])];
  },
  bot(e, id, s) {
    const r = e.rodada, toca = id === PALCO || (id === e.anfitriao && !e.temTela), meus = botoesDe(e, id);
    if (r?.fase === "valendo" && meus.length && s.real() < 0.6) return { tipo: "parar", v: { ficha: ficha(r), time: s.um(meus) } };
    if (!tipo.musica || !toca) return null;
    if (e.estilo === "minhas" && !e.minhas) return { tipo: "minhas", v: 3 };
    if (!r) return { tipo: "tocador", v: "robo123" };
    if (r.fase === "carregando") return { tipo: s.real() < 0.8 ? "comecou" : s.um(["falhou", "semVideo"]), v: r.vez };
    if (revelou(r) && r.chave.startsWith("m:")) return { tipo: "nomeMinha", v: { vez: r.vez, nome: "Minha Canção", artista: "" } };
    return r.fase === "valendo" && s.real() < 0.1 ? { tipo: s.um(["espera", "acabou"]), v: r.vez } : null;
  },
});
