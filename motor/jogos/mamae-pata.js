// 71. Mamãe Pata: junte os patinhos perdidos numa fila e leve todos para o ninho. O que assusta só faz a fila se soltar; ninguém se machuca nem sai do jogo.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/patos/motor.js): a sala manda só o dedo de cada um, e cada aparelho refaz o lago.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=4ee0696329";
import { explicar, lista, seg } from "./util.js?v=4ee0696329";
import { codigoVale, FACIL, PASSO } from "../../especiais/patos/conta.js?v=4ee0696329";
import { CLIMAS, LAGOS } from "../../especiais/patos/lagos.js?v=4ee0696329";
import { andar, criar, daFoto, resumo, tirarFoto } from "../../especiais/patos/motor.js?v=4ee0696329";
import { menteNova, pensar } from "../../especiais/patos/robos.js?v=4ee0696329";

                                                                                                                           // lago e clima -1: sorteado
                                                                                
                                                                                                                                                                                      
                                                                                                          
               
                                                                                                                                                      
                                                                                                                         
                                                                                                                                                   
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
/** Bonecos de cor parecida: o robô escolhe primeiro uma família de cor que ninguém está usando. */
const CORES_IRMAS = [[0, 14], [4, 10, 13], [1], [2, 9], [3, 15], [5, 11, 12], [6, 7], [8]];
const MODOS = [{ nome: "Cada um com o seu ninho", emoji: "🥚", nota: "Ganha quem salvar mais patinhos." }, { nome: "Todos juntos", emoji: "💛", nota: "Um ninho só. Salvem a ninhada inteira." }]         ;
const ATRASO = [2, 9], ADIANTE = 3, FOTO = 150, PARADA = 45; // passos
const MESA = [0, 4, 7], META_SO = 60; // robôs completam até aqui; sem tempo, ganha quem levar META_SO primeiro
/** Todos juntos: quantos patinhos a turma precisa salvar em 3 minutos, por número de patas (medido com ferramentas/medir-patos.ts). No Fácil, três quartos disso. */
const NINHADA = [40, 80, 125, 165, 190, 215, 250, 280, 300, 320];
const PADRAO           = { modo: 0, lago: -1, clima: -1, minutos: 3, facil: false, robos: 1 };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];

const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    const um = (max        , min = 0) => { const v = typeof a.v === "string" && /^-?\d$/.test(a.v) ? Number(a.v) : NaN; if (!(v >= min && v < max)) throw new Recusa("Escolha uma das opções."); return v; };
    if (a.tipo === "modo") p.modo = um(2)         ; else if (a.tipo === "lago") p.lago = um(LAGOS.length, -1); else if (a.tipo === "clima") p.clima = um(CLIMAS.length, -1);
    else if (a.tipo === "minutos") p.minutos = roda([2, 3, 5]         , p.minutos); else if (a.tipo === "robos") p.robos = roda([1, 2, 0]         , p.robos); else if (a.tipo === "facil") p.facil = !p.facil; else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "escolha", id: "modo", colunas: 2, marcada: String(p.modo), opcoes: MODOS.map((m, i) => ({ v: String(i), emoji: m.emoji, rotulo: m.nome, nota: m.nota })) },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? "O lago fica mais calmo e a pata ajuda." : "Cada um pode ligar o Fácil só para si." },
    { t: "botao", id: "minutos", rotulo: `⏱️ ${p.minutos} minutos`, nota: "Vale no jogo com tempo." },
    { t: "botao", id: "robos", rotulo: ["Sem robôs", "🤖 Alguns robôs", "🤖 Muitos robôs"][p.robos], nota: ["Só gente no lago.", "Completam até 4 patas.", "Completam até 7 patas."][p.robos] },
    { t: "escolha", id: "clima", colunas: 2, marcada: String(p.clima), opcoes: [{ v: "-1", emoji: "🎲", rotulo: "Tempo sorteado" }, ...CLIMAS.map((c, i) => ({ v: String(i), emoji: c.emoji, rotulo: c.nome, nota: c.nota }))] },
    { t: "escolha", id: "lago", colunas: 2, marcada: String(p.lago), opcoes: [{ v: "-1", emoji: "🎲", rotulo: "Lago sorteado" }, ...LAGOS.map((l     , i        ) => ({ v: String(i), emoji: l.emoji, rotulo: l.nome, nota: l.regra }))] },
  ] }),
  papeis: () => [],
};

// ---------- o lago vivo: fica fora do estado, e se refaz da foto mais os dedos (o estado continua JSON puro e pequeno) ----------
                                                                      
const vivos = new WeakMap              ();
const daVez = (t          , passo        ) => { let r                            = null; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) (r ??= []).push([t[i + 1], t[i + 2]]); return r; };
export function vivo(e        )       {
  let x = vivos.get(e); if (x && x.w.passo === e.passo) return x;
  const w = daFoto(e.cfg, e.foto); while (w.passo < e.passo) andar(w, daVez(e.feitas, w.passo + 1));
  vivos.set(e, x = { w, mentes: e.gente.map((g) => menteNova(g.jeito)), tarde: [], folga: 0 }); return x;
}
/** Marca o dedo para um passo que ainda não aconteceu. Um passo só leva uma mudança de cada pessoa: toque rápido não se perde. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i] + 1); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { w } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 3 === 0 && (!g.id || e.fora.includes(g.id))) { const c = pensar(w, i, x.mentes[i], () => s.real()); if (c !== (x.mentes[i].era ?? 0)) { x.mentes[i].era = c; marcar(e, i, c, p + ADIANTE); } } // robô, ou alguém que caiu da rede
  const vs = daVez(e.fila, p);
  if (vs) { const resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]); e.fila = resta; }
  andar(w, vs); e.passo = p; e.total = w.tot; w.m.forEach((m     , i        ) => { e.pontos[i] = m.ni; });
  if (p % FOTO === 0) { e.foto = tirarFoto(w); e.feitas = []; }
  if (p % 240 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde nos últimos segundos: responde mais depressa
}
const patinhos = (n        ) => `${n} ${n === 1 ? "patinho" : "patinhos"}`;
/** O lago para e a turma vê a festa dos ninhos por uns segundos. */
function acabar(e        , agora        ) {
  const { w } = vivo(e), ordem = e.gente.map((_, i) => i).sort((a, b) => w.m[b].ni - w.m[a].ni || w.m[b].mf - w.m[a].mf || a - b), destaques           = [];
  const topo = (k        , min        , f                                  ) => { const m = Math.max(...w.m.map((o     ) => o[k])); if (m >= min) destaques.push(f(lista(e.gente.filter((_, i) => w.m[i][k] === m).slice(0, 3).map((g) => g.nome)), m)); };
  topo("mf", 3, (q, m) => `🐥 Maior fila: ${q}, ${patinhos(m)}`); topo("dou", 1, (q, m) => `🌟 Patinho dourado: ${q}${m > 1 ? `, ${m}` : ""}`); topo("pe", 5, (q, m) => `💨 Mais sustos: ${q}, ${patinhos(m)} para buscar de novo`);
  let vencedores           = [], texto        , ganhou = true;
  if (e.cfg.modo === 1) { ganhou = w.tot >= e.cfg.meta; texto = ganhou ? `Ninhada salva! ${patinhos(w.tot)} no ninho.` : `${patinhos(w.tot)} no ninho! Para a ninhada inteira faltaram ${e.cfg.meta - w.tot}.`; if (ganhou) vencedores = e.js.map((j) => j.id); }
  else { // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
    const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, m = w.m[contra[0]].ni, frente = contra.filter((i) => w.m[i].ni === m); vencedores = m ? frente.flatMap((i) => e.gente[i].id ?? []) : [];
    texto = !m ? "O lago parou antes do primeiro patinho chegar." : e.gente.length === 1 ? `${e.gente[0].nome} levou ${patinhos(m)} para o ninho!` : `${lista(frente.map((i) => e.gente[i].nome))} ${frente.length > 1 ? "empataram" : "venceu"} com ${patinhos(m)} no ninho!`; if (m && !vencedores.length) texto += ` Você salvou ${w.m[pessoas[0]].ni}.`;
  }
  e.foto = tirarFoto(w); e.feitas = []; e.fila = []; e.sai = []; e.fim = { ordem, destaques, texto, vencedores, ganhou }; e.fase = "festa"; e.prazo = agora + seg(7);
}
function fechar(e        ) { e.fase = "fim"; e.foto = ""; }

const dados = (e        , eu        ) => ({
  cheia: true, fase: e.fase, eu, serie: e.cfg.semente, cfg: e.cfg, t0: e.t0, gente: e.gente.map((g) => ({ id: g.id, nome: g.nome, boneco: g.boneco })), chefe: eu >= 0 && e.gente[eu].id === e.chefe, fim: e.fase === "festa" ? { texto: e.fim .texto, ordem: e.fim .ordem, ganhou: e.fim .ganhou } : null,
});
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "patos", dados: dados(e, eu) });
const tabela = (e        ) => ({ t: "lista"         , itens: e.fim .ordem.map((i) => ({ texto: e.gente[i].nome + (e.gente[i].id ? "" : " 🤖"), extra: String(e.pontos[i]), ...(e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });
function fazer(e        , id               )                {
  if (e.fase === "fim" || e.fase === "festa") return { agora: "Veja a festa dos ninhos.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (!id) return { agora: "Vejam o lago inteiro por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  return { agora: "Junte os patinhos e leve para o ninho.", porque: e.cfg.modo ? "O ninho é da turma toda." : "Quem salvar mais patinhos ganha." };
}

const base                 = {
  numero: 71,
  preparo,
  lembrar: (e) => [...e.velhos.filter((l) => l !== e.cfg.lago), e.cfg.lago].map((l) => "lago " + l),
  iniciar(js, op, s, agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, jeito: 0.5 }));
    const faltam = Math.max(0, MESA[c.robos] - js.length), nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), familia = (b        ) => CORES_IRMAS.findIndex((f) => f.includes(b % 16)), usadas = new Set(js.map((j) => familia(j.boneco))), bonecos           = [], livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (const b of livres) if (!usadas.has(familia(b))) { usadas.add(familia(b)); bonecos.push(b); } bonecos.push(...livres.filter((b) => !bonecos.includes(b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: bonecos[i], jeito: Math.round((c.facil ? s.real() * 0.2 : 0.1 + s.real() * 0.45) * 100) / 100 });
    const velhos = (op.jaUsadas ?? []).map((t) => Number(t.replace("lago ", ""))).filter((l) => Number.isInteger(l) && l >= 0 && l < LAGOS.length), n = gente.length, todos = LAGOS.map((_     , i        ) => i)            , novos = todos.filter((l) => !velhos.includes(l)), dura = Math.round((c.minutos * 60_000) / PASSO);
    // Com todos os lagos já vistos, a noite recomeça: só não repete o último.
    const lago = c.lago >= 0 ? c.lago : s.um(novos.length ? novos : todos.filter((l) => l !== velhos.at(-1)));
    const cfg      = { lago, clima: c.clima < 0 ? s.int(0, 2) : c.clima, semente: s.int(0, 2 ** 31 - 1), n, modo: c.modo, gente: gente.map((g) => !!g.id), facil: gente.map((g) => !!g.id && c.facil), manso: c.facil, meta: c.modo === 1 ? Math.round((NINHADA[n - 1] * (c.minutos / 3) * (c.facil ? 0.75 : 1)) / 5) * 5 : op.semTempo ? META_SO : 0, dura: op.semTempo ? 0 : dura, lugar: s.embaralhar(gente.map((_, i) => i)) };
    return { js, gente, cfg, velhos: novos.length ? velhos : [], fase: "contagem", prazo: agora + seg(4), t0: agora + seg(4), passo: 0, foto: tirarFoto(criar(cfg)), feitas: [], fila: [], sai: [], vez: gente.map(() => 0), seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], fora: [], chefe: js[0].id, pontos: gente.map(() => 0), total: 0, fim: null };
  },
  agir(e, id, a, _s, agora) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim" || e.fase === "festa") { if (a.tipo === "n" || a.tipo === "facil") return; throw new Recusa("O jogo já acabou."); } // o dedo soltou quando o tempo já tinha acabado: não é erro de ninguém
    if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return acabar(e, agora); }
    let meus = 0; for (let k = 1; k < e.fila.length; k += 3) if (e.fila[k] === i) meus++;
    if (a.tipo === "facil") { if (typeof a.v !== "boolean") throw new Recusa("Escolha sim ou não."); if (meus <= 10) marcar(e, i, FACIL + (a.v ? 1 : 0), e.passo + 1); return; }
    const v = a.v            ; if (a.tipo !== "n" || !Array.isArray(v) || v.length !== 2 || !Number.isInteger(v[0]) || !codigoVale(v[1])) throw new Recusa("Agora não dá.");
    if (meus > 10) return; // ninguém vira tantas vezes assim
    // O dedo vale no passo em que mexeu. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = vivo(e), tarde = e.fase === "corrida" && v[0] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde; if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[1], Math.min(v[0], e.passo + ATRASO[1] + 12));
  },
  tempo(e, agora, s) {
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "corrida"; e.t0 = e.prazo; }
    if (e.fase === "festa" && agora >= e.prazo) return fechar(e);
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu (recarregou, tela apagada): continua de onde parou, sem correr atrás
    const x = vivo(e); while (e.passo < ate) { umPasso(e, x, s); if (x.w.fim) return acabar(e, agora); }
  },
  ritmo: (e) => (e.fase === "corrida" ? PASSO : 0),
  vivo(e, tudo) {
    if (tudo) return e.foto ? { s: e.seq, p: e.passo, f: e.foto, e: [...e.feitas, ...e.fila] } : null;
    if (e.fase !== "corrida" || e.passo - e.mandado < (e.sai.length ? 2 : 4)) return null;
    const v                          = { s: ++e.seq, p: e.passo };
    if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo)); // o passo vai como distância: número curto
    if (e.passo - e.conferido >= 90) { e.conferido = e.passo; v.h = resumo(vivo(e).w); v.t = e.t0; }
    e.sai = []; e.mandado = e.passo; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id); if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    return { titulo: e.cfg.modo || i < 0 || e.gente.length < 2 ? undefined : `Você ficou em ${e.gente.filter((_, q) => e.pontos[q] > e.pontos[i]).length + 1}º lugar`, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)], ...(e.fase === "festa" ? { som: "fim" } : {}) };
    return { fundo: "festa", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.fim .vencedores, texto: e.fim .texto } : null),
  placar: (e)          => e.gente.map((g, i) => ({ nome: g.nome, pontos: e.pontos[i], ...(g.id ? { jogador: g.id } : {}) })),
  relogioCorre: (e) => e.fase !== "fim",
  espera: (e) => (e.fase === "corrida" ? 1 : e.prazo),
  faltam: (e) => (e.fase === "corrida" ? null : []),
  continuar(e, agora) { if (e.fase !== "corrida") return false; acabar(e, agora); return true; }, // o "Continuar" no meio fecha a partida com o que já está nos ninhos
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0 || e.fase !== "corrida") return null;
    const x = vivo(e); return { tipo: "n", v: [e.passo + 1, pensar(x.w, i, x.mentes[i], () => s.real())] };
  },
};
export const jogo = explicar(base, fazer);
