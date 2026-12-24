// Frases de reserva: entram quando alguém não escreve a primeira frase a tempo.
                                            

                                                    

const linha = (idade       , frases        )          => frases.split(";").map((frase) => ({ frase, idade }));

export const FRASES          = [
  ...linha(8, "um gato andando de patinete;uma girafa de cachecol;um peixe tomando banho de chuveiro;um elefante pulando corda;a lua comendo pipoca;um sapo de guarda-chuva;um cachorro fazendo bolo;uma vaca astronauta;um pinguim na praia;uma galinha tocando tambor;um polvo lavando louça;um dinossauro na escola"),
  ...linha(8, "um cavalo de pijama;uma tartaruga apostando corrida;um macaco no cabeleireiro;um sorvete maior que a casa;uma árvore dando sapatos;um rato soltando pipa;um leão com medo de formiga;uma abelha de mochila;um robô regando flores;um jacaré escovando os dentes;um bolo fugindo da festa;uma baleia no parquinho"),
  ...linha(8, "um urso andando de balão;um porco mergulhador;uma coruja dormindo na rede;um foguete feito de cenoura;um boneco de neve no sol;um coelho mágico tirando um homem da cartola;uma formiga levantando um piano;um fantasma fazendo piquenique;um sol de óculos escuros;um tubarão no dentista;uma ovelha fazendo tricô;um sanduíche gigante"),
];
