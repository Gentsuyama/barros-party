// Palavras fáceis de imitar sem falar. Próprias do projeto.
                                            

                                                       

const linha = (idade       , palavras        )           => palavras.split(",").map((palavra) => ({ palavra, idade }));

export const MIMICAS           = [
  ...linha(8, "galinha,elefante,macaco,sapo,cobra,pinguim,canguru,girafa,gato,cachorro,peixe,borboleta,caranguejo,coruja,cavalo,jacaré,tartaruga,abelha,coelho,pato"),
  ...linha(8, "escovar os dentes,tomar banho,pentear o cabelo,dormir,espirrar,chorar,dar risada,comer macarrão,chupar limão,tomar sorvete,amarrar o sapato,lavar louça,varrer a casa,pular corda,andar de bicicleta,nadar,pescar,dançar,bocejar,soltar pipa"),
  ...linha(8, "bombeiro,dentista,cozinheiro,palhaço,mágico,astronauta,pintor,cantora,fotógrafo,professora,motorista,carteiro,jardineiro,cabeleireiro,goleiro,bailarina,pirata,rei,robô,super-herói"),
  ...linha(8, "futebol,basquete,vôlei,tênis,boliche,skate,patins,surfe,judô,ginástica,violão,bateria,flauta,piano,pandeiro,balanço,escorregador,gangorra,bambolê,amarelinha"),
  ...linha(8, "guarda-chuva,telefone,liquidificador,ventilador,aspirador,mochila,óculos,relógio,martelo,escada,banana,melancia,pipoca,chiclete,bolo de aniversário,avião,helicóptero,trem,barco,foguete"),
  ...linha(8, "boneco de neve,estátua,múmia,sereia,dinossauro,leão,urso,minhoca,caracol,golfinho,tubarão,polvo,morcego,pavão,porco"),
  ...linha(12, "fazer a barba,passar roupa,tirar foto de si mesmo,andar na corda bamba,esperar o ônibus,perder o sono,montar uma barraca,trocar fralda,pular de paraquedas,escalar uma montanha,reger uma orquestra,atravessar a rua,enfiar a linha na agulha,carregar muitas sacolas,andar no escuro"),
];
