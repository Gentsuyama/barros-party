import { h } from "./h.js?v=02de06fb7f";

/** Um QR em quadro branco, com margem para a câmera achar. A biblioteca vem de /qr/qrcode.js, carregada pela página. */
export function qr(texto) {
  const q = globalThis.qrcode(0, "M");
  q.addData(texto); q.make();
  const n = q.getModuleCount(), c = h("canvas", { class: "qr", width: (n + 4) * 10, height: (n + 4) * 10, role: "img", "aria-label": "QR para entrar" }), x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#1d2b4f";
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) if (q.isDark(i, k)) x.fillRect((k + 2) * 10, (i + 2) * 10, 10, 10);
  return c;
}
