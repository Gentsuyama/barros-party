// O que a sala fica sabendo de quem tenta entrar: o tipo do aparelho e um número sorteado, que vale até fechar a página. Sem nome, sem endereço.
const ua = navigator.userAgent, sistema = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "iPad" : /Android/.test(ua) ? "Android" : /TV|Tizen|Web0S/i.test(ua) ? "TV" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "Aparelho";
const dentroDe = /Instagram/.test(ua) ? "Instagram" : /FBAN|FBAV/.test(ua) ? "Facebook" : /WhatsApp/.test(ua) ? "WhatsApp" : "", por = dentroDe || (/SamsungBrowser/.test(ua) ? "Samsung Internet" : /EdgA?\//.test(ua) ? "Edge" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /OPR\//.test(ua) ? "Opera" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "");
const rede = navigator.connection?.type === "cellular" ? ", dados móveis" : navigator.connection?.type === "wifi" ? ", Wi-Fi" : "";
export const aparelho = { a: Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, "0")).join(""), nome: `${sistema}${por ? ` (${por}${rede})` : rede}` };
/** Navegadores embutidos e muito antigos não sabem ligar um aparelho no outro. */
export const navegadorPreso = () => !globalThis.RTCPeerConnection || !("createDataChannel" in RTCPeerConnection.prototype);
