// Pedidos seguros: nada de fogo, faca, remédio, vidro, coisa alta ou pesada. Próprios do projeto.
                                            

                                                     

const linha = (idade       , textos        )           => textos.split(";").map((texto) => ({ texto, idade }));

export const PEDIDOS           = [
  ...linha(8, "algo macio e vermelho;algo amarelo;algo azul que cabe na mão;algo verde que não é planta;algo redondo;algo quadrado;algo com listras;algo com bolinhas;algo com um bicho desenhado;algo que faz barulho"),
  ...linha(8, "uma meia sem par;um chinelo;um boné ou chapéu;um livro com desenho na capa;um bicho de pelúcia;um brinquedo com rodas;uma peça de montar;um lápis de cor roxo;um caderno;uma colher de pau"),
  ...linha(8, "uma tampa de plástico;um pote vazio de plástico;um pregador de roupa;uma escova de cabelo;um pente;uma toalha pequena;uma almofada;um guarda-chuva;uma mochila;um sapato de cadarço"),
  ...linha(8, "algo que começa com a letra B;algo que começa com a letra C;algo que começa com a letra M;algo que começa com a letra P;algo menor que o seu dedo mindinho;algo mais comprido que o seu braço;algo bem leve;algo que dá para dobrar;algo que estica;algo que gruda"),
  ...linha(8, "algo que rola;algo que tem número;algo que tem botão de roupa;algo com zíper;algo de papel;algo de madeira que cabe na mão;algo de pano branco;algo que se usa na chuva;algo que se usa no frio;algo que se usa no calor"),
  ...linha(8, "duas coisas da mesma cor;três coisas redondas;um par de meias coloridas;uma coisa de cor rosa;uma coisa preta e branca;algo com cheiro bom;algo mais velho que você;algo que foi presente;uma foto de família;algo que você usava quando era menor"),
  ...linha(8, "um objeto que vire um microfone;um objeto que vire uma coroa;algo que sirva de capa de super-herói;algo que vire um telefone de mentira;um chapéu inventado;algo engraçado de vestir;um desenho feito por alguém da casa;algo com a letra do seu nome;um copo de plástico;uma luva ou um cachecol"),
  ...linha(12, "uma moeda;um bilhete ou papel antigo;um calendário;algo que veio de uma viagem;um objeto que ninguém sabe para que serve;algo com mais de três cores;um carregador sem uso;um cupom ou recibo de papel;algo com uma palavra em outra língua;uma sacola de pano;um elástico de cabelo;um controle de videogame ou de televisão"),
];
