let music: HTMLAudioElement | null = null;
let noise: HTMLAudioElement | null = null;
let hasStarted = false;

const MUSIC_VOL = 0.35;
const NOISE_VOL = 0.10;

/**
 * Create an <audio> element via DOM so that platforms like gapp.so
 * can intercept and rewrite the `src` attribute (they only scan DOM attributes,
 * not JS string arguments passed to `new Audio()`).
 */
function createAudio(src: string): HTMLAudioElement {
  const el = document.createElement('audio');
  el.src = src;
  el.preload = 'auto';
  el.style.display = 'none';
  document.body.appendChild(el);
  return el;
}

function getMusic(): HTMLAudioElement {
  if (!music) {
    music = createAudio('/audio/music.mp3');
    music.loop = true;
    music.volume = MUSIC_VOL;
  }
  return music;
}

function getNoise(): HTMLAudioElement {
  if (!noise) {
    noise = createAudio('/audio/noise.mp3');
    noise.loop = true;
    noise.volume = NOISE_VOL;
  }
  return noise;
}

/** Call directly inside the first user click handler */
export function startTavernAudio(): void {
  if (hasStarted) return;
  hasStarted = true;

  const m = getMusic();
  const n = getNoise();

  console.log('Starting tavern audio...');
  console.log('Music src:', m.src);
  console.log('Noise src:', n.src);

  m.play().then(() => {
    console.log('music playing');
  }).catch((err) => {
    console.error('music play failed:', err);
  });

  n.play().then(() => {
    console.log('noise playing');
  }).catch((err) => {
    console.error('noise play failed:', err);
  });
}

export function enterMinigame(): void {
  const n = getNoise();
  n.pause();
  n.currentTime = 0;
}

export function exitMinigame(): void {
  const n = getNoise();
  n.play().catch((err) => {
    console.error('noise replay failed:', err);
  });
}

export function stopAllAudio(): void {
  if (music) {
    music.pause();
    music.currentTime = 0;
    music.remove();
    music = null;
  }
  if (noise) {
    noise.pause();
    noise.currentTime = 0;
    noise.remove();
    noise = null;
  }
  hasStarted = false;
}