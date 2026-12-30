// A sala que mora no aparelho de quem criou. Roda num trabalhador do navegador, porque lá o relógio não atrasa quando a aba fica atrás.
import { MODULOS } from "../jogos/todos.js?v=f77ef1637f";
import { criarAtendente,              } from "../servidor/atendente.js?v=f77ef1637f";
                                                    
import { Salas } from "../servidor/salas.js?v=f77ef1637f";

             
                                                  
                                              
                                         
                             
                      

const manda = (m         ) => postMessage(m);
let atende                               = null;
const espera           = [];
onmessage = (ev                      ) => { if (ev.data.t === "abrir") void abrir(ev.data); else if (atende) atende(ev.data); else espera.push(ev.data); };
manda({ t: "pronto" }); // todos os arquivos chegaram

async function abrir({ codigo, copia }                                    ) {
  let jogos         = [];
  for (const ms of [400, 1200, 2500, 0]) try { jogos = (await (await fetch(new URL("../../api/jogos", import.meta.url))).json())          ; break; } catch (e) { if (!ms) throw e; await new Promise((r) => setTimeout(r, ms)); } // a internet tropeçou: tenta de novo
  const salas = new Salas(jogos, MODULOS);
  if (copia) try { salas.repor(copia, Date.now()); } catch (e) { console.error("cópia da sala estragada:", e); }
  const atendente = criarAtendente(salas, { codigo });
  const ligacoes = new Map                 ();
  let jaTeve = salas.salas.size > 0;

  atende = (p) => {
    if (p.t === "chegou") ligacoes.set(p.de, atendente.chegou((v) => manda({ t: "para", para: p.de, v }), p.de, p.dono));
    else if (p.t === "texto") { const l = ligacoes.get(p.de); if (l) atendente.texto(l, p.v); }
    else if (p.t === "saiu") { const l = ligacoes.get(p.de); ligacoes.delete(p.de); if (l) atendente.saiu(l); }
    else if (p.t === "encerrar") {
      for (const l of ligacoes.values()) { l.enviar(JSON.stringify({ t: "fora", v: "Quem criou a sala fechou a festa." })); l.sala = null; } // sem sala: o relógio não manda outro aviso por cima
      ligacoes.clear(); salas.salas.clear();
      manda({ t: "acabou" });
    }
  };
  for (const p of espera.splice(0)) atende(p);

  setInterval(() => {
    atendente.tique();
    if (salas.salas.size) jaTeve = true;
    else if (jaTeve) { jaTeve = false; manda({ t: "acabou" }); } // ficou vazia tempo demais
  }, 250);
  setInterval(() => manda({ t: "pulso" }), 20_000);
  setInterval(() => {
    const s = salas.salas.get(codigo);
    if (!s || !salas.mudou) return;
    salas.mudou = false;
    manda({ t: "copia", v: JSON.stringify(s) });
  }, 1500);
}
