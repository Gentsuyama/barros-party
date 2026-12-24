// Temas do Stop e letras com que dá para achar palavra em quase todo tema.
                                            

                                                  

export const LETRAS = [..."ABCFGLMPRSTV"];

const linha = (idade       , temas        )         => temas.split(",").map((tema) => ({ tema, idade }));

export const TEMAS         = [
  ...linha(8, "Nome de pessoa,Fruta,Lugar,Animal,Objeto,Cor,Comida,Profissão,Coisa de escola,Coisa de cozinha,Brinquedo,Roupa,Parte da casa"),
  ...linha(12, "Cidade ou país,Esporte,Coisa de praia,Meio de transporte,Adjetivo,Verbo"),
];
