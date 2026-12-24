// Palavras para desenhar, em três níveis: 1 fácil, 2 médio, 3 difícil. Próprias do projeto.
                                            

                                                                                        

const linha = (idade       , nivel           , tipo        , palavras        )            => palavras.split(",").map((palavra) => ({ palavra, tipo, nivel, idade }));

export const DESENHOS            = [
  ...linha(8, 1, "Bicho", "peixe,cobra,borboleta,aranha,gato,tartaruga,elefante,girafa,caracol,coelho,pinguim,polvo,abelha,porco"),
  ...linha(8, 1, "Coisa", "guarda-chuva,óculos,tesoura,relógio,chave,escada,lâmpada,cadeira,cama,balão,bicicleta,barco,avião,foguete,vela,sapato,televisão,janela"),
  ...linha(8, 1, "Comida", "pizza,sorvete,banana,melancia,ovo frito,cenoura,abacaxi,pirulito,bolo de aniversário,cachorro-quente"),
  ...linha(8, 1, "Natureza", "árvore,arco-íris,nuvem,montanha,cacto,estrela,vulcão,flor,ilha,boneco de neve"),
  ...linha(8, 2, "Lugar", "circo,castelo,praia,zoológico,estádio,fazenda,cinema,escola,piscina,aeroporto,parquinho,padaria"),
  ...linha(8, 2, "Pessoa", "pirata,bombeiro,mágico,astronauta,palhaço,dentista,rei,cozinheiro,bailarina,múmia,robô,sereia"),
  ...linha(8, 2, "Ação", "pescar,dormir,escovar os dentes,tomar banho,pular corda,chutar bola,nadar,varrer,espirrar,tirar foto,subir na árvore,soltar pipa,plantar,cantar"),
  ...linha(8, 2, "Coisa", "liquidificador,ventilador,mochila,violão,telescópio,trem,trator,paraquedas,montanha-russa,semáforo,patins,cofre,controle remoto"),
  ...linha(8, 3, "Ação", "perder o ônibus,trocar um pneu,ensinar um cachorro,mudar de casa,esconder um presente,pedir silêncio,acordar atrasado,montar uma barraca,dividir o bolo"),
  ...linha(8, 3, "Situação", "festa surpresa,dia de chuva,sonho ruim,torneira pingando,fila do banheiro,primeiro dia de aula,lua de queijo,dor de barriga,briga de travesseiro,caça ao tesouro"),
  ...linha(8, 3, "Ideia", "medo,frio,sorte,segredo,saudade,velocidade,barulho,surpresa,preguiça,amizade"),
  ...linha(12, 1, "Coisa", "âncora,ampulheta,ímã,bússola,cadeado,microfone"),
  ...linha(12, 2, "Lugar", "farol,labirinto,deserto,submarino,museu,elevador,casa assombrada,cachoeira"),
  ...linha(12, 2, "Ação", "surfar,escalar,pedir carona,andar de skate,estudar para a prova,passar roupa"),
  ...linha(12, 3, "Situação", "engarrafamento,bateria fraca,sinal fechado,viagem no tempo,prova surpresa,queda de luz,entrevista de emprego,mal-entendido"),
  ...linha(12, 3, "Ideia", "gravidade,ciúme,coragem,vingança,infinito,coincidência,paciência,fofoca"),
  ...linha(16, 3, "Vida adulta", "boleto,imposto,reunião de condomínio,insônia,aposentadoria,financiamento,dieta,crise de riso,segunda-feira"),
];
