// A narração, só em texto e curta. Cada lance tem algumas frases, para não repetir sempre a mesma.
import { EV, PEDE } from "./motor.js?v=54c78d4f9d";
let gira = 0; const um = (...l) => l[gira++ % l.length];
/** Devolve [texto, peso] ou null. nome(i): quem é o jogador i; time(t): o nome do time. */
export function narrar(e, nome, time, tDe) {
  const [q, a, b, c, d] = e; switch (q) {
    case EV.CHUTE: return b > 6 ? [um(`${nome(a)} soltou o pé!`, `Que pancada de ${nome(a)}!`), 2] : [um(`${nome(a)} arrisca!`, `${nome(a)} bateu para o gol!`, `Olha o chute de ${nome(a)}!`), 2];
    case EV.PASSE: return b === PEDE.FUNDO ? [um(`${nome(a)} enfiou a bola!`, `Bola nas costas da defesa!`), 1] : b === PEDE.LONGO ? [um(`${nome(a)} lançou!`, `Bola longa de ${nome(a)}.`), 1] : null;
    case EV.DEFESA: return [um("Segurou firme!", "O goleiro encaixou.", "Defesa tranquila."), 2]; case EV.ESPALMA: return [um("Que defesa!", "O goleiro espalmou!", "Salvou o time!"), 3]; case EV.TRAVE: return [um("Na trave!", "Carimbou a trave!"), 3];
    case EV.GOL: return [d ? `Gol contra! ${time(a)} agradece.` : um(`GOOOL de ${c}!`, `É gol! ${c} fez a festa!`, `${c} balançou a rede!`), 5]; case EV.FALTA: return [`Falta de ${nome(a)}.`, 3]; case EV.AMARELO: return [`🟨 Amarelo para ${nome(a)}.`, 4]; case EV.VERMELHO: return [`🟥 ${nome(a)} está fora do jogo!`, 5]; case EV.IMPED: return [`🚩 Impedimento de ${nome(a)}.`, 3]; case EV.PENALTI: return ["Pênalti!", 5];
    case EV.LATERAL: return [`Lateral para ${time(a)}.`, 1]; case EV.ESCANTEIO: return [`Escanteio para ${time(a)}!`, 2]; case EV.META: return ["Tiro de meta.", 1]; case EV.FORA: return [um("Passou perto!", "Para fora!", "Raspando!"), 3]; case EV.ROUBO: return b ? null : [um(`${nome(a)} tomou a bola!`, `Que bote de ${nome(a)}!`), 2]; case EV.DRIBLE: return [um(`${nome(a)} balançou!`, `Olha o drible de ${nome(a)}!`), 1]; case EV.CABECA: return [um(`De cabeça, ${nome(a)}!`, `${nome(a)} subiu bem!`), 2]; case EV.CORTE: return [um("A defesa cortou!", "Travou na hora certa!"), 1];
    case EV.INTERVALO: return ["Intervalo! Um gole de água.", 4]; case EV.EXTRA: return ["Empate! Tem tempo extra.", 5]; case EV.PENALTIS: return ["Vai para os pênaltis!", 5]; case EV.FIM: return ["Fim de jogo!", 5]; case EV.PEN_GOL: return [um(`${nome(a)} converteu!`, `Gol de ${nome(a)}!`), 4]; case EV.PEN_FORA: return [um(`${nome(a)} perdeu!`, "Não entrou!"), 4];
  } void tDe; return null;
}
