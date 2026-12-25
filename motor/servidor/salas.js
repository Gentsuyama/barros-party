// Salas: quem está dentro, qual jogo corre e o que cada tela vê. Sem rede e sem nada do Node: roda no servidor e no navegador de quem cria a sala.
import { PALCO, Recusa, Sorteio,                                                                            } from "../jogos/contrato.js";
import { cabemNoTime, limparTexto } from "../jogos/util.js";
                                          

export const MAX_JOGADORES = 20;
const LETRAS = "ABCDEFGHJKLMNPRSTUVXZ"; // sem I, O, Q, W e Y: confundem ao ler em voz alta
const PROIBIDOS = /CU|PUT|PNT|PAU|FDP|KKK|SEX|MRD|BCT|VSF|TNC|CRL|PQP|NAZ|GAY|MAC|XOT|RAB|PEN/;
export const BONECOS = 16;
const bytes = (n        ) => crypto.getRandomValues(new Uint8Array(n));
const inteiro = (n        ) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
export const chaveNova = () => btoa(String.fromCharCode(...bytes(18))).replaceAll("+", "-").replaceAll("/", "_");
/** Quatro letras fáceis de ler em voz alta. */
export function codigoNovo()         {
  let c        ;
  do c = Array.from({ length: 4 }, () => LETRAS[inteiro(LETRAS.length)]).join(""); while (PROIBIDOS.test(c));
  return c;
}
const HORA_DE_TROCAR_ANFITRIAO = 20_000;
const SALA_VAZIA = 30 * 60_000;

                                                                                                                                                            // time: a equipe escolhida na tela de instruções
                                                                                                                    
                    
                                                                                                               
                                                                                                                                 
                                                                                                                                                             
                                           
                                                                                                                                                    
                                                                                                          
  

                                                           

const idadeMinima = (j      )        => (j.idades[0] === "todas" ? 8 : (parseInt(j.idades[0])         ));

export class Salas {
  salas = new Map              ();
  mudou = false;
  jogos                   ;
  modulos                     ;
  constructor(jogos        , modulos                     ) {
    this.jogos = new Map(jogos.map((j) => [j.numero, j]));
    this.modulos = modulos;
  }

  criar(agora        , pronto         )       {
    if (this.salas.size >= 500) throw new Recusa("O servidor está cheio. Tente daqui a pouco.");
    let codigo = pronto ?? codigoNovo();
    while (this.salas.has(codigo)) codigo = codigoNovo();
    const sala       = {
      codigo, pessoas: [], anfitriao: "", chavePalco: chaveNova(), idade: 8, modo: "festa", fase: "espera", numero: null, prazo: 0,
      treino: false, camera: "palco", fila: [], noite: {}, jogados: [], partida: null, ultimo: null, vazia: agora, expulsos: [],
    };
    this.salas.set(codigo, sala);
    this.mudou = true;
    return sala;
  }

  /** Sala que volta de uma cópia guardada: todo mundo começa fora, até a tela de cada um religar. */
  repor(dados        , agora        )       {
    const s = JSON.parse(dados)        ;
    for (const p of s.pessoas) p.saiu ??= agora;
    s.vazia ??= agora;
    if (s.partida && !this.modulos.has(s.partida.numero)) { s.partida = null; s.fase = "espera"; }
    this.salas.set(s.codigo, s);
    return s;
  }

  achar(codigo         )       {
    const s = typeof codigo === "string" ? this.salas.get(codigo.trim().toUpperCase()) : undefined;
    if (!s) throw new Recusa("Não achei essa sala. Confira as 4 letras.");
    return s;
  }

  entrar(sala      , dados                                                       , agora        )         {
    if (sala.pessoas.length >= MAX_JOGADORES) throw new Recusa("A sala está cheia.");
    const nome = limparTexto(typeof dados.nome === "string" ? dados.nome : "", 12);
    if (sala.pessoas.some((p) => p.nome.toLowerCase() === nome.toLowerCase())) throw new Recusa("Já tem alguém com esse nome.");
    const usados = new Set(sala.pessoas.map((p) => p.boneco));
    let boneco = Number.isInteger(dados.boneco) ? (dados.boneco          ) : 0;
    if (boneco < 0 || boneco >= BONECOS) boneco = 0;
    for (let i = 0; usados.has(boneco) && i < BONECOS; i++) boneco = (boneco + 1) % BONECOS;
    const faixa = ([8, 12, 16]             ).includes(dados.faixa) ? (dados.faixa         ) : 8;
    const pessoa         = { id: "p" + Array.from(bytes(5), (b) => b.toString(16).padStart(2, "0")).join(""), chave: chaveNova(), nome, boneco, faixa, saiu: null, pronto: false };
    sala.pessoas.push(pessoa);
    if (!sala.anfitriao) sala.anfitriao = pessoa.id;
    sala.vazia = null;
    this.conferirPreparo(sala);
    this.mudou = true;
    void agora;
    this.acertarTurma(sala);
    return pessoa;
  }

  tirar(sala      , id        ) {
    sala.pessoas = sala.pessoas.filter((p) => p.id !== id);
    if (sala.principal === id) sala.principal = null;
    if (sala.anfitriao === id) sala.anfitriao = (sala.pessoas.find((p) => p.saiu === null) ?? sala.pessoas[0])?.id ?? "";
    this.folgarTimes(sala);
    this.conferirPreparo(sala);
    this.mudou = true;
    this.acertarTurma(sala);
  }

  /** Quem joga: todos, menos a pessoa do dispositivo principal. */
          jogam(sala      ) { return sala.pessoas.filter((p) => p.id !== sala.principal); }
  /** As equipes que dá para escolher agora, com quem já entrou em cada uma; null se o jogo não é em equipe. */
          times(sala      ) {
    const m = sala.fase === "instrucao" ? this.modulos.get(sala.numero ) : undefined, jogam = this.jogam(sala), n = jogam.length;
    const lista = m?.times?.(n, { idade: sala.idade, modo: sala.modo, camera: sala.camera });
    if (!lista) return null;
    const cabem = cabemNoTime(n, lista.length, m .minPorTime);
    return lista.map(({ nome, cor }, i) => { const ids = jogam.filter((p) => p.time === i).map((p) => p.id); return { nome, cor, ids, cabem, cheio: ids.length >= cabem }; });
  }
  /** Saiu gente e uma equipe passou do que cabe: quem entrou por último na sala escolhe de novo. */
          folgarTimes(sala      ) {
    for (const t of this.times(sala) ?? []) for (const id of t.ids.slice(t.cabem)) sala.pessoas.find((p) => p.id === id) .time = null;
  }

          conferirPreparo(sala      ) { if (sala.fase === "instrucao" && sala.preparo && this.jogam(sala).length !== sala.preparo.n) this.preparar(sala, this.jogam(sala).length, sala.preparo.v); }

  /** O que impede de jogar agora, em palavras; null se pode. */
  porque(sala      , j      )                {
    const n = this.jogam(sala).length;
    if (!this.modulos.has(j.numero)) return "em construção";
    if (idadeMinima(j) > sala.idade) return `para ${idadeMinima(j)}+`;
    if (!j.modos.includes(sala.modo)) return sala.modo === "festa" ? "não é de festa" : sala.modo === "so-celulares" ? "precisa da tela grande" : "não dá à distância";
    if (n < j.min && !this.modulos.get(j.numero) .ferramenta) return `faltam ${j.min - n}`;
    if (n > j.max && j.familia !== "camera") return `até ${j.max} pessoas`;
    return null;
  }

  /** Mudou a idade ou o modo: a sequência perde só o que não serve mais. */
          enxugarFila(sala      ) {
    sala.fila = sala.fila.filter((n) => { const j = this.jogos.get(n) ; return idadeMinima(j) <= sala.idade && j.modos.includes(sala.modo); });
  }

          escolher(sala      , numero        , agora        ) {
    const j = this.jogos.get(numero);
    if (!j) throw new Recusa("Esse jogo não existe.");
    const nao = this.porque(sala, j);
    if (nao) throw new Recusa(`${j.nome}: ${nao}.`);
    if (sala.numero !== numero) for (const p of sala.pessoas) p.time = null; // jogar de novo mantém as equipes
    sala.numero = numero;
    sala.fase = "instrucao";
    sala.camera = j.familia === "camera" && sala.modo === "a-distancia" ? "aparelho" : "palco";
    sala.prazo = agora + 90_000;
    sala.partida = null;
    sala.ultimo = null;
    for (const p of sala.pessoas) p.pronto = false;
    this.preparar(sala, this.jogam(sala).length, sala.preparos?.[numero]);
    this.folgarTimes(sala);
    if (this.modulos.get(numero) .ferramenta) this.comecar(sala, agora); // abre direto: as regras ficam no "?"
  }

  /** O jogo que pede (`turma`) fica sabendo quem está ligado e quem manda. Nas ferramentas, a turma é quem está na sala agora, e não quem estava no início. */
          acertarTurma(sala      ) {
    const p = sala.partida, m = p && this.modulos.get(p.numero);
    if (sala.fase !== "jogo" || !p || !m?.turma) return;
    if (m.ferramenta) p.ids = this.jogam(sala).map((x) => x.id); // na ferramenta, quem chega participa na hora
    const jogam = sala.pessoas.filter((x) => p.ids.includes(x.id));
    // Nos jogos comuns quem escolhe precisa jogar: se o anfitrião é a TV, a vez é de quem estiver ligado.
    const chefe = m.ferramenta || p.ids.includes(sala.anfitriao) ? sala.anfitriao : (jogam.find((x) => x.saiu === null) ?? jogam[0])?.id ?? "";
    m.turma(p.estado, {
      js: jogam.map(({ id, nome, boneco, faixa }) => ({ id, nome, boneco, faixa: Math.min(faixa, sala.idade)          })),
      fora: jogam.filter((x) => x.saiu !== null).map((x) => x.id), anfitriao: chefe,
    });
  }

          comecar(sala      , agora        ) {
    const m = this.modulos.get(sala.numero ) ;
    const j = this.jogos.get(sala.numero ) ;
    if (this.jogam(sala).length < j.min && !m.ferramenta) { sala.fase = "espera"; return; }
    const s = new Sorteio(inteiro(2 ** 32));
    const js = this.jogam(sala).map(({ id, nome, boneco, faixa, time }) => ({ id, nome, boneco, faixa: Math.min(faixa, sala.idade)         , ...(m.times && Number.isInteger(time) ? { time: time  } : {}) }));
    const opcoes         = { idade: sala.idade, modo: sala.modo, camera: sala.camera };
    if (m.preparo) {
      if (sala.preparo?.n !== js.length) this.preparar(sala, js.length, sala.preparo?.v);
      opcoes.preparo = sala.preparo .v;
      (sala.preparos ??= {})[sala.numero ] = opcoes.preparo;
    }
    const estado = m.iniciar(js, opcoes, s, agora);
    sala.partida = { numero: sala.numero , estado, sorteio: s.estado, opcoes, ids: js.map((x) => x.id), treino: sala.treino };
    sala.fase = "jogo";
    this.acertarTurma(sala);
  }
  /** O elenco que já vem pronto na tela de instruções. Mudou o número de pessoas: outro sorteio, ou o montado à mão com um a mais ou a menos. */
          preparar(sala      , quantos        , antes          ) {
    const m = this.modulos.get(sala.numero ) ;
    sala.preparo = m.preparo ? { n: quantos, v: m.preparo.novo(quantos, new Sorteio(inteiro(2 ** 32)), antes) } : null;
  }

          conferirFim(sala      ) {
    const p = sala.partida ;
    const r = this.modulos.get(p.numero) .resultado(p.estado);
    if (!r) return;
    const ganhos                         = {};
    if (!p.treino) for (const id of p.ids) {
      ganhos[id] = r.vencedores.includes(id) ? 3 : 1;
      sala.noite[id] = (sala.noite[id] ?? 0) + ganhos[id];
    }
    sala.ultimo = { ...r, ganhos };
    if (!sala.jogados.includes(p.numero)) sala.jogados.push(p.numero);
    sala.fase = "fim";
  }

  /** Mensagem de uma pessoa (ou do palco, com `quem` = PALCO). */
  mensagem(sala      , quem        , m          , agora        ) {
    this.mudou = true;
    const eu = sala.pessoas.find((p) => p.id === quem);
    const manda = quem === sala.anfitriao;
    const soAnfitriao = () => { if (!manda) throw new Recusa("Só o anfitrião pode fazer isso."); };
    const naEspera = () => { if (sala.fase === "jogo" || sala.fase === "instrucao") throw new Recusa("Espere o jogo acabar."); };
    switch (m.t) {
      case "acao": {
        if (sala.fase !== "jogo" || !sala.partida) throw new Recusa("O jogo já acabou.");
        const ferramenta = !!this.modulos.get(sala.partida.numero) .ferramenta;
        if (quem === sala.principal && !(ferramenta && manda)) quem = PALCO; // é a TV: a câmera dele é a do palco
        if (quem !== PALCO && !sala.partida.ids.includes(quem) && !(ferramenta && manda)) throw new Recusa("Você entra no próximo jogo.");
        const a = m.acao        ;
        if (!a || typeof a !== "object" || typeof a.tipo !== "string") throw new Recusa("Ação inválida.");
        const p = sala.partida;
        const s = new Sorteio(p.sorteio);
        this.modulos.get(p.numero) .agir(p.estado, quem, { tipo: a.tipo, v: a.v }, s, agora);
        p.sorteio = s.estado;
        this.conferirFim(sala);
        return;
      }
      case "idade": soAnfitriao(); naEspera();
        if (![8, 12, 16].includes(m.v          )) throw new Recusa("Faixa inválida.");
        sala.idade = m.v         ; this.enxugarFila(sala); return;
      case "modo": soAnfitriao(); naEspera();
        if (!["festa", "so-celulares", "a-distancia"].includes(m.v          )) throw new Recusa("Modo inválido.");
        sala.modo = m.v                  ; this.enxugarFila(sala); return;
      case "treino": soAnfitriao(); sala.treino = m.v === true; return;
      case "jogo": soAnfitriao(); naEspera(); this.escolher(sala, Number(m.v), agora); return;
      case "fila": { soAnfitriao();
        const v = Array.isArray(m.v) ? m.v.filter((n) => this.jogos.has(n          ) && !this.modulos.get(n          )?.ferramenta).slice(0, 12)             : [];
        sala.fila = v; return; }
      case "proximo": { soAnfitriao(); naEspera();
        while (sala.fila.length) {
          const n = sala.fila.shift() ;
          if (this.porque(sala, this.jogos.get(n) )) continue; // alguém saiu, e o jogo não cabe mais: pula
          this.escolher(sala, n, agora);
          return;
        }
        sala.fase = "espera"; sala.partida = null; return; }
      case "time": {
        if (sala.fase !== "instrucao" || !eu || quem === sala.principal) throw new Recusa("A equipe se escolhe antes de o jogo começar.");
        const times = this.times(sala);
        if (!times) throw new Recusa("Este jogo não é em equipe.");
        if (m.v === null || m.v === undefined) { eu.time = null; return; }
        const alvo = Number.isInteger(m.v) ? times[m.v          ] : undefined;
        if (!alvo) throw new Recusa("Essa equipe não existe.");
        if (alvo.cheio && eu.time !== m.v) throw new Recusa(`O ${alvo.nome} está cheio. Escolha outra equipe.`);
        eu.time = m.v          ; return; }
      case "preparo": { soAnfitriao(); // mexer no elenco é opcional; quem mexe volta a não estar pronto e ganha mais tempo
        const g = this.modulos.get(sala.numero )?.preparo;
        if (sala.fase !== "instrucao" || !g || !sala.preparo) throw new Recusa("Agora não dá.");
        const a = m.acao        ;
        if (!a || typeof a !== "object" || typeof a.tipo !== "string") throw new Recusa("Ação inválida.");
        g.agir(sala.preparo.v, { tipo: a.tipo, v: a.v }, new Sorteio(inteiro(2 ** 32)));
        if (eu) eu.pronto = false;
        sala.prazo = Math.max(sala.prazo, agora + 90_000); return; }
      case "sei":
        if (sala.fase !== "instrucao" || !eu || quem === sala.principal) throw new Recusa("Agora não dá.");
        eu.pronto = true;
        if (this.jogam(sala).every((p) => p.pronto || p.saiu !== null)) this.comecar(sala, agora);
        return;
      case "comecar": soAnfitriao();
        if (sala.fase !== "instrucao") throw new Recusa("Agora não dá.");
        this.comecar(sala, agora); return;
      case "parar": soAnfitriao(); sala.fase = "espera"; sala.partida = null; sala.ultimo = null; return;
      case "expulsar": { soAnfitriao(); naEspera();
        const alvo = sala.pessoas.find((p) => p.id === m.v);
        if (!alvo || alvo.id === quem) throw new Recusa("Não dá para tirar essa pessoa.");
        sala.expulsos.push(alvo.chave);
        this.tirar(sala, alvo.id); return; }
      case "passar": { soAnfitriao();
        if (!sala.pessoas.some((p) => p.id === m.v)) throw new Recusa("Essa pessoa não está na sala.");
        sala.anfitriao = m.v          ; this.acertarTurma(sala); return; }
      case "principal": // quem passa a ser a TV da sala (null = ninguém): o anfitrião aponta qualquer um; os outros, só o próprio aparelho
        if (!eu) throw new Recusa("Agora não dá.");
        if (!(sala.fase === "jogo" && this.modulos.get(sala.partida .numero)?.ferramenta)) naEspera();
        if (m.v === null) { if (!manda && sala.principal !== quem) throw new Recusa("Só o anfitrião pode fazer isso."); sala.principal = null; } else {
          const alvo = sala.pessoas.find((p) => p.id === m.v);
          if (!manda && m.v !== quem) throw new Recusa("Só o anfitrião escolhe o aparelho dos outros.");
          if (!alvo || alvo.saiu !== null) throw new Recusa("Essa pessoa não está conectada.");
          sala.principal = alvo.id; alvo.time = null; alvo.pronto = false; // a TV não joga
          if (sala.modo === "so-celulares") { sala.modo = "festa"; this.enxugarFila(sala); } // agora há uma TV
        }
        this.acertarTurma(sala); return;
      case "zerar": soAnfitriao(); naEspera(); sala.noite = {}; sala.jogados = []; return;
      case "mudar": {
        if (!eu) throw new Recusa("Agora não dá.");
        naEspera();
        if ([8, 12, 16].includes(m.faixa          )) eu.faixa = m.faixa         ;
        if (Number.isInteger(m.boneco) && (m.boneco          ) >= 0 && (m.boneco          ) < BONECOS && !sala.pessoas.some((p) => p.boneco === m.boneco)) eu.boneco = m.boneco          ;
        return; }
      case "sair":
        if (!eu) return;
        // No meio do jogo a pessoa fica como ausente: tirar dela o lugar quebraria a partida dos outros.
        if (sala.fase === "jogo" && quem !== sala.principal && !this.modulos.get(sala.partida .numero)?.ferramenta) { eu.saiu ??= agora; return; }
        this.tirar(sala, quem); return;
      default: throw new Recusa("Não entendi.");
    }
  }

  tique(agora        ) {
    for (const sala of this.salas.values()) {
      const ativo = sala.pessoas.some((p) => p.saiu === null);
      if (ativo) sala.vazia = null;
      else if (sala.vazia === null) sala.vazia = agora;
      else if (agora - sala.vazia > SALA_VAZIA) { this.salas.delete(sala.codigo); this.mudou = true; continue; }
      if (!ativo) continue;
      const dono = sala.pessoas.find((p) => p.id === sala.anfitriao);
      if (!dono || (dono.saiu !== null && agora - dono.saiu > HORA_DE_TROCAR_ANFITRIAO)) {
        sala.anfitriao = sala.pessoas.find((p) => p.saiu === null) .id;
        this.mudou = true;
      }
      if (sala.fase === "instrucao" && agora >= sala.prazo) { this.comecar(sala, agora); this.mudou = true; }
      if (sala.fase === "jogo" && sala.partida) {
        const p = sala.partida;
        const s = new Sorteio(p.sorteio);
        try {
          this.acertarTurma(sala);
          this.modulos.get(p.numero) .tempo(p.estado, agora, s);
          p.sorteio = s.estado;
          this.conferirFim(sala);
        } catch (e) { // um jogo com defeito não derruba as outras salas
          console.error(`sala com o jogo ${p.numero}:`, e);
          sala.fase = "espera"; sala.partida = null;
        }
      }
    }
  }

          verPreparo(sala      , quem        ) {
    const m = this.modulos.get(sala.numero ) , p = sala.preparo;
    return m.preparo && p ? { papeis: m.preparo.papeis(p.v), preparo: quem === sala.anfitriao ? m.preparo.tela(p.v) : undefined } : {};
  }
  /** O que vai para uma tela. Só daqui sai informação para a rede. */
  visao(sala      , quem        , agora        )                          {
    const eu = sala.pessoas.find((p) => p.id === quem);
    const comum = {
      t: "sala", codigo: sala.codigo, fase: sala.fase, eu: eu ? quem : null, anfitriao: sala.anfitriao, idade: sala.idade, modo: sala.modo, treino: sala.treino,
      principal: sala.principal ?? null, numero: sala.numero, noite: sala.noite, jogados: sala.jogados, fila: sala.fila, faixa: eu?.faixa,
      pessoas: sala.pessoas.map((p) => ({ id: p.id, nome: p.nome, boneco: p.boneco, fora: p.saiu !== null, pronto: p.pronto, equipe: undefined                       })),
    };
    if (sala.fase === "espera") return comum;
    if (sala.fase === "instrucao") return { ...comum, prazo: sala.prazo, ...this.verPreparo(sala, quem), times: this.times(sala)?.map(({ nome, cor, ids, cheio }) => ({ nome, cor, ids, cheio })) };
    const p = sala.partida ;
    const m = this.modulos.get(p.numero) ;
    const participa = p.ids.includes(quem);
    const palco       = m.visaoDoPalco(p.estado, agora);
    const tv = quem === PALCO || quem === sala.principal; // o dispositivo principal vê o que o palco vê
    let tela       = palco, mesa              = null;
    if (!tv) {
      tela = participa ? m.visaoDoJogador(p.estado, quem, agora) : { titulo: "Você entra no próximo", blocos: [{ t: "texto", v: "Assista a esta partida com o pessoal." }] };
      // Sem tela grande, o celular mostra também a mesa. A câmera do palco não: essa só roda na tela grande.
      const cameraDaqui = this.jogos.get(p.numero)?.familia === "camera" && p.opcoes.camera === "palco";
      if ((sala.modo !== "festa" || !participa) && !tela.semMesa) mesa = { ...palco, blocos: palco.blocos.filter((b) => b.t !== "especial" || !cameraDaqui) };
    }
    // Equipe que todos podem saber: a faixa no celular e o anel nos bonecos saem daqui.
    const cores = m.timeDe ? m.times?.(p.ids.length, p.opcoes) : undefined, equipeDe = (id        ) => { const t = cores && p.ids.includes(id) ? m.timeDe (p.estado, id) : null; return t === null ? undefined : cores [t]; };
    if (cores) { tela = { ...tela, equipe: equipeDe(quem) }; comum.pessoas = comum.pessoas.map((x) => ({ ...x, equipe: equipeDe(x.id)?.cor })); }
    return { ...comum, papeis: m.papeis?.(p.estado), ferramenta: m.ferramenta, painel: tv && m.ferramenta && quem === sala.anfitriao ? m.visaoDoJogador(p.estado, quem, agora) : undefined, camera: p.opcoes.camera, tela, mesa, ultimo: sala.fase === "fim" ? sala.ultimo : null };
  }
}
