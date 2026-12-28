// A mesa de poker: posições, apostas, potes e quem ganha. Só regra, sem relógio nem tela. Fichas de brinquedo, que valem só nesta partida.
// Regras de torneio (TDA): o maior blind sempre anda uma cadeira; tudo dentro que não chega ao aumento mínimo não reabre a aposta para quem já jogou;
// a ficha que sobra vai para o primeiro ganhador à esquerda do botão; quem apostou por último mostra primeiro.
import { Recusa,              } from "../contrato.js?v=76cacd76d3";
import { dividir, forca, potes } from "../../../especiais/poker/cartas.js?v=76cacd76d3";

                                                               
/** st: vivo = na mão; tudo = pôs tudo; saiu = desistiu; fora = não recebeu cartas nesta mão. agiu: a aposta da rodada quando a pessoa jogou pela última vez (-1 = ainda não jogou). */
                     
                                                                                 
                                                                                                                                                                                                                                                            
                                                                                                                                                
  
                                                                                
                    
                                                                                       
                                                                                                                        
                                                                                                                                                    
                                                                                        
  
export const VARIANTES                                                                     = { // ruas: quantas cartas abrem antes de cada rodada de aposta
  texas: { nome: "Texas Hold'em", cartas: 2, ruas: [0, 3, 1, 1] }, omaha: { nome: "Omaha", cartas: 4, ruas: [0, 3, 1, 1] },
  troca: { nome: "5 cartas com troca", cartas: 5, ruas: [0, 0] }, familia: { nome: "Família", cartas: 2, ruas: [0, 3] },
};
/** Família: cada um põe 1 para entrar, a aposta é sempre de 2 e sobe uma vez só. Ninguém gasta mais que isto numa mão. */
export const FAM = { entra: 1, passo: 2, teto: 4, custo: 9, piso: 10 };

const n = (m      ) => m.lugares.length;
/** A próxima cadeira, no sentido do jogo, que serve; -1 se nenhuma. */
export function proximo(m      , de        , serve                                  )         {
  for (let k = 1; k <= n(m); k++) { const i = (((de + k) % n(m)) + n(m)) % n(m); if (serve(m.lugares[i], i)) return i; }
  return -1;
}
/** Recebe cartas na próxima mão. */
export const joga = (l       ) => l.fichas > 0 && !l.pausa;
export const naMao = (l       ) => l.st === "vivo" || l.st === "tudo";
export const vivos = (m      ) => m.lugares.flatMap((l, i) => (naMao(l) ? [i] : []));
export const noPote = (m      ) => m.lugares.reduce((t, l) => t + l.pos, 0);
/** Todas as fichas que existem, menos as que o banco pôs depois do começo: tem de dar sempre o mesmo número. */
export const totalDeFichas = (m      ) => m.lugares.reduce((t, l) => t + l.fichas + l.pos - l.comprou, 0);

// ---------- o baralho ----------
// O sorteio da sala tem só 32 bits: quem visse as próprias cartas poderia testar todas as sementes e descobrir o resto. Aqui são 128, misturados com o instante de cada jogada.
function girar(q          )         { // sfc32
  const t = (((q[0] + q[1]) | 0) + q[3]) | 0;
  q[3] = (q[3] + 1) | 0; q[0] = q[1] ^ (q[1] >>> 9); q[1] = (q[2] + (q[2] << 3)) | 0; q[2] = (((q[2] << 21) | (q[2] >>> 11)) + t) | 0;
  return t >>> 0;
}
export function misturar(m      , x        ) { m.sorte[0] ^= x | 0; m.sorte[1] = (m.sorte[1] + Math.floor(x / 4294967296)) | 0; for (let i = 0; i < 12; i++) girar(m.sorte); }
function embaralhar(m      , cs          )           {
  const r = [...cs];
  for (let i = r.length - 1; i > 0; i--) { const lim = 4294967296 - (4294967296 % (i + 1)); let x        ; do x = girar(m.sorte); while (x >= lim); const j = x % (i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

export function criarMesa(variante          , gente                                                              , fichas        , ficha        , s         )       {
  return {
    variante, ficha, pequeno: 0, grande: 0, mao: 0, botao: -1, lugarSb: -1, sb: -1, bb: -1, rua: 0, mesa: [], baralho: [], sorte: [0, 0, 0, 0].map(() => Math.floor(s.real() * 4294967296) | 0),
    aposta: 0, minimo: 0, vez: -1, agressor: -1, subidas: [], corre: false, trocaFeita: false, potes: [], ordem: [], disputa: false,
    lugares: gente.map((g) => ({ ...g, fichas, comprou: 0, na: 0, pos: 0, agiu: -1, st: "fora", cartas: [], mostrou: false, trocou: -1, pausa: false, diz: "", caiuEm: 0, maos: 0, entrou: 0, subiu: 0, encarou: 0, largou: 0 })),
  };
}

function posicoes(m      , s         ) {
  const tem = joga, ativos = m.lugares.flatMap((l, i) => (tem(l) ? [i] : [])), prox = (i        ) => proximo(m, i, tem);
  if (ativos.length < 2) throw new Error("mesa vazia");
  if (m.variante === "familia") { m.botao = m.botao < 0 ? s.um(ativos) : prox(m.botao); m.sb = m.bb = m.lugarSb = -1; return; }
  if (m.bb < 0) { // primeira mão: o botão é sorteado
    m.botao = s.um(ativos);
    if (ativos.length === 2) { m.lugarSb = m.sb = m.botao; m.bb = prox(m.botao); } else { m.lugarSb = m.sb = prox(m.botao); m.bb = prox(m.sb); }
    return;
  }
  const antesBb = m.bb, antesSb = m.lugarSb;
  m.bb = prox(antesBb); // ninguém paga o blind maior duas vezes seguidas, nem escapa dele
  if (ativos.length === 2) { m.lugarSb = m.sb = m.botao = ativos.find((i) => i !== m.bb) ; return; } // com dois, o botão paga o menor
  const longe = (de        , ate        ) => (ate - de + n(m)) % n(m);
  m.lugarSb = antesBb; m.sb = tem(m.lugares[antesBb]) ? antesBb : -1; // quem pagaria o menor saiu: nesta mão ninguém paga
  m.botao = antesSb;
  if (longe(m.botao, m.lugarSb) >= longe(m.bb, m.lugarSb) || m.botao === m.lugarSb) { let i = m.lugarSb; do i = (i - 1 + n(m)) % n(m); while (!tem(m.lugares[i])); m.botao = i; }
}

function por(m      , l       , v        ) {
  const x = Math.min(v, l.fichas); l.fichas -= x; l.na += x; l.pos += x;
  if (!l.fichas && m.variante !== "familia") l.st = "tudo";
}

/** Dá as cartas e cobra os blinds. `marcado`: um baralho já em ordem, só para teste. */
export function novaMao(m      , s         , agora        , marcado           ) {
  m.mao++; posicoes(m, s); misturar(m, agora);
  Object.assign(m, { rua: 0, mesa: [], aposta: 0, agressor: -1, subidas: m.lugares.map(() => 0), corre: false, trocaFeita: false, potes: [], ordem: [], disputa: false });
  m.baralho = marcado ? [...marcado].reverse() : embaralhar(m, Array.from({ length: 52 }, (_, i) => i)); // tira do fim
  for (const l of m.lugares) { Object.assign(l, { na: 0, pos: 0, agiu: -1, cartas: [], mostrou: false, trocou: -1, diz: "", st: joga(l) ? "vivo" : "fora" }); if (l.st === "vivo") l.maos++; }
  const { cartas } = VARIANTES[m.variante];
  for (let k = 0; k < cartas; k++) for (let i = proximo(m, m.botao, naMao), q = 0; q < vivos(m).length; q++, i = proximo(m, i, naMao)) m.lugares[i].cartas.push(m.baralho.pop() );
  if (m.variante === "familia") { for (const l of m.lugares) if (l.st === "vivo") { por(m, l, FAM.entra); l.na = 0; } m.minimo = FAM.passo; m.vez = m.botao; return avancar(m); }
  if (m.sb >= 0) { por(m, m.lugares[m.sb], m.pequeno); m.lugares[m.sb].diz = "Blind menor"; }
  por(m, m.lugares[m.bb], m.grande); m.lugares[m.bb].diz = "Blind maior";
  m.aposta = m.minimo = m.grande; m.vez = m.bb;
  return avancar(m);
}

                                                                                                // pagar: quanto falta pôr (0 = é de graça). min e max: o total da rodada depois de aumentar; 0 = não pode aumentar. tudo: max é tudo o que a pessoa tem
export function podeFazer(m      , i        )       {
  const l = m.lugares[i], falta = Math.max(0, m.aposta - l.na), pagar = Math.min(falta, l.fichas), nada = { passar: falta === 0, pagar, min: 0, max: 0, tudo: false };
  if (m.variante === "familia") return m.aposta >= FAM.teto ? nada : { ...nada, min: m.aposta + FAM.passo, max: m.aposta + FAM.passo };
  const cheio = l.na + l.fichas, reabre = l.agiu < 0 || m.aposta - l.agiu >= m.minimo, alguem = m.lugares.some((o, k) => k !== i && o.st === "vivo");
  if (!reabre || !alguem || cheio <= m.aposta) return nada;
  let max = cheio, min = m.aposta ? m.aposta + m.minimo : m.grande;
  if (m.variante === "omaha") max = Math.min(max, Math.max(min, m.aposta + noPote(m) + falta)); // no Omaha a aposta vai até o tamanho do pote
  if (max < min) min = max; // só dá para pôr tudo
  return { ...nada, min, max, tudo: max === cheio };
}

                                                                                     
/** Valida antes de mudar. Devolve o que vem depois: ver `avancar`. */
export function jogar(m      , i        , j        )         {
  const l = m.lugares[i], p = podeFazer(m, i);
  if (i !== m.vez || l.st !== "vivo") throw new Recusa("Não é a sua vez.");
  if (j.a === "passar") { if (!p.passar) throw new Recusa("Há uma aposta: pague, aumente ou desista."); l.diz = "Passou"; }
  else if (j.a === "desistir") { if (p.passar) throw new Recusa("Passar é de graça: não precisa desistir."); l.largou++; l.st = "saiu"; l.diz = "Desistiu"; }
  else if (j.a === "pagar") { if (!p.pagar) throw new Recusa("Não há o que pagar."); por(m, l, p.pagar); l.diz = l.st === "tudo" ? "Tudo dentro!" : "Pagou"; }
  else if (j.a === "aumentar") {
    const v = j.v          ;
    if (!p.max) throw new Recusa("Agora não dá para aumentar.");
    if (!Number.isInteger(v) || v < p.min || v > p.max || (v % m.ficha && v !== p.max)) throw new Recusa("Esse valor não vale.");
    const antes = m.aposta; l.subiu++; m.subidas[i]++;
    por(m, l, v - l.na); m.aposta = v; if (v - antes >= m.minimo) m.minimo = v - antes; // o tudo dentro curto não muda o aumento mínimo
    m.agressor = i; l.diz = l.st === "tudo" ? "Tudo dentro!" : antes ? "Aumentou" : "Apostou";
  } else throw new Recusa("Não entendi a jogada.");
  if (!p.passar) l.encarou++;
  if (!m.rua && l.agiu < 0 && (j.a === "pagar" || j.a === "aumentar")) l.entrou++;
  l.agiu = m.aposta;
  return avancar(m);
}

/** vez: outra pessoa joga; rua: a rodada de apostas acabou e há mais pela frente; mostrar: acabou, comparam-se as mãos; levou: sobrou uma pessoa. */
                                                         
function avancar(m      )         {
  const na = vivos(m);
  if (na.length === 1) { m.vez = -1; devolver(m); return "levou"; }
  const podem = na.filter((i) => m.lugares[i].st === "vivo");
  const sozinho = podem.length === 1 && m.lugares[podem[0]].na >= Math.max(...na.filter((i) => i !== podem[0]).map((i) => m.lugares[i].na)); // ninguém tem como responder
  const i = sozinho ? -1 : proximo(m, m.vez, (l) => l.st === "vivo" && (l.agiu < 0 || l.na < m.aposta));
  m.vez = i;
  if (i >= 0) return "vez";
  devolver(m);
  return m.rua === VARIANTES[m.variante].ruas.length - 1 ? "mostrar" : "rua";
}
/** A parte da maior aposta que ninguém cobriu volta para o dono. */
function devolver(m      ) {
  const alto = m.lugares.reduce((a, l, i, t) => (l.pos > t[a].pos ? i : a), 0), l = m.lugares[alto], outro = Math.max(0, ...m.lugares.filter((_, i) => i !== alto).map((x) => x.pos)), v = l.pos - outro;
  if (v > 0) { l.pos -= v; l.na = Math.max(0, l.na - v); l.fichas += v; if (l.st === "tudo") l.st = "vivo"; }
}
/** Não há mais aposta possível: daqui em diante é só abrir as cartas, com as mãos à vista. */
export const semAposta = (m      ) => m.lugares.filter((l) => l.st === "vivo").length <= 1 && m.variante !== "familia";
/** No jogo de troca, a hora de trocar é entre as duas rodadas, também para quem pôs tudo. */
export const horaDaTroca = (m      ) => m.variante === "troca" && !m.trocaFeita && m.rua === 0 && m.vez < 0;

/** Abre as cartas da rodada seguinte. */
export function novaRua(m      )         {
  m.rua++; m.aposta = 0; m.agressor = -1; m.minimo = m.variante === "familia" ? FAM.passo : m.grande;
  for (const l of m.lugares) { l.na = 0; l.agiu = -1; if (l.st === "vivo") l.diz = ""; }
  for (let k = VARIANTES[m.variante].ruas[m.rua]; k > 0; k--) m.mesa.push(m.baralho.pop() );
  m.vez = m.botao;
  if (semAposta(m)) { m.corre = true; for (const i of vivos(m)) m.lugares[i].mostrou = true; }
  return avancar(m);
}
/** A rodada acabou com gente em tudo dentro e ninguém mais aposta: as mãos já se abrem. */
export function abrirMaos(m      ) { if (semAposta(m) && !horaDaTroca(m)) { m.corre = true; for (const i of vivos(m)) m.lugares[i].mostrou = true; } }

/** Quantas cartas cada um pode trocar: até 3, ou 2 com dez pessoas na mão. */
export const maxTroca = (m      ) => Math.min(3, 52 - 5 * vivos(m).length);
/** Todos já escolheram: troca na ordem da mesa. Se o baralho acaba, as cartas largadas por outros voltam embaralhadas, nunca as da própria pessoa. */
export function trocar(m      , escolhas                          ) {
  const largadas           = m.lugares.flatMap((l) => (l.st === "saiu" ? l.cartas : []));
  const ordem           = []; for (let i = proximo(m, m.botao, naMao); !ordem.includes(i); i = proximo(m, i, naMao)) ordem.push(i);
  for (const i of ordem) {
    const l = m.lugares[i], quais = escolhas[i] ?? [], sai = quais.map((k) => l.cartas[k]);
    for (const k of quais) { if (!m.baralho.length) m.baralho = embaralhar(m, largadas.splice(0)); l.cartas[k] = m.baralho.pop() ; }
    largadas.push(...sai); l.trocou = quais.length;
  }
  m.trocaFeita = true;
}

/** Fim da mão: reparte os potes e decide quem mostra as cartas. Quem perdeu esconde, a não ser que as mãos já estivessem abertas. */
export function pagarPotes(m      ) {
  const na = vivos(m), ps = potes(m.lugares.map((l) => ({ pos: l.pos, vivo: naMao(l) })))                                 ;
  const fila           = []; for (let i = proximo(m, m.botao, naMao), k = 0; k < na.length; k++, i = proximo(m, i, naMao)) fila.push(i);
  m.disputa = na.length > 1;
  const val = new Map(na.map((i) => [i, m.disputa ? (forca(m.lugares[i].cartas, m.mesa, m.variante)          ) : 1]));
  m.potes = ps.map(({ v, de }) => {
    const alto = Math.max(...de.map((i) => val.get(i) )), ganha = fila.filter((i) => de.includes(i) && val.get(i) === alto), leva = dividir(v, ganha.length, m.ficha)            ;
    return { v, de, ganha, leva };
  });
  if (!m.potes.length) m.potes = [{ v: 0, de: na, ganha: na, leva: [0] }]; // só o blind maior estava na mesa e todos desistiram: ele volta e não há pote
  for (const p of m.potes) p.ganha.forEach((i, k) => { m.lugares[i].fichas += p.leva[k]; });
  if (m.disputa) {
    const comeca = m.agressor >= 0 && naMao(m.lugares[m.agressor]) ? fila.indexOf(m.agressor) : 0; m.ordem = [...fila.slice(comeca), ...fila.slice(0, comeca)];
    for (const i of m.ordem) { // mostra quem empata ou passa na frente em algum pote que disputa; os outros largam sem mostrar
      const l = m.lugares[i]; if (l.mostrou) continue;
      l.mostrou = m.potes.some((p) => p.de.includes(i) && m.ordem.slice(0, m.ordem.indexOf(i)).every((k) => !m.lugares[k].mostrou || !p.de.includes(k) || val.get(k)  <= val.get(i) ));
    }
  }
  for (const l of m.lugares) { l.pos = 0; l.na = 0; }
  m.vez = -1;
}
/** Quanto cada cadeira ganhou nesta mão. */
export const ganhosDe = (m      ) => { const r = m.lugares.map(() => 0); for (const p of m.potes) p.ganha.forEach((i, k) => { r[i] += p.leva[k]; }); return r; };
