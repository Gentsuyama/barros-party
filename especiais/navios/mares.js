// Os seis mares. Lugares de -1 a 1 (a banheira cresce com a turma). Cada mar tem UMA regra, feita no motor.
export const MARES = [
  { nome: "Banheira Morna", emoji: "🦆", regra: "Siga o patão: ele deixa moedas por onde passa.", ilhas: [[-0.5, -0.5, 3], [0.5, 0.52, 3.2], [-0.52, 0.55, 2.6], [0.5, -0.52, 2.6], [0, 0.72, 2.4], [0, -0.74, 2.4]] },
  { nome: "Mar de Sabão", emoji: "🧼", regra: "Nas faixas de sabão o navio desliza mais depressa.", ilhas: [[-0.3, -0.62, 3], [0.3, 0.62, 3], [-0.6, 0.4, 2.8], [0.6, -0.4, 2.8], [0, 0.08, 2.4]], faixas: [[-0.72, -0.12, 0.72, -0.34], [-0.72, 0.18, 0.72, 0.36], [0.02, -0.85, -0.06, -0.3]] },
  { nome: "Ralo Maluco", emoji: "🌀", regra: "O ralo puxa para o meio, onde boia mais tesouro.", ilhas: [[-0.62, -0.58, 3], [0.62, 0.58, 3], [-0.6, 0.6, 2.7], [0.6, -0.6, 2.7], [0, -0.8, 2.3]], ralo: 13 },
  { nome: "Chuveirão", emoji: "🚿", regra: "Onde a água do chuveiro cai, brota tesouro. Ela empurra!", ilhas: [[-0.36, 0.1, 2.8], [0.36, -0.1, 2.8], [0, 0.62, 2.8], [0, -0.62, 2.8], [-0.62, -0.62, 2.4], [0.62, 0.62, 2.4]], chuva: 5 },
  { nome: "Mar Geladinho", emoji: "🧊", regra: "Estoure os cubos de gelo: tem tesouro dentro.", ilhas: [[-0.45, 0.6, 2.8], [0.45, -0.6, 2.8], [-0.1, -0.5, 2.5], [0.1, 0.5, 2.5]], cubos: [[-0.55, -0.35], [0.55, 0.35], [-0.25, 0.12], [0.25, -0.12], [-0.7, 0.25], [0.7, -0.25], [0, 0.82], [0, -0.82]] },
  { nome: "Noite do Farol", emoji: "🌙", regra: "Tesouro na luz do farol vale o dobro.", ilhas: [[0, -0.42, 3.4], [-0.55, 0.45, 2.8], [0.55, 0.45, 2.8], [-0.6, -0.55, 2.6], [0.6, -0.55, 2.6], [0, 0.7, 2.5]], farol: 0 },
];
