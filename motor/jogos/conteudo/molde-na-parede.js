// 20 poses. Ângulos em graus como na tela (espelho): 0 = para baixo, 90 = para a direita, -90 = para a esquerda, 180 = para cima.
// Ordem: braço e antebraço da esquerda da tela, braço e antebraço da direita, coxa e canela da esquerda, coxa e canela da direita.
                                            

                                                               
const pose = (nome        , idade       , ...p          )       => ({ nome, idade, p });

export const POSES         = [
  pose("Avião", 8, -90, -90, 90, 90, -4, -4, 4, 4),
  pose("Estrela", 8, -135, -135, 135, 135, -28, -28, 28, 28),
  pose("Foguete", 8, -172, 175, 172, -175, -4, -4, 4, 4),
  pose("Cacto", 8, -90, 180, 90, 180, -4, -4, 4, 4),
  pose("Espantalho", 8, -90, 0, 90, 0, -4, -4, 4, 4),
  pose("Bule de chá", 8, -50, 50, 100, 150, -4, -4, 4, 4),
  pose("Táxi!", 8, -10, -5, 165, 175, -4, -4, 4, 4),
  pose("Oi, vizinho", 8, -120, 180, 10, 5, -4, -4, 4, 4),
  pose("Super-herói", 8, -172, -178, 50, -50, -25, -25, 25, 25),
  pose("Discoteca", 8, -40, -40, 140, 140, -25, -25, 25, 25),
  pose("Rampa", 8, -130, -130, 50, 50, -4, -4, 4, 4),
  pose("Escadinha", 8, -90, 180, 90, 0, -4, -4, 4, 4),
  pose("Robô torto", 8, -90, 0, 90, 180, -4, -4, 4, 4),
  pose("Moldura", 8, -140, 130, 140, -130, -25, -25, 25, 25),
  pose("Pinguim", 8, -40, -75, 40, 75, -4, -4, 4, 4),
  pose("Caubói", 8, -50, 50, 50, -50, -28, -28, 28, 28),
  pose("Flecha para lá", 8, -50, 50, 90, 90, -4, -4, 4, 4),
  pose("Flecha para cá", 8, -90, -90, 50, -50, -4, -4, 4, 4),
  pose("Bailarina", 12, -150, 150, 150, -150, -4, -4, 60, -40),
  pose("Chute no ar", 12, -90, -90, 90, 90, -55, -55, 4, 4),
];
