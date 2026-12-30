// Os lugares: as salas, os móveis grandes (que todos veem) e as coisas soltas (em que dá para virar).
// `erguer` faz paredes e móveis: é público e sai de um número que todos recebem. `arrumar` põe as coisas soltas: só a sala sabe o número dela.
import { COISAS, numeroDe, TAM } from "./coisas.js?v=4ee0696329";
import { Terreno } from "./fisica.js?v=4ee0696329";

/** Móveis: [largura, altura, fundo, onde (p parede, m meio), tampo?]. Altura 2 ou mais tapa a visão. */
export const MOVEIS = {
  sofa: [2.2, .8, .95, "p"], mesa: [1.8, .75, 1.1, "m", 1], mesinha: [1.2, .45, .8, "m", 1], cama: [1.7, .6, 2.1, "p"], armario: [1.7, 2.2, .7, "p"], estante: [2, 2.2, .5, "p"], balcao: [2.4, .9, .7, "p", 1], fogao: [.9, .9, .75, "p", 1], geladeira: [.9, 2, .8, "p"], banheira: [1.9, .6, .95, "p"], gondola: [3.6, 2, .9, "m"], feira: [2.4, .75, 1.2, "m", 1], caixaloja: [1.8, .9, .8, "m", 1],
  palco: [3.2, .4, 1.8, "p", 1], quadro: [2.8, 2, .3, "p"], arvorona: [1.1, 3, 1.1, "m"], lago: [3.6, .2, 2.6, "m"], escorrega: [1.2, 1.8, 2.6, "m"], trator: [1.6, 1.7, 2.6, "m"], cocho: [2.2, .5, .7, "p"], vitrine: [1.6, 1, .8, "m", 1], coluna: [.8, 3, .8, "m"], lareira: [1.8, 2, .7, "p"], mastro: [.6, 4, .6, "m"], cabine: [2.4, 2.3, 1.8, "p"], mesao: [3.4, .75, 1.2, "m", 1], bolinhas: [2.4, .5, 2.4, "m"], painel: [2.6, 2, .6, "p"], capsula: [1.1, 2.2, 1.1, "p"], rocha: [1.7, 2, 1.4, "m"], bancada: [2, .85, .7, "p", 1], beliche: [1.1, 1.9, 2.1, "p"], fonte: [2.2, .7, 2.2, "m"],
};
export const NOMES_MOVEIS = Object.keys(MOVEIS);

const S = (r, nome, piso, moveis, coisas) => ({ r, nome, piso, moveis: moveis.split(" ").filter(Boolean), coisas: coisas.split(" ") });
/** ar: a cor do céu; parede: [cor, cor do topo]; estilo: como a parede é desenhada; k: ajuste do tempo de procurar, medido com robôs. */
export const LUGARES = [
  { nome: "Casa da Vó", emoji: "🏠", larg: 27, fundo: 19, ar: "#ffe9c9", parede: ["#f6d7a8", "#c98d5a"], k: 0.87, salas: [
    S([0, 0, 11, 10], "Sala", "#d9a066", "sofa sofa mesinha estante lareira", "almofada tv abajur livros planta pufe relogio vaso gato radio"), S([11, 0, 20, 8], "Cozinha", "#e8edd8", "mesa balcao fogao geladeira", "cadeira panela bolo chaleira lixeira banquinho vaso frigobar"), S([20, 0, 27, 8], "Banheiro", "#bfe3ea", "banheira armario", "privada maquina cesto pato espelho lixeira balde"),
    S([0, 10, 9, 19], "Quarto", "#c9a3d6", "cama armario mesinha", "ursinho almofada mala abajur espelho ventilador bola livros"), S([9, 10, 18, 19], "Corredor", "#caa27a", "mesa estante", "guardachuva relogio caixa vaso cadeira aquario mala"), S([18, 8, 27, 19], "Quintal", "#8fc96a", "arvorona mesa", "bola skate caixa cesto planta balde banquinho gato"), S([11, 8, 18, 10], "Passagem", "#caa27a", "", "vaso caixa"),
  ] },
  { nome: "Escola", emoji: "🏫", larg: 29, fundo: 20, ar: "#cfeaff", parede: ["#a9dcc6", "#5aa58a"], k: 0.95, salas: [
    S([0, 0, 10, 8], "Sala de aula", "#e3c18c", "quadro mesa mesa estante", "cadeira mochila livros globo lancheira lapis maca lixeira"), S([10, 0, 19, 8], "Artes", "#f3d2c1", "mesao estante", "cavalete banquinho lapis vaso caixa livros lousinha"), S([19, 0, 29, 8], "Ciências", "#cfd9ea", "bancada bancada mesa", "microscopio ossinho globo planta banquinho aquario extintor"),
    S([0, 8, 29, 12], "Corredor", "#d9d2b8", "", "armarinho bebedouro lixeira extintor mochila trofeu cadeira relogio"), S([0, 12, 14, 20], "Quadra", "#e58f5a", "palco", "bola cone bambole mochila ventilador trofeu bebedouro"), S([14, 12, 29, 20], "Música", "#b9a4dc", "palco estante mesa", "tambor violao cadeira xilofone radio caixa planta lousinha"),
  ] },
  { nome: "Mercado", emoji: "🛒", larg: 28, fundo: 20, ar: "#e3f4ff", parede: ["#f2f2ea", "#e8574a"], k: 0.95, salas: [
    S([0, 0, 18, 13], "Corredores", "#eceff2", "gondola gondola gondola gondola", "carrinho cesta lata leite refri caixa placa saco galao ovos balde"), S([18, 0, 28, 9], "Hortifruti", "#d8ecc0", "feira feira balcao", "melancia abacaxi abobora milho banana caixote flores balanca cesta"), S([18, 9, 28, 20], "Padaria", "#f0d9b5", "balcao mesa geladeira", "pao bolo queijo cadeira ovos lixeira vaso caixa"),
    S([0, 13, 9, 20], "Caixas", "#dfe5ee", "caixaloja caixaloja", "carrinho cesta sorvete extintor flores refri freezer"), S([9, 13, 18, 20], "Depósito", "#c9c3b8", "estante balcao", "caixa caixote galao saco peixe lata cone balde extintor"),
  ] },
  { nome: "Fazenda", emoji: "🚜", larg: 30, fundo: 21, ar: "#bfe6ff", estilo: "cerca", parede: ["#b5763f", "#8a5428"], k: 0.93, salas: [
    S([0, 0, 12, 10], "Celeiro", "#c8a468", "cocho estante trator", "feno barril saco leiteira lampiao pneu caixote bota"), S([12, 0, 21, 8], "Curral", "#a9c76a", "cocho cocho", "vaquinha porco ovelha feno leiteira balde"), S([21, 0, 30, 10], "Galinheiro", "#d3b77a", "cocho mesa", "galinha ninho caixote saco balde bota ovos"),
    S([0, 10, 10, 21], "Pomar", "#86bf5e", "arvorona arvorona", "arvorinha caixote maca girassol tronco carriola"), S([10, 8, 21, 21], "Horta", "#9a6b43", "feira", "abobora repolho milho espantalho regador melancia girassol carriola balde"), S([21, 10, 30, 21], "Quintal", "#94cc6c", "lago arvorona", "pato casinha tronco barril pneu ovelha girassol lampiao"),
  ] },
  { nome: "Parque", emoji: "🌳", larg: 30, fundo: 21, ar: "#c6ecff", estilo: "sebe", parede: ["#5fa84c", "#7cc35f"], k: 1, salas: [
    S([0, 0, 13, 11], "Gramado", "#8fd06a", "arvorona arvorona mesa", "piquenique cooler bola banco cogumelo arbusto almofada radio"), S([13, 0, 30, 9], "Playground", "#e9cf94", "escorrega escorrega", "patinete skate balde bola placa bicicleta cone banco"), S([0, 11, 10, 21], "Bosque", "#6fae55", "arvorona arvorona arvorona", "tronco cogumelo pedra barraca gnomo arbusto arvorinha lampiao"),
    S([10, 11, 20, 21], "Praça", "#d6cdb8", "fonte", "banco poste lixeira estatua hidrante pipoqueira baloes placa"), S([20, 9, 30, 21], "Lago", "#94d47c", "lago arvorona", "pato pedra tulipa guardasol sorvete tartaruga barquinho flores"),
  ] },
  { nome: "Museu", emoji: "🏛️", larg: 29, fundo: 20, ar: "#ece6f7", parede: ["#e6dcc8", "#a98f6a"], k: 1, salas: [
    S([0, 0, 11, 9], "Egito", "#e2c98f", "coluna vitrine vitrine", "sarcofago anfora piramide esfinge pilarete gato vaso"), S([11, 0, 20, 9], "Cavaleiros", "#a8a2b0", "vitrine palco", "armadura escudo canhao bau coroa bandeira pilarete"), S([20, 0, 29, 11], "Dinossauros", "#b9cf9a", "palco rocha", "cranio ovodino planta pedra pilarete camera meteoro"),
    S([0, 9, 9, 20], "Arte", "#d8b9c4", "coluna vitrine", "busto estatua cavalete banco pilarete vaso lixeira"), S([9, 9, 20, 20], "Entrada", "#cbbfa6", "coluna coluna balcao", "banco planta placa extintor relogio globo mochila camera lixeira"), S([20, 11, 29, 20], "Espaço", "#6f7fb5", "vitrine painel", "foguete meteoro globo totem telescopio satelite pilarete"),
  ] },
  { nome: "Navio Pirata", emoji: "🏴‍☠️", larg: 30, fundo: 17, ar: "#a9defa", estilo: "madeira", parede: ["#a8683a", "#7a4524"], k: 0.95, salas: [
    S([0, 0, 8, 8], "Capitão", "#b98350", "mesa estante cama", "luneta globo bau cadeira garrafa papagaio lampiao"), S([0, 8, 8, 17], "Cozinha", "#c99560", "mesa balcao fogao", "panela peixe barril saco banana banquinho gaiola"), S([8, 0, 22, 17], "Convés", "#d3a066", "mastro mastro caixaloja", "canhao balas barril corda boia timao ancora balde sino caixote tartaruga"),
    S([22, 0, 30, 8], "Porão", "#96653c", "estante", "caixote barril saco bau gaiola polvo caranguejo corda"), S([22, 8, 30, 17], "Dormitório", "#b0774a", "beliche beliche mesinha", "bota mala lampiao tambor garrafa remos ventarola banquinho"),
  ] },
  { nome: "Castelo", emoji: "🏰", larg: 28, fundo: 21, ar: "#d6d3f5", estilo: "pedra", parede: ["#a9a7b8", "#7f7d92"], k: 0.92, salas: [
    S([0, 0, 12, 11], "Salão do trono", "#b0566a", "coluna coluna palco", "trono bandeira armadura tocha harpa estatua almofada"), S([12, 0, 20, 9], "Cozinha real", "#b7a186", "mesao lareira", "caldeirao barril abobora saco banquinho panela pao"), S([20, 0, 28, 9], "Torre do mago", "#7a68a8", "mesa estante", "cristal pocao livros vela dragao gaiola globo caldeirao"),
    S([0, 11, 9, 21], "Quarto real", "#c08fae", "cama armario lareira", "espelho bau coroa vela almofada harpa tocha"), S([9, 11, 19, 21], "Pátio", "#a5b58a", "fonte", "canhao caixote barril arbusto banco balas estatua feno"), S([19, 9, 28, 21], "Armaria", "#8e8c9c", "estante mesa", "escudo armadura bandeira tambor sino caixote tocha bau"),
  ] },
  { nome: "Brinquedoteca", emoji: "🧸", larg: 26, fundo: 19, ar: "#ffe3f1", parede: ["#ffd45e", "#ff8a5c"], k: 0.93, salas: [
    S([0, 0, 13, 10], "Tapetão", "#7ecbe8", "bolinhas mesinha", "blocos ursinho carro robo dino bola piao cubo pufe"), S([13, 0, 26, 9], "Pista", "#ff9fb0", "mesa escorrega", "trenzinho carro aviao foguete boliche cone skate surpresa"), S([0, 10, 9, 19], "Leitura", "#b8e08a", "estante sofa mesinha", "livros almofada pufe abajur girafa ursinho globo lapis"),
    S([9, 10, 17, 19], "Faz de conta", "#c9a8f0", "palco mesa", "castelinho casabrinq dragao coroa cavalinho tambor xilofone banquinho"), S([17, 9, 26, 19], "Bichos", "#ffc98a", "bolinhas estante", "joaninha girafa pato dino gato tartaruga bambole surpresa"),
  ] },
  { nome: "Escritório", emoji: "💼", larg: 28, fundo: 19, ar: "#dfe9f2", parede: ["#cfdbe6", "#6f8fb0"], k: 0.9, salas: [
    S([0, 0, 13, 10], "Mesas", "#a8b9c9", "mesa mesa mesa estante", "giratoria computador lixeira mochila abajur caneca caixa telefone"), S([13, 0, 21, 8], "Reunião", "#c7b295", "mesao quadro", "giratoria caneca telefone lousinha planta pasta"), S([21, 0, 28, 8], "Chefe", "#b08a62", "mesa estante", "giratoria trofeu cofre abajur globo pasta relogio"),
    S([0, 10, 10, 19], "Café", "#e6cfa9", "balcao mesa sofa geladeira", "cafeteira cadeira caneca bolo lixeira vaso bebedouro pufe"), S([10, 8, 21, 19], "Recepção", "#bccbb4", "sofa balcao mesinha", "planta cabideiro guardachuva livros extintor telefone ventilador aquario"), S([21, 8, 28, 19], "Arquivo", "#b5b0a8", "estante estante", "arquivo caixa impressora extintor livros ventilador radio"),
  ] },
  { nome: "Praia", emoji: "🏖️", larg: 30, fundo: 20, ar: "#a8e6ff", estilo: "bambu", parede: ["#d9b36a", "#a9803c"], k: 0.93, salas: [
    S([0, 0, 14, 10], "Areia", "#f4dfa6", "rocha mesa", "guardasol espreguica areia balde bola concha caranguejo cooler"), S([14, 0, 30, 9], "Beira da água", "#e8d596", "lago rocha", "barquinho boia prancha ancora pedra tartaruga concha remos peixe"), S([0, 10, 10, 20], "Quiosque", "#d8a970", "balcao mesa mesa", "coco abacaxi cadeira melancia lixeira banquinho sorvete radio"),
    S([10, 10, 20, 20], "Coqueiral", "#d7d58c", "arvorona rocha", "palmeirinha barraca pedra tronco violao tambor almofada coco"), S([20, 9, 30, 20], "Aluguel", "#eccb8f", "estante balcao", "prancha boia guardasol bicicleta placa remos mala espreguica"),
  ] },
  { nome: "Base Espacial", emoji: "🚀", larg: 28, fundo: 20, ar: "#3a3f7a", estilo: "metal", parede: ["#c5cce0", "#7a86c8"], k: 1, salas: [
    S([0, 0, 11, 9], "Comando", "#8f9ac8", "painel painel mesao", "giratoria computador sirene telescopio globo antena caneca"), S([11, 0, 20, 9], "Hangar", "#7f88a8", "balcao", "foguete jipe pneu bateria cone tanque caixa"), S([20, 0, 28, 10], "Estufa", "#8fc79a", "feira balcao", "planta vaso regador ovoet cogumelo etzinho balde"),
    S([0, 9, 9, 20], "Dormitório", "#a89ad0", "capsula capsula beliche", "astronauta mala pufe almofada robo livros"), S([9, 9, 19, 20], "Cratera", "#b9a8b8", "rocha rocha", "meteoro pedracristal satelite etzinho ovoet bandeira jipe"), S([19, 10, 28, 20], "Laboratório", "#a9c6d8", "bancada mesa capsula", "microscopio pocao robo extintor tanque bateria pedracristal banquinho"),
  ] },
];
/** As coisas em que dá para virar em cada lugar. */
export const TIPOS = LUGARES.map((l) => [...new Set(l.salas.flatMap((s) => s.coisas))].map(numeroDe));

export const ALTO_PAREDE = 2.5, GROSSO = .15; // meia grossura
const longe = (x, z, l, d) => l.every((p) => Math.hypot(p[0] - x, p[1] - z) > d);
/** Um quarto de volta: 0 olha para +z, 8 para +x, 16 para -z, 24 para -x (de 32). */
const deitado = (rot) => rot % 16 === 8;

export function erguer(n, sm, Sorteio) {
  const L = LUGARES[n], s = new Sorteio(sm * 7919 + n * 104729 + 5), W = L.larg, D = L.fundo, dona = new Int8Array(W * D).fill(-1);
  L.salas.forEach((q, i) => { for (let z = q.r[1]; z < q.r[3]; z++) for (let x = q.r[0]; x < q.r[2]; x++) dona[z * W + x] = i; });
  const de = (x, z) => (x < 0 || z < 0 || x >= W || z >= D ? -1 : dona[z * W + x]);
  // As paredes ficam entre dois metros quadrados de salas diferentes. Cada par de salas vizinhas ganha uma porta, em lugar sorteado.
  const lados = new Map(), risca = (e, x, z, a, b) => { const k = Math.min(a, b) + ":" + Math.max(a, b) + ":" + e + ":" + (e ? x : z); (lados.get(k) ?? lados.set(k, []).get(k)).push(e ? z : x); };
  for (let z = 0; z <= D; z++) for (let x = 0; x < W; x++) { const a = de(x, z - 1), b = de(x, z); if (a !== b) risca(0, x, z, a, b); }
  for (let x = 0; x <= W; x++) for (let z = 0; z < D; z++) { const a = de(x - 1, z), b = de(x, z); if (a !== b) risca(1, x, z, a, b); }
  const paredes = [], portas = [];
  for (const [k, l] of lados) {
    const [a, , e, em] = k.split(":").map(Number); l.sort((p, q) => p - q); let vao = [];
    if (a >= 0 && l.length >= 4) { const larg = l.length >= 9 ? 3 : 2, i = s.int(1, l.length - 1 - larg); vao = l.slice(i, i + larg); const m = vao[0] + larg / 2; portas.push(e ? [em, m, larg] : [m, em, larg]); if (l.length >= 13) { const j = i > l.length / 2 ? s.int(1, 3) : l.length - 4, v2 = l.slice(j, j + 2); if (v2.every((q) => !vao.includes(q) && !vao.includes(q - 1) && !vao.includes(q + 1))) { vao = vao.concat(v2); portas.push(e ? [em, v2[0] + 1, 2] : [v2[0] + 1, em, 2]); } } }
    let ini = null, fim = null; const fecha = () => { if (ini !== null) paredes.push(e ? [em - GROSSO, 0, ini - GROSSO, em + GROSSO, 4, fim + GROSSO] : [ini - GROSSO, 0, em - GROSSO, fim + GROSSO, 4, em + GROSSO]); ini = null; };
    for (const q of l) { if (vao.includes(q)) { fecha(); continue; } if (ini === null || q !== fim) { fecha(); ini = q; } fim = q + 1; } fecha();
  }
  const moveis = [], ocupa = [], bate = (b, folga) => ocupa.some((o) => o[0] < b[2] + folga && o[2] > b[0] - folga && o[1] < b[3] + folga && o[3] > b[1] - folga);
  for (const [i, q] of L.salas.entries()) for (const nome of q.moveis) {
    const [w, h, d, onde, tampo] = MOVEIS[nome], [x0, z0, x1, z1] = q.r;
    for (let t = 0; t < 60; t++) {
      const rot = s.int(0, 3) * 8, lx = deitado(rot) ? d : w, lz = deitado(rot) ? w : d, f = GROSSO + .03; let x, z;
      if (onde === "p") { x = rot === 8 ? x0 + f + lx / 2 : rot === 24 ? x1 - f - lx / 2 : x0 + .6 + lx / 2 + s.real() * (x1 - x0 - lx - 1.2); z = rot === 0 ? z0 + f + lz / 2 : rot === 16 ? z1 - f - lz / 2 : z0 + .6 + lz / 2 + s.real() * (z1 - z0 - lz - 1.2); }
      else { x = x0 + 1.5 + lx / 2 + s.real() * Math.max(0, x1 - x0 - lx - 3); z = z0 + 1.5 + lz / 2 + s.real() * Math.max(0, z1 - z0 - lz - 3); }
      x = Math.round(x * 20) / 20; z = Math.round(z * 20) / 20; const b = [x - lx / 2, z - lz / 2, x + lx / 2, z + lz / 2];
      if (b[0] < x0 || b[1] < z0 || b[2] > x1 || b[3] > z1 || bate(b, onde === "p" ? .25 : 1.05) || !portas.every((p) => p[0] < b[0] - 1.6 || p[0] > b[2] + 1.6 || p[1] < b[1] - 1.6 || p[1] > b[3] + 1.6)) continue;
      ocupa.push(b); moveis.push({ nome, x, z, rot, w, h, d, b, tampo: tampo ? h : 0, sala: i, alto: h >= 2 }); break;
    }
  }
  const caixas = [...paredes, ...moveis.map((m) => [m.b[0], 0, m.b[1], m.b[2], m.alto ? 4 : m.h, m.b[3]])]; // no que é alto ninguém sobe
  const tapa = [...paredes, ...moveis.filter((m) => m.alto && m.nome !== "arvorona" && m.nome !== "mastro" && m.nome !== "coluna").map((m) => [m.b[0], 0, m.b[1], m.b[2], 4, m.b[3]])];
  const raios = [...paredes, ...moveis.map((m) => [m.b[0], m.tampo && !["balcao", "bancada", "fogao", "palco", "vitrine", "caixaloja", "feira"].includes(m.nome) ? m.h - .14 : 0, m.b[1], m.b[2], m.alto ? 4 : m.h, m.b[3]])];
  return { n, W, D, L, dona, paredes, portas, moveis, tapa, raios, T: new Terreno(caixas, W, D), salaEm: (x, z) => de(Math.floor(x), Math.floor(z)) };
}

/** As coisas soltas: { t tipo, x, z, y, rot, tom }. Tudo em passos de 5 cm e de 1/32 de volta, igual ao de quem se esconde. */
export function arrumar(P, s, quantas = 1) {
  const L = P.L, todas = [], q5 = (v) => Math.round(v * 20) / 20;
  const cabe = (t, x, z, y, folga = .12) => { const [r, h] = TAM[t]; if (P.T.dentro(x - r, y + .02, z - r, x + r, y + h, z + r).length) return false; return todas.every((o) => { const g = TAM[o.t][0] + r + folga; return Math.abs(o.x - x) > g || Math.abs(o.z - z) > g || o.y > y + h || o.y + TAM[o.t][1] < y; }); };
  L.salas.forEach((sala, i) => {
    const [x0, z0, x1, z1] = sala.r, area = (x1 - x0) * (z1 - z0), alvo = Math.round((area / 5.4) * quantas * (.9 + s.real() * .2)), minhas = [], mesas = P.moveis.filter((m) => m.sala === i && m.tampo && m.nome !== "palco");
    const porta = (x, z, r) => longe(x, z, P.portas, 1.15 + r);
    const poe = (t, x, z, y, rot, tom, folga) => { x = q5(x); z = q5(z); if (x - TAM[t][0] < x0 + .16 || z - TAM[t][0] < z0 + .16 || x + TAM[t][0] > x1 - .16 || z + TAM[t][0] > z1 - .16 || (!y && !porta(x, z, TAM[t][0])) || !cabe(t, x, z, y, folga)) return false; const o = { t, x, z, y, rot: ((Math.round(rot) % 32) + 32) % 32, tom }; todas.push(o); minhas.push(o); return true; };
    const parede = (t) => { const r = TAM[t][0], lado = s.int(0, 3), f = .2 + r + s.real() * .15; return lado === 0 ? [x0 + r + .3 + s.real() * (x1 - x0 - 2 * r - .6), z0 + f, 0] : lado === 1 ? [x0 + f, z0 + r + .3 + s.real() * (z1 - z0 - 2 * r - .6), 8] : lado === 2 ? [x0 + r + .3 + s.real() * (x1 - x0 - 2 * r - .6), z1 - f, 16] : [x1 - f, z0 + r + .3 + s.real() * (z1 - z0 - 2 * r - .6), 24]; };
    const grupo = (nome, so1) => {
      const t = numeroDe(nome), [, r, , onde, max] = COISAS[nome], n = so1 ? 1 : s.int(1, max), tom = s.int(0, 5); let modo = onde[s.int(0, onde.length - 1)], feitos = 0;
      if (modo === "c" && !mesas.length) modo = "p"; if (modo === "s" && (!mesas.length || s.real() < .3)) modo = "p"; if (modo !== "s" && onde === "s" && s.real() < .5) modo = "m";
      for (let v = 0; v < 26 && feitos < n; v++) {
        const tm = s.real() < .6 ? tom : s.int(0, 5), solto = s.real() < .3 ? s.int(-16, 15) : s.int(-1, 1);
        if (modo === "c") { const m = s.um(mesas), l = s.int(0, 3), a = m.b, x = l === 1 ? a[0] - r - .12 : l === 3 ? a[2] + r + .12 : a[0] + r + s.real() * (a[2] - a[0] - 2 * r), z = l === 0 ? a[1] - r - .12 : l === 2 ? a[3] + r + .12 : a[1] + r + s.real() * (a[3] - a[1] - 2 * r); if (poe(t, x, z, 0, [0, 8, 16, 24][l] + s.int(-2, 2), tm)) feitos++; }
        else if (modo === "s") { const m = s.um(mesas), x = m.b[0] + r + s.real() * (m.b[2] - m.b[0] - 2 * r), z = m.b[1] + r + s.real() * (m.b[3] - m.b[1] - 2 * r); if (m.b[2] - m.b[0] > 2 * r && m.b[3] - m.b[1] > 2 * r && poe(t, x, z, m.tampo, m.rot + solto, tm, .04)) feitos++; }
        else if (modo === "p") { let [x, z, rot] = parede(t); if (feitos) { const o = todas.at(-1), g = 2 * r + .13 + s.real() * .25; [x, z, rot] = o.rotP % 16 === 0 ? [o.x + g, o.z, o.rotP] : [o.x, o.z + g, o.rotP]; } if (poe(t, x, z, 0, rot + (Math.abs(solto) > 1 ? s.int(-4, 4) : solto), tm)) { todas.at(-1).rotP = rot; feitos++; } else if (feitos) break; }
        else { let x = x0 + .7 + s.real() * (x1 - x0 - 1.4), z = z0 + .7 + s.real() * (z1 - z0 - 1.4); if (feitos) { const o = todas.at(-1), g = 2 * r + .2 + s.real() * .5, a = s.real() * 6.283; x = o.x + Math.cos(a) * g; z = o.z + Math.sin(a) * g; } if (poe(t, x, z, 0, s.int(0, 31), tm)) feitos++; }
      }
    };
    for (const nome of s.embaralhar(sala.coisas)) for (let v = 0; v < 6; v++) { const n = todas.length; grupo(nome, true); if (todas.length > n) break; }
    for (let v = 0; v < 60 && minhas.length < alvo; v++) grupo(s.um(sala.coisas), false);
  });
  for (const o of todas) delete o.rotP;
  return liberar(P, todas);
}
/** Nenhuma coisa pode fechar um caminho: se fechou, sai. */
function liberar(P, todas) {
  // Tira a coisa que tampa a passagem: a que encosta na parte presa e na parte livre ao mesmo tempo.
  for (let v = 0; v < 40; v++) {
    const g = grade(P, todas); if (g.perdidas < .02) break; let pior = null, nota = 0;
    for (const o of todas) { if (o.y > .3 || TAM[o.t][1] < .3) continue; const r = TAM[o.t][0] + .8; let presas = 0, livres = 0; for (let z = o.z - r; z <= o.z + r; z += .25) for (let x = o.x - r; x <= o.x + r; x += .25) { const k = g.casa(x, z); if (g.presa[k]) presas++; else if (g.livre[k]) livres++; } if (Math.min(presas, livres) > nota) { nota = Math.min(presas, livres); pior = o; } }
    if (!pior) break; todas = todas.filter((o) => o !== pior);
  }
  return todas;
}
export const CASA = .5;
/** Por onde se anda, em casas de meio metro. */
export function grade(P, todas, raio = .33) {
  const w = P.W / CASA, h = P.D / CASA, livre = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) { const x = (k % w + .5) * CASA, z = (((k / w) | 0) + .5) * CASA; livre[k] = P.T.dentro(x - raio, .35, z - raio, x + raio, 1.5, z + raio).length ? 0 : 1; }
  for (const o of todas) { if (o.y > .3 || TAM[o.t][1] < .3) continue; const r = TAM[o.t][0] * .85 + raio; for (let b = Math.max(0, Math.floor((o.z - r) / CASA)); b <= Math.min(h - 1, (o.z + r) / CASA); b++) for (let a = Math.max(0, Math.floor((o.x - r) / CASA)); a <= Math.min(w - 1, (o.x + r) / CASA); a++) if (Math.abs((a + .5) * CASA - o.x) < r && Math.abs((b + .5) * CASA - o.z) < r) livre[b * w + a] = 0; }
  const casa = (x, z) => Math.max(0, Math.min(h - 1, Math.floor(z / CASA))) * w + Math.max(0, Math.min(w - 1, Math.floor(x / CASA)));
  const perto = (x, z) => { const k = casa(x, z); if (livre[k]) return k; let m = k, dm = 99; for (let q = 1; q < 7 && dm === 99; q++) for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) { const X = k % w + a, Z = ((k / w) | 0) + b; if (X < 0 || Z < 0 || X >= w || Z >= h || !livre[Z * w + X]) continue; const d = Math.hypot(a, b); if (d < dm) { dm = d; m = Z * w + X; } } return m; };
  /** A distância de cada casa até esta (-1 = não chega). Quem segue os números para baixo chega lá. */
  const espalhar = (ate) => { const d = new Int16Array(w * h).fill(-1), fila = new Int32Array(w * h); let n = 1; fila[0] = ate; d[ate] = 0; for (let i = 0; i < n; i++) { const k = fila[i], x = k % w; for (const [q, ok] of [[k - 1, x > 0], [k + 1, x < w - 1], [k - w, k >= w], [k + w, k < w * h - w]]) if (ok && livre[q] && d[q] < 0) { d[q] = d[k] + 1; fila[n++] = q; } } return d; };
  // Cantinho livre mas cercado de coisas não serve para ninguém nascer nem andar.
  const porta = P.portas.map((p) => perto(p[0], p[1])).map(espalhar), maior = porta.reduce((m, d) => (d.reduce((n, v) => n + (v >= 0), 0) > m.reduce((n, v) => n + (v >= 0), 0) ? d : m)); const presa = new Uint8Array(w * h); let havia = 0, perdidas = 0; for (let k = 0; k < w * h; k++) if (livre[k]) { havia++; if (maior[k] < 0) { livre[k] = 0; presa[k] = 1; perdidas++; } }
  return { w, h, livre, presa, perdidas: perdidas / havia, casa, perto, espalhar, meio: (k) => [(k % w + .5) * CASA, (((k / w) | 0) + .5) * CASA] };
}

/** De um metro quadrado se vê o outro? Só parede e móvel alto tapam. A conta é folgada: a coisa chega ao aparelho um pouco antes de aparecer na quina. */
export class Visao {
  constructor(P) { this.P = P; this.n = P.W * P.D; this.m = new Uint8Array(this.n * this.n); }
  casa(x, z) { const { W, D } = this.P; return Math.max(0, Math.min(D - 1, Math.floor(z))) * W + Math.max(0, Math.min(W - 1, Math.floor(x))); }
  ve(a, b) {
    if (a === b) return true; if (a > b) { const c = a; a = b; b = c; } const k = a * this.n + b; let v = this.m[k]; if (v) return v === 2;
    const W = this.P.W, ax = a % W, az = (a / W) | 0, bx = b % W, bz = (b / W) | 0; v = 1; const Q = [[.5, .5], [.2, .2], [.8, .2], [.2, .8], [.8, .8]];
    fora: for (const p of Q) for (const q of Q) if (!this.corta(ax + p[0], az + p[1], bx + q[0], bz + q[1])) { v = 2; break fora; }
    this.m[k] = v; return v === 2;
  }
  corta(x, z, X, Z) {
    const dx = X - x || 1e-9, dz = Z - z || 1e-9;
    for (const c of this.P.tapa) { let a = (c[0] - x) / dx, b = (c[3] - x) / dx; if (a > b) { const t = a; a = b; b = t; } let e = (c[2] - z) / dz, f = (c[5] - z) / dz; if (e > f) { const t = e; e = f; f = t; } if (e > a) a = e; if (f < b) b = f; if (a <= b && b >= 0 && a <= 1) return true; }
    return false;
  }
}
