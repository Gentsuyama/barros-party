                                            

                                         
const f = (...ts          )          => ts.map((t) => ({ idade: 8         , t }));

/** Perguntas bobas para quem não tem poder: à noite todo mundo toca na tela. */
export const PERGUNTAS = f(
  "Quem ronca mais alto?", "Quem acorda por último?", "Quem come mais bolo?", "Quem conta a melhor piada?",
  "Quem canta no banho?", "Quem perde mais as chaves?", "Quem dança mais engraçado?", "Quem dormiria no sofá?",
  "Quem fala dormindo?", "Quem seria o melhor palhaço?",
);

/** Pistas fracas que o fantasma pode mandar. Nunca texto livre. */
export const PISTAS = f(
  "Olhem quem fala pouco.", "Olhem quem fala demais.", "Cuidado com quem acusa rápido.", "Reparem em quem ri sem motivo.",
  "Vejam quem mudou de ideia.", "Desconfiem de quem concorda com tudo.", "Olhem quem votou junto.", "Alguém está calmo demais.",
);
