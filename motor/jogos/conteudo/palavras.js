// Palavras com tema e etiqueta de idade. Próprias do projeto.
                                            

                                                                      

const linha = (idade       , tema        , palavras        )            =>
  palavras.split(",").map((palavra) => ({ palavra, tema, idade }));

export const PALAVRAS            = [
  ...linha(8, "comida", "pipoca,brigadeiro,coxinha,macarrão,sorvete,melancia,pão de queijo,panqueca,cenoura,chocolate,abacaxi,queijo,bolo de cenoura,milho cozido,gelatina,pastel,feijão,batata frita,morango,biscoito"),
  ...linha(8, "bichos", "girafa,pinguim,jacaré,tartaruga,golfinho,papagaio,formiga,canguru,elefante,coruja,borboleta,polvo,macaco,cavalo,tubarão,caranguejo,capivara,galinha,hipopótamo,joaninha"),
  ...linha(8, "lugares", "praia,escola,cinema,circo,fazenda,aeroporto,biblioteca,parque de diversões,padaria,hospital,zoológico,piscina,supermercado,castelo,floresta,estádio,dentista,sorveteria,fundo do mar,acampamento"),
  ...linha(8, "coisas de casa", "geladeira,travesseiro,vassoura,escova de dentes,chuveiro,televisão,espelho,cobertor,colher,janela,ventilador,sabonete,relógio,liquidificador,tapete,guarda-chuva,mochila,chave,panela,lanterna"),
  ...linha(8, "brincadeiras", "esconde-esconde,pula-corda,amarelinha,pipa,bola de gude,quebra-cabeça,pega-pega,boneca,balanço,escorregador,futebol,dominó,peteca,bambolê,massinha,patinete,gangorra,cabra-cega,ioiô,cama elástica"),
  ...linha(8, "profissões", "bombeiro,professora,médico,cozinheiro,astronauta,motorista,palhaço,carteiro,jardineiro,pintor,pescador,mágico,cantora,detetive,padeiro,fotógrafo,veterinária,piloto,salva-vidas"),
  ...linha(8, "natureza", "arco-íris,vulcão,cachoeira,trovão,neve,estrela cadente,montanha,girassol,nuvem,ilha,deserto,cacto,lua cheia,vento,areia,eclipse,rio,caverna,orvalho,folha seca"),
  ...linha(12, "situações", "primeiro dia de aula,prova surpresa,festa surpresa,elevador parado,fila do banco,celular sem bateria,viagem de ônibus,entrevista de emprego,mudança de casa,apresentação da escola,perder o voo,reunião de família"),
  ...linha(12, "objetos", "bússola,microscópio,paraquedas,termômetro,telescópio,violino,máquina de escrever,ampulheta,controle remoto,âncora,extintor,mapa do tesouro"),
  ...linha(12, "filmes e histórias", "vampiro,sereia,múmia,pirata,robô,dragão,lobisomem,viagem no tempo,ilha deserta,espião,super-herói,casa assombrada"),
  ...linha(16, "vida adulta", "boleto,condomínio,imposto de renda,sogra,reunião que podia ser e-mail,academia,fila do cartório,financiamento,happy hour,vizinho barulhento,síndico,segunda-feira"),
  ...linha(16, "ideias", "saudade,preguiça,ciúme,coincidência,fofoca,superstição,vergonha alheia,destino,mentira,paciência,nostalgia,tédio"),
];
