// O que os jogos de câmera têm em comum. O servidor nunca vê imagem: só medidas pequenas, já calculadas no aparelho.
// `fabricar` cuida de câmera, calibração, falta de câmera, torcida e telas; cada jogo só diz as suas regras.
//
// Ações do leitor (a tela grande com id PALCO, ou o próprio celular no modo à distância):
//   calibrado { turno, marcas: [0, 1...] }   medida [[marca, n1, n2...], ...]   semcamera "negada" | ...   pular
import { PALCO, Recusa,                                                                                                    } from "./contrato.js?v=e68027fb61";
import { melhores, nomeDe, placar, pontosDe, seg } from "./util.js?v=e68027fb61";

                   
                                        
                                                                                                
                                                                                   
                                                                                              
                                                                                                                               
                                                                         
                                                                                               
  
                    
                                                                                               
                                                                      
                                                                                                             
  
                                                 

                                         
                 
                                                                                   
                                                                                                       
                                                                                   
                                                       
                                                                                    
                                                                                                  
                                                                                                 
                                                                                   
                                                            
                                                                                                         
                                                                                  
                                                                            
                                                                             
                                                               
                                                                                                         
                       
                                                                                             
                                 
                              
                                       
                                                                                                                             
                                                                     
                                                                                                                                                                  
                       
                                                                                           
                                                                                                    
                                                        
                                                                                                               
  

/** O que a câmera da tela grande conta. Só estas palavras passam: nunca imagem nem posição. */
const GERAL                         = {
  escondida: "A tela grande está escondida, e o navegador para a câmera de janela escondida. Deixe as duas janelas lado a lado.",
  abrindo: "A tela grande está pedindo a câmera. Toque em Permitir lá.",
  carregando: "Câmera ligada. Acordando o leitor de movimento...",
  escuro: "Está escuro: acenda a luz.", lendo: "",
};
const VENDO                         = {
  ninguem: "Não estou vendo você. Fique na frente da câmera.", ombros: "Mostre os dois ombros na câmera.", quadril: "Vejo seus ombros. Afaste até aparecer a cintura.",
  maos: "Quase! Deixe as mãos aparecerem.", pes: "Quase! Vá para trás até aparecerem os pés.", cabeca: "Quase! Sua cabeça ficou de fora.", perto: "Quase! Vá um pouco para trás.",
  rosto: "Não estou vendo seu rosto.", serio: "Estou vendo você! Faça cara séria.",
  parado: "Estou vendo você! Fique parado na marca.",
};
const TROCAS = 6;
const MOTIVOS = ["negada", "sem-camera", "ocupada", "modelo", "endereco", "sumiu"];
const PRIMEIRA = 90, DEMAIS = 35, DEMORA = 30, SENTAR = 40, TETO = 150; // segundos de calibração (a primeira carrega o modelo) e quando oferecer "pular"

/** Prazo de uma fase que, sem tempo, só acaba na meta do jogo ou no "Continuar". */
export const limite = (e      , segundos        ) => (e.op.semTempo ? 24 * 3600 : segundos);
export function mudar(e      , fase        , segundos        , agora        ) {
  e.fase = fase; e.de = agora; e.prazo = agora + seg(segundos);
}
export function acabar(e      , vencedores          , texto        ) {
  e.fase = "fim"; e.vencedores = vencedores; e.texto = texto;
}
/** Fim comum: ganha quem fez mais pontos; sozinho, a frase fala só dos pontos. */
export function acabarPorPontos(e      , unidade        , extra = "") {
  const v = melhores(e.js, e.pontos);
  const nomes = v.map((i) => nomeDe(e.js, i)).join(" e ");
  acabar(e, v, (!v.length ? "Ninguém pontuou. Bora tentar de novo?"
    : e.js.length === 1 ? `${nomes} fez ${e.pontos[v[0]]} ${unidade}!`
    : v.length > 1 ? `Empate! ${nomes}, com ${e.pontos[v[0]]} ${unidade}.` : `${nomes} venceu com ${e.pontos[v[0]]} ${unidade}!`) + (extra ? " " + extra : ""));
}
/** Novo grupo na frente da câmera. */
export function abrirTurno(c     , ids          ) {
  c.turno++; c.lugares = [...ids]; c.vistos = []; c.situacao = null;
  if (c.modo === "aparelho") c.erro = ""; // o próximo pode ter câmera
}
export function calibrar(e      , agora        ) {
  e.cam.desde = agora; e.cam.demora = false;
  // À distância, cada turno pode ser um celular abrindo o modelo pela primeira vez.
  mudar(e, "calibrar", e.cam.turno === 1 || e.cam.modo === "aparelho" ? PRIMEIRA : DEMAIS, agora);
}

/** Grupos do mesmo tamanho, ou quase. À distância cada um tem a própria câmera: vão todos juntos. */
function agrupar(ids          , porVez                    , modo             )             {
  const n = porVez && modo === "palco" ? Math.ceil(ids.length / porVez) : 1;
  return Array.from({ length: n }, (_, g) => ids.filter((_, i) => i % n === g));
}
/** O grupo acabou a parte dele: chama o próximo ou encerra. */
export function encerrarGrupo                (e   , d                        , agora        ) {
  if (e.grupo + 1 >= e.grupos.length) return d.final (e);
  e.grupo++;
  abrirTurno(e.cam, e.grupos[e.grupo]);
  calibrar(e, agora);
}

const donoDaCamera = (c     , id        ) => (c.modo === "palco" ? id === PALCO : c.lugares.includes(id));

/**
 * Até 5 mensagens por segundo, com folga para um engasgo da rede. Última conferência antes de mudar o estado.
 * false = passou do limite: a medida é jogada fora calada, porque uma recusa viraria aviso na tela no meio do jogo.
 */
export function ritmo(c     , id        , agora        )          {
  const ate = Math.max(c.ritmo[id] ?? 0, agora) + 200;
  if (ate - agora > 1000) return false;
  c.ritmo[id] = ate;
  return true;
}
/** Leitura que saiu do aparelho antes de a fase virar: chega atrasada, sem culpa de ninguém. */
export const atrasada = (e      , id        ) => donoDaCamera(e.cam, id);

const inteiro = (v         , a        , b        )              => Number.isInteger(v) && (v          ) >= a && (v          ) <= b;

/** Lista [[marca, ...números], ...] sem marca repetida, só de quem tem a câmera. Não muda nada. */
export function lerMarcas(c     , id        , v         , minimo        , maximo        , teto        )           {
  if (!donoDaCamera(c, id)) throw new Recusa("Quem lê é a câmera.");
  const marcas = c.modo === "palco" ? c.lugares.length : 1;
  const bom = Array.isArray(v) && v.length >= 1 && v.length <= marcas && v.every((x) => Array.isArray(x)
    && inteiro(x[0], 0, marcas - 1) && x.length - 1 >= minimo && x.length - 1 <= maximo && x.slice(1).every((n) => inteiro(n, 0, teto)));
  if (!bom || new Set((v              ).map((x) => x[0])).size !== (v              ).length) throw new Recusa("Leitura inválida.");
  return (v              ).map((x) => ({ id: c.modo === "palco" ? c.lugares[x[0]] : id, n: x.slice(1) }));
}

/** Trata as ações da câmera. null = não é comigo. */
function agirComum(e      , id        , a      , agora        )                                         {
  const c = e.cam;
  if (a.tipo === "torcer") {
    if (id === PALCO) throw new Recusa("A torcida é pelo celular.");
    if (ritmo(c, id, agora)) c.torcida++;
    return "feito";
  }
  if (a.tipo === "semcamera") {
    if (!donoDaCamera(c, id)) throw new Recusa("Quem lê é a câmera.");
    if (typeof a.v !== "string" || !MOTIVOS.includes(a.v)) throw new Recusa("Motivo desconhecido.");
    if (c.modo === "aparelho") {
      if (!c.fora.includes(id)) c.fora.push(id);
      if (!c.lugares.every((i) => c.fora.includes(i))) return e.fase === "calibrar" && todosVistos(c) ? "calibrado" : "feito";
    }
    c.erro = a.v;
    return "feito";
  }
  if (a.tipo === "situacao") {
    if (c.modo !== "palco" || id !== PALCO) throw new Recusa("Quem conta é a tela grande.");
    const v = a.v                                                        ;
    if (typeof v !== "object" || v === null || typeof v.g !== "string" || !Object.hasOwn(GERAL, v.g) || !Array.isArray(v.m) || v.m.length > c.lugares.length
      || !v.m.every((x) => x === null || (typeof x === "string" && Object.hasOwn(VENDO, x)))) throw new Recusa("Leitura inválida.");
    if (v.turno === c.turno && ritmo(c, "situacao", agora)) c.situacao = { turno: c.turno, g: v.g, m: v.m };
    return "feito";
  }
  if (a.tipo === "voltar") {
    if (!c.fora.includes(id)) throw new Recusa("Sua câmera está no jogo.");
    c.fora = c.fora.filter((i) => i !== id); c.erro = "";
    return "feito";
  }
  if (a.tipo === "pular") {
    if (!c.erro && !(c.demora && e.fase === "calibrar")) throw new Recusa("A câmera está funcionando.");
    if (id === PALCO && c.modo !== "palco") throw new Recusa("Pule pelo celular.");
    return "pular";
  }
  if (a.tipo === "calibrado") {
    if (!donoDaCamera(c, id)) throw new Recusa("Quem lê é a câmera.");
    const v = a.v                                                ;
    const teto = c.modo === "palco" ? c.lugares.length : 1;
    if (typeof v !== "object" || v === null || v.turno !== c.turno) throw new Recusa("Calibração de outro turno.");
    if (!Array.isArray(v.marcas) || !v.marcas.length || v.marcas.length > teto || !v.marcas.every((m) => inteiro(m, 0, teto - 1))) throw new Recusa("Leitura inválida.");
    for (const m of v.marcas            ) { const q = c.modo === "palco" ? c.lugares[m] : id; if (!c.vistos.includes(q)) c.vistos.push(q); }
    c.fora = c.fora.filter((i) => i !== id); c.erro = "";
    return e.fase === "calibrar" && (c.modo === "palco" || todosVistos(c)) ? "calibrado" : "feito";
  }
  return null;
}
const todosVistos = (c     ) => c.vistos.length > 0 && c.lugares.every((i) => c.vistos.includes(i) || c.fora.includes(i));

const TORCER        = { t: "botao", id: "torcer", rotulo: "👏 Torcer" };

export function fabricar                (d              )            {
  const especial = (e   , dono        )        => ({
    t: "especial", nome: "camera", dados: {
      cena: d.cena, detector: d.detector, dono, fase: e.fase, turno: e.cam.turno, de: e.de, prazo: d.semRelogio?.(e) ? 0 : e.prazo,
      rodada: e.rodada, lugares: dono === PALCO ? e.cam.lugares : [dono], torcida: e.cam.torcida, senta: !!d.senta, sentados: e.cam.sentados, pontos: e.pontos, ...d.dados(e),
    },
  });
  const jeito = (e   , id        )          => {
    if (!d.senta) return [];
    const s = e.cam.sentados.includes(id);
    return [{ t: "botao", id: "sentar", v: s ? "nao" : "sim", rotulo: s ? "🧍 Jogar em pé" : "🪑 Jogar sentado", cor: "#5ed3b8" }];
  };
  /** Quem se vê é quem está no aparelho da câmera: dá para trazer a câmera para o próprio celular. */
  const podeTrocar = (e   ) => !d.soPalco && e.fase === "calibrar" && e.cam.turno === 1 && !e.cam.vistos.length && e.cam.trocas < TROCAS;
  const troca = (e   )          => (podeTrocar(e) && e.op.modo !== "a-distancia"
    ? [{ t: "botao", id: "camera", v: e.cam.modo === "palco" ? "aparelho" : "palco", rotulo: e.cam.modo === "palco" ? e.js.length > 1 ? "📷 Cada um com a câmera do seu aparelho" : "📷 Usar a câmera deste aparelho" : "📺 Usar a câmera da tela grande" }] : []);
  const contar = (e   , marca        )          => {
    const s = e.cam.situacao;
    const v = !s ? "Esperando a câmera da tela grande. Ela precisa estar aberta e à vista." : GERAL[s.g] || (s.m[marca] ? VENDO[s.m[marca] ] : "Te achei! Não saia daí.");
    return [{ t: "texto", v: "👁️ " + v, tom: "alerta" }];
  };
  const moldura = (e   ) => ({ titulo: e.fase === "calibrar" ? "Preparar!" : d.titulo(e), prazo: d.semRelogio?.(e) ? undefined : e.prazo, som: d.som?.(e), fundo: d.fundo?.(e) });

  const quantos = (e   ) => (d.escolhe ?? []).filter((n) => n <= e.js.length).map(String);
  function formar(e   , n        , agora        , s         ) {
    e.grupos = agrupar(e.js.map((j) => j.id), n, "palco");
    Object.assign(e, d.novo(e.js, e.op, s, e.grupos.length));
    abrirTurno(e.cam, e.grupos[0]); calibrar(e, agora);
  }

  /** O prazo da preparação acabou, ou alguém tocou em "Continuar". */
  function sairDaPreparacao(e   , agora        , s         ) {
    if (!e.cam.vistos.length && d.porVez && e.cam.turno > 1) return encerrarGrupo(e, d, agora); // ninguém do grupo apareceu
    d.comecar(e, agora, s);
  }
  return {
    numero: d.numero,
    // A preparação e o jogo precisam do relógio andando; sem tempo, o que some é o limite.
    relogioCorre: (e) => e.fase !== "fim" && e.fase !== "quantos" && !d.para?.(e),
    // Na primeira preparação sem ninguém na câmera não há o que continuar: para isso existe o "Pular este jogo".
    espera: (e) => (e.cam.erro || (e.fase === "calibrar" && e.cam.turno === 1 && !e.cam.vistos.length) ? null : e.prazo),
    continuar(e, agora, s) {
      if (e.fase === "quantos") formar(e, d.porVez , agora, s);
      else if (e.fase === "calibrar") sairDaPreparacao(e, agora, s);
      else d.passar(e, agora, s);
      return true;
    },
    faltam: (e) => (e.fase === "quantos" ? [] : e.fase === "calibrar" ? e.cam.lugares.filter((i) => !e.cam.vistos.includes(i) && !e.cam.fora.includes(i)) : d.faltam ? d.faltam(e) : d.para?.(e) ? [] : null),
    placar: (e) => (d.placar ? d.placar(e) : pontosDe(e.js, e.pontos)),
    iniciar(js, op, s, agora) {
      const modo = d.soPalco ? "palco" : op.camera, grupos = agrupar(js.map((j) => j.id), d.porVez, modo);
      const base       = {
        grupos, grupo: 0,
        js, op, fase: "calibrar", de: agora, prazo: agora, rodada: 0, pontos: Object.fromEntries(js.map((j) => [j.id, 0])), vencedores: [], texto: "",
        cam: { modo, turno: 0, lugares: [], vistos: [], fora: [], sentados: [], situacao: null, trocas: 0, erro: "", desde: agora, demora: false, ritmo: {}, torcida: 0 },
      };
      const e = { ...base, ...d.novo(js, op, s, grupos.length) }     ;
      if (d.escolhe && modo === "palco" && js.length > 1) mudar(e, "quantos", 25, agora);
      else if (d.abrir) d.abrir(e, agora, s);
      else { abrirTurno(e.cam, grupos[0]); calibrar(e, agora); }
      return e;
    },
    agir(e, id, a, s, agora) {
      if (e.fase === "fim") throw new Recusa("O jogo já acabou.");
      if (id !== PALCO && !e.js.some((j) => j.id === id)) throw new Recusa("Você não está neste jogo.");
      if (a.tipo === "sentar" && d.senta) {
        const c = e.cam;
        if (id === PALCO || !c.lugares.includes(id)) throw new Recusa("Escolha na sua vez de jogar.");
        if (e.fase !== "calibrar") throw new Recusa("Agora já começou.");
        if (a.v !== "sim" && a.v !== "nao") throw new Recusa("Não entendi.");
        const outros = c.sentados.filter((i) => i !== id);
        c.sentados = a.v === "sim" ? [...outros, id] : outros;
        c.vistos = c.vistos.filter((i) => i !== id);
        // Trocou de lugar no fim do tempo: ganha um pouco mais, com um teto.
        e.prazo = Math.max(e.prazo, Math.min(agora + seg(SENTAR), c.desde + seg(TETO)));
        return;
      }
      if (e.fase === "quantos") {
        if (id === PALCO || a.tipo !== "porvez" || typeof a.v !== "string" || !quantos(e).includes(a.v)) throw new Recusa("Escolham quantos vão por vez.");
        return formar(e, Number(a.v), agora, s);
      }
      if (a.tipo === "camera") {
        if (id === PALCO || (a.v !== "palco" && a.v !== "aparelho") || a.v === e.cam.modo || !troca(e).length) throw new Recusa("Agora não dá para trocar de câmera.");
        const { sentados, trocas } = e.cam, nova = this.iniciar(e.js, { ...e.op, camera: a.v }, s, agora);
        for (const k of Object.keys(e)) delete (e                           )[k];
        Object.assign(e, nova);
        e.cam.sentados = sentados; e.cam.trocas = trocas + 1;
        return;
      }
      const r = agirComum(e, id, a, agora);
      if (r === "pular") return acabar(e, [], "Jogo pulado: ficamos sem câmera. Sem problema, escolham outro!");
      if (r === "calibrado") return d.comecar(e, agora, s);
      if (r) return;
      if (a.tipo === "medida" && d.medida && d.receber) {
        if (e.fase === "calibrar" && atrasada(e, id)) return;
        const m = lerMarcas(e.cam, id, a.v, d.medida.n, d.medida.n, d.medida.max);
        if (!ritmo(e.cam, id, agora)) return;
        return d.receber(e, m, agora, s);
      }
      if (!d.agir?.(e, id, a, agora, s)) throw new Recusa("Agora não dá.");
    },
    tempo(e, agora, s) {
      if (e.fase === "fim") return;
      if (e.fase === "quantos") { if (agora >= e.prazo) formar(e, d.porVez , agora, s); return; }
      if (e.fase === "calibrar") {
        if (agora >= e.cam.desde + seg(DEMORA)) e.cam.demora = true;
        if (e.op.semTempo) return; // sem limite: começa quando a câmera achar a turma, no "Continuar" ou no "Pular"
        // À distância não se espera para sempre pelo último celular: quem chegar depois entra no meio.
        if (e.cam.modo === "aparelho" && e.cam.vistos.length && agora >= e.cam.desde + seg(45)) return d.comecar(e, agora, s);
        if (agora < e.prazo) return;
        // Permissão ainda na tela, modelo carregando ou janela escondida: não é culpa de ninguém, espera mais um pouco.
        const teto = e.cam.desde + seg(TETO), g = e.cam.situacao?.g;
        if (!e.cam.vistos.length && e.cam.turno === 1 && agora < teto && g && ["escondida", "abrindo", "carregando"].includes(g)) { e.prazo = teto; return; }
        if (!e.cam.vistos.length && e.cam.turno === 1) return acabar(e, [], "A câmera não viu ninguém, então o jogo foi pulado. Na próxima, sigam o contorno da tela e confiram a luz.");
        return sairDaPreparacao(e, agora, s);
      }
      d.andar?.(e, agora, s);
      if (agora >= e.prazo && (e.fase          ) !== "fim") d.passar(e, agora, s);
    },
    visaoDoJogador(e, id, agora) {
      if (e.fase === "fim") return { titulo: e.vencedores.includes(id) ? "Você venceu!" : "Fim de jogo", blocos: [{ t: "texto", v: e.texto }] };
      const c = e.cam;
      if (e.fase === "quantos") return { titulo: "Quantos por vez?", prazo: e.prazo, blocos: [{ t: "texto", v: "Quantas pessoas vão juntas para a frente da câmera? Vale o primeiro toque." },
        { t: "escolha", id: "porvez", colunas: 3, opcoes: quantos(e).map((v) => ({ v, rotulo: v })) }] };
      if (c.erro) return { titulo: "Sem câmera", blocos: [
        { t: "texto", v: c.modo === "palco" ? "A tela grande não conseguiu usar a câmera. Tentem de novo por lá ou pulem este jogo." : "Nenhum celular conseguiu usar a câmera." },
        ...(c.fora.includes(id) ? [{ t: "botao", id: "voltar", rotulo: "Tentar de novo" }         ] : []), ...troca(e),
        { t: "botao", id: "pular", rotulo: "Pular este jogo", cor: "#ff6b5e" }] };
      if (c.modo === "aparelho" && c.lugares.includes(id)) {
        if (c.fora.includes(id)) return { titulo: "Você está sem câmera", blocos: [
          { t: "texto", v: "Libere a câmera no navegador e tente de novo. Enquanto isso, torça!" }, { t: "botao", id: "voltar", rotulo: "Tentar de novo" }, ...troca(e), TORCER] };
        return { ...moldura(e), blocos: [especial(e, id), ...(e.fase === "calibrar" ? [...jeito(e, id), ...troca(e)] : []), ...(c.demora && e.fase === "calibrar" ? [{ t: "botao", id: "pular", rotulo: "Pular este jogo" }         ] : [])] };
      }
      const propria = d.celular?.(e, id, agora);
      if (propria) return propria;
      const marca = c.lugares.indexOf(id);
      if (e.fase === "calibrar") {
        const pular          = c.demora ? [{ t: "botao", id: "pular", rotulo: "Pular este jogo" }] : [];
        if (marca < 0) return { titulo: "Você assiste agora", prazo: e.prazo, blocos: [{ t: "texto", v: `Na câmera: ${c.lugares.map((i) => nomeDe(e.js, i)).join(", ")}.` }, TORCER, ...pular] };
        if (d.detector === "movimento") return { titulo: "Todos na frente da câmera!", prazo: e.prazo, blocos: [
          { t: "texto", v: "Larguem os celulares em lugar seguro e fiquem todos dentro da imagem da tela grande. Vale em pé ou sentado." }, ...(c.situacao?.g === "lendo" ? [] : contar(e, marca)), ...troca(e), ...pular] };
        return { titulo: c.modo === "palco" && c.lugares.length > 1 ? `Sua marca é a ${marca + 1}` : "É com você!", prazo: e.prazo, blocos: [
          { t: "texto", v: d.detector === "rosto" ? "Largue o celular e chegue o rosto perto da câmera da tela grande." : c.sentados.includes(id) ? "Sente de frente para a tela grande, com espaço para abrir os braços." : "Largue o celular em lugar seguro e vá para trás até o corpo inteiro caber no contorno da tela grande." }, ...contar(e, marca), ...jeito(e, id), ...troca(e), ...pular] };
      }
      if (marca >= 0) return { titulo: "Olhe para a tela grande", blocos: [{ t: "emoji", v: d.detector === "rosto" ? "🤪" : "🕺" }, { t: "texto", v: "É você quem está jogando!" }, ...(c.situacao?.g === "escondida" ? contar(e, marca) : [])] };
      return { titulo: "Torça bem alto!", blocos: [{ t: "emoji", v: "👏" }, TORCER] };
    },
    visaoDoPalco(e) {
      if (e.fase === "fim") return { titulo: "Fim de jogo", som: "fim", fundo: "festa", blocos: [{ t: "texto", v: e.texto, tom: "grande" }, ...(e.js.some((j) => e.pontos[j.id]) ? [placar(e.js, e.pontos)] : [])] };
      if (e.fase === "quantos") return { titulo: "Quantos por vez?", prazo: e.prazo, blocos: [{ t: "texto", v: "Escolham no celular quantas pessoas vão juntas para a frente da câmera.", tom: "grande" }] };
      const propria = d.palco?.(e);
      if (propria) return propria;
      if (e.cam.modo === "palco") return { ...moldura(e), blocos: [especial(e, PALCO)] };
      // À distância a câmera é a de cada celular: a mesa só mostra o andamento.
      if (e.fase === "calibrar") return { ...moldura(e), blocos: [{ t: "texto", v: "Cada um apoia o celular e fica na frente da câmera dele." },
        { t: "jogadores", itens: e.cam.lugares.map((i) => ({ id: i, nota: e.cam.fora.includes(i) ? "sem câmera" : e.cam.vistos.includes(i) ? "pronto" : "arrumando", apagado: !e.cam.vistos.includes(i) })) }] };
      return { ...moldura(e), blocos: [placar(e.js, e.pontos)] };
    },
    resultado: (e) => (e.fase === "fim" ? { vencedores: e.vencedores, texto: e.texto, pontos: e.pontos } : null),
    segredos: (e) => (e.fase === "fim" ? [] : d.segredos?.(e) ?? []),
    bot(e, id, s, agora) {
      if (donoDaCamera(e.cam, id)) {
        const todas = id === PALCO ? e.cam.lugares.map((_, i) => i) : [0];
        if (e.fase === "calibrar") return { tipo: "calibrado", v: { turno: e.cam.turno, marcas: todas } };
        const propria = d.bot?.(e, id, s, agora);
        if (propria || !d.medida || !d.receber) return propria ?? null;
        return { tipo: "medida", v: todas.map((m) => [m, ...Array.from({ length: d.medida .n }, () => s.int(0, d.medida .max))]) };
      }
      return d.bot?.(e, id, s, agora) ?? null;
    },
  };
}
