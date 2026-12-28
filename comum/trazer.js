/** Traz um arquivo do jogo e, se a internet tropeçar, tenta de novo: trazer(() => import("./x.js?v=2917761bb5")). Só desiste depois de quatro vezes. */
export async function trazer(pedir, esperas = [400, 1200, 2500]) {
  for (const ms of esperas) try { return await pedir(); } catch (e) { if (!(e instanceof TypeError)) throw e; await new Promise((r) => setTimeout(r, ms)); } // erro de dentro do arquivo não se resolve tentando
  return pedir();
}
