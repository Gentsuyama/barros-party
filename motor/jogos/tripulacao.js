// 59. Quem Sabotou?: todos andam pelo mapa fazendo tarefas curtas, e um sabota escondido. Cada um joga no próprio aparelho; a tela grande só mostra o que todos já sabem.
// As regras moram em web/especiais/tripulacao/partida.js. Aqui ficam as escolhas, as fases e o que cada tela recebe.
import { PALCO, Recusa,                                                                                          } from "./contrato.js?v=f77ef1637f";
import { explicar, lista, seg } from "./util.js?v=f77ef1637f";
import { MAPAS, mover } from "../../especiais/tripulacao/mapas.js?v=f77ef1637f";
import { acabar, agir as fazerNaPartida, apurar, barra, conversar, criar, eSab, PAPEIS, passo, recado, recadoTv, reunir, sabsPara, SEG, sinal, TIQUE, velDe, vida, vivo, voltar } from "../../especiais/tripulacao/partida.js?v=f77ef1637f";
import { pensar, votar } from "../../especiais/tripulacao/robos.js?v=f77ef1637f";

                                                                                                                                                                   
                                                                 
                                                                      
/** O resto do estado é de partida.js. */
                                                                                                                                                                                                                                                  

const ROBOS = ["Pipoca", "Bolota", "Farofa", "Jujuba", "Paçoca", "Biscoito", "Pudim", "Azeitona", "Quindim", "Tapioca", "Chuchu", "Rabanete", "Cocada", "Canjica", "Brigadeiro", "Beiju"];
const PADRAO           = { mapa: -1, sabs: 0, extras: false, tarefas: 8, robos: 8, dura: 12, revela: true };
const MINIMO = 5; // com menos bonecos que isto não há em quem desconfiar: robôs completam sempre
const roda =     (l              , v   )    => l[(l.indexOf(v) + 1) % l.length];
const quantos = (n        , p          ) => Math.min(16, Math.max(n, p.robos, MINIMO));
const ficha = (k        , q         )        => ({ ...(PAPEIS                         )[k], ...(q ? { quantos: q } : {}) });

const preparo                    = {
  novo: (_n, _s, antes) => ({ ...PADRAO, ...antes }),
  agir(p, a) {
    if (a.tipo === "mapa") p.mapa = p.mapa >= MAPAS.length - 1 ? -1 : p.mapa + 1;
    else if (a.tipo === "sabs") p.sabs = roda([0, 1, 2, 3]         , p.sabs);
    else if (a.tipo === "tarefas") p.tarefas = roda([5, 8, 11]         , p.tarefas);
    else if (a.tipo === "robos") p.robos = roda([0, 6, 8, 10, 12]         , p.robos);
    else if (a.tipo === "dura") p.dura = roda([8, 12, 16]         , p.dura);
    else if (a.tipo === "extras") p.extras = !p.extras; else if (a.tipo === "revela") p.revela = !p.revela; else throw new Recusa("Escolha uma das opções.");
  },
  tela: (p) => ({ blocos: [
    { t: "botao", id: "mapa", rotulo: p.mapa < 0 ? "🎲 Mapa sorteado" : `${MAPAS[p.mapa].emoji} ${MAPAS[p.mapa].nome}`, nota: p.mapa < 0 ? "Um dos cinco, ao acaso." : MAPAS[p.mapa].diz + "." },
    { t: "botao", id: "sabs", rotulo: p.sabs ? `🧊 ${p.sabs} sabotador${p.sabs > 1 ? "es" : ""}` : "🧊 Sabotadores: automático", nota: p.sabs ? "Com pouca gente, entram menos." : "1 até 6 bonecos, 2 até 12, 3 daí em diante." },
    { t: "botao", id: "tarefas", rotulo: `🧰 ${p.tarefas} tarefas por pessoa`, nota: p.tarefas === 5 ? "Partida curta." : p.tarefas === 8 ? "Partida normal." : "Partida longa." },
    { t: "botao", id: "extras", rotulo: p.extras ? "🎭 Com papéis extras" : "🎭 Sem papéis extras", nota: p.extras ? "Vigia, Mecânico, Médico, Bobo e Imitador." : "Só tripulantes e sabotadores." },
    { t: "botao", id: "robos", rotulo: p.robos ? `🤖 Robôs completam até ${p.robos}` : "🤖 Sem robôs", nota: p.robos ? "Eles jogam dos dois lados." : "Com menos de 5 pessoas, entram mesmo assim." },
    { t: "botao", id: "dura", rotulo: `⏱️ ${p.dura} minutos`, nota: "Vale no jogo com tempo. A reunião não conta." },
    { t: "botao", id: "revela", rotulo: p.revela ? "👁️ O voto mostra o papel" : "🙈 O voto não mostra o papel", nota: p.revela ? "Quem sai conta de que lado era." : "Só se descobre no fim." },
  ] }),
  papeis: (p) => (p.extras ? ["tripulante", "vigia", "mecanico", "medico", "bobo", "sabotador", "imitador"].map((k) => ficha(k)) : []),
};

const quemE = (e        , id        ) => e.gente.findIndex((g) => g.id === id);
const nome = (e        , i        ) => e.gente[i].nome;
const vivos = (e        ) => e.j.flatMap((j     , i        ) => (vivo(j) ? [i] : []))            ;
const eRobo = (e        , i        ) => !e.gente[i].id || e.fora.includes(i);
const robosVivos = (e        ) => vivos(e).filter((i) => eRobo(e, i));

function jogar(e        , agora        ) { e.fase = "jogo"; e.t0 = agora - e.tk * TIQUE; e.prazo = 0; e.prontos = []; }
function parar(e        , agora        ) { e.prazo = agora + seg(75); e.ouviu = agora; e.prontos = []; } // chamaram a reunião
function paraVoto(e        , agora        ) { e.fase = "voto"; e.prazo = agora + seg(40); e.ouviu = agora; }
function contarVotos(e        , agora        ) { apurar(e); e.prazo = agora + seg(9); e.prontos = []; }

const COMO                           = {
  tripulacao: ["A tripulação fez todas as tarefas!", "A tripulação pôs todos os sabotadores para fora!"],
  sabotadores: ["Os sabotadores congelaram gente demais!", "Ninguém consertou a tempo!", "O tempo acabou antes das tarefas!"],
};
function terminar(e        ) {
  const { lado, quem } = e.fim, sabs = e.j.flatMap((j     , i        ) => (eSab(j.papel) ? [i] : []))            , quais = `${sabs.length > 1 ? "Sabotadores" : "Quem sabotou"}: ${lista(sabs.map((i) => nome(e, i)))}.`;
  const ganhou = (i        ) => (lado === "bobo" ? i === quem : lado === "tripulacao" ? !eSab(e.j[i].papel) && e.j[i].papel !== "bobo" : lado === "sabotadores" ? eSab(e.j[i].papel) : false);
  e.vencedores = e.gente.flatMap((g, i) => (g.id && ganhou(i) ? [g.id] : []));
  e.texto = (lado === "bobo" ? `${nome(e, quem)} era o Bobo e enganou todo mundo!` : lado === "parou" ? "A partida parou antes do fim." : COMO[lado][quem]) + " " + quais; e.fase = "fim"; e.prazo = 0;
}
function destaques(e        )           {
  const r           = [], [f, t] = barra(e), topo = Math.max(...e.congelou), nomes = (l          ) => lista(l.slice(0, 3).map((i) => nome(e, i)));
  r.push(`🧰 Tarefas prontas: ${f} de ${t}`); if (topo) r.push(`🧊 Mais congelou: ${nomes(e.congelou.flatMap((q        , i        ) => (q === topo ? [i] : [])))}, ${topo}`);
  const certos = Object.entries(e.palpites).filter(([, k]) => eSab(e.j[k          ].papel)).map(([i]) => Number(i)); if (certos.length) r.push(`👻 Fantasma que adivinhou: ${nomes(certos)}`);
  return r;
}

// ---------- telas ----------
const pub = (e        , i        ) => ({ fase: e.fase, eu: i, mapa: e.cfg.mapa, gente: e.gente.map((g) => ({ nome: g.nome, boneco: g.boneco, robo: !g.id })), sabidos: e.sabidos, nsab: e.nsab, dura: e.semTempo ? 0 : e.cfg.dura, chefe: i >= 0 && e.gente[i].id === e.chefe });
/** A reunião como todos podem ver: quem falou o quê, quem está pronto e quem já votou (não em quem). */
const mesa = (e        ) => { const r = e.reu; return { n: r.n, quem: r.quem, corpo: r.corpo, onde: r.onde, novos: r.novos, sinais: r.sinais, prontos: r.prontos, votaram: Object.keys(r.votos).map(Number), ...(e.fase === "apurado" ? { votos: r.votos, saiu: r.saiu, era: r.saiu >= 0 && (e.cfg.revela || e.j[r.saiu].papel === "bobo") ? ficha(e.j[r.saiu].papel).nome : null, lado: r.saiu >= 0 && (e.cfg.revela || e.j[r.saiu].papel === "bobo") ? eSab(e.j[r.saiu].papel) : null } : {}) }; };
const especial = (e        , i        )        => {
  const d                          = pub(e, i);
  if (e.fase === "jogo" && i >= 0) { const j = e.j[i], sab = eSab(j.papel); Object.assign(d, { papel: j.papel, lado: sab ? e.j.flatMap((q     , k        ) => (k !== i && eSab(q.papel) ? [k] : [])) : [], tar: j.tar.map((q          ) => q[0]) }); }
  if (e.reu && e.fase !== "jogo") Object.assign(d, { reu: mesa(e), ...(i >= 0 ? { fala: vivo(e.j[i]), meuVoto: vivo(e.j[i]) ? e.reu.votos[i] ?? null : e.palpites[i] ?? null } : {}) });
  return { t: "especial", nome: "tripulacao", dados: d };
};
const chamou = (e        ) => { const r = e.reu; return r.corpo >= 0 ? `${nome(e, r.quem)} achou ${nome(e, r.corpo)} em massinha gelada${r.onde >= 0 ? `: ${MAPAS[e.cfg.mapa].s[r.onde][0]}` : " no corredor"}!` : `${nome(e, r.quem)} chamou a reunião.`; };
const veredito = (e        ) => { const m = mesa(e)       ; return m.saiu < 0 ? "Ninguém saiu desta vez." : m.era ? `${nome(e, m.saiu)} saiu. Era ${m.era}!` : `${nome(e, m.saiu)} saiu.`; };
const jogo_ = "Ande, faça as tarefas da lista e fique de olho.";

function fazer(e        , id               )                {
  const tv = !id;
  switch (e.fase) {
    case "papel": return { agora: tv ? "Cada um veja o seu papel, escondido." : "Segure a carta e veja o seu papel.", porque: "Não mostre a ninguém. Depois toque em Pronto." };
    case "jogo": return { agora: tv ? "Façam as tarefas e fiquem de olho." : jogo_, porque: tv ? "O jogo é no aparelho de cada um. Aqui ninguém é entregue." : "Achou alguém congelado? Avise!" };
    case "reuniao": { const f = id && !vivo(e.j[quemE(e, id)]); return { agora: f ? "Só escute. Quem você acha que é?" : "Conversem: quem parece suspeito?", porque: f ? "Toque em alguém para dar o seu palpite de fantasma." : "Toque em alguém para dar um sinal. Todos prontos? Vai para o voto." }; }
    case "voto": return { agora: "Vote em quem deve sair, ou pule.", porque: "Sai quem tiver mais votos. No empate, ninguém sai." };
    case "apurado": return { agora: "Veja o resultado do voto.", porque: "Depois todos voltam para o mapa." };
    default: return { agora: tv ? "Veja quem era quem." : "Veja quem era quem.", porque: "Quem abriu a sala escolhe o próximo jogo." };
  }
}
const elenco = (e        )        => ({ t: "lista", itens: e.gente.map((g, i) => ({ texto: g.nome + (g.id ? "" : " 🤖"), extra: `${ficha(e.j[i].papel).emoji} ${ficha(e.j[i].papel).nome}`, ...(g.id ? { jogador: g.id } : {}), ...(eSab(e.j[i].papel) ? { tom: "alerta"          } : {}) })) });

const base                 = {
  numero: 59,
  preparo,
  iniciar(js, op, s         , agora) {
    const c           = { ...PADRAO, ...(op.preparo                        ) }, gente          = js.map((j) => ({ id: j.id, nome: j.nome, boneco: j.boneco })), n = quantos(js.length, c);
    const nomes = s.embaralhar(ROBOS).filter((x) => js.every((j) => j.nome.toLowerCase() !== x.toLowerCase())), livres = s.embaralhar(Array.from({ length: 16 }, (_, i) => i).filter((b) => js.every((j) => j.boneco !== b)));
    while (gente.length < n) gente.push({ id: null, nome: nomes.pop() , boneco: livres.pop() ?? 0 });
    const cfg = { mapa: c.mapa >= 0 ? c.mapa : s.int(0, MAPAS.length - 1), sabs: c.sabs, extras: c.extras, tarefas: c.tarefas, revela: c.revela, dura: op.semTempo ? 0 : c.dura * 60, recarga: recargaPara(n, c.sabs || sabsPara(n)) };
    return { ...criar(cfg, gente, !!op.semTempo, s), js, fase: "papel", prazo: agora + seg(20), t0: 0, ouviu: 0, prontos: [], chefe: js[0].id, texto: "", vencedores: [] }                     ;
  },
  agir(e, id, a, s, agora) {
    const i = quemE(e, id), v = a.v; if (id === PALCO || i < 0) throw new Recusa("Você não está no jogo.");
    if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
    if (e.fase === "jogo") {
      if (a.tipo === "acabar") { if (id !== e.chefe) throw new Recusa("Só o anfitrião pode fazer isso."); acabar(e, "parou"); return terminar(e); }
      if (["sinal", "voto", "pronto"].includes(a.tipo)) return; // o toque saiu um pouco antes de a reunião acabar
      const r = fazerNaPartida(e, i, a.tipo, v, s); if (r) throw new Recusa(r);
      if ((e.fase        ) === "reuniao") parar(e, agora); return;
    }
    if (a.tipo === "facil" && typeof v === "boolean") { e.j[i].facil = v ? 1 : 0; return; }
    if (a.tipo === "pronto" && (e.fase === "papel" || e.fase === "apurado")) {
      if (!e.prontos.includes(id)) e.prontos.push(id);
      return;
    }
    if (e.fase === "reuniao" && a.tipo === "pronto") { if (!vivo(e.j[i])) throw new Recusa("Fantasma só escuta."); if (!e.reu.prontos.includes(i)) e.reu.prontos.push(i); return; }
    if (e.fase === "reuniao" && a.tipo === "sinal") { const r = sinal(e, i, v); if (r) throw new Recusa(r); return; }
    if ((e.fase === "reuniao" || e.fase === "voto") && a.tipo === "voto") {
      if (!Number.isInteger(v) || (v          ) < -1 || (v          ) >= e.gente.length || v === i || ((v          ) >= 0 && !vivo(e.j[v          ]))) throw new Recusa("Escolha uma das opções.");
      if (!vivo(e.j[i])) { if ((v          ) >= 0) e.palpites[i] = v; return; }
      if (e.fase === "reuniao") throw new Recusa("O voto abre depois da conversa."); e.reu.votos[i] = v; return;
    }
    if (["p", "abre", "fecha", "feita", "segura", "empurra", "toca", "avisa", "reuniao", "entra", "tunel", "sai", "sabota", "porta", "imita"].includes(a.tipo)) return; // já estava a caminho quando a reunião começou
    throw new Recusa("Agora não dá.");
  },
  tempo(e, agora, s) {
    const ligados = e.js.filter((j) => !e.fora.includes(quemE(e, j.id)));
    if (e.fase === "papel" || e.fase === "apurado") {
      if (agora < e.prazo && !(ligados.length && ligados.every((j) => e.prontos.includes(j.id)))) return;
      if (e.fim) return terminar(e); if (e.fase === "apurado") voltar(e, s); return jogar(e, agora);
    }
    if (e.fase === "jogo") {
      let ate = Math.floor((agora - e.t0) / TIQUE); if (ate - e.tk > 40) { e.t0 += (ate - e.tk - 40) * TIQUE; ate = e.tk + 40; } // a sala dormiu: continua de onde parou
      while (e.tk < ate) { passo(e, s); if (e.fim) return terminar(e); if ((e.fase        ) !== "jogo") return parar(e, agora); }
      return;
    }
    if (e.fase === "reuniao") {
      while (agora - e.ouviu >= 650 && e.reu.robos >= 0) { e.ouviu += 650; const l = robosVivos(e).filter((i) => !e.reu.prontos.includes(i)); if (!l.length) { e.reu.robos = -1; break; } const i = s.um(l); if (!conversar(e, i, s)) e.reu.prontos.push(i); }
      if (agora >= e.prazo || vivos(e).every((i) => e.reu.prontos.includes(i))) paraVoto(e, agora); return;
    }
    if (e.fase === "voto") {
      while (agora - e.ouviu >= 400) { const l = robosVivos(e).filter((i) => e.reu.votos[i] === undefined); if (!l.length) break; e.ouviu += 400; const i = s.um(l); e.reu.votos[i] = votar(e, i, s); }
      if (agora >= e.prazo || vivos(e).every((i) => e.reu.votos[i] !== undefined)) contarVotos(e, agora);
    }
  },
  ritmo: (e) => (e.fase === "jogo" ? TIQUE : 0),
  vivoDe(e, quem, tudo) { if (e.fase !== "jogo") return null; const i = quemE(e, quem); return i < 0 ? recadoTv(e, tudo) : recado(e, i, tudo); },
  turma(e, t) { const f = t.fora.map((id) => quemE(e, id)).filter((i) => i >= 0); if (f.join() !== e.fora.join()) e.fora = f; e.chefe = t.anfitriao; },
  papeis: (e) => { const c                         = {}; for (const j of e.j) c[j.papel] = (c[j.papel] ?? 0) + 1; return Object.keys(PAPEIS).filter((k) => c[k]).map((k) => ficha(k, c[k])); },
  visaoDoJogador(e, id)       {
    const i = quemE(e, id), j = e.j[i], f = ficha(j.papel), pronto = e.prontos.includes(id);
    if (e.fase === "papel") { const lado = eSab(j.papel) ? e.j.flatMap((q     , k        ) => (k !== i && eSab(q.papel) ? [nome(e, k)] : [])) : [];
      return { titulo: MAPAS[e.cfg.mapa].nome, prazo: e.prazo, som: "noite", blocos: [{ t: "segredo", titulo: "Seu papel", v: `Você é ${f.nome}`, ajuda: lado.length ? `Do seu lado: ${lista(lado)}.` : eSab(j.papel) ? "Você está sozinho nessa." : `Há ${e.nsab} sabotador${e.nsab > 1 ? "es" : ""} na turma.` }, { t: "botao", id: "pronto", rotulo: pronto ? "Esperando os outros..." : "Pronto!", off: pronto, nota: "Quando todos tocarem, começa." }] }; }
    if (e.fase === "jogo") return { blocos: [especial(e, i)], semMesa: true };
    if (e.fase === "reuniao" || e.fase === "voto") return { titulo: e.fase === "voto" ? "Hora do voto" : "Reunião!", prazo: e.prazo, som: "tambor:" + e.fase + e.reu.n, blocos: [{ t: "texto", v: chamou(e) }, especial(e, i)], semMesa: true };
    if (e.fase === "apurado") return { titulo: "Resultado do voto", prazo: e.prazo, som: "susto:" + e.reu.n, blocos: [{ t: "texto", v: veredito(e), tom: "grande" }, especial(e, i), { t: "botao", id: "pronto", rotulo: pronto ? "Esperando os outros..." : e.fim ? "Ver o fim" : "Voltar ao mapa", off: pronto }], semMesa: true };
    return { titulo: e.vencedores.includes(id) ? "Vitória!" : undefined, blocos: [{ t: "texto", v: e.texto, tom: "grande" }, ...destaques(e).map((v) => ({ t: "texto"         , v })), elenco(e)] };
  },
  visaoDoPalco(e)       {
    if (e.fase === "papel") return { titulo: MAPAS[e.cfg.mapa].nome, prazo: e.prazo, som: "noite", blocos: [{ t: "emoji", v: MAPAS[e.cfg.mapa].emoji }, { t: "texto", v: `${e.nsab > 1 ? `${e.nsab} sabotadores escondidos` : "Alguém aqui vai sabotar"}. Quem será?`, tom: "grande" }, { t: "jogadores", itens: e.js.map((j) => ({ id: j.id, nota: e.prontos.includes(j.id) ? "pronto" : "pensando", apagado: !e.prontos.includes(j.id) })) }] };
    if (e.fase === "jogo") return { titulo: MAPAS[e.cfg.mapa].nome, blocos: [especial(e, -1)] };
    if (e.fase === "reuniao" || e.fase === "voto") return { titulo: e.fase === "voto" ? "Hora do voto" : "Reunião!", prazo: e.prazo, som: "tambor:" + e.fase + e.reu.n, fundo: "perigo", blocos: [{ t: "texto", v: chamou(e) }, especial(e, -1)] };
    if (e.fase === "apurado") return { titulo: "Resultado do voto", prazo: e.prazo, som: "susto:" + e.reu.n, blocos: [{ t: "texto", v: veredito(e), tom: "grande" }, especial(e, -1)] };
    return { fundo: "festa", som: "fim", confete: "fim", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, ...destaques(e).map((v) => ({ t: "texto"         , v })), elenco(e)] };
  },
  resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto } : null),
  // Sem tempo, o relógio só anda no mapa e enquanto os robôs falam ou votam.
  relogioCorre: (e) => e.fase === "jogo" || (e.fase === "reuniao" && e.reu.robos >= 0) || (e.fase === "voto" && robosVivos(e).some((i) => e.reu.votos[i] === undefined)),
  espera: (e) => (e.fase === "jogo" ? 1 : e.fase === "fim" ? null : e.prazo),
  faltam(e) {
    if (e.fase === "jogo") return null;
    if (e.fase === "papel" || e.fase === "apurado") return e.js.filter((j) => !e.prontos.includes(j.id)).map((j) => j.id);
    const l = vivos(e).filter((i) => e.gente[i].id && (e.fase === "voto" ? e.reu.votos[i] === undefined : !e.reu.prontos.includes(i))); return l.map((i) => e.gente[i].id );
  },
  continuar(e, agora) {
    if (e.fase === "jogo") { acabar(e, "parou"); terminar(e); return true; }
    if (e.fase === "reuniao") { for (const i of robosVivos(e)) if (!e.reu.prontos.includes(i)) e.reu.prontos.push(i); e.reu.robos = -1; paraVoto(e, agora); return true; }
    return false;
  },
  segredos(e) {
    if (e.fase === "fim") return []; const r                           = {}; e.gente.forEach((g, i) => { const t = `Você é ${ficha(e.j[i].papel).nome}`; r[t] ??= []; if (g.id) r[t].push(g.id); });
    return Object.entries(r).map(([texto, podem]) => ({ texto, podem }));
  },
  bot(e, id, s) {
    const i = quemE(e, id); if (i < 0) return null; const j = e.j[i];
    if (e.fase === "jogo") {
      const x = vida(e), a = pensar(e, x, i, s); if (a) return a       ; if (!j.m.vai || j.tun >= 0) return null;
      const dx = j.m.vai[0] - j.x, dy = j.m.vai[1] - j.y, d = Math.hypot(dx, dy), q = Math.min(1, (Math.max(0, j.cred - 1) * velDe(e, j)) / (d || 1)); if (d < 0.05) return null;
      const [a2, b2] = mover(x.T, x.fech, j.x, j.y, dx * q, dy * q, !vivo(j)); return { tipo: "p", v: [Math.round(a2 * 100), Math.round(b2 * 100), j.cor & 1023] };
    }
    if (e.fase === "reuniao") return vivo(j) ? (s.real() < 0.5 ? { tipo: "sinal", v: s.real() < 0.5 ? ["onde", Math.max(0, j.m.fui)] : ["acusa", s.um(vivos(e).filter((k) => k !== i))] } : { tipo: "pronto" }) : { tipo: "voto", v: s.um(vivos(e)) };
    if (e.fase === "voto") return { tipo: "voto", v: vivo(j) ? votar(e, i, s) : s.um(vivos(e)) };
    return null;
  },
};
/** Segundos de descanso da mão, para a vitória ficar perto da metade. */
export function recargaPara(n        , sabs        )         { return Math.max(14, Math.min(60, Math.round(62 * (2 / ((n - sabs - 1) / sabs)) ** 1.5))); }
export const jogo = explicar(base, fazer, (e, id) => { const i = quemE(e, id); return i < 0 ? undefined : ficha(e.j[i].papel); });
export { reunir, SEG };
