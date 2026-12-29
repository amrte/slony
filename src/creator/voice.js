// The recording window. The sound stays in this browser and is only turned into numbers.
import { listen, sample, fromVoice, SOUNDS } from './origins.js';

const $ = (id) => document.getElementById(id), MOST = 8; // seconds
export function voices(use) {
  const meter = $('meter'), pen = meter.getContext('2d'), say = (t = '') => { $('voiceSay').textContent = t; };
  let on = null;
  const done = (v) => { $('voice').close(); use(fromVoice(v)); };
  const draw = (levels) => { pen.clearRect(0, 0, meter.width, meter.height); pen.fillStyle = '#f6b26b'; levels.slice(-128).forEach((v, i) => { const h = Math.max(3, Math.min(1, v * 3) * meter.height * 0.92); pen.fillRect(i * 5, (meter.height - h) / 2, 3.4, h); }); };
  async function stop() {
    if (!on) return;
    const { stream, context, parts, timer } = on;
    on = null;
    clearInterval(timer);
    stream.getTracks().forEach((t) => t.stop());
    const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0; for (const p of parts) all.set(p, at), (at += p.length);
    const rate = context.sampleRate;
    context.close();
    $('record').textContent = 'Start recording';
    if (all.reduce((m, v) => Math.max(m, Math.abs(v)), 0) < 0.012 || all.length < rate * 0.25) return say('That was too quiet to hear. Come closer and try again.');
    done(listen(all, rate));
  }
  async function start() {
    say();
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } }); }
    catch { return say('The microphone is not available. Allow it for this page, or choose a sound file.'); }
    const context = new AudioContext(), source = context.createMediaStreamSource(stream), tap = context.createAnalyser(), parts = [], levels = [], size = (tap.fftSize = 2048), box = new Float32Array(size);
    source.connect(tap);
    // The analyser always holds the last moment, so reading it often enough gives the whole sound.
    let last = context.currentTime; const began = last;
    const timer = setInterval(() => {
      const now = context.currentTime, n = Math.min(size, Math.round((now - last) * context.sampleRate));
      if (n < 1) return;
      last = now;
      tap.getFloatTimeDomainData(box);
      const p = box.slice(size - n);
      parts.push(p);
      levels.push(Math.sqrt(p.reduce((s, v) => s + v * v, 0) / n));
      draw(levels);
      $('record').textContent = `Stop (${Math.max(0, MOST - (now - began)).toFixed(0)})`;
      if (now - began > MOST) stop();
    }, 20);
    on = { stream, context, parts, timer };
    $('record').textContent = 'Stop';
  }
  $('record').addEventListener('click', () => (on ? stop() : start()));
  $('soundFile').addEventListener('click', () => $('soundPick').click());
  $('soundPick').addEventListener('change', async () => {
    const file = $('soundPick').files[0];
    $('soundPick').value = '';
    if (!file) return;
    try { const context = new AudioContext(), sound = await context.decodeAudioData(await file.arrayBuffer()); context.close(); done(listen(sound.getChannelData(0).slice(0, sound.sampleRate * 12), sound.sampleRate)); }
    catch { say('This file could not be read as sound. MP3, WAV and M4A usually work.'); }
  });
  for (const [id, s] of Object.entries(SOUNDS)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = s.name; b.dataset.sound = id; b.addEventListener('click', () => done(sample(id))); $('sounds').append(b); }
  $('voiceShut').addEventListener('click', () => $('voice').close());
  $('voice').addEventListener('close', () => { if (on) { const { stream, context, timer } = on; on = null; clearInterval(timer); stream.getTracks().forEach((t) => t.stop()); context.close(); $('record').textContent = 'Start recording'; } });
  $('sing').addEventListener('click', () => { say(); draw([]); $('voice').showModal(); });
}
