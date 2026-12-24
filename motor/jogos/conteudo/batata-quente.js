// Desafios rápidos, para fazer sentado na roda, com o celular na mão. Próprios do projeto.
                                            

                                                      

const linha = (idade       , textos        )            => textos.split(";").map((texto) => ({ texto, idade }));

export const DESAFIOS            = [
  ...linha(8, "Diga o nome de uma fruta;Diga o nome de um bicho com asas;Diga uma cor que não está na sua roupa;Imite um gato;Imite um cachorro bem pequeno;Diga uma comida de festa;Faça uma careta para quem vai receber;Diga três números de trás para frente;Diga uma palavra que rima com pão;Diga o nome de um bicho do mar"),
  ...linha(8, "Faça um elogio a quem vai receber;Diga algo que tem na cozinha;Diga algo que voa;Imite um robô dizendo oi;Pisque três vezes;Diga um brinquedo;Diga o nome de um lugar para passear;Cante lá lá lá bem baixinho;Diga um bicho que começa com C;Diga uma comida que começa com P"),
  ...linha(8, "Faça um som de chuva com a boca;Diga algo gelado;Diga algo quente;Conte até cinco bem devagar;Dê um sorriso enorme;Diga algo que se usa no pé;Diga um nome que começa com A;Imite um pato;Diga o que você comeu hoje;Diga algo redondo"),
  ...linha(8, "Diga um esporte;Diga uma profissão;Fale com voz de gigante: passa;Fale com voz de formiga: passa;Toque no nariz com a mão livre;Diga algo que mora na floresta;Diga o contrário de alto;Diga o contrário de cedo;Diga um instrumento musical;Diga algo que tem rodas"),
  ...linha(12, "Diga o nome de um país;Diga uma palavra com quatro sílabas;Soletre a palavra gato de trás para frente;Diga um sinônimo de bonito;Diga quanto é sete mais oito;Diga três coisas amarelas"),
];
