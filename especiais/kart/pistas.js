// As pistas do Kart de Massinha: 12 para correr e 3 arenas. Tudo desenhado por nós. Aqui só há contas que dão igual em todo aparelho
// (soma, vezes e raiz): a sala e os celulares montam a mesma pista a partir destes números. Distâncias em metros; `f` é a fração da volta (0 a 1).
// Curva: uma linha fechada que passa pelos pontos [x, z, altura]. Lado positivo = direita de quem corre.
export const VAO = 2; // metros entre duas amostras da linha
const Q = (v) => Math.round(v * 1024) / 1024;

export const PISOS = { asfalto: 0, areia: 1, gelo: 2, terra: 3, madeira: 4, doce: 5, metal: 6, pedra: 7, neon: 8 };
/** caixas: filas de caixas de poder; turbos: [f, lado]; rampas: [f, metros, altura]; vaos: [f, metros]; bordas: [de, até, "vazio" | "muro"]; pisos: [de, até, piso]. */
export const PISTAS = [
  { id: "praia", nome: "Praia do Caranguejo", emoji: "🏖️", voltas: 3, l: 7, beira: 4.5, piso: "areia", facil: 1,
    pts: [[-10, 100, 1], [40, 102, 1], [92, 84, 1], [112, 40, 2], [86, 2, 3], [98, -44, 2], [70, -88, 1], [14, -92, 1], [-20, -56, 2], [-58, -40, 4], [-92, -66, 3], [-122, -34, 1], [-114, 24, 1], [-74, 42, 1], [-58, 80, 1]],
    caixas: [0.13, 0.42, 0.7], turbos: [[0.06, 0], [0.33, -0.5], [0.56, 0.4], [0.86, 0]], rampas: [[0.62, 7, 1.5]],
    atalhos: [{ de: 0.37, ate: 0.57, l: 4, piso: "madeira", pts: [[60, -58, 2], [22, -44, 3]] }],
    perigos: [{ t: "cruza", f: 0.2, forma: "caranguejo", per: 150, r: 1.1 }, { t: "cruza", f: 0.5, forma: "caranguejo", per: 130, r: 1.1 }, { t: "cruza", f: 0.79, forma: "caranguejo", per: 170, r: 1.1, fase: 40 }, { t: "poca", f: 0.93, lat: 0.5, tipo: "lama" }] },
  { id: "fazenda", nome: "Fazenda da Vovó", emoji: "🐄", voltas: 3, l: 6.8, beira: 4.5, piso: "terra", facil: 1,
    pts: [[0, 88, 1], [52, 90, 1], [96, 70, 2], [104, 26, 4], [64, 6, 6], [40, -26, 5], [72, -62, 3], [46, -100, 1], [-10, -94, 1], [-26, -54, 2], [-22, -10, 4], [-52, 18, 4], [-88, -6, 3], [-122, 14, 2], [-112, 62, 1], [-60, 84, 1]],
    caixas: [0.12, 0.38, 0.66, 0.9], turbos: [[0.05, 0.4], [0.47, 0], [0.8, -0.4]], rampas: [[0.29, 7, 1.6], [0.555, 6, 1.3]],
    atalhos: [{ de: 0.385, ate: 0.585, l: 4, piso: "madeira", pts: [[44, -58, 3.4], [6, -50, 3]] }],
    perigos: [{ t: "cruza", f: 0.17, forma: "vaca", per: 260, r: 1.5 }, { t: "cruza", f: 0.44, forma: "galinha", per: 110, r: 0.9 }, { t: "cruza", f: 0.61, forma: "porco", per: 150, r: 1.1 }, { t: "poca", f: 0.35, lat: -0.4, tipo: "lama" }, { t: "poca", f: 0.94, lat: 0.45, tipo: "lama" }] },
  { id: "cidade", nome: "Centro da Buzina", emoji: "🏙️", voltas: 3, l: 7, beira: 2.6, piso: "asfalto", facil: 2, borda: "muro",
    pts: [[0, 96, 0.6], [58, 96, 0.6], [92, 90, 0.6], [100, 58, 0.6], [100, 14, 0.6], [84, -10, 0.6], [44, -12, 1], [16, -26, 2], [14, -66, 4], [-8, -94, 5], [-52, -96, 4], [-86, -84, 2.4], [-96, -46, 0.8], [-78, -18, 0.6], [-44, -8, 0.6], [-30, 20, 0.6], [-48, 46, 0.6], [-92, 48, 0.6], [-104, 72, 0.6], [-88, 95, 0.6]],
    caixas: [0.16, 0.44, 0.64, 0.88], turbos: [[0.07, 0], [0.24, 0.4], [0.5, -0.3], [0.95, 0]], rampas: [[0.535, 8, 1.7]],
    atalhos: [{ de: 0.265, ate: 0.41, l: 4, piso: "metal", pts: [[48, -34, 1.6], [30, -54, 3]] }],
    perigos: [{ t: "cruza", f: 0.2, forma: "taxi", per: 190, r: 1.8, reto: 1 }, { t: "cruza", f: 0.6, forma: "taxi", per: 170, r: 1.8, reto: 1, fase: 60 }, { t: "poca", f: 0.33, lat: 0.3, tipo: "oleo" }, { t: "poca", f: 0.78, lat: -0.4, tipo: "oleo" }, { t: "cruza", f: 0.84, forma: "patinho", per: 120, r: 0.9 }] },
  { id: "neve", nome: "Montanha do Pinguim", emoji: "🐧", voltas: 3, l: 7.2, beira: 4, piso: "gelo", facil: 2,
    pts: [[0, 86, 1], [48, 92, 2], [92, 72, 5], [108, 28, 9], [92, -16, 12], [54, -30, 13], [22, -8, 12], [-12, -4, 10], [-26, -40, 8], [2, -74, 6], [-24, -106, 4], [-72, -98, 3], [-98, -58, 2], [-84, -14, 1.5], [-106, 26, 1], [-94, 68, 1], [-48, 80, 1]],
    caixas: [0.11, 0.36, 0.6, 0.85], turbos: [[0.05, 0], [0.19, 0], [0.45, 0.4], [0.76, 0]], rampas: [[0.4, 7, 1.4], [0.69, 7, 1.6]],
    pisos: [[0.02, 0.3, "asfalto"], [0.5, 0.58, "asfalto"], [0.8, 0.9, "asfalto"]],
    atalhos: [{ de: 0.15, ate: 0.345, l: 3.8, piso: "gelo", pts: [[78, 40, 7.5], [62, 8, 10.5]] }],
    perigos: [{ t: "rola", de: 0.18, ate: 0.33, forma: "bolaNeve", per: 210, lat: -0.35, r: 1.5 }, { t: "rola", de: 0.2, ate: 0.33, forma: "bolaNeve", per: 250, lat: 0.45, r: 1.5, fase: 120 }, { t: "cruza", f: 0.55, forma: "pinguim", per: 120, r: 0.9 }, { t: "cruza", f: 0.88, forma: "pinguim", per: 140, r: 0.9 }] },
  { id: "vulcao", nome: "Vulcão Pipoca", emoji: "🌋", voltas: 3, l: 6.8, beira: 3, piso: "pedra", facil: 3,
    pts: [[0, 90, 3], [50, 94, 3], [94, 74, 4], [102, 32, 6], [70, 10, 8], [66, -30, 9], [98, -62, 7], [74, -100, 5], [24, -96, 4], [-6, -62, 5], [-44, -58, 6], [-74, -88, 6], [-112, -66, 5], [-108, -18, 4], [-68, 0, 4], [-56, 32, 4], [-88, 58, 3], [-62, 90, 3]],
    caixas: [0.1, 0.33, 0.58, 0.83], turbos: [[0.05, -0.4], [0.22, 0], [0.43, 0.3], [0.9, 0]], rampas: [[0.5, 8, 2]], vaos: [[0.5, 9]],
    bordas: [[0.16, 0.3, "vazio"], [0.48, 0.56, "vazio"], [0.66, 0.76, "vazio"]],
    atalhos: [{ de: 0.735, ate: 0.875, l: 3.8, piso: "pedra", pts: [[-92, 14, 4.4], [-100, 40, 3.8]] }],
    perigos: [{ t: "jato", f: 0.14, lat: -0.45, r: 2, per: 120, dur: 40 }, { t: "jato", f: 0.37, lat: 0.45, r: 2, per: 130, dur: 40, fase: 50 }, { t: "jato", f: 0.62, lat: 0, r: 2, per: 125, dur: 38, fase: 80 }, { t: "rola", de: 0.24, ate: 0.4, forma: "pedraFogo", per: 230, lat: 0, r: 1.4 }] },
  { id: "floresta", nome: "Bosque dos Cogumelos", emoji: "🍄", voltas: 3, l: 6.6, beira: 4.5, piso: "terra", facil: 2,
    pts: [[0, 92, 1], [46, 96, 1], [84, 80, 2], [92, 42, 3], [58, 24, 3], [30, 0, 4], [52, -32, 5], [94, -40, 5], [108, -76, 4], [72, -104, 3], [22, -98, 2], [-14, -78, 2], [-32, -42, 3], [-70, -34, 3], [-88, -70, 3], [-122, -58, 2], [-124, -8, 2], [-86, 14, 1.4], [-92, 54, 1], [-56, 84, 1]],
    caixas: [0.11, 0.35, 0.58, 0.82], turbos: [[0.05, 0.3], [0.28, 0], [0.52, -0.3], [0.73, 0]], rampas: [[0.47, 6, 1.4]],
    atalhos: [{ de: 0.15, ate: 0.375, l: 3.8, piso: "madeira", pts: [[102, 30, 3.2], [106, -8, 4.4]] }],
    perigos: [{ t: "mola", f: 0.24, lat: 0.5, r: 1.7 }, { t: "mola", f: 0.65, lat: -0.4, r: 1.7 }, { t: "mola", f: 0.9, lat: 0.3, r: 1.7 }, { t: "fixo", f: 0.32, lat: -0.35, forma: "toco", r: 1.1 }, { t: "fixo", f: 0.77, lat: 0.35, forma: "toco", r: 1.1 }, { t: "cruza", f: 0.55, forma: "ourico", per: 140, r: 0.9 }, { t: "cruza", f: 0.86, forma: "ourico", per: 120, r: 0.9 }] },
  { id: "deserto", nome: "Deserto do Camelo", emoji: "🐪", voltas: 3, l: 7.2, beira: 5, piso: "asfalto", facil: 1,
    pts: [[0, 84, 1], [54, 88, 1], [104, 72, 2], [126, 30, 4], [102, -8, 6], [58, -14, 6], [36, -46, 4], [62, -84, 2], [30, -112, 1], [-22, -100, 1], [-38, -58, 2], [-20, -18, 3], [-46, 10, 4], [-86, -4, 4], [-106, -40, 3], [-140, -30, 2], [-142, 26, 1], [-104, 62, 1], [-54, 78, 1]],
    caixas: [0.1, 0.34, 0.6, 0.86], turbos: [[0.05, 0], [0.17, 0.4], [0.45, 0], [0.92, -0.3]], rampas: [[0.265, 8, 1.8], [0.66, 7, 1.5]],
    pisos: [[0.36, 0.46, "areia"], [0.72, 0.8, "areia"]],
    atalhos: [{ de: 0.52, ate: 0.66, l: 4, piso: "pedra", pts: [[-66, -54, 3], [-76, -26, 4]] }],
    perigos: [{ t: "cruza", f: 0.14, forma: "bolaMato", per: 110, r: 1.1 }, { t: "cruza", f: 0.41, forma: "camelo", per: 280, r: 1.6 }, { t: "cruza", f: 0.82, forma: "bolaMato", per: 120, r: 1.1, fase: 30 }, { t: "vento", de: 0.7, ate: 0.8, fx: 3.2 }] },
  { id: "mar", nome: "Fundo do Mar", emoji: "🐙", voltas: 3, l: 7, beira: 4.5, piso: "areia", facil: 2,
    pts: [[0, 94, 2], [50, 98, 2], [90, 78, 3], [88, 38, 5], [50, 26, 6], [38, -8, 7], [72, -34, 7], [112, -30, 6], [126, -70, 4], [90, -104, 3], [38, -100, 3], [6, -70, 4], [-30, -62, 6], [-64, -88, 6], [-106, -82, 5], [-122, -40, 4], [-92, -8, 3], [-46, -14, 3], [-24, 16, 3], [-50, 44, 2], [-98, 44, 2], [-108, 80, 2], [-60, 96, 2]],
    caixas: [0.09, 0.31, 0.55, 0.8], turbos: [[0.045, 0], [0.25, 0.3], [0.49, 0], [0.7, -0.3], [0.94, 0.3]], rampas: [[0.58, 7, 1.6]],
    atalhos: [{ de: 0.655, ate: 0.835, l: 4, piso: "madeira", pts: [[-134, 0, 4], [-136, 34, 3]] }],
    perigos: [{ t: "jato", f: 0.21, lat: 0.4, r: 1.9, per: 110, dur: 45, leve: 1 }, { t: "jato", f: 0.43, lat: -0.4, r: 1.9, per: 120, dur: 45, leve: 1, fase: 40 }, { t: "vento", de: 0.37, ate: 0.46, fx: -3.4 }, { t: "cruza", f: 0.63, forma: "polvo", per: 240, r: 1.5 }, { t: "cruza", f: 0.88, forma: "tartaruga", per: 220, r: 1.3 }] },
  { id: "castelo", nome: "Castelo do Soluço", emoji: "🏰", voltas: 3, l: 6.6, beira: 2.4, piso: "pedra", facil: 3, borda: "muro",
    pts: [[0, 92, 2], [46, 94, 2], [84, 84, 2], [96, 50, 3], [82, 16, 5], [48, 8, 7], [16, -10, 8], [14, -48, 8], [44, -74, 7], [40, -108, 5], [-4, -118, 4], [-44, -102, 4], [-58, -66, 5], [-86, -48, 6], [-114, -62, 6], [-138, -30, 5], [-120, 10, 4], [-78, 10, 3], [-46, 34, 2.6], [-66, 66, 2], [-46, 90, 2]],
    caixas: [0.1, 0.34, 0.58, 0.83], turbos: [[0.05, 0], [0.26, -0.3], [0.47, 0], [0.72, 0.3]], rampas: [[0.535, 7, 1.8]], vaos: [[0.535, 8]],
    bordas: [[0.51, 0.59, "vazio"], [0.28, 0.36, "vazio"]],
    atalhos: [{ de: 0.09, ate: 0.27, l: 3.8, piso: "madeira", pts: [[62, 62, 3.4], [50, 34, 5.4]] }],
    perigos: [{ t: "jato", f: 0.16, lat: 0, r: 2.1, per: 130, dur: 42 }, { t: "jato", f: 0.42, lat: 0.45, r: 2.1, per: 115, dur: 40, fase: 30 }, { t: "cruza", f: 0.64, forma: "fantasma", per: 160, r: 1.2 }, { t: "cruza", f: 0.78, forma: "fantasma", per: 140, r: 1.2, fase: 60 }, { t: "rola", de: 0.84, ate: 0.95, forma: "barril", per: 170, lat: 0.3, r: 1.1 }] },
  { id: "espaco", nome: "Estação da Lua", emoji: "🚀", voltas: 3, l: 7, beira: 2.5, piso: "metal", facil: 3, borda: "vazio", leve: 1,
    pts: [[0, 88, 8], [52, 94, 8], [100, 76, 9], [118, 32, 11], [88, 2, 13], [46, 10, 14], [16, -14, 14], [34, -52, 13], [80, -62, 11], [98, -100, 9], [54, -124, 8], [0, -110, 8], [-24, -72, 9], [-64, -62, 10], [-102, -84, 10], [-138, -56, 9], [-130, -10, 8], [-90, 8, 8], [-74, 46, 8], [-50, 80, 8]],
    caixas: [0.1, 0.32, 0.59, 0.8], turbos: [[0.05, 0], [0.2, 0], [0.44, 0.3], [0.69, 0], [0.9, -0.3]], rampas: [[0.24, 8, 1.8], [0.54, 8, 1.8]], vaos: [[0.24, 12], [0.54, 12]],
    bordas: [[0.93, 1, "muro"], [0, 0.1, "muro"], [0.28, 0.44, "muro"], [0.66, 0.82, "muro"]], pisos: [[0.44, 0.56, "neon"], [0.84, 0.92, "neon"]],
    atalhos: [{ de: 0.415, ate: 0.64, l: 3.8, piso: "neon", pts: [[70, -90, 10.5], [20, -90, 9.5]] }],
    perigos: [{ t: "cruza", f: 0.15, forma: "disco", per: 170, r: 1.6 }, { t: "rola", de: 0.41, ate: 0.51, forma: "meteoro", per: 200, lat: -0.3, r: 1.4 }, { t: "esteira", de: 0.72, ate: 0.77, v: 7 }, { t: "cruza", f: 0.87, forma: "disco", per: 150, r: 1.6, fase: 50 }] },
  { id: "doces", nome: "Vale do Brigadeiro", emoji: "🍭", voltas: 3, l: 7, beira: 4.5, piso: "doce", facil: 1,
    pts: [[0, 90, 1], [52, 92, 1], [98, 78, 2], [116, 38, 3], [96, 0, 4], [54, -4, 5], [30, -34, 5], [52, -70, 4], [28, -104, 3], [-22, -104, 2], [-52, -74, 2], [-36, -34, 3], [-54, -2, 4], [-94, -14, 4], [-130, 6, 3], [-124, 50, 2], [-80, 58, 1], [-46, 80, 1]],
    caixas: [0.11, 0.35, 0.6, 0.86], turbos: [[0.05, 0], [0.22, -0.4], [0.46, 0.3], [0.92, 0]], rampas: [[0.41, 7, 1.6]],
    atalhos: [{ de: 0.45, ate: 0.6, l: 4, piso: "madeira", pts: [[14, -82, 3.2], [-20, -76, 3]] }],
    perigos: [{ t: "mola", f: 0.18, lat: -0.4, r: 1.8 }, { t: "mola", f: 0.52, lat: 0.4, r: 1.8 }, { t: "mola", f: 0.77, lat: 0, r: 1.8 }, { t: "poca", f: 0.29, lat: 0.4, tipo: "calda" }, { t: "poca", f: 0.65, lat: -0.4, tipo: "calda" }, { t: "cruza", f: 0.82, forma: "ursinho", per: 150, r: 1 }] },
  { id: "parque", nome: "Parque da Pipoca", emoji: "🎡", voltas: 3, l: 6.8, beira: 3.4, piso: "madeira", facil: 2,
    pts: [[0, 96, 1], [48, 98, 1], [86, 84, 1], [98, 48, 2], [72, 22, 4], [84, -14, 7], [116, -40, 9], [100, -80, 9], [56, -88, 7], [34, -56, 5], [6, -34, 4], [-28, -52, 4], [-40, -92, 5], [-82, -108, 6], [-114, -78, 5], [-98, -40, 3], [-60, -22, 2], [-54, 14, 1.4], [-92, 32, 1], [-104, 70, 1], [-60, 92, 1]],
    caixas: [0.1, 0.33, 0.57, 0.82], turbos: [[0.05, 0], [0.24, 0], [0.5, -0.3], [0.67, 0.3], [0.93, 0]], rampas: [[0.36, 8, 1.9], [0.745, 6, 1.3]],
    pisos: [[0, 0.12, "asfalto"], [0.44, 0.56, "asfalto"], [0.8, 1, "asfalto"]],
    atalhos: [{ de: 0.4, ate: 0.57, l: 3.8, piso: "madeira", pts: [[26, -92, 6.4], [-6, -96, 5.6]] }],
    perigos: [{ t: "roda", f: 0.15, forma: "xicara", per: 130, raio: 3.4, r: 1.3 }, { t: "cruza", f: 0.47, forma: "batebate", per: 130, r: 1.4 }, { t: "cruza", f: 0.62, forma: "batebate", per: 110, r: 1.4, fase: 50 }, { t: "roda", f: 0.88, forma: "xicara", per: 150, raio: 3.4, r: 1.3 }] },
];

/** Arenas da batalha de balões: chão plano com muro em volta, e coisas no meio para dar a volta. */
export const ARENAS = [
  { id: "sorvete", nome: "Praça do Sorvete", emoji: "🍦", cenario: "doces", arena: true, piso: "doce", w: 44, h: 44,
    pedras: [[0, 0, 5, "bolo"], [-22, -20, 3, "donut"], [22, 20, 3, "donut"], [-22, 20, 3, "cupcake"], [22, -20, 3, "cupcake"], [0, -28, 2.4, "pudim"], [0, 28, 2.4, "pudim"]], molas: [[-32, 0], [32, 0]], turbos: [[-12, 32, 0], [12, -32, 0]] },
  { id: "conves", nome: "Convés do Navio", emoji: "⛵", cenario: "praia", arena: true, piso: "madeira", w: 34, h: 54,
    pedras: [[0, -24, 3, "coqueiro"], [0, 24, 3, "coqueiro"], [-15, 0, 2.6, "barrilzao"], [15, 0, 2.6, "barrilzao"], [-18, -38, 2.4, "caixotao"], [18, 38, 2.4, "caixotao"], [18, -38, 2.4, "caixotao"], [-18, 38, 2.4, "caixotao"]], molas: [[0, 0], [0, 44], [0, -44]], turbos: [[-26, -18, 0], [26, 18, 0]] },
  { id: "cratera", nome: "Cratera da Lua", emoji: "🌙", cenario: "espaco", arena: true, leve: 1, piso: "metal", w: 46, h: 46,
    pedras: [[-16, -12, 3.4, "meteorao"], [18, -14, 3.4, "meteorao"], [0, 20, 4, "domo"], [-30, 24, 2.6, "meteorao"], [32, 22, 2.6, "meteorao"], [0, -34, 2.6, "cristal"]], molas: [[0, 0], [-34, -4], [34, 2]], turbos: [[0, -20, 1], [-16, 34, 1]] },
];
export const TODAS = [...PISTAS, ...ARENAS];

const cr = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3); };
/** Reparte a curva em amostras de tamanho igual. Devolve {n, x, z, y, tx, tz, g (rumo, 65536 por volta), c (curva, 1/raio com sinal: direita positivo), passo}. */
function repartir(pts, fechada) {
  const m = pts.length, fino = [], em = (i) => (fechada ? pts[(i + m) % m] : pts[Math.max(0, Math.min(m - 1, i))]);
  for (let i = 0; i < (fechada ? m : m - 1); i++) for (let k = 0; k < 24; k++) { const [a, b, c, d] = [em(i - 1), em(i), em(i + 1), em(i + 2)], t = k / 24; fino.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), cr(a[2], b[2], c[2], d[2], t)]); }
  fino.push(fechada ? fino[0] : pts[m - 1]);
  let total = 0; const ac = [0]; for (let i = 1; i < fino.length; i++) { const dx = fino[i][0] - fino[i - 1][0], dz = fino[i][1] - fino[i - 1][1]; total += Math.sqrt(dx * dx + dz * dz); ac.push(total); }
  const n = Math.max(4, Math.round(total / VAO)), passo = total / (fechada ? n : n - 1), r = { n, passo: Q(passo), x: [], z: [], y: [], tx: [], tz: [], g: [], c: [] };
  for (let i = 0, k = 1; i < n; i++) { const s = Math.min(total, i * passo); while (k < ac.length - 1 && ac[k] < s) k++; const t = (s - ac[k - 1]) / (ac[k] - ac[k - 1] || 1); for (const [q, e] of [["x", 0], ["z", 1], ["y", 2]]) r[q].push(Q(fino[k - 1][e] + (fino[k][e] - fino[k - 1][e]) * t)); }
  const viz = (i) => (fechada ? (i + n) % n : Math.max(0, Math.min(n - 1, i)));
  for (let i = 0; i < n; i++) { const a = viz(i - 1), b = viz(i + 1), dx = r.x[b] - r.x[a], dz = r.z[b] - r.z[a], l = Math.sqrt(dx * dx + dz * dz) || 1; r.tx.push(Q(dx / l)); r.tz.push(Q(dz / l)); r.g.push(rumo(dx, dz)); }
  for (let i = 0; i < n; i++) { const a = viz(i - 2), b = viz(i + 2); r.c.push(Q((r.tx[a] * -r.tz[b] + r.tz[a] * r.tx[b]) * -1 / (4 * passo))); }
  return r;
}
/** O rumo de um vetor: 0 olha para +z, um quarto de volta olha para +x. */
export const rumo = (dx, dz) => Math.round((Math.atan2(dx, dz) * 32768) / Math.PI) & 65535;

const prontas = new Map();
/** A pista montada, pronta para as contas. `qual`: índice em TODAS. */
export function pista(qual) {
  let p = prontas.get(qual); if (p) return p;
  const D = TODAS[qual]; p = { ...D, qual, D, cenario: D.cenario ?? D.id, grav: D.leve ? 11 : 22 };
  if (D.arena) { p.vias = []; p.n = 0; p.caixas = caixasDaArena(D); p.obst = D.pedras.map(([x, z, r, forma]) => ({ x, z, r, forma })); p.molas = D.molas.map(([x, z]) => ({ x, z, y: 0, r: 1.9 })); p.turbos = D.turbos.map(([x, z, e]) => ({ x, z, y: 0, tx: e ? 1 : 0, tz: e ? 0 : 1 })); p.perigos = []; prontas.set(qual, p); return p; }
  const v0 = repartir(D.pts, true), n = v0.n; Object.assign(v0, { l: D.l, beira: D.beira, fechada: true, piso: new Uint8Array(n).fill(PISOS[D.piso]), borda: new Uint8Array(n).fill(D.borda === "vazio" ? 1 : D.borda === "muro" ? 2 : 0), vao: new Uint8Array(n), alto: new Float64Array(n) });
  const idx = (f) => ((Math.round(f * n) % n) + n) % n, entre = (a, b, faz) => { for (let i = Math.round(a * n); i < Math.round(b * n); i++) faz(((i % n) + n) % n, i); };
  for (const [a, b, q] of D.pisos ?? []) entre(a, b, (i) => { v0.piso[i] = PISOS[q]; });
  for (const [a, b, q] of D.bordas ?? []) entre(a, b, (i) => { v0.borda[i] = q === "vazio" ? 1 : 2; });
  p.rampas = [];
  for (const [f, m, a] of D.rampas ?? []) { const k = Math.round(m / v0.passo), fim = idx(f); for (let j = 0; j <= k; j++) v0.alto[(fim - k + j + n) % n] = Q((a * j) / k); p.rampas.push({ fim, k, a }); }
  p.vaos = [];
  for (const [f, m] of D.vaos ?? []) { const k = Math.round(m / v0.passo), de = idx(f); for (let j = 1; j <= k; j++) v0.vao[(de + j) % n] = 1; p.vaos.push({ de, ate: (de + k) % n }); }
  p.n = n; p.vias = [v0];
  for (const a of D.atalhos ?? []) {
    const i0 = idx(a.de), i1 = idx(a.ate), P = (i) => [v0.x[i], v0.z[i], v0.y[i]], b = repartir([P(i0), P((i0 + 3) % n), ...a.pts, P((i1 - 3 + n) % n), P(i1)], false), m = b.n;
    // Perto das duas pontas o atalho tem a altura da pista, para emendar sem degrau.
    for (const [de, da] of [[0, i0], [m - 1, i1]]) for (let j = 0; j < m; j++) { const longe = Math.abs(j - de) * VAO; if (longe > 26) continue; let mel = 1e9, y = 0; for (let q = -16; q <= 16; q++) { const k = (da + q + n) % n, d = (v0.x[k] - b.x[j]) ** 2 + (v0.z[k] - b.z[j]) ** 2; if (d < mel) { mel = d; y = v0.y[k]; } } const t = Math.max(0, Math.min(1, (Math.sqrt(mel) - D.l) / 8)); b.y[j] = Q(y * (1 - t) + b.y[j] * t); }
    Object.assign(b, { l: a.l, beira: 1.6, i0, i1, vai: (i1 - i0 + n) % n, piso: new Uint8Array(m).fill(PISOS[a.piso]), borda: new Uint8Array(m).fill(2), vao: new Uint8Array(m), alto: new Float64Array(m) });
    p.vias.push(b);
  }
  const ponto = (f, lat, via = v0) => { const i = idx(f), d = lat * via.l; return { i, d, x: Q(via.x[i] - via.tz[i] * d), z: Q(via.z[i] + via.tx[i] * d), y: Q(via.y[i] + via.alto[i]), tx: via.tx[i], tz: via.tz[i], g: via.g[i] }; };
  p.turbos = (D.turbos ?? []).map(([f, lat]) => ({ ...ponto(f, lat * 0.62), via: 0 })); // a faixa cabe inteira na pista
  for (const r of p.rampas) { const i = (r.fim - r.k - 2 + n) % n; for (const lat of [-0.5, 0, 0.5]) p.turbos.push({ i, d: lat * D.l, x: Q(v0.x[i] - v0.tz[i] * lat * D.l), z: Q(v0.z[i] + v0.tx[i] * lat * D.l), y: v0.y[i], tx: v0.tx[i], tz: v0.tz[i], g: v0.g[i], via: 0, rampa: 1 }); }
  p.caixas = []; for (const f of D.caixas) for (const lat of [-0.72, -0.36, 0, 0.36, 0.72]) p.caixas.push({ ...ponto(f, lat), via: 0 });
  for (const [k, b] of p.vias.entries()) if (k) for (const f of [0.3, 0.72]) { const i = Math.round(b.n * f); p.turbos.push({ i, d: 0, x: b.x[i], z: b.z[i], y: b.y[i], tx: b.tx[i], tz: b.tz[i], g: b.g[i], via: k }); } // o atalho sempre compensa
  for (const [k, b] of p.vias.entries()) if (k) { const i = b.n >> 1; for (const d of [-1.7, 1.7]) p.caixas.push({ i, d, via: k, x: Q(b.x[i] - b.tz[i] * d), z: Q(b.z[i] + b.tx[i] * d), y: b.y[i] }); }
  p.perigos = (D.perigos ?? []).map((q) => { const f = q.f ?? q.de, o = { fase: 0, r: 1.2, ...q, ...ponto(f, q.lat ?? 0) }; if (q.t === "rola") { o.i0 = idx(q.de); o.i1 = idx(q.ate); } if (q.t === "vento" || q.t === "esteira") { o.i0 = idx(q.de); o.i1 = idx(q.ate); } if (q.t === "poca") { o.w = 2; o.c = 3; } return o; });
  p.molas = p.perigos.filter((q) => q.t === "mola"); p.obst = p.perigos.filter((q) => q.t === "fixo");
  p.comprimento = Math.round(n * v0.passo);
  prontas.set(qual, p); return p;
}
function caixasDaArena(D) { const r = []; for (const [a, b] of [[0.45, 0.2], [0.2, 0.62], [0.72, 0.72], [0.8, 0.12]]) for (const sx of [-1, 1]) for (const sz of [-1, 1]) r.push({ x: Q(D.w * a * sx), z: Q(D.h * b * sz), y: 0, i: 0, d: 0, via: 0 }); return r; }

/** Está entre a e b andando para a frente numa volta de n. */
export const naFaixa = (i, a, b, n) => ((i - a + n) % n) <= ((b - a + n) % n);
/** A amostra mais perto numa via inteira (ou só entre `de` e `ate`, em volta de n). */
export function maisPerto(v, x, z, de = 0, quantas = v.n) { let m = 1e9, r = 0; for (let k = 0; k < quantas; k++) { const i = v.fechada ? (de + k + v.n * 4) % v.n : de + k; if (i < 0 || i >= v.n) continue; const d = (v.x[i] - x) ** 2 + (v.z[i] - z) ** 2; if (d < m) { m = d; r = i; } } return r; }
