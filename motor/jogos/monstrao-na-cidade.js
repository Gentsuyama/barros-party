// 73. Monstrão na Cidade: derrube prédios, cresça, sopre e trombe com os outros monstrões. Ou todos juntos contra um robozão.
// A partida é uma conta que dá sempre o mesmo resultado (web/especiais/monstro/motor.js): a sala manda só os botões de cada um, e cada aparelho refaz a cidade.
import { PALCO, Recusa,                                                                              } from "./contrato.js?v=2917761bb5";
import { explicar, lista, seg } from "./util.js?v=2917761bb5";
import { CIDADES } from "../../especiais/monstro/cidades.js?v=2917761bb5";
import { MONSTROS } from "../../especiais/monstro/monstros.js?v=2917761bb5";
import { andar, criar, daFoto, DIRS, JOGA, PASSO, quadrasPara, resumo, SEG, sobrou, SOPRO, tirarFoto } from "../../especiais/monstro/motor.js?v=2917761bb5";
import { menteNova, pensar } from "../../especiais/monstro/robos.js?v=2917761bb5";

                                                                                                                                           // cidade -1: sorteada
                                                                                
                                                                                                                                                                                 
                                                                                                          
               
                                                                                                                                                  
                                                                            
                                                                                                                                                                      
                                                                                                                                    
  
const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica"];
const MESA = { todos: 7, juntos: 4 }, ATRASO = [1, 6], ADIANTE = 2, FOTO = 100, PARADA = 30, RESPIRO = 30; // passos
const PADRAO           = { modo: "todos", cidade: -1, minutos: 3, facil: false, robos: true, renasce: true };
const roda =     (o              , v   ) => o[(o.indexOf(v) + 1) % o.length];

const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "modo") p.modo = roda(["todos", "juntos"]         , p.modo); else if (a.tipo === "minutos") p.minutos = roda([2, 3, 4]         , p.minutos);
    else if (a.tipo === "cidade") p.cidade = p.cidade + 1 >= CIDADES.length ? -1 : p.cidade + 1; else if (a.tipo === "facil" || a.tipo === "robos" || a.tipo === "renasce") p[a.tipo] = !p[a.tipo]; else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "modo", rotulo: p.modo === "juntos" ? "🤝 Todos contra o robozão" : "👤 Cada um por si", nota: p.modo === "juntos" ? "A turma cresce e derruba o robô gigante." : "Vence quem juntar mais blocos." },
    { t: "botao", id: "cidade", rotulo: p.cidade < 0 ? "🎲 Cidade sorteada" : `${CIDADES[p.cidade].emoji} ${CIDADES[p.cidade].nome}`, nota: p.cidade < 0 ? "Sem repetir na noite. Toque para escolher." : "Toque para ver a próxima." },
    { t: "botao", id: "minutos", rotulo: `⏱️ ${p.minutos} minutos`, nota: "Vale no jogo com tempo." },
    { t: "botao", id: "facil", rotulo: p.facil ? "🐢 Fácil para todos" : "🏃 Normal", nota: p.facil ? "Sopro sozinho, menos tombo." : "Cada um pode ligar o Fácil para si." },
    ...(p.modo === "juntos" ? [] : [{ t: "botao"         , id: "renasce", rotulo: p.renasce !== false ? "🔁 Renascer: sim" : "💥 Renascer: não", nota: p.renasce !== false ? "Quem desmonta volta logo, um pouco menor." : "Mata-mata: quem desmonta sai. Vence quem ficar de pé." }]), // contra o robozão, todos voltam sempre
    { t: "botao", id: "robos", rotulo: p.robos ? "🤖 Com robôs" : "Sem robôs", nota: p.robos ? `Completam a turma até ${MESA[p.modo]}.` : "Só gente de verdade." },
  ] }),
  papeis: () => [],
};

// ---------- a cidade viva: fica fora do estado, e se refaz da foto mais os botões (o estado continua JSON puro e pequeno) ----------
                                                                                     
const vivas = new WeakMap              ();
const daVez = (t          , passo        ) => { let r                            = null; for (let i = 0; i < t.length; i += 3) if (t[i] === passo) (r ??= []).push([t[i + 1], t[i + 2]]); return r; };
export function viva(e        )       {
  let x = vivas.get(e); if (x && x.serie === e.serie && x.w.passo === e.passo) return x;
  const w = daFoto(e.cfg, e.foto); while (w.passo < e.passo) andar(w, daVez(e.feitas, w.passo + 1));
  vivas.set(e, x = { w, serie: e.serie, mentes: e.gente.map((g) => menteNova(g.jeito)), tarde: [], folga: 0 }); return x;
}
/** Marca os botões para um passo que ainda não aconteceu. Um passo só leva uma mudança de cada pessoa: um toque rápido não se perde. */
function marcar(e        , i        , c        , passo        ) { const p = Math.max(passo, e.passo + 1, e.vez[i] + 1); e.vez[i] = p; e.fila.push(p, i, c); e.sai.push(p, i, c); }

function largar(e        , s         , agora        ) {
  const n = e.gente.length;
  e.cfg = { cidade: e.cidade, semente: e.serie, lado: quadrasPara(n), mons: [...e.mons], facil: e.gente.map((g) => !!g.id && (e.c.facil || e.quer.includes(g.id))), juntos: e.c.modo === "juntos", dura: e.semTempo ? 0 : e.c.minutos * 60 * SEG, forca: Math.round((e.semTempo ? 1 : e.c.minutos / 3) * (e.c.facil ? 0.6 : 1) * 100) / 100, lugar: s.embaralhar(e.gente.map((_, i) => i)), renasce: e.c.modo === "juntos" || e.c.renasce !== false };
  Object.assign(e, { foto: tirarFoto(criar(e.cfg)), feitas: [], fila: [], sai: [], vez: e.gente.map(() => 0), passo: 0, seq: 0, mandado: 0, conferido: 0, fase: "contagem", prazo: agora + seg(4), t0: agora + seg(4) });
}
const todosProntos = (e        ) => e.prontos.length > 0 && e.js.every((j) => e.prontos.includes(j.id) || e.fora.includes(j.id));
function apitar(e        , agora        ) { e.pontos = viva(e).w.j.map((q     ) => q.pontos); e.fase = "apito"; e.prazo = agora + seg(3); }
const mata = (e        ) => e.cfg?.renasce === false;
/** No mata-mata, quem está de pé fica na frente de quem saiu; entre os que saíram, vale quem durou mais. */
const valor = (e        , w     , i        )         => (!mata(e) || w.j[i].vivo ? 1e7 + e.pontos[i] : w.j[i].saiu);
/** Sobrou um, ou já não há gente de verdade jogando. Espera um instante para todos verem o último desmonte. */
function decidido(e        , w     )          { if (!mata(e)) return false; const ultimo = Math.max(...w.j.map((j     ) => j.saiu)); return !!ultimo && e.passo - ultimo >= RESPIRO && (sobrou(w) || !e.gente.some((g, i) => g.id && w.j[i].vivo)); }
function acabar(e        ) {
  const w = viva(e).w, j = w.j         , destaques           = [], nota = (i        ) => e.pontos[i]; e.pontos = j.map((q) => q.pontos);
  const ordem = e.gente.map((_, i) => i).sort((a, b) => valor(e, w, b) - valor(e, w, a) || j[b].massa - j[a].massa || a - b), acabou = sobrou(w);
  const topo = (f                    , min        , diz                                  ) => { const m = Math.max(...j.map(f)); if (m >= min) destaques.push(diz(lista(e.gente.filter((_, i) => f(j[i]) === m).slice(0, 3).map((g) => g.nome)), m)); };
  topo((q) => q.nv, 2, (q, m) => `📏 Maior monstrão: ${q}, tamanho ${m}`); topo((q) => q.derr, 1, (q, m) => `🏢 Mais prédios no chão: ${q}, ${m}`); topo((q) => q.ko, 1, (q, m) => `💥 Mais monstrões desmontados: ${q}, ${m}`);
  let vencedores          , texto        ;
  if (e.c.modo === "juntos") { const ok = w.b.hp <= 0; vencedores = ok ? e.js.map((q) => q.id) : []; texto = ok ? "O robozão desmontou! A turma salvou a cidade!" : `O robozão ficou com ${Math.max(1, Math.round((w.b.hp * 100) / w.b.max))}% da lataria. Na próxima ele cai!`; }
  else { // Robô é só companhia: com duas pessoas ou mais, vence a melhor delas. Sozinho, é preciso passar os robôs.
    const pessoas = ordem.filter((i) => e.gente[i].id), contra = pessoas.length > 1 ? pessoas : ordem, m = nota(contra[0]), alto = valor(e, w, contra[0]), fora = alto < 1e7, quais = m || fora || acabou ? contra.filter((i) => valor(e, w, i) === alto) : []; vencedores = quais.flatMap((i) => e.gente[i].id ?? []);
    texto = acabou && !fora ? `${e.gente[quais[0]].nome} ficou de pé até o fim e venceu!` : fora ? `${lista(quais.map((i) => e.gente[i].nome))} ${quais.length > 1 ? "duraram mais e empataram na frente" : "durou mais e venceu"}!` : quais.length ? `${lista(quais.map((i) => e.gente[i].nome))} ${quais.length > 1 ? "juntaram" : "juntou"} ${m} blocos e ${quais.length > 1 ? "empataram na frente" : "venceu"}!` : "Ninguém derrubou nada desta vez."; if (mata(e) && quais.length && !vencedores.length) texto += ` Você ficou em ${ordem.indexOf(pessoas[0]) + 1}º lugar.`; else if (quais.length && !vencedores.length) texto += ` Você juntou ${nota(pessoas[0])}.`; else if (!mata(e) && quais.length && nota(ordem[0]) > m) texto += " Robô não conta.";
  }
  e.fim = { ordem, destaques, texto, vencedores, ...(mata(e) ? { saiu: j.map((q) => q.saiu) } : {}) }; e.fase = "fim"; e.foto = ""; e.feitas = []; e.fila = []; e.sai = [];
}

function umPasso(e        , x      , s         ) {
  const p = e.passo + 1, { w } = x;
  for (const [i, g] of e.gente.entries()) if ((p + i) % 4 === 0 && (!g.id || e.fora.includes(g.id))) { const c = pensar(w, i, x.mentes[i], () => s.real()); if (c !== (x.mentes[i].era ?? 0)) { x.mentes[i].era = c; marcar(e, i, c, p + ADIANTE); } } // robô, ou alguém que caiu da rede
  const vs = daVez(e.fila, p);
  if (vs) { const resta           = []; for (let i = 0; i < e.fila.length; i += 3) (e.fila[i] <= p ? e.feitas : resta).push(e.fila[i], e.fila[i + 1], e.fila[i + 2]); e.fila = resta; }
  andar(w, vs); e.passo = p;
  if (p % 20 === 0) e.pontos = w.j.map((q     ) => q.pontos);
  if (p % FOTO === 0) { e.foto = tirarFoto(w); e.feitas = []; }
  if (p % 160 === 0) { if (x.folga === 0 && e.atraso > ATRASO[0]) e.atraso--; x.folga = 0; } // ninguém chegou tarde nos últimos segundos: responde mais depressa
}

// ---------- as telas ----------
const especial = (e        , eu        ) => ({ t: "especial"         , nome: "monstro", dados: {
  cheia: true, fase: e.fase, eu, serie: e.serie, cidade: e.cidade, cfg: e.cfg, t0: e.t0, prazo: e.fase === "escolha" && !e.semTempo ? e.prazo : null, juntos: e.c.modo === "juntos", mons: e.mons, prontos: e.prontos, facilDeTodos: e.c.facil, facil: eu >= 0 && (e.c.facil || e.quer.includes(e.gente[eu].id )),
  gente: e.gente.map((g) => ({ id: g.id, nome: g.nome, boneco: g.boneco })), chefe: eu >= 0 && e.gente[eu].id === e.chefe,
} });
const relogio = (passos        ) => { const t = Math.floor(passos / SEG); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
const tabela = (e        ) => ({ t: "lista"         , itens: e.fim .ordem.map((i) => ({ texto: `${MONSTROS[e.mons[i]].bicho} ${e.gente[i].nome}${e.gente[i].id ? "" : " 🤖"}`, extra: e.fim .saiu?.[i] ? `saiu com ${relogio(e.fim .saiu[i])}` : String(e.pontos[i]), ...(e.gente[i].id ? { jogador: e.gente[i].id  } : {}) })) });
function fazer(e        , id               )                {
  const juntos = e.c.modo === "juntos";
  if (e.fase === "fim") return { agora: juntos ? "Veja como a turma foi." : mata(e) ? "Veja quem ficou de pé." : "Veja quem juntou mais blocos.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  if (e.fase === "escolha") return id ? { agora: "Escolha o seu monstrão.", porque: "Cada um tem um jeito e um sopro só dele." } : { agora: "Escolham os monstrões no aparelho.", porque: "Cada um tem um jeito e um sopro só dele." };
  if (!id) return { agora: "Sigam a cidade inteira por aqui.", porque: "Cada um joga olhando o próprio aparelho." };
  if (mata(e)) return { agora: "Cresça e desmonte os outros.", porque: "Mata-mata: quem desmonta sai. Fique de pé até o fim." };
  return juntos ? { agora: "Cresça e derrube o robozão.", porque: "Saia do círculo vermelho: é ali que ele vai cair." } : { agora: "Encoste nos prédios para derrubar.", porque: "Quanto maior você fica, maior o prédio que cai." };
}

const base                 = {
  numero: 73,
  preparo,
  lembrar: (e) => ["cidade " + e.cidade],
  iniciar(js, op, s, agora) {
    if (js.length > MONSTROS.length) throw new Recusa("Este jogo é para até 10 pessoas."); // um monstrão para cada um
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco, jeito: 0.5 }));
    const faltam = c.robos ? Math.max(0, MESA[c.modo] - js.length) : 0, nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), bonecos = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    for (let i = 0; i < faltam; i++) gente.push({ id: null, nome: nomes[i], boneco: bonecos[i], jeito: Math.round((c.facil ? s.real() * 0.2 : 0.05 + s.real() * 0.55) * 100) / 100 });
    const usadas = (op.jaUsadas ?? []).map((t) => Number(t.replace("cidade ", ""))), todas = CIDADES.map((_         , i        ) => i)            , novas = todas.filter((i) => !usadas.includes(i));
    return {
      js, gente, c, semTempo: !!op.semTempo, mons: s.embaralhar(MONSTROS.map((_         , i        ) => i)            ).slice(0, gente.length), quer: [], prontos: [], cidade: c.cidade >= 0 ? c.cidade : s.um(novas.length ? novas : todas), serie: s.int(1, 2 ** 31 - 1),
      fase: "escolha", prazo: agora + seg(25), cfg: null, t0: 0, passo: 0, foto: "", feitas: [], fila: [], sai: [], vez: [], seq: 0, mandado: 0, conferido: 0, atraso: ATRASO[0], fora: [], chefe: js[0].id, pontos: gente.map(() => 0), fim: null,
    };
  },
  agir(e, id, a, s, agora) {
    const i = e.gente.findIndex((g) => g.id === id);
    if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (a.tipo === "b" && Array.isArray(a.v) && a.v[0] === e.serie && (e.fase === "apito" || e.fase === "fim")) return; // o dedo soltou quando o jogo já tinha acabado: não é erro de ninguém
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (a.tipo === "acabar" || a.tipo === "seguir") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); if (a.tipo === "seguir") { if (e.fase === "escolha") largar(e, s, agora); return; } if (e.fase !== "corrida") throw new Recusa("Espere a largada."); return apitar(e, agora); }
    if (e.fase === "escolha") {
      if (a.tipo === "monstro") {
        const v = a.v          ; if (!Number.isInteger(v) || v < 0 || v >= MONSTROS.length) throw new Recusa("Escolha um dos monstrões."); const dono = e.mons.indexOf(v);
        if (dono >= 0 && dono !== i && e.gente[dono].id && e.prontos.includes(e.gente[dono].id )) throw new Recusa("Esse já tem dono."); if (dono >= 0) e.mons[dono] = e.mons[i]; e.mons[i] = v; return; // robô ou quem ainda não decidiu troca com você
      }
      if (a.tipo === "facil") { if (typeof a.v !== "boolean") throw new Recusa("Escolha sim ou não."); e.quer = e.quer.filter((q) => q !== id); if (a.v) e.quer.push(id); return; }
      if (a.tipo !== "pronto") throw new Recusa("Agora não dá."); if (!e.prontos.includes(id)) e.prontos.push(id); if (todosProntos(e)) largar(e, s, agora); return;
    }
    if (["pronto", "monstro", "facil"].includes(a.tipo)) return; // tocou no instante em que o jogo começou
    const v = a.v            ;
    if (a.tipo !== "b" || !Array.isArray(v) || v.length !== 3 || !v.every(Number.isInteger) || v[0] !== e.serie || v[2] < 0 || (mata(e) && v[2] >= JOGA ? v[2] >= JOGA + viva(e).w.mapa.n : v[2] >= SOPRO * 2 || (v[2] & (SOPRO - 1)) > DIRS)) throw new Recusa("Agora não dá.");
    if (!!viva(e).w.j[i].saiu !== v[2] >= JOGA) return; // quem saiu do mata-mata só levanta prédios; quem está de pé só anda e sopra
    let meus = 0; for (let k = 1; k < e.fila.length; k += 3) if (e.fila[k] === i) meus++; if (meus > 8) return; // ninguém aperta tantas vezes assim
    // O botão vale no passo em que o dedo apertou. Se ele já passou na sala, vale agora; se isso é comum, a sala passa a esperar um pouco mais.
    const x = viva(e), tarde = e.fase === "corrida" && v[1] <= e.passo ? 1 : 0;
    x.tarde.push(tarde); if (x.tarde.length > 24) x.tarde.shift(); x.folga += tarde; if (tarde && x.tarde.reduce((q, w) => q + w, 0) >= 4 && e.atraso < ATRASO[1]) { e.atraso++; x.tarde = []; }
    marcar(e, i, v[2], Math.min(v[1], e.passo + ATRASO[1] + 8));
  },
  tempo(e, agora, s) {
    if (e.fase === "escolha" && agora >= e.prazo) return largar(e, s, agora);
    if (e.fase === "apito" && agora >= e.prazo) return acabar(e);
    if (e.fase === "contagem" && agora >= e.prazo) { e.fase = "corrida"; e.t0 = e.prazo; }
    if (e.fase !== "corrida") return;
    let ate = Math.floor((agora - e.t0) / PASSO) - e.atraso;
    if (ate - e.passo > PARADA) { e.t0 += (ate - e.passo - PARADA) * PASSO; ate = e.passo + PARADA; } // a sala dormiu (recarregou, tela apagada): continua de onde parou, sem correr atrás
    const x = viva(e); while (e.passo < ate) { umPasso(e, x, s); if (x.w.fim) return apitar(e, agora); if (decidido(e, x.w)) return acabar(e); }
  },
  ritmo: (e) => (e.fase === "corrida" ? PASSO : 0),
  vivo(e, tudo) {
    if (tudo) return e.cfg && e.foto ? { r: e.serie, s: e.seq, p: e.passo, f: e.foto, e: [...e.feitas, ...e.fila] } : null;
    if ((e.fase !== "corrida" && e.fase !== "apito") || (e.fase === "apito" ? e.passo === e.mandado : e.passo - e.mandado < 2)) return null;
    const v                          = { r: e.serie, s: ++e.seq, p: e.passo };
    if (e.sai.length) v.e = e.sai.map((x, i) => (i % 3 ? x : x - e.passo)); // o passo vai como distância: número curto
    if (e.passo - e.conferido >= 100) { e.conferido = e.passo; v.h = resumo(viva(e).w); }
    e.sai = []; e.mandado = e.passo; return v;
  },
  turma(e, t) { e.fora = t.fora; e.chefe = t.anfitriao; },
  visaoDoJogador(e, id)       {
    const i = e.gente.findIndex((g) => g.id === id);
    if (e.fase !== "fim") return { blocos: [especial(e, i)], semMesa: true };
    return { titulo: e.c.modo === "juntos" || i < 0 ? undefined : `Você ficou em ${e.fim .ordem.indexOf(i) + 1}º lugar`, semMesa: true, blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, ...e.fim .destaques.map((v) => ({ t: "texto"         , v })), tabela(e)] };
  },
  visaoDoPalco(e)       {
    if (e.fase !== "fim") return { blocos: [especial(e, -1)] };
    return { fundo: "festa", som: "fim", blocos: [{ t: "texto", v: e.fim .texto, tom: "grande" }, tabela(e), ...e.fim .destaques.map((v) => ({ t: "texto"         , v }))] };
  },
  resultado: (e) => (e.fim ? { vencedores: e.fim.vencedores, texto: e.fim.texto } : null),
  placar: (e)          => e.gente.map((g, i) => ({ nome: g.nome, pontos: e.pontos[i], ...(g.id ? { jogador: g.id } : {}) })),
  relogioCorre: (e) => e.fase === "contagem" || e.fase === "corrida" || e.fase === "apito",
  espera: (e) => (e.fase === "corrida" ? 1 : e.fase === "fim" ? null : e.prazo),
  faltam: (e) => (e.fase === "corrida" ? null : e.fase === "escolha" ? e.js.filter((j) => !e.prontos.includes(j.id)).map((j) => j.id) : []),
  continuar(e, agora) { if (e.fase !== "corrida") return false; apitar(e, agora); return true; }, // o "Continuar" no meio do jogo fecha a conta do jeito que está
  segredos: () => [],
  bot(e, id, s) {
    const i = e.gente.findIndex((g) => g.id === id); if (i < 0) return null;
    if (e.fase === "escolha") return e.prontos.includes(id) ? null : { tipo: "pronto" }; if (e.fase !== "corrida") return null;
    const x = viva(e); return { tipo: "b", v: [e.serie, e.passo + 1, pensar(x.w, i, x.mentes[i], () => s.real())] };
  },
};
export const jogo = explicar(base, fazer);
