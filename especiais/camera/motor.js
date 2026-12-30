// O reconhecimento em si (MediaPipe, servido por nós). Roda no Worker; se ele falhar, a mesma função roda na página.
// Só devolve pontos e números: o quadro é fechado aqui e nunca sai do aparelho.
// Um leitor por jogador, cada um recebendo só o pedaço da imagem em volta do seu dono, e mais um, o que procura gente.
// Medido (GPU / CPU, ms por leitura): seguir uma pessoa 10 / 25; pedir 2 poses ao mesmo leitor 23 / 50, para sempre, porque ele procura
// a segunda a cada quadro; procurar até 3 pessoas num quadro solto 32 / 70. Por isso se segue sempre e só se procura quando falta alguém.
import { caixaDaGola, caixasDaRoupa, MINI, roupaDe } from "./rastreio.js?v=02de06fb7f";

const daqui = (p) => new URL("../../" + p, import.meta.url).href;
const MODELO = { corpo: daqui("modelos/corpo.task"), rosto: daqui("modelos/rosto.task") };

export function criarMotor(responder) {
  let mp, arquivos, config, carimbo = 0, vazio, olheiro, tinta;
  const leitores = [];
  const criar = (delegate, procura = false) => {
    const comum = { baseOptions: { modelAssetPath: MODELO[config.detector], delegate }, runningMode: procura ? "IMAGE" : "VIDEO" };
    return config.detector === "corpo"
      ? mp.PoseLandmarker.createFromOptions(arquivos, { ...comum, numPoses: procura ? 3 : 1, minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 })
      : mp.FaceLandmarker.createFromOptions(arquivos, { ...comum, numFaces: procura ? 3 : 1, outputFaceBlendshapes: true });
  };
  /** Tudo o que um leitor viu num pedaço, de volta às coordenadas do quadro inteiro (0 a 1). `m` = -1 para a procura. */
  function pessoas(r, f, m, mini) {
    const inteiro = (q) => ({ x: f.x + q.x * f.l, y: f.y + q.y * f.a, visibility: q.visibility }), { width: w, height: h } = mini;
    if (config.detector === "corpo") return r.landmarks.map((l) => { const pontos = l.map(inteiro); return { m, pontos, cor: roupaDe(mini, caixasDaRoupa(pontos, w, h)) }; });
    return r.faceLandmarks.map((p, i) => ({
      m, pontos: Object.fromEntries([1, 10, 33, 152, 263].map((k) => [k, inteiro(p[k])])), cor: roupaDe(mini, [caixaDaGola(inteiro(p[10]), inteiro(p[152]), w, h), null, null]),
      formas: Object.fromEntries((r.faceBlendshapes[i]?.categories ?? []).map((c) => [c.categoryName, c.score])),
    }));
  }
  return async function tratar(m) {
    try {
      if (m.tipo === "iniciar") {
        config = m;
        mp = await import("../../mediapipe/vision_bundle.mjs?v=02de06fb7f");
        arquivos = await mp.FilesetResolver.forVisionTasks(daqui("mediapipe/wasm"));
        let onde = m.preferido;
        try { leitores.push(await criar(onde)); } catch (e) {
          if (onde === "CPU") throw e;
          leitores.push(await criar(onde = "CPU"));
        }
        while (leitores.length < m.n) leitores.push(await criar(onde));
        olheiro = await criar(onde, true);
        responder({ tipo: "pronto", onde });
      } else if (m.tipo === "ler") {
        carimbo = Math.max(performance.now(), carimbo + 1); // o MediaPipe exige tempo sempre crescente
        const { seguir, olhar } = m.pedido, lidas = [];
        // As cores das roupas saem desta miniatura, que é desenhada por cima na leitura seguinte e nunca é guardada.
        tinta ??= Object.assign(typeof OffscreenCanvas === "undefined" ? document.createElement("canvas") : new OffscreenCanvas(1, 1), { width: MINI.w, height: MINI.h }).getContext("2d", { willReadFrequently: true });
        tinta.drawImage(m.quadros[0], 0, 0, MINI.w, MINI.h);
        const mini = tinta.getImageData(0, 0, MINI.w, MINI.h), quadros = m.quadros.slice(1);
        seguir.forEach(({ m: marca, area, zerar }, i) => {
          // Um quadro vazio faz o leitor largar quem seguia e procurar de novo, agora só em volta do dono.
          if (zerar) { vazio ??= new ImageData(64, 64); leitores[marca].detectForVideo(vazio, carimbo++); }
          lidas.push(...pessoas(leitores[marca].detectForVideo(quadros[i], carimbo), area, marca, mini));
        });
        if (olhar) lidas.push(...pessoas(olheiro.detect(quadros.at(-1)), olhar, -1, mini));
        responder({ tipo: "lido", pessoas: lidas });
      } else if (m.tipo === "fechar") { leitores.forEach((l) => l.close()); olheiro?.close(); }
    } catch (e) {
      responder({ tipo: "erro", mensagem: String(e?.message ?? e) });
    } finally {
      for (const q of m.quadros ?? []) q.close?.();
    }
  };
}
