// O contrato de todo jogo. Regras são funções puras sobre um estado que vira JSON (sem Date, Map, Set, classe nem função):
// o relógio (`agora`, em ms) e o sorteio vêm de fora, para testar rápido e repetir uma partida pela mesma semente.

                                
                                                                                                 // time: a equipe que a pessoa escolheu antes de começar (índice em `times`)
                                                                                                                                                                                                                                                // semTempo: a casa escolheu jogar sem contagem (o relógio fica parado: veja `relogioCorre`)
                                                 
/**
 * O que já vem pronto na tela de instruções e o anfitrião PODE mexer (o elenco de personagens). Ninguém é obrigado: quem só toca em jogar usa o que veio.
 * `P` vira JSON e chega ao jogo em `opcoes.preparo`.
 */
                                
                                                                                                                                                      
                                                  
                                                                             
                                                 
                                                   
                         
                                                    
                              
  

/** Quem age quando a ação vem da tela grande (jogos em que a câmera é a do palco). */
export const PALCO = "@palco";

                                                                            
                                                                                                                                 // nota: o que acontece se eu escolher isto, em poucas palavras
/** Um papel com habilidade. `lado` e `vence` em palavras de criança. As regras de todos são públicas; de quem é cada papel, não. */
                                                                                                                
/** Uma linha do placar que fica à vista durante o jogo: de uma pessoa ou de uma equipe. */
                                                                                     
                                                           // cor, largura e pontos [x,y,x,y...] inteiros de 0 a 1000

                   
                                        
                                                                                                              
                                                                                                                                  
                                                                                                                                               
                                                                                                                                                                      
                                                                                                                        
                                                                                                                                          
                                                                                                                                                                            
                                                                                                     
                                                                                                                                                                              
                                                                                                                                                                                                                                                                         
                                                                                                                                                                                                                                                                                                                                                                                                                                      
                                             
                                                                             
                                                                                                                                                                                                                                                                                                                                                    
                                                                                                                                               
                                                                               // web/especiais/<nome>.js

                    
                  
                                                                                          
                 
                                                                                                                                           
               
                                               
                  
                                                                                                                        
                                         
                                                                   
                   
                                                                                                                                
                                             
                                                                                                           
                
                                                                                             
                    
  

                                                                                                 

                               
                 
                                                                              
                                                                                                                                     
                                                                                  
                                                                                                          
                                                    
                                                                    
                                               
                                                                                                                                         
                                                                                                                                                     
                                                                            
                    
                                                                                                                 
                      
                                                                                                              
                                                       
                                                                                                                  
                                
                                                                                                                                                      
                    
                                                                                                                                                                        
                   
                                                                                                                                
                              
                                                                                                                                                                             
                            
                                                                                                                                                                                                                  
                                            
                                                                                                                                                                       
                                                            
                                                                                                                            
                                          
                                                                                                                                             
                                    
                                                                                           
                     
                                                                                                                                                  
                                                   
                                                                                                           
                                                            
                                                                                                                                                 
                                                                                                                       
                                                                                                                                                                                                                                                                                     
                                                                                                          
                            
                                         
                                                                                                                      
                                                                                                                                                                     
                                                                                                             
                                                                             
  

export class Recusa extends Error {}

/** Sorteio com semente (mulberry32). `estado` é um número: vai no JSON da sala. */
export class Sorteio {
  estado        ;
  constructor(semente        ) { this.estado = semente >>> 0; }
  /** 0 <= x < 1 */
  real()         {
    this.estado = (this.estado + 0x6d2b79f5) >>> 0;
    let t = this.estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** inteiro de a até b, os dois incluídos */
  int(a        , b        )         { return a + Math.floor(this.real() * (b - a + 1)); }
  um   (lista              )    { return lista[this.int(0, lista.length - 1)]; }
  embaralhar   (lista              )      {
    const r = [...lista];
    for (let i = r.length - 1; i > 0; i--) { const j = this.int(0, i); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }
  varios   (lista              , n        )      { return this.embaralhar(lista).slice(0, n); }
}
