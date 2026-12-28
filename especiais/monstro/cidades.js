// As cinco cidades: o tamanho das quadras, o que há em cada anel (do meio para fora) e as cores. Só dados, para a conta e para o desenho.
// Moldes de quadra: marco, torres, predios, lojas, casas, praca.
export const CIDADES = [
  { id: "centrao", nome: "Centrão Colorido", emoji: "🏙️", quadra: 17, rua: 7, marco: "a Torre do Relógio", aneis: [{ torres: 5, predios: 4 }, { predios: 3, lojas: 4, casas: 2, praca: 1 }, { lojas: 2, casas: 4, praca: 2 }],
    ceu: ["#8ed8ff", "#ffe9c9"], mesa: "#5aa9d6", chao: "#8a8fa3", faixa: "#fff4c2", calcada: "#d9d3c7", grama: "#8fd16a", paredes: ["#ff9b85", "#ffd37a", "#8fd3f0", "#b7e08c", "#d6b0f5", "#fff0d6"], telhas: ["#d9534f", "#5a7fc0", "#4a9e7a"], luz: "#fff3dc" },
  { id: "praia", nome: "Praia do Picolé", emoji: "🏖️", quadra: 16, rua: 7.5, marco: "o Farolzão", aneis: [{ predios: 5, torres: 2, lojas: 2 }, { lojas: 4, casas: 3, praca: 2, predios: 1 }, { casas: 4, praca: 3 }],
    ceu: ["#5fd0f5", "#fff2c4"], mesa: "#36b6d6", chao: "#f2dba0", faixa: "#ffffff", calcada: "#ffeec2", grama: "#f7e2a8", paredes: ["#ffffff", "#ffb8a8", "#a8e6e0", "#ffe28a", "#b8d4ff", "#ffc9e0"], telhas: ["#ff6f61", "#1fb5b0", "#f7a928"], luz: "#fff6d8" },
  { id: "neve", nome: "Vila do Cobertor", emoji: "⛄", quadra: 17, rua: 7, marco: "o Castelo de Gelo", aneis: [{ predios: 5, torres: 3, lojas: 1 }, { lojas: 3, casas: 5, praca: 1, predios: 1 }, { casas: 5, praca: 2 }],
    ceu: ["#a9c8f5", "#fbe3f0"], mesa: "#7fa3d9", chao: "#c3d3ea", faixa: "#ffffff", calcada: "#f6faff", grama: "#ffffff", paredes: ["#c98757", "#e0a36b", "#b9705a", "#8fb3d9", "#f0c48a", "#a5785a"], telhas: ["#ffffff", "#f2f7ff", "#e6efff"], luz: "#ffeef5" },
  { id: "doces", nome: "Confeitaria", emoji: "🍩", quadra: 16.5, rua: 7, marco: "o Bolo de Aniversário", aneis: [{ torres: 4, predios: 4, lojas: 1 }, { lojas: 5, predios: 2, casas: 2, praca: 1 }, { casas: 4, lojas: 1, praca: 2 }],
    ceu: ["#ffc4e0", "#fff0c9"], mesa: "#ff9ec7", chao: "#b9785a", faixa: "#ffe9f2", calcada: "#ffe3c2", grama: "#b8f0c8", paredes: ["#ffd6e6", "#ffe9b8", "#c9f2e6", "#e6d3ff", "#ffcfb0", "#d9a074"], telhas: ["#ff6fa3", "#7a4a35", "#ffffff"], luz: "#fff0ea" },
  { id: "lua", nome: "Base da Lua", emoji: "🚀", quadra: 17.5, rua: 7, marco: "o Foguetão", aneis: [{ torres: 4, predios: 4 }, { lojas: 4, predios: 2, casas: 2, praca: 1 }, { casas: 4, praca: 2 }],
    ceu: ["#2b2566", "#6d4fa8"], mesa: "#3a3180", chao: "#8d88b0", faixa: "#7ff0e0", calcada: "#c9c4e6", grama: "#b3add6", paredes: ["#f4f2ff", "#ffd98a", "#a6f0e4", "#ffb0c8", "#b5c4ff", "#e3d6ff"], telhas: ["#ff6b8f", "#3fd0c9", "#ffb238"], luz: "#f0ecff" },
];
