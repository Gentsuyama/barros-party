// Tambor do Cabo de Guerra: som sintetizado na batida e toque com o instante do relógio do servidor.
export const css = true;

const el_ = (tag, classe, texto) => {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto !== undefined) n.textContent = texto;
  return n;
};

export function montar(el, dados, api) {
  let d = dados, ctx = null, quadro = 0, agendada = -1, t0 = 0, apaga = 0;
  const caixa = el_("div", "rt");
  const corda = el_("div", "rt-corda");
  const no = el_("div", "rt-no", "🪢");
  corda.append(no);
  const aro = el_("div", "rt-aro");
  const tambor = el_("button", "rt-tambor", "🥁");
  tambor.setAttribute("aria-label", "Tocar o tambor");
  const palco = el_("div", "rt-palco");
  palco.append(aro, tambor);
  const recado = el_("p", "rt-recado");
  caixa.append(corda, palco, recado);
  el.append(caixa);

  function bumbo(quando) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(160, quando);
    o.frequency.exponentialRampToValueAtTime(55, quando + 0.18);
    g.gain.setValueAtTime(0.7, quando);
    g.gain.exponentialRampToValueAtTime(0.001, quando + 0.25);
    o.connect(g).connect(ctx.destination);
    o.start(quando);
    o.stop(quando + 0.27);
  }

  function ligarSom() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!ctx && C) ctx = new C();
    ctx?.resume?.();
  }

  function tocar() {
    ligarSom();
    const t = Math.round(api.agora());
    const k = Math.round((t - d.t0) / d.periodo);
    tambor.classList.add("rt-bateu");
    setTimeout(() => tambor.classList.remove("rt-bateu"), 100);
    if (k < 0) return;
    const desvio = Math.abs(t - (d.t0 + k * d.periodo));
    recado.textContent = desvio <= 90 ? "NA BATIDA!" : desvio <= 180 ? "Quase!" : "Fora do ritmo";
    recado.dataset.nota = desvio <= 90 ? "bom" : desvio <= 180 ? "quase" : "ruim";
    clearTimeout(apaga);
    apaga = setTimeout(() => { recado.textContent = ""; }, 500);
    api.enviar("toque", t);
  }

  function animar() {
    const agora = api.agora();
    if (d.t0 !== t0) { t0 = d.t0; agendada = -1; }
    const proxima = Math.max(0, Math.ceil((agora - d.t0) / d.periodo));
    const falta = d.t0 + proxima * d.periodo - agora;
    if (ctx && proxima !== agendada && falta < 150) { agendada = proxima; bumbo(ctx.currentTime + Math.max(0, falta) / 1000); }
    // O aro encolhe e encosta no tambor bem na hora da batida.
    const parte = Math.min(1, Math.max(0, falta / d.periodo));
    aro.style.transform = `scale(${1 + parte * 0.35})`;
    aro.style.opacity = String(1 - parte * 0.6);
    const antes = d.t0 - agora;
    if (antes > 200) recado.textContent = `Prepare-se: ${Math.ceil(antes / 1000)}`;
    else if (recado.textContent.startsWith("Prepare")) recado.textContent = "Já!";
    quadro = requestAnimationFrame(animar);
  }

  function desenhar() {
    caixa.dataset.time = String(d.time);
    no.style.left = `${50 + d.pos * 0.42}%`;
  }

  const apertou = (ev) => { ev.preventDefault(); tocar(); };
  const tecla = (ev) => { if ((ev.code === "Space" || ev.code === "Enter") && !ev.repeat) { ev.preventDefault(); tocar(); } };
  tambor.addEventListener("pointerdown", apertou);
  window.addEventListener("keydown", tecla);
  desenhar();
  animar();

  return {
    atualizar(novos) { d = novos; desenhar(); },
    desmontar() {
      cancelAnimationFrame(quadro);
      clearTimeout(apaga);
      window.removeEventListener("keydown", tecla);
      ctx?.close?.().catch(() => {});
      caixa.remove();
    },
  };
}
