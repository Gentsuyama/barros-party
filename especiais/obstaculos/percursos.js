// Os 100 percursos, em dados. C = de correr (a sequência de obstáculos, com curvas "dir" e "esq"); A = arena (piso, perigos, tarefa).
// tipo: corrida, sobreviver, pontos, equipe, memoria ou final. regra: o que conta ali. dif: 1 tranquilo, 2 médio, 3 difícil.
// A ordem não muda: o número é a identidade do percurso. testes/obstaculos.test.ts recusa impossível, repetido e parecido demais.
const L = []; const poe = (nome, tema, tipo, regra, dif, o) => { L.push({ id: L.length + 1, nome, tema, tipo, regra, dif, ...o }); };
const C = (nome, tema, dif, seq, tipo = "corrida") => poe(nome, tema, tipo, "chegar", dif, { seq });
const A = (nome, tema, tipo, regra, dif, piso, mais = [], faz = null, o = {}) => poe(nome, tema, tipo, regra, dif, { arena: { piso, mais, faz }, ...o });
const D = "dir", E = "esq";

// ---------- 1 a 43: corridas ----------
C("Rua dos Doces Malucos", "doces", 1, ["pinos", ["esteiras", { jeito: "faixas" }], "bolas", D, "trampolins", "gangorras", E, ["portas", { n: 2 }], "pulapula"]);
C("Castelo dos Martelos", "castelo", 2, [["degraus", { n: 3 }], ["martelos", { n: 4 }], D, "portoes", "helices", D, ["martelos", { n: 3, w: 2.8, junto: 1 }], ["catracas", { n: 1 }]]);
C("Selva dos Cipós", "selva", 3, ["pedras", "cipos", E, ["tabuas", { n: 8 }], ["toras", { n: 2 }], D, ["cipos", { n: 1, V: 7 }], "lama"]);
C("Ladeira Gelada", "neve", 1, ["escorrega", "gelo", D, ["pinos", { anda: 1 }], ["escorrega", { L: 20, n: 4 }], E, "rolos", ["gelo", { w: 5 }]]);
C("Porto das Balsas", "praia", 2, ["balsas", ["pedras", { n: 4 }], D, ["balsas", { jeito: "frente", n: 2 }], ["canhoes", { n: 3 }], D, "balanco", ["balsas", { n: 4, T: 124 }]]);
C("Fábrica de Esteiras", "brinquedos", 2, [["esteiras", { jeito: "faixas", n: 3 }], "prensas", D, ["esteiras", { jeito: "lado" }], "gavetas", E, ["esteiras", { jeito: "xadrez", n: 4 }], ["socos", { n: 3 }]]);
C("Subida do Bolo de Andares", "doces", 2, ["degraus", "rolos", E, "elevadores", "bolas", E, ["trampolins", { n: 2 }], "rolante", ["degraus", { n: 5 }]]);
C("Estação dos Trenzinhos", "cidade", 2, ["trens", ["portoes", { n: 2 }], E, ["trens", { n: 4, P: 150 }], "catracas", D, "rolante", ["trens", { n: 2, T: 62, P: 124 }]]);
C("Moinho de Vento", "fazenda", 2, [["helices", { n: 3 }], "ventos", D, "sopro", ["helices", { n: 2, pas: 4, w: 0.04 }], D, ["ventos", { n: 4, w: 3.4 }], "vigas"]);
C("Carrossel da Vovó", "circo", 1, ["carrossel", "discos", D, "varredora", "gangorras", E, ["carrossel", { w: -0.04, n: 6 }], ["pulapula", { n: 2 }]]);
C("Rio de Chocolate", "doces", 3, ["afundam", "lama", E, ["tabuas", { n: 10 }], "toras", E, ["pedras", { n: 6 }], "rolao"]);
C("Cozinha Apressada", "cozinha", 2, [["prensas", { n: 2 }], ["esteiras", { jeito: "lado", n: 4 }], D, "chuva", "rolao", D, ["socos", { n: 5 }], "espuma"]);
C("De Nuvem em Nuvem", "ceu", 3, [["pulapula", { n: 4 }], ["sopro", { n: 1 }], E, "pisca", ["pulapula", { n: 3, D: 5.2 }], D, ["sopro", { n: 3 }], ["pedras", { r: 1, passo: 3.2 }]]);
C("Templo das Bolonas", "deserto", 2, ["bolas", "gavetas", D, ["bolas", { L: 26, n: 5 }], "demolidor", E, ["martelos", { n: 2 }], ["rolos", { meia: 1 }]]);
C("Volta na Órbita", "espaco", 3, [["discos", { n: 4 }], "giratoria", E, ["sopro", { dy: 3.4 }], "roda", E, ["discos", { n: 3, R: 2.7, w: 0.06 }], "canhaogente"]);
C("Fundo do Mar", "mar", 2, ["toras", "aspirador", D, "pioes", "ondas", D, ["aspirador", { n: 1, g: 30 }], "balanco"]);
C("Parque Saltitante", "jardim", 1, ["trampolins", "pulapula", E, "pipocas", ["trampolins", { n: 2 }], E, "canhaogente", ["pipocas", { w: 5.6 }]]);
C("Vulcão Acordado", "vulcao", 3, [["pisca", { n: 6 }], "chuva", D, "afundam", "canhoes", E, "teclas", "bolas"]);
C("Teclado Gigante", "circo", 2, [["teclas", { n: 12 }], ["socos", { n: 3 }], D, ["teclas", { n: 8, T: 140 }], ["discos", { n: 2 }], E, ["ondas", { c: 2 }], "teclas"]);
C("Canteiro de Obras", "cidade", 3, ["vigas", "demolidor", E, ["elevadores", { n: 2 }], ["vigas", { n: 5, w: 1.35 }], E, "prensas", "muralhas"]);
C("Corredor das Luvas", "circo", 2, ["socos", "paredao", D, ["socos", { n: 6, w: 4.4 }], ["gavetas", { n: 3 }], D, "ariete", "espuma"]);
C("Pontes de Corda", "selva", 3, [["tabuas", { n: 10 }], "balanco", D, "cipos", ["tabuas", { n: 12, w: 3.2 }], E, ["toras", { n: 2, l: 8 }]]);
C("Roda-Gigante Dupla", "circo", 3, ["roda", ["varredora", { n: 2, w: 0.035 }], E, ["roda", { T: 220 }], "giratoria", E, "pinos", "trampolins"]);
C("Rua do Vendaval", "cidade", 2, [["ventos", { n: 4 }], "muralhas", D, ["ventos", { n: 3, w: 3.2, g: 20 }], "paredao", D, "sopro", "helices"]);
C("Pista de Patinação", "neve", 2, [["gelo", { L: 24 }], ["pinos", { n: 5, L: 18 }], E, ["discos", { n: 2, R: 4 }], ["gelo", { w: 4.6 }], E, "escorrega", "varredora"]);
C("Celeiro Bagunçado", "fazenda", 1, [["espuma", { n: 3 }], ["gangorras", { n: 3 }], D, ["lama", { L: 16, n: 7 }], "rolos", D, "trampolins", "catracas"]);
C("Pirâmide que Anda", "deserto", 2, [["ondas", { n: 6 }], "degraus", E, ["muralhas", { n: 3 }], "elevadores", D, ["gavetas", { n: 5 }], ["ondas", { n: 5, alt: 2.3 }]]);
C("Submarino Furado", "mar", 2, ["aspirador", ["canhoes", { n: 5 }], E, "balsas", "frestas", E, "pioes", ["aspirador", { n: 3, g: 20 }]]);
C("Escorregão do Arco-Íris", "ceu", 1, [["escorrega", { L: 34, n: 7 }], ["pulapula", { n: 2 }], ["escorrega", { L: 22, g: 0.4, n: 4 }], D, "sopro", ["escorrega", { L: 30, n: 6 }]]);
C("Bigorna e Tambor", "castelo", 3, [["ariete", { n: 3 }], ["prensas", { n: 4 }], D, ["toras", { n: 4 }], "demolidor", D, "ariete", "degraus"]);
C("Lua de Queijo", "espaco", 2, [["canhaogente", { D: 19 }], ["pedras", { n: 6 }], E, ["canhaogente", { D: 15, dy: 2.4 }], ["pisca", { n: 4 }], E, ["giratoria", { n: 2 }]]);
C("Gaveteiro do Gigante", "brinquedos", 2, [["gavetas", { n: 5 }], ["esteiras", { jeito: "xadrez" }], D, ["gavetas", { T: 98 }], ["degraus", { n: 3 }], "elevadores", D, ["labirinto", { c: 4, n: 3 }]]);
C("Rolo de Macarrão", "cozinha", 2, [["rolao", { n: 3 }], ["rolos", { P: 88 }], E, ["rolao", { n: 4, g: 3.6 }], "bolas", D, ["toras", { n: 2, g: 3 }]]);
C("Jardim dos Piões", "jardim", 1, [["pioes", { n: 4 }], "carrossel", D, "lama", ["pioes", { n: 5, L: 18 }], E, ["pinos", { anda: 1 }], "pedras"]);
C("Trem-Bala", "cidade", 3, [["trens", { n: 5, T: 58, P: 132 }], ["tabuas", { n: 6 }], D, ["canhoes", { n: 6, P: 76 }], ["trens", { n: 3, T: 52, P: 140 }]]);
C("Relógio Maluco", "brinquedos", 3, ["giratoria", ["helices", { n: 3, pas: 2 }], D, ["varredora", { n: 3, w: 0.028 }], ["catracas", { n: 3 }], D, ["demolidor", { T: 124 }], "discos"]);
C("Cachoeira ao Contrário", "selva", 2, ["rolante", ["rolos", { L: 24 }], E, ["rolante", { L: 20, b: 3.9 }], "bolas", E, "balsas", ["rolante", { L: 12, g: 0.34 }]]);
C("Caminho das Pulgas", "jardim", 2, [["pulapula", { n: 5 }], E, ["trampolins", { n: 3 }], E, "pipocas", ["pulapula", { n: 3, D: 5.3 }]]);
C("Escada para a Lua", "espaco", 2, [["elevadores", { n: 2 }], ["degraus", { n: 3, alt: 1.2 }], D, ["elevadores", { n: 1, alt: 4 }], ["sopro", { n: 2, dy: 3.6 }], D, "roda", ["elevadores", { n: 2, T: 140 }]]);
C("Bolha de Sabão", "mar", 2, ["gelo", "sopro", D, ["pisca", { c: 3, n: 6 }], ["pulapula", { n: 2 }], D, ["gelo", { L: 20 }], ["cipos", { n: 1 }]]);
C("Guarda-Sol no Vendaval", "praia", 3, ["ventos", ["chuva", { n: 12 }], E, ["balanco", { A: 0.5 }], ["ventos", { n: 5 }], E, ["afundam", { n: 6 }]]);
C("Lava-Rápido", "cidade", 1, ["espuma", ["esteiras", { jeito: "lado", n: 2 }], "prensas", E, "rolao", "ventos", ["catracas", { n: 2, w: 0.06 }], ["espuma", { n: 3 }]]);
C("Serraria das Toras", "fazenda", 2, ["rolos", ["toras", { n: 5 }], E, ["rolos", { meia: 1, P: 84 }], ["frestas", { total: 1 }], D, ["tabuas", { n: 7 }], ["ariete", { n: 1 }]]);

// ---------- 44 a 53: memória e lógica ----------
C("Portas e Mais Portas", "castelo", 1, [["portas", { n: 4 }], E, ["portas", { n: 3, c: 5 }], D, ["portas", { n: 3, c: 3 }], "espuma"], "memoria");
C("Caminho Secreto", "deserto", 2, ["secreto", D, "cores", D, ["secreto", { n: 6, c: 5 }], "degraus"], "memoria");
C("Labirinto Verde", "jardim", 1, [["labirinto", { c: 5, n: 4 }], "botoes", D, ["labirinto", { c: 4, n: 5 }]], "memoria");
C("Cofre dos Botões", "brinquedos", 2, [["botoes", { n: 3, ordem: 1 }], ["portas", { n: 2 }], E, ["botoes", { n: 4, ordem: 1 }], ["secreto", { n: 4 }], ["botoes", { n: 2 }]], "memoria");
C("Semáforo de Cores", "cidade", 2, [["cores", { n: 7 }], ["trens", { n: 2 }], E, ["cores", { n: 8, c: 5 }], ["portoes", { n: 2 }], D, "cores"], "memoria");
A("Pisou na Cor Certa", "circo", "memoria", "ficar", 1, ["tabuleiro", { tipo: "cores", q: 4, olha: 60 }]);
A("Figuras Escondidas", "selva", "memoria", "ficar", 2, ["tabuleiro", { tipo: "figuras", q: 4, c: 6, l: 6, forma: "cruz", esconde: 1, olha: 150, corre: 140, S: 2.4 }]);
A("Conta Rápida", "espaco", "memoria", "ficar", 2, ["tabuleiro", { tipo: "soma", q: 5, c: 5, l: 3, olha: 60, corre: 165, S: 2.8 }], [["pinos", { n: 2 }]]);
A("Quantos Bichos?", "fazenda", "memoria", "ficar", 1, ["tabuleiro", { tipo: "conta", q: 4, c: 2, l: 2, S: 4.4, vao: 1.5, olha: 165, corre: 120 }]);
A("Fuja Dessa Cor", "vulcao", "memoria", "ficar", 2, ["tabuleiro", { tipo: "cores", nao: 1, q: 3, c: 5, l: 5, S: 2.5, esconde: 1, forma: "anel", olha: 100, corre: 90 }], [["canhoes", { n: 3, P: 170 }]]);

// ---------- 54 a 68: sobreviver ----------
A("Colmeia em Queda", "jardim", "sobreviver", "ficar", 1, ["hex", { n: 3, R: 6, cai: 34 }]);
A("Ponteiros do Relógio", "brinquedos", "sobreviver", "ficar", 1, ["disco", { r: 9 }], [["barras", { n: 1, alta: 1 }]]);
A("Pula Corda Gigante", "circo", "sobreviver", "ficar", 2, ["disco", { r: 7.5 }], [["corda", {}]]);
A("Lá Vem o Muro", "castelo", "sobreviver", "ficar", 1, ["quadra", { w: 10, l: 12 }], [["paredes", { n: 4, P: 270, T: 104, vao: 2.1 }]]);
A("Rolo Desembestado", "cozinha", "sobreviver", "ficar", 2, ["rolao", {}]);
A("Chuva de Melancia", "fazenda", "sobreviver", "ficar", 1, ["quadra", { w: 11.5, l: 11.5 }], [["chuva", { n: 17, P: 92 }]]);
A("Gelo Fino", "neve", "sobreviver", "ficar", 2, ["encolhe", { c: 9, S: 2.2, jeito: "aneis", passo: 190 }], [["pioes", { n: 2 }]]);
A("Tiro ao Boneco", "praia", "sobreviver", "ficar", 2, ["disco", { r: 7.6 }], [["canhoes", { n: 9, P: 108 }]]);
A("Prato na Vara", "circo", "sobreviver", "ficar", 3, ["disco", { r: 6.6, m: { t: "inclina", A: 0.42, B: 0.36, T: 190, T2: 143, f: 0 } }], [["pinos", { n: 6 }]]);
A("Briga de Piões", "brinquedos", "sobreviver", "ficar", 2, ["disco", { r: 8.2 }], [["pioes", { n: 6 }]]);
A("Ventania na Laje", "cidade", "sobreviver", "ficar", 2, ["quadra", { w: 12, l: 12 }], [["vento", { g: 34 }], ["muretas", { n: 4 }]]);
A("Ilhas que Afundam", "mar", "sobreviver", "ficar", 3, ["ilhas", { n: 9, r: 2.3, cai: 95, D: 7 }], [["canhoes", { n: 3, P: 170 }]]);
A("Carimbou, Achatou", "doces", "sobreviver", "ficar", 2, ["encolhe", { c: 6, S: 2.2, jeito: "linhas", passo: 260, sobra: 2 }], [["carimbos", { c: 4 }]]);
A("Ralo do Banheirão", "mar", "sobreviver", "ficar", 2, ["disco", { r: 9 }], [["ralo", { g: 26 }], ["toras", { n: 2, w: 13 }]]);
A("Toras na Serraria", "selva", "sobreviver", "ficar", 1, ["quadra", { w: 9, l: 17 }], [["toras", { n: 3, P: 150 }]]);

// ---------- 69 a 80: pontos e caça ----------
A("Praça das Moedas", "cidade", "pontos", "pontos", 1, ["quadra", { w: 19, l: 19 }], [["pinos", { n: 6 }]], ["moedas", { n: 18 }]);
A("Estrelas no Alto", "ceu", "pontos", "pontos", 1, ["disco", { r: 10 }], [["molas", { n: 5 }]], ["moedas", { n: 16, alto: 1, ouro: 5 }]);
A("Rabo de Raposa", "fazenda", "pontos", "rabo", 2, ["quadra", { w: 18, l: 18 }], [["muretas", { n: 6 }]], ["rabo", {}]);
A("Roda Dourada", "deserto", "pontos", "zona", 1, ["disco", { r: 10 }], [["pinos", { n: 4, anda: 0.02 }]], ["zona", { n: 5, R: 2.2 }]);
A("Borboletas Fujonas", "jardim", "pontos", "pontos", 1, ["disco", { r: 10.5 }], [["morros", { n: 3 }]], ["moedas", { n: 15, anda: 0.012, vis: "borboleta" }]);
A("Tesouro nas Ilhas", "praia", "pontos", "pontos", 2, ["ilhas", { n: 8, r: 2.2, D: 6.6 }], [], ["moedas", { n: 18, volta: 200 }]);
A("Rei do Morro", "castelo", "pontos", "zona", 2, ["monte", { n: 4 }], [["chuva", { n: 5 }]], ["zona", { n: 1, R: 2.7, lugares: 0.05 }]);
A("Moedas no Martelo", "castelo", "pontos", "pontos", 2, ["quadra", { w: 16, l: 16 }], [["martelos", { n: 5 }]], ["moedas", { n: 16 }]);
A("Rabo no Gelo", "neve", "pontos", "rabo", 2, ["disco", { r: 10, gelo: 1 }], [["pinos", { n: 8 }]], ["rabo", { quantos: 0.3 }]);
A("Pescaria Maluca", "mar", "pontos", "pontos", 2, ["quadra", { w: 17, l: 17 }], [["lama", { r: 0.6 }], ["pipocas", {}]], ["moedas", { n: 16, anda: 0.018, vis: "peixe" }]);
A("Biscoitos e Ponteiros", "doces", "pontos", "pontos", 2, ["disco", { r: 9.5 }], [["barras", { n: 2, w: 0.03, ac: 0 }]], ["moedas", { n: 18, volta: 140, vis: "biscoito" }]);
A("Bandeira na Ventania", "neve", "pontos", "zona", 2, ["quadra", { w: 16, l: 16 }], [["vento", { g: 26 }]], ["zona", { n: 4, cada: 240 }]);

// ---------- 81 a 90: equipes ----------
A("Bolão no Gol", "cidade", "equipe", "gol", 1, ["campo", { bolas: 1, w: 17, l: 20, gols: 11 }]);
A("Três Bolas, Dois Gols", "praia", "equipe", "gol", 2, ["campo", { bolas: 3, w: 18, l: 22, gols: 7 }], [["pinos", { n: 4 }]]);
A("Empurra-Empurra", "neve", "equipe", "empurra", 1, ["empurra", { L: 34 }]);
A("Bola contra Bola", "deserto", "equipe", "empurra", 2, ["empurra", { L: 38, w: 8, corre: 190 }], [["descida", {}]]);
A("Tinta no Pé", "brinquedos", "equipe", "pinta", 1, ["pintar", {}]);
A("Tinta com Piões", "circo", "equipe", "pinta", 2, ["pintar", { c: 10, l: 10, buracos: 1 }], [["pioes", { n: 3 }]]);
A("Ovos no Ninho", "fazenda", "equipe", "cesta", 1, ["disco", { r: 10 }], [["morros", { n: 2 }]], ["cesta", {}]);
A("Rosquinhas Contrabandeadas", "cozinha", "equipe", "cesta", 2, ["quadra", { w: 20, l: 14 }], [["toras", { n: 2, w: 9, P: 170 }]], ["cesta", { n: 7, vis: "rosquinha" }]);
A("Rabo da Turma", "selva", "equipe", "rabo", 2, ["disco", { r: 10 }], [["muretas", { n: 5 }], ["molas", { n: 3 }]], ["rabo", { quantos: 0.5 }]);
A("Moedas sob Fogo", "vulcao", "equipe", "pontos", 2, ["quadra", { w: 17, l: 17 }], [["canhoes", { n: 8, P: 130 }]], ["moedas", { n: 20, volta: 150 }]);

// ---------- 91 a 100: finais ----------
A("Colmeia dos Campeões", "vulcao", "final", "ficar", 2, ["hex", { n: 2, R: 6, cai: 26 }], [["canhoes", { n: 5, P: 140 }]]);
C("Torre da Coroa", "castelo", 2, [["degraus", { n: 4, alt: 1.15 }], D, ["elevadores", { n: 1 }], D, "rolos", D, ["trampolins", { n: 2 }], D, "martelos", ["degraus", { n: 5 }]], "final");
A("O Último Ponteiro", "espaco", "final", "ficar", 3, ["disco", { r: 7 }], [["barras", { n: 2, alta: 2, w: 0.03, ac: 0.000008 }]]);
C("Subida dos Campeões", "vulcao", 3, [["bolas", { L: 28, n: 5, P: 120 }], ["socos", { n: 4 }], ["rolos", { L: 24, P: 84 }], ["ariete", { n: 2 }], ["bolas", { L: 24, n: 4, P: 110 }]], "final");
A("Paredes de Todo Lado", "cidade", "final", "ficar", 3, ["quadra", { w: 11, l: 11 }], [["paredes", { n: 4, lado: 2, P: 300, baixa: 0 }]]);
A("Chão que Foge", "doces", "final", "ficar", 2, ["encolhe", { c: 7, S: 2.6, jeito: "sorte", passo: 95 }], [["chuva", { n: 7 }]]);
A("Rolo dos Teimosos", "fazenda", "final", "ficar", 3, ["rolao", { w: 14, g: 3, ac: 0.0012 }], [["chuva", { n: 5 }]]);
A("Corda, Bala e Coragem", "circo", "final", "ficar", 3, ["quadra", { w: 12, l: 12 }], [["corda", { w: 0.05, alc: 1.4 }], ["canhoes", { n: 5, P: 150 }]]);
C("Coroa nas Nuvens", "ceu", 3, [["pulapula", { n: 3 }], "canhaogente", E, ["cipos", { n: 2 }], ["sopro", { n: 2, dy: 3 }], D, "roda", ["pisca", { n: 4 }]], "final");
A("Tempestade Final", "neve", "final", "ficar", 3, ["disco", { r: 8, m: { t: "inclina", A: 0.26, B: 0.2, T: 240, T2: 171, f: 0 } }], [["vento", { g: 28 }], ["pioes", { n: 2 }]]);

export const PERCURSOS = L;

// ---------- a partida única: um percurso comprido só, com quatro corridas emendadas ----------
/** O número do percurso comprido que começa pela corrida k é COMPRIDO + k. Ele não está na lista: sai igual em todo aparelho, da mesma conta. */
export const COMPRIDO = 1000, EMENDAS = 4;
const nomesDe = (d) => d.seq.filter((q) => q !== D && q !== E).map((q) => (Array.isArray(q) ? q[0] : q)), feitos = new Map();
/** As corridas que entram no comprido k, na ordem: a dele e mais três que não são difíceis, com o mínimo de obstáculo repetido. Começando por uma tranquila, é tudo tranquilo. */
export function emendas(k) {
  const r = [L[k - 1]], teto = Math.min(2, r[0].dif), l = L.filter((d) => d.tipo === "corrida" && d.dif <= teto && d.id !== k), usa = new Set(nomesDe(r[0]));
  while (r.length < EMENDAS) { let m = null, nota = 1e9; for (const [i, d] of l.entries()) { if (r.includes(d)) continue; const v = nomesDe(d).filter((q) => usa.has(q)).length + ((i * 7 + k * 5 + r.length * 3) % l.length) / l.length; if (v < nota) { nota = v; m = d; } } r.push(m); for (const q of nomesDe(m)) usa.add(q); } return r;
}
/** O percurso de qualquer número. No comprido as curvas vão uma para cada lado: assim ele desce em escada e nunca passa por cima de si mesmo. */
export function percursoDe(id) {
  if (id <= COMPRIDO) return L[id - 1]; let d = feitos.get(id); if (d) return d; const ps = emendas(id - COMPRIDO); let lado = 0;
  const seq = ps.flatMap((p, i) => (i ? [D, ...p.seq] : p.seq)).map((q) => (q === D || q === E ? (lado++ % 2 ? E : D) : q)); feitos.set(id, (d = { ...ps[0], id, comprido: true, seq })); return d;
}
export const TIPOS = { corrida: ["Corrida", "🏁"], sobreviver: ["Sobreviver", "🛟"], pontos: ["Pontos", "⭐"], equipe: ["Equipes", "🤝"], memoria: ["Memória", "🧠"], final: ["Final", "👑"] };
/** O que fazer ali, numa frase curta. */
export const OBJETIVO = { chegar: "Corra até o arco de chegada!", ficar: "Não caia! Fique até o fim.", pontos: "Pegue tudo que brilha!", zona: "Fique no meio da roda dourada!", rabo: "Fique com o rabo! Agarre quem tem um.", gol: "Empurrem a bola para o gol da sua cor!", empurra: "Empurrem a bola da equipe até o fim!", pinta: "Pisem no chão para pintar da sua cor!", cesta: "Peguem no meio e levem para o ninho!" };
export const objetivoDe = (d) => d.arena?.piso[0] === "tabuleiro" ? { cores: d.arena.piso[1].nao ? "Fuja da cor que for chamada!" : "Corra para a cor chamada!", figuras: "Guarde onde está cada figura!", soma: "Corra para o resultado da conta!", conta: "Conte os bichos e pise no número!" }[d.arena.piso[1].tipo] : d.comprido ? "Chegue primeiro no arco!" : d.tipo === "final" && d.regra === "chegar" ? "Chegue primeiro e pegue a coroa!" : d.tipo === "final" ? "O último de pé leva a coroa!" : OBJETIVO[d.regra];
