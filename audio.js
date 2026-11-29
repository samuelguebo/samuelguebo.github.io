// Shared Amen Quiz sound assets and Web Audio approach. No media element or
// lock-screen player is created for short interface sounds.
const sources = {tap:'tap', action:'button-action', toggle:'option-toggle', correct:'answer-correct', wrong:'answer-wrong', complete:'game-complete'};
let context;
const buffers = new Map();
export function playSound(name, enabled = true) {
  if (!enabled || !sources[name]) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    context ||= new Audio();
    const ctx = context;
    const start = async () => {
      try {
        if (!buffers.has(name)) buffers.set(name, fetch(new URL(`assets/sfx/sfx-${sources[name]}.mp3`, import.meta.url)).then(r => {if (!r.ok) throw new Error('audio'); return r.arrayBuffer();}).then(data => ctx.decodeAudioData(data)));
        const source = ctx.createBufferSource();
        source.buffer = await buffers.get(name);
        if (ctx.state !== 'running') return;
        source.connect(ctx.destination);
        source.start();
      } catch { buffers.delete(name); }
    };
    if (ctx.state === 'running') void start();
    else {
      let started = false;
      const ready = () => {if (!started && ctx.state === 'running') {started = true; ctx.removeEventListener('statechange', ready); void start();}};
      ctx.addEventListener('statechange', ready);
      ctx.resume().then(ready).catch(() => ctx.removeEventListener('statechange', ready));
    }
  } catch { /* Audio never blocks practice. */ }
}
