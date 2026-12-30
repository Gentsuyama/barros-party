// Defenda o Bolo: tudo que é número e nome. Tempo em segundos, distância em metros. Igual na sala, no aparelho e nos robôs.
export const TIQUE = 50, FOTO = 2, S = 1000 / TIQUE; // ms por passo; um recado a cada 2 passos; passos por segundo
export const ATIRA = 1, ROLA = 2, HABIL = 4, RECARREGA = 8; // botões; a troca de arma vai nos bits 4 e 5 (0 nada, 1 a 3 o lugar)
export const VIDA = 100, BOLO = 1000, MAX_GENTE = 8, MAX_VIVOS = 84, MAX_OBRAS = 56;

/**
 * As armas. dano por bolinha, cad (segundos entre tiros), pente, rec (recarga), longe, leque (bolinhas) e abre (radianos),
 * fura (quantos atravessa), area (raio do estouro), lento/gelo (segundos), empurra (metros), cadeia (pulos do raio). preco em estrelas; onda em que aparece.
 */
const A = (nome, emoji, diz, preco, onda, m) => ({ nome, emoji, diz, preco, onda, dano: 10, cad: 0.3, pente: 12, rec: 1.2, longe: 22, leque: 1, abre: 0.02, fura: 0, area: 0, lento: 0, gelo: 0, empurra: 0, cadeia: 0, auto: true, ...m });
export const ARMAS = [
  A("Pistola de Jujuba", "🍬", "Sempre com você. Nunca acaba.", 0, 1, { dano: 13, cad: 0.34, pente: 14, rec: 0.9 }),
  A("Esguicho de Suco", "🧃", "Jato rápido, de perto.", 1, 1, { dano: 7, cad: 0.1, pente: 40, rec: 1.5, longe: 13, abre: 0.06, lento: 0.5 }),
  A("Pipoqueira", "🍿", "Muitas pipocas de uma vez. Ótima de perto.", 1, 1, { dano: 9, cad: 0.75, pente: 7, rec: 1.7, longe: 12, leque: 7, abre: 0.16, empurra: 0.5 }),
  A("Bisnaga de Mostarda", "🌭", "Boa em tudo.", 1, 1, { dano: 12, cad: 0.16, pente: 28, rec: 1.5, longe: 22, abre: 0.035 }),
  A("Martelo de Borracha", "🔨", "Acerta todos em volta. Não gasta nada.", 1, 2, { dano: 34, cad: 0.55, pente: 0, rec: 0, longe: 2.6, area: 2.6, empurra: 1.2, perto: true }),
  A("Lança-Bolhas", "🫧", "Deixa os monstrinhos bem lentos.", 1, 2, { dano: 15, cad: 0.42, pente: 14, rec: 1.4, longe: 16, area: 1.8, lento: 3 }),
  A("Bumerangue de Biscoito", "🍪", "Atravessa a fila inteira.", 2, 3, { dano: 30, cad: 0.7, pente: 0, rec: 0, longe: 15, fura: 20, abre: 0 }),
  A("Canudo de Mira", "🥤", "Longe e forte. Atravessa três.", 2, 3, { dano: 85, cad: 1.05, pente: 6, rec: 2, longe: 45, fura: 2, abre: 0 }),
  A("Secador Maluco", "💨", "Sopra todo mundo para trás.", 2, 4, { dano: 5, cad: 0.12, pente: 45, rec: 1.6, longe: 8, leque: 3, abre: 0.22, fura: 4, empurra: 0.45 }),
  A("Metralhadora de Ervilha", "🫛", "Uma chuva de ervilhas.", 2, 5, { dano: 11, cad: 0.08, pente: 80, rec: 2.6, longe: 22, abre: 0.07 }),
  A("Sorveteira", "🍦", "Congela quem encostar no jato.", 2, 5, { dano: 9, cad: 0.14, pente: 32, rec: 1.8, longe: 10, leque: 2, abre: 0.12, fura: 1, gelo: 0.7 }),
  A("Canhão de Melancia", "🍉", "Estoura e pega o grupo todo.", 3, 6, { dano: 62, cad: 1, pente: 5, rec: 2.2, longe: 24, area: 3 }),
  A("Raio de Arco-Íris", "🌈", "Pula de um monstrinho para outro.", 3, 7, { dano: 26, cad: 0.32, pente: 18, rec: 1.8, longe: 16, cadeia: 4, abre: 0 }),
  A("Foguete de Cenoura", "🥕", "O maior estouro de todos.", 3, 9, { dano: 170, cad: 1.6, pente: 3, rec: 3, longe: 32, area: 4.4, empurra: 1.5 }),
];
/** O sopro da nuvenzinha: de quem caiu e espera a próxima onda. Não está na loja. */
export const SOPRO = ARMAS.length;
ARMAS.push(A("Sopro da Nuvem", "☁️", "Empurra e atrasa.", 0, 1, { dano: 4, cad: 0.35, pente: 0, rec: 0, longe: 9, leque: 3, abre: 0.2, fura: 2, lento: 0.6, empurra: 0.4 }));
/** Acertar na cabeça machuca mais: quanto, e de que altura até que altura fica a cabeça (vezes o tamanho). */
export const CABECA = 1.5, CAB = [1.5, 2.2], OLHO = 1.62;
export const NIVEL_ARMA = [1, 1.45, 2], MAX_NIVEL = 3;
export const danoDaArma = (a, nivel) => ARMAS[a].dano * NIVEL_ARMA[nivel - 1];
export const precoMelhora = (a) => Math.max(1, ARMAS[a].preco);

/** O que se monta. tapa: segura os monstrinhos (eles têm de quebrar). Torre também tapa. Armadilha fica no chão. */
const O = (nome, emoji, tipo, preco, vida, diz, m = {}) => ({ nome, emoji, tipo, preco, vida, diz, tapa: tipo !== "chao", onda: 1, longe: 0, cad: 0, dano: 0, ...m });
export const OBRAS = [
  O("Almofadas", "🛋️", "muro", 20, 260, "Barata. Segura um pouco."),
  O("Muro de Livros", "📚", "muro", 45, 700, "Segura muito."),
  O("Cerca de Lápis", "✏️", "muro", 60, 380, "Espeta quem encosta.", { onda: 2, dano: 9 }),
  O("Cospe-Caroço", "🍒", "torre", 70, 240, "Acerta um de cada vez.", { longe: 11, cad: 0.55, dano: 13 }),
  O("Estoura-Pipoca", "🍿", "torre", 110, 240, "Estouro em grupo.", { onda: 2, longe: 9.5, cad: 1.5, dano: 24, area: 2.2 }),
  O("Geladeira Aberta", "🧊", "torre", 90, 300, "Deixa lentos os que passam perto.", { onda: 2, longe: 5.5, cad: 0.5, dano: 2, lento: 1 }),
  O("Ventilador", "🌀", "torre", 100, 240, "Empurra de volta.", { onda: 3, longe: 6.5, cad: 2, dano: 6, empurra: 2.6 }),
  O("Colmeia de Mel", "🐝", "torre", 120, 220, "Rápida. Prefere quem voa.", { onda: 3, longe: 13, cad: 0.25, dano: 7, voa: true }),
  O("Caixinha de Música", "🎵", "torre", 120, 260, "Cura quem está perto e apressa as torres.", { onda: 4, longe: 7, cad: 1, cura: 4 }),
  O("Torre Arco-Íris", "🌈", "torre", 200, 300, "O raio pula entre quatro.", { onda: 6, longe: 12, cad: 1, dano: 30, cadeia: 3 }),
  O("Chiclete no Chão", "🩷", "chao", 25, 0, "Gruda e atrasa.", { lento: 0.4 }),
  O("Casca de Banana", "🍌", "chao", 40, 0, "Quem pisa escorrega.", { cad: 3, tonto: 1.6, dano: 12 }),
  O("Chão de Bloquinhos", "🧱", "chao", 55, 0, "Dói a cada passo.", { onda: 2, dano: 11, cad: 0.5 }),
  O("Mola Maluca", "🪀", "chao", 80, 0, "Joga longe.", { onda: 3, cad: 3.5, empurra: 7, dano: 20 }),
  O("Purê Surpresa", "🥔", "chao", 100, 0, "Estoura, e arma de novo sozinho.", { onda: 5, cad: 9, area: 3, dano: 90 }),
];
export const NIVEL_OBRA = [1, 1.6, 2.4];
export const precoObra = (o, nivel, oficina) => Math.round(OBRAS[o].preco * (nivel === 1 ? 1 : nivel === 2 ? 0.8 : 1.3) * (oficina ? 0.8 : 1));
export const vidaObra = (o, nivel) => Math.round(OBRAS[o].vida * NIVEL_OBRA[nivel - 1]);
export const devolve = (c) => Math.round(OBRAS[c.o].preco * [0, 0.7, 1.2, 2][c.nv]);

/** Os ofícios. cada: segundos até poder de novo. */
export const OFICIOS = [
  { nome: "Cozinha", emoji: "🧑‍🍳", hab: "Lanche", cada: 28, diz: "Lanche: cura quem está perto e levanta quem caiu.", sempre: "Levanta os amigos duas vezes mais rápido." },
  { nome: "Oficina", emoji: "🔧", hab: "Turbina", cada: 32, diz: "Turbina: as torres perto ficam duas vezes mais rápidas.", sempre: "Monta mais barato e conserta o que está perto." },
  { nome: "Esporte", emoji: "⚽", hab: "Chutão", cada: 18, diz: "Chutão: joga longe e deixa tontos os que estão perto.", sempre: "Corre mais e aguenta mais." },
  { nome: "Mágica", emoji: "🪄", hab: "Estátua", cada: 30, diz: "Estátua: congela todos em volta por 4 segundos.", sempre: "Recarrega mais rápido." },
  { nome: "Pontaria", emoji: "🎯", hab: "Olho Vivo", cada: 26, diz: "Olho Vivo: dano em dobro por 6 segundos.", sempre: "Acerta um pouco mais forte." },
];

/**
 * Os monstrinhos. vel em m/s; dano por mordida; cad segundos entre mordidas; r raio; vale moedas; onda em que aparece; custo no orçamento da onda.
 * Jeitos: pula (passa por cima das barricadas), voa, cospe (alcance), casca (tira isto de cada tiro), parte (quantos nascem), cura, roe (procura as montagens),
 * doce e e: do que o corpo é feito e o tamanho dele (doces.js). rouba, some (só aparece de perto), cava (vem por baixo), bomba, batuque (apressa os outros), escudo (protege os outros).
 */
const M = (nome, emoji, cor, hp, vel, dano, r, vale, onda, custo, diz, m = {}) => ({ nome, emoji, cor, hp, vel, dano, r, vale, onda, custo, diz, cad: 1, ...m });
export const MONSTROS = [
  M("Biscoitinho", "🍪", "#b5672c", 40, 1.7, 8, 0.45, 4, 1, 1, "Vem andando, sem pressa.", { doce: "biscoito", e: 0.8 }),
  M("Bala Veloz", "🍬", "#ff8a1f", 24, 3.6, 6, 0.36, 4, 2, 1, "Pequena e muito rápida.", { doce: "caramelo", e: 0.7 }),
  M("Brigadeirão", "🟤", "#7a3a1c", 210, 1.15, 22, 0.8, 12, 3, 4, "Lento, mas aguenta muito.", { cad: 1.4, doce: "chocolate", e: 1.4 }),
  M("Pula-Jujuba", "🐻", "#1fbf7a", 48, 2.3, 9, 0.45, 6, 3, 2, "Pula por cima das barricadas.", { pula: 1, doce: "jujuba", e: 0.75 }),
  M("Algodão Voador", "🎈", "#ff8fc0", 34, 2.2, 7, 0.42, 6, 4, 2, "Voa por cima de tudo.", { voa: 1, doce: "marsh", e: 0.62 }),
  M("Cospe-Calda", "🍯", "#e08a12", 52, 1.6, 9, 0.48, 7, 4, 2, "Cospe calda de longe.", { cospe: 8, cad: 1.8, doce: "caramelo", e: 0.85 }),
  M("Casca de Chocolate", "🍫", "#8a4a22", 90, 1.4, 12, 0.6, 9, 5, 3, "A casca segura tiro fraco. Use arma forte.", { casca: 6, doce: "chocolate", e: 1 }),
  M("Gelatina Tripla", "🍇", "#c22fd0", 80, 1.6, 10, 0.62, 6, 5, 3, "Vira três pequenas quando estoura.", { parte: 3, doce: "jujuba", e: 0.95 }),
  M("Gelatininha", "🫐", "#e070ff", 18, 2.6, 5, 0.3, 1, 99, 0, "Pedaço da Gelatina Tripla.", { doce: "jujuba", e: 0.5 }),
  M("Doutor Menta", "💚", "#26b36a", 60, 1.6, 4, 0.45, 9, 6, 3, "Cura os outros. Acerte ele primeiro.", { cura: 9, doce: "bengala", e: 0.82 }),
  M("Rói-Biscoito", "🦫", "#8a4a20", 70, 2, 26, 0.5, 8, 6, 3, "Corre para roer as torres.", { roe: 1, doce: "biscoito", e: 0.85 }),
  M("Caramelo Ladrão", "🦝", "#c9761a", 46, 3, 3, 0.42, 14, 7, 2, "Rouba moedas do time e foge.", { rouba: 12, doce: "caramelo", e: 0.75 }),
  M("Suspiro", "👻", "#ffe3ee", 44, 2, 11, 0.45, 8, 7, 2, "Só aparece quando chega perto.", { some: 1, doce: "marsh", e: 0.8 }),
  M("Trufa da Terra", "🕳️", "#84451f", 75, 2.2, 13, 0.5, 9, 8, 3, "Vem por baixo da neve.", { cava: 1, doce: "chocolate", e: 0.85 }),
  M("Bombom", "💥", "#d9202e", 40, 2.9, 60, 0.45, 7, 8, 2, "Corre e estoura em calda.", { bomba: 2.6, doce: "jujuba", e: 0.75 }),
  M("Batuque de Hortelã", "🥁", "#e2304a", 95, 1.6, 8, 0.5, 11, 9, 3, "O batuque deixa os outros rápidos.", { batuque: 1, doce: "bengala", e: 0.9 }),
  M("Guarda-Chuva Doce", "☂️", "#2f8fe8", 120, 1.5, 8, 0.52, 11, 10, 4, "Protege quem está em volta.", { escudo: 1, doce: "bengala", e: 0.9 }),
  // os chefões
  M("Rei Pudim", "👑", "#e0962a", 1500, 1.05, 40, 1.5, 120, 5, 0, "Solta biscoitinhos pelo caminho.", { chefe: 1, cad: 1.6 }),
  M("Dona Batedeira", "🌪️", "#ff8fb8", 1350, 1.5, 34, 1.3, 120, 5, 0, "Gira e atropela. Saia da frente.", { chefe: 2, cad: 0.9 }),
  M("Dragão de Goma", "🐉", "#e2574c", 1250, 1.5, 26, 1.4, 120, 5, 0, "Voa e cospe balas de goma.", { chefe: 3, voa: 1, cospe: 10, cad: 1.7 }),
  M("Polvo Panqueca", "🐙", "#e8a13c", 1500, 1.1, 30, 1.5, 120, 5, 0, "Joga calda e desliga as torres.", { chefe: 4, cad: 1.4 }),
  M("Bolorento", "🧁", "#7f8c5a", 1800, 1, 46, 1.6, 150, 5, 0, "O bolo do contra. Chama ajuda e se cura.", { chefe: 5, cad: 1.5 }),
];
export const GELEINHA = 8, CHEFES = [17, 18, 19, 20, 21];

export const NIVEIS = [
  { nome: "Fácil", hp: 0.72, qtd: 0.72, dano: 0.6, moedas: 1.25, bolos: 2, espera: 90 },
  { nome: "Normal", hp: 1, qtd: 1, dano: 1, moedas: 1, bolos: 1, espera: 75 },
  { nome: "Difícil", hp: 1.35, qtd: 1.3, dano: 1.35, moedas: 0.95, bolos: 0, espera: 60 },
];
export const SINAIS = ["Socorro!", "Venham aqui!", "Monta aqui!", "Boa!", "Obrigado!", "Cuidado!", "Estou pronto!", "Vamos juntos!"];
