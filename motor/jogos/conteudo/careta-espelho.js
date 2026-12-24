// 20 caretas, em canais de 0 a 1 (veja `canais` em web/especiais/camera/medidas.js). E e D são os lados da tela, como num espelho.
// Só entram canais que a leitura do rosto enxerga bem: nada de língua nem bochecha cheia.
                                            

                                                                                  
const careta = (nome        , alvo                        , idade        = 8)         => ({ nome, idade, alvo });

export const CARETAS           = [
  careta("Que susto!", { boca: 0.6, sobe: 0.6 }),
  careta("Sorrisão", { sorriso: 0.7 }),
  careta("Beijo de peixe", { bico: 0.7 }),
  careta("Hipopótamo", { boca: 0.8 }),
  careta("Bravo demais", { desce: 0.5 }),
  careta("Dormindo em pé", { piscaE: 0.6, piscaD: 0.6 }),
  careta("Piscada para cá", { piscaE: 0.55 }),
  careta("Piscada para lá", { piscaD: 0.55 }),
  careta("Cabeça tombada para cá", { tombaE: 0.8 }),
  careta("Cabeça tombada para lá", { tombaD: 0.8 }),
  careta("Gargalhada", { boca: 0.5, sorriso: 0.6 }),
  careta("Bocejo gigante", { boca: 0.7, piscaE: 0.5, piscaD: 0.5 }),
  careta("Peixe assustado", { bico: 0.6, sobe: 0.6 }),
  careta("Sorriso de gato dormindo", { sorriso: 0.6, piscaE: 0.5, piscaD: 0.5 }),
  careta("Beijo de olho fechado", { bico: 0.6, piscaE: 0.5, piscaD: 0.5 }),
  careta("Coruja curiosa", { sobe: 0.6, tombaD: 0.7 }),
  careta("Monstrinho", { boca: 0.5, desce: 0.4 }),
  careta("Bico emburrado", { bico: 0.6, desce: 0.4 }),
  careta("Sorriso torto", { sorriso: 0.6, tombaE: 0.7 }),
  careta("Leão com sono", { boca: 0.6, tombaD: 0.7 }),
];
