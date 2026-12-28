// 2. Noite na Aldeia: 21 papéis, cada um com um poder e um jeito de ganhar. Os textos deles estão em conteudo/noite-na-aldeia.ts.
import { Recusa,                                                                                                      } from "./contrato.js?v=4dcc2e86f7";
import { BOBAS, FICHA, LADO, ORDEM, PALPITAR,        } from "./conteudo/noite-na-aldeia.js?v=4dcc2e86f7";
import { explicar, escolhaDeJogador, lerEscolha, lerEscolhas, nomeDe, quemFalta, seg } from "./util.js?v=4dcc2e86f7";

                                                                                                                  
                                                                                           
                      
                
                                                                                                                                                  
                                                                                                                                          
                                                                                                                                                                                      
                                                                                                                                                 
                                                                                                                                                                            
                                                               
  

// ---------- elenco ----------
const ALCATEIA      = ["lobo", "pai", "filhote", "espia"], INVESTIGA      = ["vidente", "raposa", "menina", "urso"], PROTEGE      = ["guardia", "bruxa"];
const DIFICEIS      = ["pai", "espia", "raposa", "cupido", "corvo", "flautista", "solitario", "aprendiz"]; // pedem uma explicação a mais: poucos em mesa pequena
/** Com quantas pessoas alguns papéis começam a fazer sentido. Os outros valem sempre. */
const MINIMO                             = { cupido: 8, urso: 8, menina: 8, filhote: 7, espia: 8, irmao: 9, flautista: 11, solitario: 12 };
const conta = (elenco     , quais     ) => elenco.filter((p) => quais.includes(p)).length;
const sozinhos = (elenco     ) => elenco.filter((p) => FICHA[p].lado === "sozinho").length;
const emOrdem = (elenco     ) => [...elenco].sort((a, b) => ORDEM.indexOf(a) - ORDEM.indexOf(b));
export const maxLobos = (n        ) => Math.floor((n - 1) / 2);
/** Quantos lobos o sorteio pode pôr em cada tamanho. */
export const lobosDe = (n        )           => (n <= 6 ? [1, 2] : n <= 10 ? [2] : n <= 12 ? [2, 3] : n <= 15 ? [3] : n <= 18 ? [3, 4] : [4]);
/** Quanto cada papel ajuda a aldeia (ou atrapalha) no lugar de um aldeão ou lobo comum: [a, b] vale a + b/n, porque o peso muda com o tamanho da mesa. Tirado de 3.000 elencos sorteados, com 300 partidas de robôs cada (testes/equilibrio.ts). */
const PESO                                       = { pai: [-0.92, -0.13], filhote: [-0.17, -0.34], espia: [0.03, -0.03], vidente: [0.24, 1.72], guardia: [-0.11, 1.25], bruxa: [-0.12, 3.94], cacador: [-0.14, 1.81], cupido: [-0.39, 3.72], menina: [-0.17, -0.8], raposa: [-0.13, 1.05], teimoso: [-0.18, 1.65], voz: [-0.24, 0.73], irmao: [-0.4, -0.43], corvo: [-0.21, 0.07], urso: [-0.19, -0.69], bobo: [-0.26, -1.06], flautista: [-0.21, -0.9], solitario: [-0.79, 3.57], aprendiz: [-0.9, 0.38] };
/** Acima de 0, a aldeia leva vantagem; abaixo, os lobos. 0,9 quer dizer que um lado ganha umas 5 de cada 7. */
export function balanca(elenco     )         {
  const n = elenco.length, l = conta(elenco, ALCATEIA);
  return -0.03 + 0.26 * n - 0.2 / n + 0.45 * l + (-5.53 * l - 3.4 * l * l) / n + [...new Set(elenco)].reduce((t, p) => t + (PESO[p]?.[0] ?? 0) + (PESO[p]?.[1] ?? 0) / n, 0);
}

/** O sorteio só aceita elenco que cumpre tudo isto. Vazio = cumpre. */
export function quebras(elenco     )           {
  const n = elenco.length, r           = [], exige = (ok         , t        ) => { if (!ok) r.push(t); };
  exige(lobosDe(n).includes(conta(elenco, ALCATEIA)), "lobos");
  exige(conta(elenco, INVESTIGA) >= (n >= 12 ? 2 : 1), "quem investiga"); exige(conta(elenco, PROTEGE) >= 1, "quem protege");
  exige(sozinhos(elenco) <= (n >= 12 ? 2 : 1), "sozinhos"); exige([0, 2].includes(conta(elenco, ["irmao"])), "irmãos entram juntos");
  exige(conta(elenco, DIFICEIS) <= (n <= 7 ? 2 : n <= 9 ? 3 : n <= 12 ? 4 : 8), "difíceis"); exige(conta(elenco, ["aldeao"]) <= Math.ceil(n / 8), "aldeões");
  exige(!elenco.includes("espia") || conta(elenco, ALCATEIA) > 1, "espiã sozinha"); exige(elenco.every((p) => n >= (MINIMO[p] ?? 0)), "mínimo do papel");
  return r;
}
const FOLGA = 0.3; // quanto a balança pode pender num elenco sorteado
/** Um elenco para `n` pessoas: papéis tirados ao acaso até cumprir as regras e a balança ficar no meio. */
export function sortearElenco(n        , s         )      {
  if (n < 6) return emOrdem((["lobo", "vidente", "guardia", "aldeao", "aldeao"]       ).slice(0, n)); // gente saindo na tela de instruções: não dá para jogar, mas a tela continua de pé
  let melhor             = null;
  for (let volta = 0; volta < 600; volta++) {
    const lobos = s.um(lobosDe(n)), elenco      = [], quer = n - s.int(0, Math.ceil(n / 8)); // o que faltar vira aldeão
    for (const p of s.embaralhar(ALCATEIA.slice(1))) if (conta(elenco, ALCATEIA) < lobos && s.real() < 0.45) elenco.push(p);
    while (elenco.length < lobos) elenco.push("lobo");
    for (const p of s.embaralhar(ORDEM.filter((x) => !ALCATEIA.includes(x) && x !== "aldeao" && n >= (MINIMO[x] ?? 0)))) for (let k = p === "irmao" ? 2 : 1; k > 0 && elenco.length + (k === 2 ? 1 : 0) < quer + (p === "irmao" && k === 1 ? 1 : 0); k--) elenco.push(p);
    while (elenco.length < n) elenco.push("aldeao");
    if (elenco.length > n || quebras(elenco).length) continue;
    if (!melhor || Math.abs(balanca(elenco)) < Math.abs(balanca(melhor))) melhor = elenco;
    if (Math.abs(balanca(elenco)) <= FOLGA) { melhor = elenco; break; }
  }
  return emOrdem(melhor ?? [...Array   (lobosDe(n)[0]).fill("lobo"), "vidente", "guardia", ...Array   (n - lobosDe(n)[0] - 2).fill("aldeao")]);
}
/** O que está torto num elenco mexido à mão, em palavras; vazio se está bom. */
export function avisos(elenco     )           {
  const n = elenco.length, r           = [], b = balanca(elenco);
  if (b < -0.9) r.push("Os lobos ficaram fortes demais. Troque um lobo por alguém da aldeia.");
  if (b > 0.9) r.push("A aldeia ficou forte demais. Troque alguém da aldeia por um lobo.");
  if (sozinhos(elenco) > (n >= 12 ? 2 : 1)) r.push("Tem muita gente jogando sozinha.");
  if (elenco.includes("espia") && conta(elenco, ALCATEIA) < 2) r.push("A Loba Espiã precisa de outro lobo para poder espiar.");
  return r;
}
/** Quem cede o lugar quando falta vaga: primeiro os aldeões, depois os papéis de que a mesa menos sente falta. */
const CEDEM      = ["aldeao", "voz", "teimoso", "corvo", "urso", "cupido", "raposa", "menina", "cacador", "aprendiz", "bobo", "flautista", "solitario", "bruxa", "guardia", "vidente"];
const semUm = (elenco     , p   )      => { const i = elenco.indexOf(p); return i < 0 ? elenco : elenco.filter((_, k) => k !== i); };
/** Troca um personagem. Os irmãos entram e saem juntos: a vaga extra vem de `CEDEM`, ou vira aldeão. Devolve o elenco novo, ou por que não dá. */
export function trocar(elenco     , sai   , entra   )                                      {
  if (!elenco.includes(sai) || sai === entra) return "Escolha outro personagem.";
  if (entra !== "lobo" && entra !== "aldeao" && elenco.includes(entra)) return "Esse já está no jogo.";
  let novo = semUm(elenco, sai), cedeu               ;
  if (sai === "irmao") novo = [...semUm(novo, "irmao"), "aldeao"];
  novo = [...novo, entra];
  if (entra === "irmao") { cedeu = CEDEM.find((p) => novo.includes(p)); if (!cedeu) return "Não há vaga para os dois irmãos."; novo = [...semUm(novo, cedeu), "irmao"]; }
  const l = conta(novo, ALCATEIA);
  if (!l) return "Precisa ficar pelo menos um lobo."; if (l > maxLobos(novo.length)) return "Já tem lobos demais.";
  return { elenco: emOrdem(novo), cedeu };
}
/** Mudou o número de pessoas e o elenco foi montado à mão: entra um aldeão ou sai quem menos faz falta. */
function ajustar(elenco     , n        )      {
  let r = [...elenco];
  while (r.length < n) r.push("aldeao");
  while (r.length > n) { const p = CEDEM.find((x) => r.includes(x)); if (p) r = semUm(r, p); else if (r.includes("irmao")) r = [...semUm(semUm(r, "irmao"), "irmao"), "aldeao"]; else r = semUm(r, "lobo").length < r.length ? semUm(r, "lobo") : r.slice(1); }
  if (!conta(r, ALCATEIA)) r = ["lobo", ...r.slice(1)];
  while (conta(r, ALCATEIA) > Math.max(1, maxLobos(n))) { const p = [...ALCATEIA].find((x) => r.includes(x)) ; r = [...semUm(r, p), "aldeao"]; }
  return emOrdem(r);
}
                                                                                           
export const preparo                    = {
  novo: (n, s, antes) => ({ elenco: antes?.aMao ? ajustar(antes.elenco, n) : sortearElenco(n, s), aMao: !!antes?.aMao, trocando: false, aberto: null }),
  agir(m, a, s) {
    if (a.tipo === "sortear") { m.elenco = sortearElenco(m.elenco.length, s); m.aMao = m.trocando = false; m.aberto = null; }
    else if (a.tipo === "trocar") { m.trocando = lerEscolha(a, ["sim", "nao"]) === "sim"; m.aberto = null; }
    else if (a.tipo === "sai" && m.trocando) m.aberto = lerEscolha(a, m.elenco)     ;
    else if (a.tipo === "voltar" && m.aberto) m.aberto = null;
    else if (a.tipo === "entra" && m.aberto) {
      const r = trocar(m.elenco, m.aberto, lerEscolha(a, ORDEM)     );
      if (typeof r === "string") throw new Recusa(r);
      m.elenco = r.elenco; m.aMao = true; m.aberto = null;
    } else throw new Recusa("Agora não dá.");
  },
  tela(m) {
    const sortear        = { t: "botao", id: "sortear", rotulo: "🎲 Sortear outro", cor: "#cdd6ee" };
    if (!m.trocando) return { blocos: [...(m.aMao ? [{ t: "texto", v: "Este elenco é o que você montou.", tom: "fraco" }         ] : []), sortear, { t: "botao", id: "trocar", v: "sim", rotulo: "🔄 Trocar personagens", cor: "#cdd6ee" }] };
    const ruim = avisos(m.elenco), estado        = ruim.length ? { t: "texto", v: "⚠️ " + ruim.join(" "), tom: "alerta" } : { t: "texto", v: "👍 Elenco equilibrado.", tom: "bom" };
    if (!m.aberto) return { titulo: "Trocar personagens", blocos: [estado, { t: "texto", v: "Toque em quem vai sair." },
      { t: "escolha", id: "sai", colunas: 2, opcoes: contagem(m.elenco).filter(([, n]) => n).map(([p, n])        => ({ v: p, emoji: FICHA[p].emoji, rotulo: FICHA[p].nome + (n > 1 ? ` x${n}` : "") })) },
      sortear, { t: "botao", id: "trocar", v: "nao", rotulo: "Pronto", cor: "#cdd6ee" }] };
    const sai = m.aberto, volta        = { t: "botao", id: "voltar", rotulo: "‹ Não trocar", cor: "#cdd6ee" };
    return { titulo: `Quem entra no lugar?`, blocos: [{ t: "texto", v: `Sai: ${FICHA[sai].emoji} ${FICHA[sai].nome}.` }, volta, ...(["lobos", "aldeia", "outros"]         ).flatMap((g)          => {
      const opcoes = ORDEM.filter((p) => p !== sai && (FICHA[p].lado === g || (g === "outros" && ["sozinho", "muda"].includes(FICHA[p].lado))) && (p === "lobo" || p === "aldeao" || !m.elenco.includes(p))).map((p)        => {
        const x = trocar(m.elenco, sai, p), torto = typeof x !== "string" && !ruim.length && avisos(x.elenco).length > 0;
        return { v: p, emoji: FICHA[p].emoji, rotulo: FICHA[p].nome + (p === "irmao" ? " (2)" : ""), off: typeof x === "string", nota: typeof x === "string" ? x : FICHA[p].faz + (x.cedeu ? ` Sai também: ${FICHA[x.cedeu].nome}.` : "") + (torto ? " ⚠️ Desequilibra." : "") }; });
      return opcoes.length ? [{ t: "texto", v: g === "lobos" ? "Lobos" : g === "aldeia" ? "Aldeia" : "Outros lados", tom: "grande" }, { t: "escolha", id: "entra", colunas: 1, opcoes }] : [];
    })] };
  },
  papeis: (m) => contagem(m.elenco).filter(([, n]) => n).map(([p, n]) => fichaDe(p, n)),
};

// ---------- quem é quem ----------
const com = (e        , p   ) => e.vivos.find((i) => e.papel[i] === p);
const daAlcateia = (e        , id        ) => ALCATEIA.includes(e.papel[id]);
const alcateia = (e        ) => e.vivos.filter((i) => daAlcateia(e, i));
/** Cheiro de lobo: é o que a vidente, a raposa, o urso e o aldeão percebem. O solitário também tem. */
const ehLobo = (e        , id        ) => daAlcateia(e, id) || e.papel[id] === "solitario";
/** Quem ataca esta noite: a espiã só espia enquanto houver outro lobo. */
const atacantes = (e        ) => { const a = alcateia(e), b = a.filter((i) => e.papel[i] !== "espia"); return b.length ? b : a; };
const solitarioAtaca = (e        ) => e.rodada % 2 === 0;
const ladoDe = (e        , id        ) => (daAlcateia(e, id) ? "lobos" : FICHA[e.papel[id]].lado === "sozinho" ? id : "aldeia");
const parMisto = (e        ) => e.par.length === 2 && ladoDe(e, e.par[0]) !== ladoDe(e, e.par[1]);
/** Sai de casa à noite, e a menina pode ver. Os outros dão palpite sem sair. */
function saiDeCasa(e        , id        )          {
  const p = e.papel[id];
  if (p === "raposa") return !e.semFaro;
  if (p === "solitario") return solitarioAtaca(e);
  return FICHA[p].noite !== PALPITAR;
}
/** Os dois vizinhos na roda, só entre quem ainda joga. */
export function vizinhos(e                              , id        )           {
  const roda = e.js.map((j) => j.id).filter((i) => i === id || e.vivos.includes(i)), k = roda.indexOf(id), n = roda.length;
  return [...new Set([roda[(k + n - 1) % n], roda[(k + 1) % n]])].filter((i) => i !== id);
}
const anotar = (e        , id        , texto        ) => { (e.notas[id] ??= []).push(texto); };
const listar = (nomes          ) => (nomes.length > 1 ? nomes.slice(0, -1).join(", ") + " e " + nomes.at(-1) : nomes[0]);

// ---------- andamento ----------
function mudar(e        , fase      , segundos        , agora        ) { e.fase = fase; e.prazo = agora + seg(segundos); e.prontos = []; }
function depoisDoPapel(e        , agora        ) {
  if (e.elenco.includes("cupido") || e.elenco.includes("aprendiz")) mudar(e, "amores", 40, agora); else anoitecer(e, agora);
}
function anoitecer(e        , agora        ) {
  e.rodada++; e.escolhas = {}; e.votos = {}; e.alvos = []; e.doSolitario = null; e.anuncio = []; e.pena = null; e.urso = null; e.sopro = null;
  mudar(e, "noite", 45, agora);
}
/** Tira da aldeia e puxa a corrente: o amor sai junto, o menino da mata vira lobo, o filhote deixa vingança, o caçador entra na fila. */
function sair(e        , id        , como        ) {
  if (!e.vivos.includes(id)) return;
  e.vivos = e.vivos.filter((i) => i !== id);
  const p = e.papel[id];
  e.anuncio.push(`${como} ${nomeDe(e.js, id)}, que era ${FICHA[p].era}.`);
  if (p === "cacador") e.cacador = id;
  if (p === "filhote") e.vinganca = true;
  const menino = com(e, "aprendiz");
  if (menino && e.modelo === id) virarLobo(e, menino, "Seu modelo saiu do jogo. Agora você é lobo!");
  if (e.par.includes(id)) sair(e, e.par.find((i) => i !== id) , "De saudade, saiu também");
}
function virarLobo(e        , id        , recado        ) { e.papel[id] = "lobo"; anotar(e, id, recado); }

function terminar(e        , vitoria         , vencedores          , texto        )       {
  e.fase = "fim"; e.vitoria = vitoria;
  const topo = Math.max(0, ...Object.values(e.pontos)), craques = topo ? e.js.filter((j) => e.pontos[j.id] === topo).map((j) => j.nome) : [];
  if (e.bobo) texto += ` ${nomeDe(e.js, e.bobo)}, o bobo da corte, também venceu: a aldeia caiu na dele!`;
  if (craques.length && craques.length < 4) texto += ` Melhor palpite: ${listar(craques)}.`;
  e.vencedores = [...new Set([...vencedores, ...(e.bobo ? [e.bobo] : [])])]; e.texto = texto;
  return true;
}
/**
 * Acabou? Na ordem: 1) o flautista encantou todos; 2) sobraram dois e um é o lobo solitário; 3) sem lobo nenhum, a aldeia vence;
 * 4) sem o solitário, os lobos já são metade. Com o solitário no jogo, nem a aldeia nem a alcateia fecham a conta.
 * Em qualquer fim, um casal de lados diferentes que ficou inteiro rouba a vitória, e o cupido ganha com ele.
 */
function acabou(e        )          {
  const lobos = alcateia(e).length, flauta = com(e, "flautista"), so = com(e, "solitario"), nome = (id        ) => nomeDe(e.js, id);
  const encantou = !!flauta && e.vivos.length > 1 && e.vivos.every((i) => i === flauta || e.encantados.includes(i));
  const sobrouSo = !!so && e.vivos.length <= 2;
  if (!encantou && !sobrouSo && (so || (lobos && lobos < e.vivos.length - lobos))) return false;
  if (parMisto(e) && e.par.every((i) => e.vivos.includes(i))) return terminar(e, "casal", [...e.par, ...e.js.map((j) => j.id).filter((i) => e.papel[i] === "cupido")], `O amor venceu! ${listar(e.par.map(nome))} eram de lados diferentes e ficaram juntos até o fim.`);
  if (encantou) return terminar(e, "flautista", [flauta ], `${nome(flauta )} encantou todo mundo com a flauta e venceu sozinho!`);
  if (sobrouSo) return terminar(e, "solitario", [so ], `${nome(so )}, o lobo solitário, enganou os dois lados e venceu!`);
  const matilha = listar(e.js.filter((j) => daAlcateia(e, j.id)).map((j) => j.nome)), ids = e.js.map((j) => j.id);
  if (lobos) return terminar(e, "lobos", ids.filter((i) => ladoDe(e, i) === "lobos"), `Os lobos venceram! A alcateia era ${matilha}.`);
  if (!e.vivos.length) return terminar(e, "ninguem", [], "Não sobrou ninguém na aldeia. Desta vez, ninguém venceu.");
  return terminar(e, "aldeia", ids.filter((i) => ladoDe(e, i) === "aldeia"), `A aldeia venceu! Os lobos eram ${matilha}.`);
}
/** Depois de alguém sair: primeiro o caçador, depois o fim ou o anúncio. */
function seguir(e        , depois                  , agora        ) {
  e.depois = depois;
  if (e.cacador && e.vivos.length) return mudar(e, "cacada", 25, agora);
  e.cacador = null;
  if (acabou(e)) return;
  if (depois === "manha") sinaisDaManha(e);
  mudar(e, depois, depois === "manha" ? 18 : 12, agora);
}
function sinaisDaManha(e        ) {
  const corvo = e.escolhas["corvo"]; // guardada no fim da noite: vale mesmo se a dona do corvo saiu
  if (corvo && e.vivos.includes(corvo)) { e.pena = corvo; e.anuncio.push(`O corvo deixou uma pena com ${nomeDe(e.js, corvo)}: já tem 2 votos contra.`); }
  const urso = com(e, "urso");
  if (urso) { e.urso = vizinhos(e, urso).some((i) => ehLobo(e, i)); e.anuncio.push(e.urso ? "O urso rosnou: tem lobo ao lado do amigo dele!" : "O urso dormiu tranquilo."); }
  const n = e.encantados.filter((i) => e.vivos.includes(i)).length;
  if (n && com(e, "flautista")) e.anuncio.push(`A flauta tocou: ${n} ${n === 1 ? "pessoa encantada" : "pessoas encantadas"}.`);
  const t                         = {};
  for (const [quem, em] of Object.entries(e.apostas)) if (!e.vivos.includes(quem) && e.vivos.includes(em)) t[em] = (t[em] ?? 0) + 1;
  const topo = Math.max(0, ...Object.values(t)), mais = Object.keys(t).filter((k) => t[k] === topo);
  e.sopro = topo && mais.length === 1 ? mais[0] : null;
}

/*
 * A NOITE se resolve sempre nesta ordem, tenha quem tiver tocado primeiro:
 *  Ao fechar a noite: 1) guardiã; 2) quem descobre coisas (vidente, raposa, menina, espiã, aldeão), com os papéis de antes do ataque;
 *    3) flauta; 4) alvo da alcateia (dois, se o filhote saiu) e do lobo solitário.
 *  Madrugada, só se há bruxa ou pai dos lobos no elenco (mesmo que já tenham saído): eles sabem quem foi atacado e decidem.
 *  Na alvorada: 5) alcateia: a proteção e a cura barram, depois o vovô aguenta uma vez, depois o pai transforma, senão a pessoa sai;
 *    6) lobo solitário: as mesmas barreiras, sem transformar; 7) poção da bruxa, que nada barra;
 *    8) a cada saída, na hora: caçador na fila, vingança do filhote, menino da mata, par apaixonado; 9) o caçador escolhe;
 *    10) confere o fim; 11) pena do corvo, urso, contagem da flauta e sopro dos fantasmas, com quem ficou.
 */
function fimDaNoite(e        , s         , agora        ) {
  const nome = (id        ) => nomeDe(e.js, id), noite = `Noite ${e.rodada}: `, de = (p   ) => { const i = com(e, p); return i && e.escolhas[i] ? { i, alvo: e.escolhas[i] } : null; };
  e.guardado = de("guardia")?.alvo ?? null;

  const v = de("vidente"); if (v) anotar(e, v.i, `${noite}${nome(v.alvo)} ${ehLobo(e, v.alvo) ? "É lobo" : "não é lobo"}.`);
  const r = e.semFaro ? null : de("raposa");
  if (r) {
    const trio = [r.alvo, ...vizinhos(e, r.alvo)], tem = trio.some((i) => ehLobo(e, i));
    anotar(e, r.i, `${noite}${tem ? "tem" : "não tem"} lobo entre ${listar(trio.map(nome))}.${tem ? "" : " Seu faro acabou."}`);
    if (!tem) e.semFaro = true;
  }
  const m = de("menina");
  if (m) {
    const foram = e.vivos.filter((i) => i !== m.i && e.escolhas[i] === m.alvo && i !== m.alvo && (saiDeCasa(e, i) || i === r?.i)); // a raposa saiu, mesmo que tenha perdido o faro agora
    anotar(e, m.i, `${noite}${foram.length ? listar(foram.map(nome)) + (foram.length > 1 ? " foram" : " foi") : "ninguém foi"} à casa de ${nome(m.alvo)}.`);
  }
  const es = de("espia"); if (es && !atacantes(e).includes(es.i)) anotar(e, es.i, `${noite}${nome(es.alvo)} é ${FICHA[e.papel[es.alvo]].era}.`);
  for (const i of e.vivos.filter((x) => e.papel[x] === "aldeao" && e.escolhas[x])) {
    const alvo = e.escolhas[i], antes = (e.observou[i] ??= []);
    if (antes.includes(alvo)) anotar(e, i, `${noite}você reparou bem, e ${nome(alvo)} ${ehLobo(e, alvo) ? "É lobo" : "não é lobo"}.`);
    antes.push(alvo);
  }

  const f = com(e, "flautista");
  if (f && e.escolhas[f]) { // a pessoa escolhida; se ela já está encantada, a próxima da roda
    const roda = e.js.map((j) => j.id).filter((i) => e.vivos.includes(i)), k = roda.indexOf(e.escolhas[f]);
    for (const i of [...roda.slice(k), ...roda.slice(0, k)].filter((x) => x !== f && !e.encantados.includes(x)).slice(0, 1)) { e.encantados.push(i); anotar(e, i, "A flauta encantou você. Se todos forem encantados, o flautista vence."); }
  }

  const caca = atacantes(e), votos                         = {};
  for (const i of caca) if (e.escolhas[i]) votos[e.escolhas[i]] = (votos[e.escolhas[i]] ?? 0) + 1;
  const fila = s.embaralhar(e.vivos.filter((i) => !daAlcateia(e, i))).sort((a, b) => (votos[b] ?? 0) - (votos[a] ?? 0)); // o mais votado; sem voto ou empate, sorteio
  e.alvos = caca.length ? fila.slice(0, e.vinganca ? 2 : 1) : [];
  if (caca.length) e.vinganca = false;
  const so = com(e, "solitario");
  if (so && solitarioAtaca(e)) e.doSolitario = e.escolhas[so] ?? s.um(e.vivos.filter((i) => i !== so));

  for (const i of e.vivos) if (!saiDeCasa(e, i) && e.escolhas[i]) e.apostas[i] = e.escolhas[i]; // palpites
  e.escolhas = de("corvo") ? { corvo: de("corvo") .alvo } : {};
  if (e.elenco.includes("bruxa") || e.elenco.includes("pai")) mudar(e, "madrugada", 30, agora); else amanhecer(e, agora);
}
function amanhecer(e        , agora        ) {
  const bruxa = com(e, "bruxa"), pai = com(e, "pai"), pocao = bruxa && e.escolhas[bruxa], cura = pocao === "curar", feitico = !!pai && e.escolhas[pai] === "curar";
  if (cura) e.curou = true;
  let falhou = false;
  const barrou = (alvo        ) => {
    if (cura || alvo === e.guardado) return (falhou = true);
    if (e.papel[alvo] === "teimoso" && !e.aguentou) { e.aguentou = true; anotar(e, alvo, "Atacaram você, e você aguentou firme!"); return (falhou = true); }
    return false;
  };
  for (const alvo of e.alvos) {
    if (!e.vivos.includes(alvo) || barrou(alvo)) continue;
    if (feitico && !e.transformou && !ehLobo(e, alvo)) { e.transformou = falhou = true; virarLobo(e, alvo, "O pai dos lobos transformou você. Agora você é lobo!"); continue; }
    sair(e, alvo, "Os lobos pegaram");
  }
  if (e.doSolitario && e.vivos.includes(e.doSolitario) && !barrou(e.doSolitario)) sair(e, e.doSolitario, "O lobo solitário pegou");
  if (pocao && pocao !== "nada" && !cura) { e.veneno = true; sair(e, pocao, "A poção da bruxa adormeceu"); }
  if (falhou) e.anuncio.push("Alguém foi atacado e continua na aldeia!"); // igual para proteção, cura, vovô e transformação
  if (!e.anuncio.length) e.anuncio.push("Noite calma. Ninguém saiu!");
  seguir(e, "manha", agora);
}
function formarPar(e        , s         , agora        ) {
  const cupido = com(e, "cupido"), menino = com(e, "aprendiz");
  if (cupido) e.par = e.amores[cupido] ?? s.varios(e.vivos, 2);
  if (menino) { e.modelo = e.amores[menino]?.[0] ?? s.um(e.vivos.filter((i) => i !== menino)); anotar(e, menino, `Seu modelo é ${nomeDe(e.js, e.modelo)}.`); }
  anoitecer(e, agora);
}
/** Quanto vale o voto: a prefeita e o irmão que ficou só valem 2. O total não aparece em lugar nenhum. */
const pesoDoVoto = (e        , id        ) => (e.papel[id] === "voz" || (e.papel[id] === "irmao" && !e.js.some((j) => j.id !== id && e.nasceu[j.id] === "irmao" && e.vivos.includes(j.id))) ? 2 : 1);
function apurar(e        , agora        ) {
  const total                         = {};
  for (const [quem, em] of Object.entries(e.votos)) total[em] = (total[em] ?? 0) + pesoDoVoto(e, quem);
  if (e.pena) total[e.pena] = (total[e.pena] ?? 0) + 2;
  const topo = Math.max(0, ...Object.values(total)), mais = Object.keys(total).filter((k) => total[k] === topo);
  e.anuncio = [];
  for (const [quem, em] of Object.entries(e.apostas)) if (!daAlcateia(e, quem) && e.vivos.includes(em) && ehLobo(e, em)) e.pontos[quem] = (e.pontos[quem] ?? 0) + 1;
  if (topo && mais.length === 1) {
    if (e.papel[mais[0]] === "bobo") e.bobo = mais[0];
    sair(e, mais[0], "A aldeia mandou embora");
    if (e.bobo === mais[0]) e.anuncio.push("Era isso que o bobo queria: ele já venceu! O jogo continua.");
  } else e.anuncio.push("Empate ou ninguém votou. Ninguém sai.");
  seguir(e, "veredito", agora);
}
function atirar(e        , alvo               , agora        ) {
  const quem = e.cacador ;
  e.cacador = null;
  if (alvo) sair(e, alvo, `${nomeDe(e.js, quem)} levou junto`);
  seguir(e, e.depois, agora);
}
function fecharSePronto(e        , s         , agora        ) {
  const todos = (m                         ) => e.vivos.every((i) => i in m);
  if (e.fase === "papel" && e.prontos.length === e.js.length) depoisDoPapel(e, agora);
  else if (e.fase === "amores" && todos(e.amores)) formarPar(e, s, agora);
  else if (e.fase === "noite" && todos(e.escolhas)) fimDaNoite(e, s, agora);
  else if (e.fase === "madrugada" && todos(e.escolhas)) amanhecer(e, agora);
  else if (e.fase === "voto" && todos(e.votos)) apurar(e, agora);
  else if (e.fase === "dia" && e.vivos.every((i) => e.prontos.includes(i))) mudar(e, "voto", 45, agora);
}

// ---------- telas ----------
const fichaDe = (p   , quantos         )        => ({ nome: FICHA[p].nome, emoji: FICHA[p].emoji, lado: LADO[FICHA[p].lado], faz: FICHA[p].faz, vence: FICHA[p].vence, ...(quantos === undefined ? {} : { quantos }) });
const contagem = (elenco     ) => ORDEM.map((p) => [p, elenco.filter((x) => x === p).length]         );
const listaDoElenco = (elenco     )        => ({ t: "lista", itens: contagem(elenco).filter(([, n]) => n).map(([p, n]) => ({ texto: `${FICHA[p].emoji} ${FICHA[p].nome}`, extra: n > 1 ? "x" + n : "" })) });
const resumo = (elenco     )        => ({ t: "texto", tom: "fraco", v: contagem(elenco).filter(([, n]) => n).map(([p, n]) => `${FICHA[p].emoji} ${FICHA[p].nome}${n > 1 ? " x" + n : ""}`).join("  ·  ") });

function carta(e        , id        )                                   {
  const p = e.papel[id], linhas           = [], outros = (f                        ) => e.js.filter((j) => j.id !== id && f(j.id)).map((j) => j.nome);
  if (daAlcateia(e, id)) { const a = outros((i) => daAlcateia(e, i)); linhas.push(a.length ? `Alcateia: ${a.join(", ")}.` : "Você é o único lobo da alcateia."); }
  if (e.nasceu[id] === "irmao") linhas.push(`Seu irmão ou irmã: ${outros((i) => e.nasceu[i] === "irmao").join(", ")}.`);
  if (p === "pai") linhas.push(e.transformou ? "Você já transformou alguém." : "Você ainda pode transformar uma pessoa.");
  if (p === "bruxa") linhas.push(`Poção que salva: ${e.curou ? "usada" : "guardada"}. Poção que tira: ${e.veneno ? "usada" : "guardada"}.`);
  if (p === "flautista") linhas.push(`Faltam encantar: ${e.vivos.filter((i) => i !== id && !e.encantados.includes(i)).map((i) => nomeDe(e.js, i)).join(", ") || "ninguém"}.`);
  if (e.par.includes(id)) linhas.push(`Seu amor é ${nomeDe(e.js, e.par.find((i) => i !== id) )}. ${parMisto(e) ? "Vocês são de lados diferentes: se os dois ficarem até o fim, a vitória é só de vocês." : "Se um sair, o outro sai."}`);
  linhas.push(...(e.notas[id] ?? []).slice(-7));
  return { t: "segredo", titulo: "Seu papel", v: FICHA[p].carta, ajuda: linhas.join(" ") };
}
const boba = (e        , id        ) => BOBAS[(e.rodada + e.js.findIndex((j) => j.id === id)) % BOBAS.length];
const vivosDe = (e        ) => e.js.filter((j) => e.vivos.includes(j.id));

/** O que tocar esta noite, só na carta: a tela por fora é igual para todos, com poder ou sem. */
function ordemDaNoite(e        , id        )         {
  const p = e.papel[id], nome = (i        ) => nomeDe(e.js, i);
  if (e.fase === "amores") return p === "cupido" ? "escolha 2 pessoas para o casal." : p === "aprendiz" ? "escolha 1 pessoa para ser o seu modelo." : "escolha quem quiser, só para disfarçar.";
  if (e.fase === "noite") {
    if (daAlcateia(e, id) && atacantes(e).includes(id)) return FICHA.lobo.noite + " Não vale lobo." + (e.vinganca ? " Pelo filhote, hoje vocês pegam duas pessoas." : "") + atacantes(e).filter((i) => i !== id && e.escolhas[i]).map((i) => ` ${nome(i)} escolheu ${nome(e.escolhas[i])}.`).join("");
    if (!saiDeCasa(e, id)) return PALPITAR;
    return FICHA[p].noite + (p === "guardia" && e.guardado ? ` Hoje não vale ${nome(e.guardado)}.` : p === "espia" ? " Não vale lobo." : p === "solitario" ? " Não vale você." : "");
  }
  if (p !== "bruxa" && p !== "pai") return `${boba(e, id)} Toque em qualquer opção, só para disfarçar.`;
  const atacados = [...new Set([...e.alvos, ...(p === "bruxa" && e.doSolitario ? [e.doSolitario] : [])])].map(nome), hoje = atacados.length ? `Hoje atacaram ${listar(atacados)}.` : "Hoje ninguém foi atacado.";
  return `${hoje} ` + (p === "bruxa" ? "“Usar” salva quem foi atacado. Um nome tira essa pessoa do jogo. “Nada” guarda as poções." : "“Usar” transforma em lobo quem foi atacado. “Nada” só ataca.");
}
function telaDeNoite(e        , id        )       {
  const c = carta(e, id), base = { prazo: e.prazo, fundo: "noite"         , semMesa: true, papel: fichaDe(e.papel[id]) }, gente = vivosDe(e).map((j)        => ({ v: j.id, rotulo: j.nome, jogador: j.id }));
  c.ajuda = `Agora: ${ordemDaNoite(e, id)} ${c.ajuda}`.trim();
  if (e.fase === "amores") return { ...base, titulo: "A primeira noite", blocos: [c, { t: "escolha", id: "amores", opcoes: gente, marcada: e.amores[id], min: 1, max: 2, botao: "Pronto", colunas: 2 }] };
  if (e.fase === "noite") return { ...base, titulo: "Noite", blocos: [c, escolhaDeJogador("noite", vivosDe(e), e.escolhas[id])] };
  return { ...base, titulo: "Ainda é noite", blocos: [c, { t: "escolha", id: "madrugada", opcoes: [{ v: "nada", emoji: "🌙", rotulo: "Nada" }, { v: "curar", emoji: "✨", rotulo: "Usar" }, ...gente], marcada: e.escolhas[id], colunas: 2 }] };
}
/** O que fazer agora. Igual para todos os lados: o celular fica à vista. `id` null é a TV. */
function fazer(e        , id               )                {
  if (e.fase === "fim") return { agora: "Veja quem ganhou e quem era quem", porque: "Quem abriu a sala pode chamar outra partida." };
  if (e.fase === "papel") return id === null ? { agora: "Leiam o papel no celular, em segredo", porque: `${e.prontos.length} de ${e.js.length} já leram. Quando todos lerem, a noite começa.` }
    : { agora: "Segure a carta e leia em segredo", porque: "Ela diz o que você faz e como ganha. Quando todos lerem, a noite começa." };
  if (e.fase === "cacada" && id === e.cacador) return { agora: "Caçador, escolha quem sai com você", porque: "Essa pessoa sai do jogo agora. Se você não escolher, ninguém sai." };
  if (id !== null && !e.vivos.includes(id)) return { agora: "Aposte: quem é lobo?", porque: "De manhã todos veem em quem os fantasmas mais apostam. Não conte nada do que você sabe!" };
  switch (e.fase) {
    case "amores": return id === null ? { agora: "Todos escolhem no celular", porque: "Só alguns papéis agem agora. Os outros tocam para disfarçar." } : { agora: "Leia a carta e escolha 1 ou 2 pessoas", porque: "A carta diz quantas e para quê. Todos tocam, para ninguém saber quem tem poder." };
    case "noite": return id === null ? { agora: "Todos escolhem alguém no celular", porque: "Não mostrem a tela. De manhã vocês descobrem o que aconteceu." } : { agora: "Leia a carta e escolha uma pessoa", porque: "A carta diz para que serve a escolha. Dá para mudar até todos escolherem." };
    case "madrugada": return id === null ? { agora: "Todos tocam em uma opção no celular", porque: "Alguns poderes só funcionam depois do ataque. Os outros tocam para disfarçar." } : { agora: "Leia a carta e toque em uma opção", porque: "A carta diz o que cada opção faz. Quem não tem poder agora toca para disfarçar." };
    case "manha": return { agora: "Veja o que aconteceu na noite", porque: "Daqui a pouco vocês conversam para descobrir quem é lobo." };
    case "dia": return { agora: "Conversem em voz alta: quem é lobo?", porque: "Conte o que descobriu ou invente. Depois cada um vota em quem deve sair." };
    case "voto": return { agora: id === null ? "Votem no celular: quem deve sair?" : "Vote: quem deve sair da aldeia?", porque: "O mais votado sai. No empate, ninguém sai. Dá para mudar até todos votarem." };
    case "cacada": return { agora: "Espere: o caçador vai escolher alguém", porque: "A pessoa escolhida sai do jogo junto com ele." };
    default: return { agora: "Veja o que a aldeia decidiu", porque: "Depois a aldeia dorme de novo, e quem tem poder age." };
  }
}
const NAO_VALE = "Essa escolha não vale agora. Leia a sua carta."; // não diz o motivo: a tela está à vista

export const jogo                 = explicar        ({
  numero: 2,
  preparo,
  iniciar(js, op, s, agora) {
    const pronto = (op.preparo                        )?.elenco, elenco = pronto?.length === js.length ? [...pronto] : sortearElenco(js.length, s);
    const ids = s.embaralhar(js.map((j) => j.id)), papel                    = Object.fromEntries(ids.map((id, i) => [id, elenco[i]]));
    return {
      js, elenco, papel, nasceu: { ...papel }, vivos: js.map((j) => j.id), fase: "papel", prazo: agora + seg(45), rodada: 0, prontos: [],
      escolhas: {}, votos: {}, amores: {}, par: [], modelo: null, alvos: [], doSolitario: null, guardado: null, curou: false, veneno: false, transformou: false, aguentou: false, vinganca: false, semFaro: false,
      encantados: [], observou: {}, pena: null, urso: null, sopro: null, bobo: null, notas: {}, anuncio: [], cacador: null, depois: "manha", apostas: {}, pontos: {}, vitoria: null, vencedores: [], texto: "",
    };
  },
  agir(e, id, a, s, agora) {
    if (!e.js.some((j) => j.id === id) || e.fase === "fim") throw new Recusa("Agora não dá.");
    const vivo = e.vivos.includes(id), p = e.papel[id];
    if (e.fase === "cacada" && id === e.cacador && a.tipo === "tiro") return atirar(e, lerEscolha(a, e.vivos), agora);
    if (!vivo && a.tipo === "aposta") {
      e.apostas[id] = lerEscolha(a, e.vivos);
    } else if (e.fase === "papel" && a.tipo === "pronto") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
    } else if (vivo && e.fase === "amores" && a.tipo === "amores") {
      const v = lerEscolhas(a, e.vivos, 1, 2);
      if ((p === "aprendiz" && (v.length !== 1 || v[0] === id)) || (p === "cupido" && v.length !== 2)) throw new Recusa(NAO_VALE);
      e.amores[id] = v;
    } else if (vivo && e.fase === "noite" && a.tipo === "noite") {
      const v = lerEscolha(a, e.vivos);
      if (daAlcateia(e, id) && daAlcateia(e, v)) throw new Recusa(NAO_VALE);
      if (p === "solitario" && solitarioAtaca(e) && v === id) throw new Recusa(NAO_VALE);
      if (p === "guardia" && v === e.guardado) throw new Recusa(NAO_VALE);
      e.escolhas[id] = v;
    } else if (vivo && e.fase === "madrugada" && a.tipo === "madrugada") {
      const v = lerEscolha(a, ["nada", "curar", ...e.vivos]);
      if (p === "bruxa") {
        if (v === "curar" && e.curou) throw new Recusa(NAO_VALE);
        if (v === "curar" && !e.alvos.length && !e.doSolitario) throw new Recusa(NAO_VALE);
        if (v !== "curar" && v !== "nada" && (e.veneno || v === id)) throw new Recusa(NAO_VALE);
      }
      if (p === "pai") {
        if (v !== "curar" && v !== "nada") throw new Recusa(NAO_VALE);
        if (v === "curar" && e.transformou) throw new Recusa(NAO_VALE);
      }
      e.escolhas[id] = v;
    } else if (vivo && e.fase === "dia" && a.tipo === "falei") {
      if (!e.prontos.includes(id)) e.prontos.push(id);
    } else if (vivo && e.fase === "voto" && a.tipo === "voto") {
      e.votos[id] = lerEscolha(a, e.vivos.filter((x) => x !== id));
    } else throw new Recusa("Agora não dá.");
    fecharSePronto(e, s, agora);
  },
  tempo(e, agora, s) {
    if (e.fase === "fim" || agora < e.prazo) return;
    if (e.fase === "papel") depoisDoPapel(e, agora);
    else if (e.fase === "amores") formarPar(e, s, agora);
    else if (e.fase === "noite") fimDaNoite(e, s, agora);
    else if (e.fase === "madrugada") amanhecer(e, agora);
    else if (e.fase === "manha") mudar(e, "dia", 120, agora);
    else if (e.fase === "dia") mudar(e, "voto", 45, agora);
    else if (e.fase === "voto") apurar(e, agora);
    else if (e.fase === "cacada") atirar(e, null, agora);
    else anoitecer(e, agora);
  },
  visaoDoJogador(e, id) {
    const c = carta(e, id), eu = { prazo: e.prazo, papel: fichaDe(e.papel[id]) };
    if (e.fase === "fim") return { papel: eu.papel, titulo: e.vencedores.includes(id) ? "Você venceu!" : "Não foi dessa vez", blocos: [{ t: "texto", v: e.texto }, c] };
    if (e.fase === "papel") return { ...eu, titulo: "Leia em segredo", semMesa: true, blocos: [c, { t: "botao", id: "pronto", rotulo: "Já li", off: e.prontos.includes(id) }] };
    if (e.fase === "cacada" && id === e.cacador) return { ...eu, titulo: "Sua vez, caçador!", fundo: "perigo", blocos: [escolhaDeJogador("tiro", vivosDe(e))] };
    if (!e.vivos.includes(id)) return { ...eu, titulo: "Você é um fantasma", fundo: "noite", blocos: [escolhaDeJogador("aposta", vivosDe(e), e.apostas[id]), c] };
    if (e.fase === "amores" || e.fase === "noite" || e.fase === "madrugada") return telaDeNoite(e, id);
    if (e.fase === "cacada") return { ...eu, titulo: "O caçador!", blocos: [{ t: "texto", v: e.anuncio.join(" ") }, c] };
    if (e.fase === "dia") return { ...eu, titulo: "Conversem!", fundo: "dia", blocos: [{ t: "texto", v: e.anuncio.join(" ") }, { t: "botao", id: "falei", rotulo: "Vamos votar", nota: "Se todos tocarem, a votação começa antes.", off: e.prontos.includes(id) }, c] };
    if (e.fase === "voto") return { ...eu, titulo: "Quem é lobo?", blocos: [escolhaDeJogador("voto", vivosDe(e).filter((j) => j.id !== id), e.votos[id]), c] };
    return { ...eu, titulo: e.fase === "manha" ? "Amanheceu" : "Resultado", blocos: [{ t: "texto", v: e.anuncio.join(" ") }, c] };
  },
  visaoDoPalco(e) {
    const gente        = { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, apagado: !e.vivos.includes(j.id), ...(e.pena === j.id ? { nota: "pena" } : {}) })) };
    const anuncio        = { t: "texto", v: e.anuncio.join("\n"), tom: "grande" };
    if (e.fase === "papel") return { titulo: "Quem está na aldeia", prazo: e.prazo, blocos: [listaDoElenco(e.elenco)] };
    if (e.fase === "amores" || e.fase === "noite" || e.fase === "madrugada") return { titulo: "A aldeia dorme...", prazo: e.prazo, fundo: "noite", som: "noite:" + e.rodada, blocos: [{ t: "emoji", v: "🌙" }, gente, resumo(e.elenco)] };
    if (e.fase === "manha") return { titulo: "Amanheceu!", prazo: e.prazo, fundo: "dia", som: "dia:" + e.rodada, blocos: [anuncio, gente] };
    if (e.fase === "dia") return { titulo: "Quem é lobo?", prazo: e.prazo, fundo: "dia", blocos: [...(e.sopro ? [{ t: "texto", v: `👻 Os fantasmas desconfiam de ${nomeDe(e.js, e.sopro)}.` }         ] : []), gente] };
    if (e.fase === "voto") return { titulo: "Votem no celular", prazo: e.prazo, fundo: "perigo", som: "tambor:" + e.rodada, blocos: [quemFalta(vivosDe(e), (i) => i in e.votos)] };
    if (e.fase === "cacada") return { titulo: "O caçador!", prazo: e.prazo, fundo: "perigo", som: "susto:" + e.rodada, blocos: [anuncio, { t: "texto", v: `${nomeDe(e.js, e.cacador )} leva alguém junto...` }] };
    if (e.fase === "veredito") return { titulo: "A aldeia decidiu", prazo: e.prazo, som: "susto:" + e.rodada, blocos: [anuncio, gente] };
    const nota = (id        ) => { const a = FICHA[e.nasceu[id]].nome; return e.nasceu[id] === e.papel[id] ? a : a + ", virou lobo"; };
    return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, nota: nota(j.id), destaque: e.vencedores.includes(j.id) })) }] };
  },
  /** Só os que estão no jogo. A lista não muda quando alguém vira lobo. */
  papeis: (e) => contagem(e.elenco).filter(([, n]) => n).map(([p, n]) => fichaDe(p, n)),
  faltam: (e) => (e.fase === "amores" || e.fase === "noite" || e.fase === "madrugada" ? null : undefined), // de noite, dizer quem falta entregaria papel
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
  segredos(e) {
    if (e.fase === "fim") return [];
    return [
      ...[...new Set(Object.values(e.papel))].map((p) => ({ texto: FICHA[p].carta, podem: e.js.map((j) => j.id).filter((i) => e.papel[i] === p) })),
      ...[...new Set(Object.values(e.notas).flat())].map((t) => ({ texto: t, podem: Object.keys(e.notas).filter((i) => e.notas[i].includes(t)) })),
      ...e.par.map((i) => ({ texto: `Seu amor é ${nomeDe(e.js, e.par.find((x) => x !== i) )}.`, podem: [i] })),
    ];
  },
}, fazer);
