// Onde este aparelho guarda as coisas dele. No simulador, várias "pessoas" dividem o mesmo navegador: cada telinha tem a sua gaveta.
export const quemSimula = /^(tv|\d{1,2})$/.exec(new URLSearchParams(location.search).get("simulador") ?? "")?.[0] ?? null;
/** O começo do endereço do site: "/" ou, dentro do GitHub, "/barros-party/". */
export const BASE = new URL("..", import.meta.url).pathname;
export const gaveta = (nome) => (quemSimula ? `sim-${quemSimula}-${nome}` : nome);
