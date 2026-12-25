// Os papéis da Noite na Aldeia: textos próprios, em frases curtas (até 90 letras), lidos na carta secreta e na folha "Papéis".
               
                                        
                                                                                                                                            
                                                    
                                                           
                                                                                                                                

export const LADO                       = { lobos: "Lobos", aldeia: "Aldeia", sozinho: "Joga sozinho", muda: "Muda de lado" };
const A = "Com a aldeia, quando não sobra nenhum lobo.", L = "Com os lobos, quando eles são metade de quem ficou.";
const PALPITE = "Palpite: quem é lobo?"; // quem não tem poder de noite dá um palpite; acertar conta no fim

export const FICHA                   = {
  lobo: { nome: "Lobo", emoji: "🐺", lado: "lobos", carta: "Você é um LOBO", era: "lobo", vence: L, noite: "Quem os lobos vão pegar?", faz: "Toda noite escolhe, com a alcateia, quem vai sair da aldeia." },
  pai: { nome: "Pai dos Lobos", emoji: "🌕", lado: "lobos", carta: "Você é o PAI DOS LOBOS", era: "o pai dos lobos", vence: L, noite: "Quem os lobos vão pegar?", faz: "Ataca com os lobos. Uma vez no jogo, transforma quem foi atacado em lobo." },
  filhote: { nome: "Filhote de Lobo", emoji: "🐶", lado: "lobos", carta: "Você é o FILHOTE DE LOBO", era: "o filhote de lobo", vence: L, noite: "Quem os lobos vão pegar?", faz: "Ataca com os lobos. Se ele sair, na noite seguinte os lobos pegam duas pessoas." },
  espia: { nome: "Loba Espiã", emoji: "🕵️", lado: "lobos", carta: "Você é a LOBA ESPIÃ", era: "a loba espiã", vence: L, noite: "De quem você quer espiar o papel?", faz: "Toda noite espia o papel de alguém. Se for a única loba que sobrou, ela ataca." },
  vidente: { nome: "Vidente", emoji: "🔮", lado: "aldeia", carta: "Você é a VIDENTE", era: "a vidente", vence: A, noite: "Quem você quer ver?", faz: "Toda noite escolhe uma pessoa e descobre se ela é lobo." },
  guardia: { nome: "Guardiã", emoji: "🛡️", lado: "aldeia", carta: "Você é a GUARDIÃ", era: "a guardiã", vence: A, noite: "Quem você vai proteger?", faz: "Toda noite protege alguém dos lobos. Não pode repetir a mesma pessoa em seguida." },
  bruxa: { nome: "Bruxa", emoji: "🧪", lado: "aldeia", carta: "Você é a BRUXA", era: "a bruxa", vence: A, noite: PALPITE, faz: "Tem duas poções, uma de cada: uma salva quem foi atacado, a outra tira alguém do jogo." },
  cacador: { nome: "Caçador", emoji: "🏹", lado: "aldeia", carta: "Você é o CAÇADOR", era: "o caçador", vence: A, noite: PALPITE, faz: "Quando sai do jogo, por qualquer motivo, escolhe alguém para sair junto." },
  cupido: { nome: "Cupido", emoji: "💘", lado: "aldeia", carta: "Você é o CUPIDO", era: "o cupido", vence: "Com a aldeia. Ou com o casal, se os dois forem de lados diferentes e ficarem até o fim.", noite: PALPITE, faz: "Na primeira noite junta um casal. Se um dos dois sair, o outro sai também." },
  menina: { nome: "Menina que Espia", emoji: "🪟", lado: "aldeia", carta: "Você é a MENINA QUE ESPIA", era: "a menina que espia", vence: A, noite: "Qual casa você vai vigiar?", faz: "Toda noite vigia uma casa e descobre quem foi até lá, lobo ou não." },
  raposa: { nome: "Raposa", emoji: "🦊", lado: "aldeia", carta: "Você é a RAPOSA", era: "a raposa", vence: A, noite: "Quem você vai farejar?", faz: "Fareja alguém e os dois vizinhos da roda: tem lobo ali? Se não tiver, perde o faro." },
  teimoso: { nome: "Vovô Teimoso", emoji: "👴", lado: "aldeia", carta: "Você é o VOVÔ TEIMOSO", era: "o vovô teimoso", vence: A, noite: PALPITE, faz: "Aguenta o primeiro ataque da noite e continua no jogo." },
  voz: { nome: "Prefeita", emoji: "🏅", lado: "aldeia", carta: "Você é a PREFEITA", era: "a prefeita", vence: A, noite: PALPITE, faz: "O voto dela vale 2. Ninguém fica sabendo." },
  irmao: { nome: "Irmãos", emoji: "👯", lado: "aldeia", carta: "Você é um dos IRMÃOS", era: "um dos irmãos", vence: A, noite: PALPITE, faz: "São dois e sabem quem é o outro. Se um sair, o voto do outro passa a valer 2." },
  corvo: { nome: "Dona do Corvo", emoji: "🪶", lado: "aldeia", carta: "Você é a DONA DO CORVO", era: "a dona do corvo", vence: A, noite: "Quem vai receber a pena?", faz: "Toda noite dá uma pena a alguém, que começa o dia com 2 votos contra." },
  urso: { nome: "Amigo do Urso", emoji: "🐻", lado: "aldeia", carta: "Você é o AMIGO DO URSO", era: "o amigo do urso", vence: A, noite: PALPITE, faz: "De manhã o urso rosna para todos ouvirem se houver lobo ao lado dele na roda." },
  aldeao: { nome: "Aldeão", emoji: "🧑‍🌾", lado: "aldeia", carta: "Você é ALDEÃO", era: "aldeão", vence: A, noite: "Quem você vai observar?", faz: "Toda noite observa alguém. Na segunda vez com a mesma pessoa, descobre se ela é lobo." },
  bobo: { nome: "Bobo da Corte", emoji: "🤡", lado: "sozinho", carta: "Você é o BOBO DA CORTE", era: "o bobo da corte", vence: "Se a aldeia votar nele e ele sair. O jogo continua para os outros.", noite: PALPITE, faz: "Quer ser mandado embora. Faça todos desconfiarem de você, sem exagerar!" },
  flautista: { nome: "Flautista", emoji: "🪈", lado: "sozinho", carta: "Você é o FLAUTISTA", era: "o flautista", vence: "Quando todos os outros que ficaram estão encantados.", noite: "Quem você vai encantar?", faz: "Toda noite encanta uma pessoa com a música. Quem é encantado fica sabendo." },
  solitario: { nome: "Lobo Solitário", emoji: "🌗", lado: "sozinho", carta: "Você é o LOBO SOLITÁRIO", era: "o lobo solitário", vence: "Se ficar no jogo até sobrarem só duas pessoas.", noite: "Quem você vai pegar?", faz: "Uma noite sim, outra não, ataca quem quiser, até lobo. A alcateia não sabe quem é ele." },
  aprendiz: { nome: "Menino da Mata", emoji: "🌿", lado: "muda", carta: "Você é o MENINO DA MATA", era: "o menino da mata", vence: "Com a aldeia. Se virar lobo, com os lobos.", noite: PALPITE, faz: "Na primeira noite escolhe um modelo. Se o modelo sair do jogo, ele vira lobo." },
};
export const PALPITAR = PALPITE;
/** A ordem na folha e na montagem: lobos, aldeia e os outros. */
export const ORDEM = Object.keys(FICHA)       ;
export const BOBAS = ["Quem uiva melhor?", "Quem tem mais sono?", "Quem cozinha melhor?", "Quem contaria histórias?", "Quem é mais corajoso?", "Quem se perde fácil?"];
