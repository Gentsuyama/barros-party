// Palavras de uma só parte, com pelo menos 4 letras.
                                            

                                                        

const linha = (idade       , palavras        )            => palavras.split(",").map((palavra) => ({ palavra, idade }));

export const PALAVRAS            = [
  ...linha(8, "cachorro,girafa,elefante,pinguim,tartaruga,borboleta,jacaré,golfinho,coelho,formiga,macaco,leão,cavalo,galinha,baleia,sapo,coruja,tubarão,abelha,zebra"),
  ...linha(8, "pipoca,sorvete,chocolate,melancia,abacaxi,queijo,pastel,biscoito,cenoura,morango,banana,macarrão,brigadeiro,coxinha,feijão,laranja,pudim,sanduíche,leite,tomate"),
  ...linha(8, "praia,escola,cinema,circo,fazenda,aeroporto,biblioteca,padaria,hospital,piscina,castelo,floresta,estádio,parque,igreja,museu,fábrica,ponte,farol,feira"),
  ...linha(8, "geladeira,travesseiro,vassoura,chuveiro,televisão,espelho,cobertor,colher,janela,ventilador,sabonete,relógio,tapete,mochila,chave,panela,lanterna,escada,tesoura,sapato"),
  ...linha(8, "foguete,bicicleta,avião,navio,trator,balão,palhaço,bombeiro,astronauta,pirata,princesa,robô,fantasma,dragão,vulcão,cachoeira,girassol,nuvem,montanha,estrela"),
  ...linha(12, "bússola,telescópio,labirinto,ampulheta,semáforo,elevador,microfone,dicionário,calendário,passaporte,orquestra,eclipse,esqueleto,fóssil,geleira,pirâmide,submarino,helicóptero,paraquedas,termômetro"),
];
