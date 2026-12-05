// Som de miar criado com a Web Audio API (não precisa de ficheiro de áudio)
let ctx; // o "estúdio de som" do browser; criamos só uma vez

export function meow() {
  const AC = window.AudioContext || window.webkitAudioContext; // webkit = Safari / iPhone
  if (!AC) return;
  ctx = ctx || new AC();
  if (ctx.state === "suspended") ctx.resume(); // telemóveis só libertam o som depois de um toque

  const t = ctx.currentTime;
  const dur = 0.7 + Math.random() * 0.2; // cada miado dura um pouco diferente
  const base = 420 + Math.random() * 80; // e tem um tom ligeiramente diferente

  // Oscilador = a "voz": começa grave, sobe ("mi") e desce ("au")
  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(base, t);
  osc.frequency.linearRampToValueAtTime(base * 1.9, t + dur * 0.3);
  osc.frequency.linearRampToValueAtTime(base * 1.1, t + dur);

  // Filtro = a "boca": a frequência sobe e desce, o que dá o efeito de "i-a-u"
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 3;
  filter.frequency.setValueAtTime(700, t);
  filter.frequency.linearRampToValueAtTime(1800, t + dur * 0.35);
  filter.frequency.linearRampToValueAtTime(900, t + dur);

  // Ganho = o volume: sobe depressa e vai desaparecendo
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(1.2, t + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

  osc.connect(filter).connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}
