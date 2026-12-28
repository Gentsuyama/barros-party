// Tela cheia em qualquer aparelho. O iPhone não deixa um site pedir isso: lá, o caminho é pôr o jogo na Tela de Início, e o botão ensina como.
const d = document, raiz = d.documentElement;
export const podeCheia = () => !!(d.fullscreenEnabled || d.webkitFullscreenEnabled);
export const emCheia = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
export const instalado = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
export const iphone = () => /iPhone|iPod/.test(navigator.userAgent);
/** Vale a pena mostrar o botão? No iPhone sim, para ensinar; já instalado, não há o que fazer. */
export const temCheia = () => podeCheia() || (iphone() && !instalado());
export const entrarCheia = () => { if (podeCheia() && !emCheia()) Promise.resolve((raiz.requestFullscreen ?? raiz.webkitRequestFullscreen).call(raiz, { navigationUI: "hide" })).catch(() => {}); };
export const sairCheia = () => { if (emCheia()) Promise.resolve((d.exitFullscreen ?? d.webkitExitFullscreen).call(d)).catch(() => {}); };
export const aoMudarCheia = (f) => { for (const e of ["fullscreenchange", "webkitfullscreenchange"]) d.addEventListener(e, f); };
