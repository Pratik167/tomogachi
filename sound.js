'use strict';

const AchooSound = (() => {
  const preferenceKey = 'achoo-audio-v1';
  const AudioContextType = window.AudioContext || window.webkitAudioContext;
  const preferences = {music:false, effects:true};
  const catClips = {
    meow: {path:'audio/meow.wav',volume:.55},
    purr: {path:'audio/purr.wav',volume:.45}
  };
  const catPlayers = {};
  const specialClips = {
    card: {path:'audio/wish-card.mp3',volume:.55},
    lantern: {path:'audio/lantern-release.mp3',volume:.55}
  };
  const specialPlayers = {};
  const themePlayer = new window.Audio('audio/twilight-theme.mp3');
  themePlayer.loop = true;
  themePlayer.preload = 'auto';
  themePlayer.volume = .45;
  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey));
    if (typeof saved?.music === 'boolean') preferences.music = saved.music;
    if (typeof saved?.effects === 'boolean') preferences.effects = saved.effects;
  } catch {}

  const effects = {
    tap: [[76,0,.06]],
    adopt: [[72,0,.12],[76,.09,.13],[79,.18,.15],[84,.28,.25]],
    Feed: [[60,0,.10],[64,.10,.10],[67,.20,.14]],
    Play: [[72,0,.09],[79,.08,.11],[74,.18,.09],[84,.26,.18]],
    Care: [[69,0,.12],[76,.12,.14],[81,.24,.19]]
  };
  let context, effectsGain, musicButton, effectsButton;
  let giftSongActive = false;

  function save() {
    try { localStorage.setItem(preferenceKey, JSON.stringify(preferences)); } catch {}
  }

  function controls() {
    musicButton.textContent = 'Music ' + (preferences.music ? 'on' : 'off');
    effectsButton.textContent = 'SFX ' + (preferences.effects ? 'on' : 'off');
    musicButton.setAttribute('aria-pressed', preferences.music);
    effectsButton.setAttribute('aria-pressed', preferences.effects);
  }

  function unlock() {
    if (!AudioContextType) return Promise.resolve(false);
    try {
      if (!context) {
        context = new AudioContextType();
        effectsGain = context.createGain();
        effectsGain.gain.value = preferences.effects ? 1 : 0;
        effectsGain.connect(context.destination);
      }
      return context.state === 'running'
        ? Promise.resolve(true)
        : context.resume().then(() => context.state === 'running').catch(() => false);
    } catch {
      return Promise.resolve(false);
    }
  }

  function tone(destination, note, when, length, volume, type) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
    oscillator.type = type;
    envelope.gain.setValueAtTime(0, when);
    envelope.gain.linearRampToValueAtTime(volume, when + .014);
    envelope.gain.exponentialRampToValueAtTime(.0001, when + length);
    oscillator.connect(envelope);
    envelope.connect(destination);
    oscillator.start(when);
    oscillator.stop(when + length + .02);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
  }

  function startMusic() {
    if (!preferences.music || document.hidden || giftSongActive || !themePlayer.paused) return;
    themePlayer.play().catch(() => {});
  }

  function stopMusic() {
    themePlayer.pause();
  }

  function pauseForGift() { giftSongActive = true; stopMusic(); }
  function resumeAfterGift() { giftSongActive = false; startMusic(); }

  function play(name) {
    if (!preferences.effects && !preferences.music) return;
    startMusic();
    unlock().then(ready => {
      if (!ready) return;
      startMusic();
      if (!preferences.effects || !effects[name]) return;
      const when = context.currentTime + .018;
      for (const [note, offset, length] of effects[name]) tone(effectsGain,note,when + offset,length,.065,'square');
    });
  }

  function playCat(name) {
    if (!preferences.effects || !catClips[name]) return;
    const {path,volume} = catClips[name];
    const player = catPlayers[name] || (catPlayers[name] = new window.Audio(path));
    player.pause();
    player.currentTime = 0;
    player.volume = volume;
    player.play().catch(() => {});
  }

  function playSpecial(name) {
    if (!preferences.effects || !specialClips[name]) return;
    const {path,volume} = specialClips[name];
    const player = specialPlayers[name] || (specialPlayers[name] = new window.Audio(path));
    player.pause();
    player.currentTime = 0;
    player.volume = volume;
    player.play().catch(() => {});
  }

  function connect(music, sfx) {
    musicButton = music;
    effectsButton = sfx;
    controls();
    music.addEventListener('click', () => {
      preferences.music = !preferences.music;
      save();
      controls();
      if (preferences.music) startMusic();
      else stopMusic();
    });
    sfx.addEventListener('click', () => {
      preferences.effects = !preferences.effects;
      if (context) effectsGain.gain.setTargetAtTime(preferences.effects ? 1 : 0, context.currentTime, .015);
      save();
      controls();
      if (preferences.effects) play('tap');
      else [...Object.values(catPlayers),...Object.values(specialPlayers)].forEach(player => player.pause());
    });
    function resumeMusic(event) {
      if (preferences.music && !event.target.closest?.('#music')) {
        startMusic();
      }
    }
    document.addEventListener('click', resumeMusic);
    document.addEventListener('keydown', resumeMusic);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopMusic();
      else startMusic();
    });
  }

  return {connect,play,playCat,playSpecial,pauseForGift,resumeAfterGift};
})();
