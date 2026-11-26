let audioCtx = null;
let sfxGain = null;
let bgmAudio = null;
let currentSfxVolume = 0.5;
let currentBgmVolume = 0.4;
let digThrottle = 0;
let customBgmUrl = null;

export function initAudio() {
  if (audioCtx) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  audioCtx = new AudioContext();
  sfxGain = audioCtx.createGain();
  sfxGain.connect(audioCtx.destination);

  bgmAudio = document.getElementById('bgMusic');
  
  // Загружаем громкость из памяти
  const savedSfx = localStorage.getItem('caveGame.sfxVol');
  const savedBgm = localStorage.getItem('caveGame.bgmVol');
  if (savedSfx !== null) currentSfxVolume = parseFloat(savedSfx);
  if (savedBgm !== null) currentBgmVolume = parseFloat(savedBgm);
  
  updateVolumes();
}

export function setSfxVolume(v) {
  currentSfxVolume = v;
  localStorage.setItem('caveGame.sfxVol', v);
  updateVolumes();
}

export function setBgmVolume(v) {
  currentBgmVolume = v;
  localStorage.setItem('caveGame.bgmVol', v);
  updateVolumes();
}

function updateVolumes() {
  if (sfxGain) sfxGain.gain.value = currentSfxVolume;
  const bgm = bgmAudio || document.getElementById('bgMusic');
  if (bgm) bgm.volume = currentBgmVolume;
}

export function getSfxVolume() { return currentSfxVolume; }
export function getBgmVolume() { return currentBgmVolume; }

export function playCustomBgm(file) {
  const bgm = bgmAudio || document.getElementById('bgMusic');
  if (!bgm) return;
  if (customBgmUrl) URL.revokeObjectURL(customBgmUrl);
  customBgmUrl = URL.createObjectURL(file);
  bgm.src = customBgmUrl;
  bgm.play().catch(e => console.warn("BGM play failed", e));
}

export function resetBgm() {
  const bgm = bgmAudio || document.getElementById('bgMusic');
  if (!bgm) return;
  if (customBgmUrl) URL.revokeObjectURL(customBgmUrl);
  customBgmUrl = null;
  bgm.src = 'audio/bgm.mp3';
  bgm.play().catch(e => console.warn("BGM play failed", e));
}

export function playSound(type) {
  if (!audioCtx || audioCtx.state === 'suspended' || currentSfxVolume <= 0) return;
  const t = audioCtx.currentTime;

  switch (type) {
    case 'dig': {
      if (t - digThrottle < 0.12) return;
      digThrottle = t;
      const bufferSize = audioCtx.sampleRate * 0.1;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 800;
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGain);
      noise.start(t);
      break;
    }
    case 'ore': {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, t);
      osc.frequency.exponentialRampToValueAtTime(1200, t + 0.1);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.2);
      break;
    }
    case 'hit': {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100, t);
      osc.frequency.exponentialRampToValueAtTime(40, t + 0.2);
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.2);
      break;
    }
    case 'craft': {
      [440, 554, 659].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = t + i * 0.08;
        gain.gain.setValueAtTime(0.15, start);
        gain.gain.exponentialRampToValueAtTime(0.01, start + 0.2);
        osc.connect(gain);
        gain.connect(sfxGain);
        osc.start(start);
        osc.stop(start + 0.2);
      });
      break;
    }
    case 'explosion': {
      const bufferSize = audioCtx.sampleRate * 0.5;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1000, t);
      filter.frequency.exponentialRampToValueAtTime(100, t + 0.4);
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGain);
      noise.start(t);
      break;
    }
    case 'rocket': {
      const bufferSize = audioCtx.sampleRate * 3;
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(200, t);
      filter.frequency.linearRampToValueAtTime(2000, t + 1);
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.0, t);
      gain.gain.linearRampToValueAtTime(0.3, t + 1);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 3);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGain);
      noise.start(t);
      break;
    }
    case 'ui': {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(800, t);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.05);
      break;
    }
  }
}