// Todas as coisas de todos os cenários, prontas para virar malha uma vez só. `medir` diz quanto pesa: os testes cobram o limite.
import { Massa } from "./massa.js?v=4ee0696329";
import { BIOMAS } from "./biomas.js?v=4ee0696329";
import { FORMAS1 } from "./formas1.js?v=4ee0696329";
import { FORMAS2 } from "./formas2.js?v=4ee0696329";
import { FORMAS3 } from "./formas3.js?v=4ee0696329";

export const FORMAS = { ...FORMAS1, ...FORMAS2, ...FORMAS3 };
/** A malha de uma coisa, já no tamanho que ela tem neste cenário. */
export function moldar(b, nome, leve = false) { const f = FORMAS[nome]; if (!f) throw new Error("sem desenho: " + nome); const m = new Massa(leve); f[1](m); return { malha: m.pronta(BIOMAS[b].tipos[nome]), tons: f[0] || null }; }
