// 効果音（すべてその場で合成するオリジナル）。BGMは作者が候補を選んでから入れる
let T, bus, ready = false, vol = 0.8, starting;
const v = {};
export async function startAudio() {
  if (ready || starting) return starting;
  return (starting = (async () => {
    T = await import('tone');
    await T.start();
    bus = new T.Volume(0).toDestination();
    const rev = new T.Reverb({ decay: 1.6, wet: 0.22 }).connect(bus);
    v.blip = new T.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.002, decay: 0.05, sustain: 0, release: 0.03 }, volume: -20 }).connect(bus);
    v.ui = new T.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.002, decay: 0.07, sustain: 0, release: 0.04 }, volume: -22 }).connect(bus);
    v.bell = new T.PolySynth(T.FMSynth, { harmonicity: 3.01, modulationIndex: 6, envelope: { attack: 0.002, decay: 0.5, sustain: 0, release: 0.4 }, volume: -15 }).connect(rev);
    v.pad = new T.PolySynth(T.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.02, decay: 0.3, sustain: 0.3, release: 0.6 }, volume: -14 }).connect(rev);
    v.step = new T.NoiseSynth({ noise: { type: 'brown' }, envelope: { attack: 0.002, decay: 0.05, sustain: 0 }, volume: -24 }).connect(bus);
    ready = true; setVolume(vol);
  })().catch(() => { starting = null; }));
}
export function setVolume(x) { vol = x; if (ready) { bus.mute = x <= 0; bus.volume.value = x > 0 ? 20 * Math.log10(x) : -60; } }
const seq = (inst, notes, gap, len) => { const t = T.now() + 0.01; notes.forEach((n, i) => inst.triggerAttackRelease(n, len, t + i * gap)); };
export function sfx(name, x = 0) {
  if (!ready || vol <= 0) return;
  try {
    const t = T.now() + 0.005;
    if (name === 'talk') v.blip.triggerAttackRelease([520, 430, 640, 580, 390, 470][x % 6], 0.03, t);
    else if (name === 'ok') seq(v.ui, ['E5', 'B5'], 0.05, 0.05);
    else if (name === 'back') seq(v.ui, ['B4', 'E4'], 0.05, 0.05);
    else if (name === 'no') seq(v.ui, ['D#4', 'D4'], 0.09, 0.08);
    else if (name === 'buy') seq(v.bell, ['A5', 'E6'], 0.07, 0.1);
    else if (name === 'orb') seq(v.bell, ['D5', 'A5', 'C6', 'G6'], 0.08, 0.3);
    else if (name === 'quest') { v.pad.triggerAttackRelease(['D4', 'A4'], 0.3, t); seq(v.bell, ['D5', 'E5', 'A5'], 0.12, 0.3); }
    else if (name === 'clear') { v.pad.triggerAttackRelease(['D4', 'A4', 'E5'], 0.9, t + 0.45); seq(v.bell, ['A4', 'D5', 'E5', 'A5', 'B5', 'E6'], 0.11, 0.4); }
    else if (name === 'inn') { v.pad.triggerAttackRelease(['G3', 'D4', 'B4'], 1.2, t); seq(v.bell, ['B5', 'G5', 'A5', 'D5'], 0.32, 0.6); }
    else if (name === 'step') v.step.triggerAttackRelease(0.04, t);
  } catch { /* 音が重なって鳴らせないときは、その一音だけあきらめる */ }
}
