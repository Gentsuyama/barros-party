// Temas da Bomba na Roda.
                                            

                                                  

const linha = (idade       , temas        )         => temas.split(";").map((tema) => ({ tema, idade }));

export const TEMAS         = [
  ...linha(8, "coisas geladas;frutas;bichos da fazenda;bichos do mar;coisas vermelhas;coisas amarelas;comidas de festa;coisas que voam;coisas redondas;brinquedos;coisas do banheiro;coisas da cozinha;roupas;sabores de sorvete;coisas da escola;partes do corpo;coisas que fazem barulho;meios de transporte;profissões;esportes"),
  ...linha(8, "coisas da praia;legumes e verduras;bichos que dão medo;coisas macias;coisas quentes;coisas verdes;móveis;instrumentos musicais;coisas do céu;coisas pequenas;coisas enormes;nomes de menino;nomes de menina;cores;coisas de aniversário;coisas que abrem;bichos de estimação;coisas do jardim;doces;salgados"),
  ...linha(8, "coisas do parque;coisas que têm rodas;bichos com penas;coisas que se guardam na geladeira;personagens de conto de fadas;coisas de acampamento;coisas azuis;coisas que grudam;coisas do supermercado;coisas que se usam na chuva"),
  ...linha(12, "países;cidades do Brasil;matérias da escola;coisas de um hospital;coisas de viagem;palavras com três sílabas;rios, montanhas e lugares da natureza;invenções;coisas de um escritório;comidas de outros países;sentimentos;coisas que cabem no bolso"),
  ...linha(16, "coisas que se pagam todo mês;desculpas para chegar atrasado;coisas de casamento;eletrodomésticos;capitais do mundo;coisas que dão preguiça"),
];
