// Quiz: cada linha é "pergunta|certa|errada|errada|errada". A certa vem primeiro aqui; o jogo embaralha.
                                            

                                                                            // opcoes[0] é a certa

const linhas = (idade       , texto        )            => texto.trim().split("\n").map((l) => {
  const [pergunta, ...opcoes] = l.split("|");
  return { pergunta, opcoes, idade };
});

export const QUESTOES            = [
...linhas(8, `
Qual é a capital do Brasil?|Brasília|Rio de Janeiro|São Paulo|Salvador
Que cor aparece quando se mistura azul com amarelo?|Verde|Roxo|Laranja|Marrom
Que cor aparece quando se mistura vermelho com amarelo?|Laranja|Verde|Roxo|Azul
Quantos dias tem uma semana?|Sete|Cinco|Seis|Oito
Quantos meses tem um ano?|Doze|Dez|Onze|Treze
Que animal faz "muu"?|Vaca|Ovelha|Porco|Pato
Qual destes animais bota ovos?|Galinha|Cachorro|Gato|Cavalo
Qual destes é um peixe?|Sardinha|Golfinho|Baleia|Foca
Qual é o maior animal do mundo?|Baleia-azul|Elefante|Girafa|Tubarão-baleia
Qual animal é famoso pelo pescoço comprido?|Girafa|Zebra|Camelo|Cavalo
Quantas patas tem uma aranha?|Oito|Seis|Quatro|Dez
Quantas patas tem um inseto?|Seis|Quatro|Oito|Dez
O que a abelha produz?|Mel|Leite|Seda|Lã
De que animal vem a lã?|Ovelha|Porco|Galinha|Pato
Como se chama o filhote do porco?|Leitão|Bezerro|Potro|Pintinho
Como se chama o filhote da vaca?|Bezerro|Potro|Cabrito|Leitão
Como se chama o filhote do cavalo?|Potro|Bezerro|Pintinho|Cordeiro
O que a lagarta vira quando cresce?|Borboleta|Joaninha|Abelha|Libélula
O que o sapo era quando filhote?|Girino|Lagarta|Pintinho|Larva de mosca
Qual destes animais é um mamífero?|Morcego|Pinguim|Tartaruga|Sapo
Qual ave não voa?|Ema|Pombo|Arara|Gavião
Onde vive o camelo com mais frequência?|No deserto|No gelo|No fundo do mar|Na floresta alagada
Qual destes animais é do Brasil?|Capivara|Canguru|Urso-polar|Girafa
O que a planta precisa para fazer seu alimento?|Luz do sol|Escuridão|Areia seca|Fumaça
Que parte da planta fica debaixo da terra, puxando água?|Raiz|Folha|Flor|Fruto
Qual destas é uma fruta?|Manga|Alface|Batata|Couve
De que árvore vem a jabuticaba?|Jabuticabeira|Mangueira|Laranjeira|Coqueiro
Onde nasce o coco?|No coqueiro|Embaixo da terra|No capim|Na parreira
De que fruta se faz a uva-passa?|Uva|Ameixa|Figo|Tâmara
Qual é o principal ingrediente do pão de forma?|Farinha|Arroz cru|Gelatina|Vinagre
De onde vem o leite que vira queijo?|De animais como a vaca|De uma árvore|Do fundo da terra|Do mar
Que planeta é a nossa casa?|Terra|Marte|Vênus|Júpiter
O que ilumina a Terra durante o dia?|O Sol|A Lua|Marte|Um cometa
Qual é chamado de Planeta Vermelho?|Marte|Vênus|Saturno|Netuno
Qual planeta é famoso pelos anéis grandes?|Saturno|Marte|Terra|Mercúrio
O que aparece no céu depois da chuva, com várias cores?|Arco-íris|Eclipse|Cometa|Relâmpago
Quando a água vira gelo, ela...|Congela|Ferve|Evapora|Derrete
Quando o gelo vira água, ele...|Derrete|Congela|Evapora|Queima
De onde cai a chuva?|Das nuvens|Da Lua|Das estrelas|Das montanhas
Em que estação as folhas costumam cair mais?|Outono|Verão|Primavera|Inverno
Que estação vem depois do inverno?|Primavera|Verão|Outono|Inverno de novo
Que órgão bombeia o sangue pelo corpo?|Coração|Estômago|Pulmão|Fígado
Com que parte do corpo sentimos cheiro?|Nariz|Orelha|Cotovelo|Joelho
Com que órgão respiramos?|Pulmão|Coração|Estômago|Rim
Quantos sentidos costumamos aprender na escola?|Cinco|Três|Quatro|Dez
Quantos dedos temos nas duas mãos juntas?|Dez|Oito|Doze|Vinte
O que devemos fazer antes de comer?|Lavar as mãos|Calçar as luvas|Dormir|Pular corda
Quanto é 5 mais 7?|12|11|13|14
Quanto é 15 menos 6?|9|8|10|11
Quanto é 3 vezes 4?|12|7|9|16
Quanto é metade de 20?|10|5|12|40
Quanto é o dobro de 9?|18|11|16|19
Quantos minutos tem uma hora?|60|30|100|24
Quantas horas tem um dia?|24|12|60|30
Quantos lados tem um triângulo?|Três|Quatro|Cinco|Dois
Quantos lados tem um quadrado?|Quatro|Três|Cinco|Seis
Que forma tem uma bola?|Esfera|Cubo|Cone|Cilindro
Qual destes números é par?|14|7|11|23
Qual é a primeira letra do alfabeto?|A|B|E|Z
Qual destas letras é uma vogal?|E|B|M|T
Qual é o contrário de "alto"?|Baixo|Largo|Longe|Forte
Qual é o contrário de "quente"?|Frio|Morno|Seco|Claro
Qual é o plural de "pão"?|Pães|Pãos|Pões|Pans
Quantas cores tem a faixa do semáforo de carros?|Três|Duas|Quatro|Cinco
No semáforo, o que quer dizer a luz vermelha?|Parar|Seguir|Acelerar|Buzinar
Onde o pedestre deve atravessar a rua?|Na faixa|No meio da curva|Entre dois ônibus|Em qualquer lugar
Quem apaga incêndios?|Bombeiro|Carteiro|Padeiro|Dentista
Quem cuida dos dentes?|Dentista|Veterinário|Piloto|Pedreiro
Quem cuida da saúde dos animais?|Veterinário|Dentista|Engenheiro|Jardineiro
Quem dirige um avião?|Piloto|Maquinista|Marinheiro|Cobrador
Que veículo anda sobre trilhos?|Trem|Ônibus|Bicicleta|Caminhão
Que veículo tem duas rodas e pedais?|Bicicleta|Carroça|Skate|Trator
Que instrumento tem teclas brancas e pretas?|Piano|Violão|Pandeiro|Flauta
Que instrumento se toca soprando?|Flauta|Tambor|Violão|Chocalho
Com quantos jogadores um time de futebol começa em campo?|11|7|9|15
Em que esporte se usa uma raquete?|Tênis|Futebol|Natação|Judô
Onde se pratica natação?|Na piscina|Na quadra de areia|No gramado|No tatame
Qual destes é um brinquedo que voa com o vento?|Pipa|Peteca de pedra|Pião|Ioiô
Que festa brasileira de junho tem fogueira e quadrilha?|Festa Junina|Carnaval|Páscoa|Ano-Novo
Qual comida é muito servida no Brasil com arroz?|Feijão|Sorvete|Gelatina|Pipoca
De que é feito o brigadeiro, além do chocolate?|Leite condensado|Farinha de trigo|Arroz|Queijo ralado
Qual destes é doce?|Rapadura|Sal|Vinagre|Pimenta
Que língua se fala no Brasil?|Português|Espanhol|Inglês|Francês
Quais são as cores principais da bandeira do Brasil?|Verde e amarelo|Vermelho e branco|Preto e rosa|Laranja e roxo
Qual é a maior floresta do Brasil?|Amazônia|Mata dos Cocais|Floresta da Tijuca|Mata de Araucárias
Que oceano banha o litoral do Brasil?|Atlântico|Pacífico|Índico|Ártico
Que objeto mostra as horas?|Relógio|Bússola|Termômetro|Balança
Que objeto mede a temperatura?|Termômetro|Régua|Balança|Relógio
Que objeto usamos para medir comprimento?|Régua|Copo|Ímã|Apito
O que o ímã costuma atrair?|Prego de ferro|Folha de papel|Copo de vidro|Colher de pau
Qual destes materiais vem das árvores?|Papel|Vidro|Ferro|Plástico
O que se deve fazer com garrafas vazias?|Separar para reciclar|Jogar no rio|Deixar na praia|Enterrar no quintal
Qual destes flutua na água?|Rolha|Pedra|Moeda|Prego
Que dia vem depois de sexta-feira?|Sábado|Domingo|Quinta-feira|Segunda-feira
Qual é o primeiro mês do ano?|Janeiro|Março|Dezembro|Junho
Em que mês é o Natal?|Dezembro|Outubro|Janeiro|Junho
Onde o Sol aparece de manhã?|No leste|No oeste|No norte|No sul
Qual destes animais dá leite para os filhotes?|Gato|Jacaré|Pombo|Sardinha
Que parte do corpo usamos para ouvir?|Orelha|Nariz|Língua|Joelho
Quantas rodas tem um triciclo?|Três|Duas|Quatro|Cinco
`),
...linhas(12, `
Qual é o maior país da América do Sul?|Brasil|Argentina|Peru|Colômbia
Qual é a capital da Argentina?|Buenos Aires|Santiago|Montevidéu|Lima
Qual é a capital de Portugal?|Lisboa|Porto|Madri|Coimbra
Qual é a capital da França?|Paris|Lyon|Roma|Bruxelas
Qual é a capital da Itália?|Roma|Milão|Veneza|Atenas
Qual é a capital do Japão?|Tóquio|Pequim|Seul|Bangcoc
Qual é a capital do Peru?|Lima|Quito|La Paz|Bogotá
Qual é a capital da Bahia?|Salvador|Recife|Fortaleza|Aracaju
Qual é a capital de Pernambuco?|Recife|Natal|Maceió|João Pessoa
Qual é a capital do Amazonas?|Manaus|Belém|Porto Velho|Rio Branco
Qual é a capital do Paraná?|Curitiba|Florianópolis|Londrina|Porto Alegre
Qual é a capital de Minas Gerais?|Belo Horizonte|Uberlândia|Ouro Preto|Juiz de Fora
Qual é a capital do Ceará?|Fortaleza|Teresina|São Luís|Natal
Qual é o maior estado do Brasil em área?|Amazonas|Pará|Mato Grosso|Minas Gerais
Quantos estados tem o Brasil, sem contar o Distrito Federal?|26|24|27|30
Em que região do Brasil fica a Bahia?|Nordeste|Norte|Sudeste|Centro-Oeste
Em que região fica o Rio Grande do Sul?|Sul|Sudeste|Nordeste|Norte
Qual destes países não faz fronteira com o Brasil?|Chile|Peru|Uruguai|Venezuela
Em que continente fica o Egito?|África|Ásia|Europa|Oceania
Em que continente fica a Índia?|Ásia|África|Europa|Oceania
Em que país ficam as pirâmides de Gizé?|Egito|México|Grécia|Iraque
Em que país fica a Torre Eiffel?|França|Itália|Inglaterra|Espanha
Em que país fica a cidade antiga de Machu Picchu?|Peru|México|Bolívia|Guatemala
Em que cidade fica o Cristo Redentor?|Rio de Janeiro|São Paulo|Salvador|Brasília
Qual é o maior oceano do planeta?|Pacífico|Atlântico|Índico|Ártico
Qual é o maior deserto quente do mundo?|Saara|Atacama|Kalahari|Gobi
Qual é a montanha mais alta acima do nível do mar?|Everest|Aconcágua|Kilimanjaro|Mont Blanc
Em que ano os portugueses chegaram ao Brasil?|1500|1492|1822|1889
Em que ano o Brasil declarou a independência?|1822|1500|1808|1889
Em que ano foi proclamada a República no Brasil?|1889|1822|1888|1930
Em que ano a Lei Áurea acabou com a escravidão no Brasil?|1888|1822|1850|1900
Quem proclamou a independência do Brasil?|Dom Pedro I|Dom Pedro II|Dom João VI|Tiradentes
Quem assinou a Lei Áurea?|Princesa Isabel|Dona Leopoldina|Maria I|Anita Garibaldi
Que povos já viviam no Brasil antes de 1500?|Povos indígenas|Vikings|Romanos|Egípcios
Qual é o planeta mais próximo do Sol?|Mercúrio|Vênus|Terra|Marte
Qual é o maior planeta do Sistema Solar?|Júpiter|Saturno|Netuno|Terra
Quantos planetas tem o Sistema Solar?|Oito|Sete|Nove|Dez
Qual é o satélite natural da Terra?|Lua|Sol|Marte|Vênus
O que é o Sol?|Uma estrela|Um planeta|Um satélite|Um cometa
Quanto tempo a Terra leva para dar uma volta no Sol?|Cerca de um ano|Um dia|Um mês|Dez anos
O que causa o dia e a noite?|A rotação da Terra|A volta da Lua|As nuvens|As marés
Que gás os seres humanos precisam respirar?|Oxigênio|Hélio|Gás carbônico|Hidrogênio
Que gás as plantas retiram do ar para fazer alimento?|Gás carbônico|Oxigênio|Hélio|Neônio
Qual é a fórmula da água?|H2O|CO2|O2|NaCl
A quantos graus Celsius a água ferve ao nível do mar?|100|50|90|212
A quantos graus Celsius a água congela?|0|10|32|100
Como se chama a passagem do líquido para o vapor?|Evaporação|Condensação|Fusão|Solidificação
Quantos ossos tem, mais ou menos, um adulto?|206|50|500|1000
Que órgão comanda o corpo?|Cérebro|Coração|Fígado|Estômago
Que células do sangue levam o oxigênio?|Glóbulos vermelhos|Glóbulos brancos|Plaquetas|Neurônios
Que células do sangue ajudam a defender o corpo?|Glóbulos brancos|Glóbulos vermelhos|Neurônios|Fibras
Que animal é um anfíbio?|Sapo|Jacaré|Lagarto|Golfinho
Qual destes é um réptil?|Jacaré|Salamandra|Rã|Pinguim
Como se chama o animal que só come plantas?|Herbívoro|Carnívoro|Onívoro|Parasita
Quanto é 7 vezes 8?|56|54|48|64
Quanto é 9 vezes 6?|54|56|45|63
Quanto é 144 dividido por 12?|12|11|14|16
Quanto é 25% de 200?|50|25|40|75
Qual é a metade de um quarto?|Um oitavo|Um meio|Um sexto|Dois quartos
Quantos graus tem um ângulo reto?|90|45|180|360
Quanto somam os ângulos de um triângulo?|180 graus|90 graus|270 graus|360 graus
Qual destes é um número primo?|13|15|21|27
Quantos lados tem um hexágono?|Seis|Cinco|Sete|Oito
Quantos metros tem um quilômetro?|1000|100|10|10000
Quantos gramas tem um quilo?|1000|100|500|10000
Quantos anos tem um século?|100|10|1000|50
Que número é o XV em algarismos romanos?|15|5|10|25
Qual destas palavras é um verbo?|Correr|Bonito|Mesa|Ontem
Qual destas palavras é um adjetivo?|Feliz|Cadeira|Pular|Nunca
Qual é o coletivo de peixes?|Cardume|Alcateia|Enxame|Rebanho
Qual é o coletivo de lobos?|Alcateia|Cardume|Manada|Ninhada
Qual é o coletivo de abelhas?|Enxame|Matilha|Manada|Rebanho
Que sinal encerra uma pergunta?|Ponto de interrogação|Ponto final|Vírgula|Dois-pontos
Quem escreveu as histórias do Sítio do Picapau Amarelo?|Monteiro Lobato|Ziraldo|Machado de Assis|Cecília Meireles
Quem criou a Turma da Mônica?|Mauricio de Sousa|Ziraldo|Monteiro Lobato|Portinari
Quem escreveu "O Menino Maluquinho"?|Ziraldo|Mauricio de Sousa|Jorge Amado|Ruth Rocha
Quem pintou a Mona Lisa?|Leonardo da Vinci|Michelangelo|Van Gogh|Picasso
Que brasileiro é conhecido como um dos pais da aviação?|Santos Dumont|Oswaldo Cruz|Villa-Lobos|Barão de Mauá
Quantas cordas tem o violão mais comum?|Seis|Quatro|Cinco|Oito
Qual destes instrumentos é de percussão?|Pandeiro|Violino|Clarinete|Harpa
De quantos em quantos anos acontece a Copa do Mundo de futebol?|Quatro|Dois|Três|Cinco
Quantos aros tem o símbolo das Olimpíadas?|Cinco|Quatro|Seis|Sete
Quantos jogadores de cada time ficam em quadra no vôlei?|Seis|Cinco|Sete|Onze
Em que esporte se marca uma cesta?|Basquete|Vôlei|Handebol|Tênis
Que luta tem golpes, faixas e nasceu no Japão?|Judô|Capoeira|Esgrima|Boxe
Que arte brasileira mistura luta, música e roda?|Capoeira|Balé|Judô|Frevo
Que dança com sombrinha colorida é típica de Pernambuco?|Frevo|Tango|Valsa|Forró
Que bebida de erva é tradicional no Sul do Brasil?|Chimarrão|Chocolate quente|Suco de caju|Limonada
De que raiz vem a tapioca?|Mandioca|Batata-doce|Beterraba|Gengibre
De que planta vem o chocolate?|Cacaueiro|Cafeeiro|Coqueiro|Seringueira
De que árvore se tira o látex para fazer borracha?|Seringueira|Araucária|Ipê|Cajueiro
Qual árvore deu nome ao nosso país?|Pau-brasil|Jacarandá|Ipê-amarelo|Mangueira
Que instrumento aponta o norte?|Bússola|Barômetro|Cronômetro|Microscópio
Que instrumento serve para ver coisas muito pequenas?|Microscópio|Telescópio|Periscópio|Binóculo
Que peça do computador é usada para digitar?|Teclado|Monitor|Caixa de som|Câmera
Qual destas é uma fonte de energia renovável?|Vento|Carvão|Petróleo|Gás natural
Que rio atravessa a floresta amazônica e dá nome a um estado?|Amazonas|Tietê|Paraná|São Francisco
Qual é a capital do Chile?|Santiago|Lima|Buenos Aires|Caracas
Quantos minutos tem meia hora?|30|15|45|50
Como se chama o animal que come plantas e carne?|Onívoro|Herbívoro|Carnívoro|Vegetariano
`),
...linhas(16, `
Qual é a capital da Austrália?|Camberra|Sydney|Melbourne|Perth
Qual é a capital do Canadá?|Ottawa|Toronto|Vancouver|Montreal
Qual é a capital da Turquia?|Ancara|Istambul|Esmirna|Atenas
Qual é a capital do Marrocos?|Rabat|Casablanca|Marraquexe|Túnis
Qual é a capital da Suíça, sede do governo?|Berna|Zurique|Genebra|Basileia
Qual é a capital da Nova Zelândia?|Wellington|Auckland|Christchurch|Camberra
Qual é a capital do Uruguai?|Montevidéu|Assunção|Punta del Este|Santiago
Qual é a capital do Paraguai?|Assunção|Sucre|Montevidéu|Quito
Qual é a capital do Tocantins?|Palmas|Araguaína|Macapá|Boa Vista
Qual é a capital de Sergipe?|Aracaju|Maceió|João Pessoa|Teresina
Qual é a capital do Amapá?|Macapá|Boa Vista|Rio Branco|Palmas
Qual é a capital de Roraima?|Boa Vista|Porto Velho|Macapá|Rio Branco
Qual é o menor país do mundo em área?|Vaticano|Mônaco|San Marino|Malta
Qual é o maior país do mundo em área?|Rússia|Canadá|China|Estados Unidos
Que cordilheira se estende ao longo do oeste da América do Sul?|Andes|Alpes|Himalaia|Rochosas
Que estreito separa a Europa da África no Mediterrâneo?|Gibraltar|Bósforo|Bering|Ormuz
Que linha imaginária divide a Terra em hemisférios Norte e Sul?|Equador|Meridiano de Greenwich|Trópico de Câncer|Círculo Polar
Que bioma brasileiro é típico do sertão nordestino?|Caatinga|Pampa|Pantanal|Mata Atlântica
Que bioma é famoso pelas grandes áreas alagadas no Centro-Oeste?|Pantanal|Caatinga|Pampa|Cerrado
Que bioma predomina no extremo sul do Brasil?|Pampa|Cerrado|Caatinga|Amazônia
Em que ano começou a Primeira Guerra Mundial?|1914|1905|1918|1939
Em que ano terminou a Segunda Guerra Mundial?|1945|1939|1918|1950
Em que ano começou a Revolução Francesa?|1789|1500|1815|1917
Em que ano caiu o Muro de Berlim?|1989|1961|1975|2001
Em que ano o ser humano pisou na Lua pela primeira vez?|1969|1957|1961|1975
Quem foi a primeira pessoa a pisar na Lua?|Neil Armstrong|Yuri Gagarin|Buzz Aldrin|Michael Collins
Quem foi o primeiro ser humano a ir ao espaço?|Yuri Gagarin|Neil Armstrong|John Glenn|Alan Shepard
Em que ano a família real portuguesa chegou ao Brasil?|1808|1500|1822|1840
Em que ano foi promulgada a atual Constituição do Brasil?|1988|1946|1964|1994
Que presidente mandou construir Brasília?|Juscelino Kubitschek|Getúlio Vargas|Jânio Quadros|João Goulart
Em que ano Brasília foi inaugurada?|1960|1950|1970|1988
Que moeda o Brasil adotou em 1994?|Real|Cruzeiro|Cruzado|Peso
Que civilização construiu o Coliseu?|Romana|Grega|Egípcia|Persa
Em que país nasceram os Jogos Olímpicos da Antiguidade?|Grécia|Itália|Egito|Turquia
Que povo antigo escrevia com hieróglifos e erguia pirâmides no Nilo?|Egípcios|Fenícios|Romanos|Persas
Quem chegou à América em 1492 numa expedição da Espanha?|Cristóvão Colombo|Vasco da Gama|Pedro Álvares Cabral|Fernão de Magalhães
Qual é o símbolo químico do ouro?|Au|Ag|Ou|Fe
Qual é o símbolo químico do ferro?|Fe|F|Ir|Au
Qual é o símbolo químico do sódio?|Na|So|S|K
Qual é o gás mais abundante no ar?|Nitrogênio|Oxigênio|Gás carbônico|Argônio
Qual é o elemento mais leve?|Hidrogênio|Hélio|Oxigênio|Lítio
Que partícula do átomo tem carga negativa?|Elétron|Próton|Nêutron|Núcleo
Que parte da célula guarda a maior parte do DNA?|Núcleo|Membrana|Ribossomo|Citoplasma
Que estrutura da célula é chamada de usina de energia?|Mitocôndria|Ribossomo|Núcleo|Lisossomo
Como as plantas produzem alimento usando a luz?|Fotossíntese|Respiração|Fermentação|Digestão
Que vitamina a pele produz com ajuda do sol?|Vitamina D|Vitamina C|Vitamina A|Vitamina K
Que órgão filtra o sangue e produz a urina?|Rim|Pulmão|Baço|Pâncreas
Que órgão produz a insulina?|Pâncreas|Rim|Vesícula|Baço
Qual é o osso mais comprido do corpo humano?|Fêmur|Úmero|Tíbia|Coluna
Quem propôs a teoria da evolução por seleção natural?|Charles Darwin|Isaac Newton|Louis Pasteur|Gregor Mendel
Quem é associado às três leis do movimento?|Isaac Newton|Albert Einstein|Galileu Galilei|Nikola Tesla
Quem criou a teoria da relatividade?|Albert Einstein|Isaac Newton|Niels Bohr|Stephen Hawking
Que cientista ganhou dois prêmios Nobel estudando radioatividade e elementos?|Marie Curie|Ada Lovelace|Rosalind Franklin|Jane Goodall
Que médico brasileiro descreveu a doença de Chagas?|Carlos Chagas|Oswaldo Cruz|Vital Brazil|Adolfo Lutz
Quanto viaja a luz no vácuo, aproximadamente, por segundo?|300 mil quilômetros|3 mil quilômetros|30 mil quilômetros|3 milhões de quilômetros
Qual é a unidade de força no Sistema Internacional?|Newton|Joule|Watt|Pascal
Qual é a unidade de resistência elétrica?|Ohm|Volt|Ampere|Watt
Qual é a raiz quadrada de 169?|13|11|12|14
Quanto é 2 elevado à quinta potência?|32|10|25|64
Se 3x = 27, quanto vale x?|9|6|8|24
Qual é o valor aproximado de pi?|3,14|2,71|1,61|3,41
No triângulo retângulo, o lado maior se chama...|Hipotenusa|Cateto|Mediana|Bissetriz
Qual é a média de 4, 8 e 12?|8|6|10|12
Quanto é 15% de 300?|45|30|15|60
Quantos segundos tem uma hora?|3600|600|1000|6000
Quem escreveu "Dom Casmurro"?|Machado de Assis|José de Alencar|Jorge Amado|Eça de Queirós
Quem escreveu "Vidas Secas"?|Graciliano Ramos|Guimarães Rosa|Érico Veríssimo|Rachel de Queiroz
Quem escreveu "Grande Sertão: Veredas"?|Guimarães Rosa|Graciliano Ramos|Euclides da Cunha|Jorge Amado
Quem escreveu "Capitães da Areia"?|Jorge Amado|Machado de Assis|Lima Barreto|Mário de Andrade
Quem escreveu "Romeu e Julieta"?|William Shakespeare|Miguel de Cervantes|Victor Hugo|Dante Alighieri
Quem escreveu "Dom Quixote"?|Miguel de Cervantes|William Shakespeare|Luís de Camões|Goethe
Quem escreveu "Os Lusíadas"?|Luís de Camões|Fernando Pessoa|Gil Vicente|Padre Antônio Vieira
Quem pintou o teto da Capela Sistina?|Michelangelo|Leonardo da Vinci|Rafael|Caravaggio
Quem pintou "A Noite Estrelada"?|Van Gogh|Monet|Picasso|Salvador Dalí
Quem pintou "Abaporu"?|Tarsila do Amaral|Anita Malfatti|Portinari|Di Cavalcanti
Que arquiteto brasileiro projetou os principais prédios de Brasília?|Oscar Niemeyer|Lúcio Costa|Burle Marx|Lina Bo Bardi
Que compositor continuou criando música depois de ficar surdo?|Beethoven|Mozart|Bach|Chopin
Qual figura de linguagem compara sem usar "como"?|Metáfora|Hipérbole|Onomatopeia|Ironia
"Morri de rir" é um exemplo de qual figura?|Hipérbole|Eufemismo|Antítese|Onomatopeia
Qual é o sujeito em "Os meninos jogam bola"?|Os meninos|Jogam|Bola|Jogam bola
Que palavra é sinônimo de "veloz"?|Rápido|Lento|Pesado|Calmo
Que palavra é antônimo de "escasso"?|Abundante|Raro|Pequeno|Fraco
Qual língua tem mais falantes nativos no mundo?|Mandarim|Inglês|Português|Francês
Qual é a língua oficial de Angola e de Moçambique?|Português|Francês|Inglês|Espanhol
Qual é a distância oficial aproximada de uma maratona?|42 quilômetros|21 quilômetros|10 quilômetros|100 quilômetros
Em que esporte se usam os termos saque, bloqueio e levantamento?|Vôlei|Basquete|Handebol|Futsal
No xadrez, que peça anda em formato de L?|Cavalo|Bispo|Torre|Peão
No xadrez, que peça anda só na diagonal?|Bispo|Torre|Cavalo|Rei
Quantas casas tem um tabuleiro de xadrez?|64|36|81|100
Que país venceu a primeira Copa do Mundo de futebol, em 1930?|Uruguai|Brasil|Itália|Argentina
Quantas Copas do Mundo masculinas o Brasil ganhou até 2022?|Cinco|Três|Quatro|Seis
Que cidade brasileira sediou os Jogos Olímpicos de 2016?|Rio de Janeiro|São Paulo|Brasília|Belo Horizonte
O que significa a sigla ONU?|Organização das Nações Unidas|Ordem Nacional Unida|Organização Norte Universal|União das Nações do Oeste
Quais são os três poderes no Brasil?|Executivo, Legislativo e Judiciário|Federal, Estadual e Municipal|Civil, Militar e Religioso|Câmara, Senado e Prefeitura
Que fenômeno acontece quando a Lua encobre o Sol?|Eclipse solar|Eclipse lunar|Aurora|Solstício
Que galáxia abriga o Sistema Solar?|Via Láctea|Andrômeda|Sombrero|Triângulo
Que camada da atmosfera nos protege de boa parte dos raios ultravioleta?|Camada de ozônio|Camada de nitrogênio|Crosta|Manto
Qual é a capital da Noruega?|Oslo|Estocolmo|Copenhague|Helsinque
Quantos cromossomos tem, em geral, uma célula do corpo humano?|46|23|44|92
Qual é o símbolo químico da prata?|Ag|Au|Pt|Pr
`),
];
