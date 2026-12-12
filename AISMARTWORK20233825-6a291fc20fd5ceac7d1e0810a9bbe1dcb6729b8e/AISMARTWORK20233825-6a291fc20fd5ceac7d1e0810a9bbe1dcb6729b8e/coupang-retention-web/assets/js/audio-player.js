/* audio-player.js — Persistent corporate ambient BGM controller with autoplay fallback */
(function () {
  'use strict';

  var STORAGE_KEY = 'cr_ambient_audio_v1';
  var rootPrefix = (document.documentElement.getAttribute('data-root') || '').replace(/\/?$/, '/');
  if (rootPrefix === '/') rootPrefix = '';

  var state = {
    wantPlay: true,
    muted: false,
    volume: 0.42,
    time: 0,
    dismissedPrompt: false
  };

  try {
    var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.wantPlay === 'boolean') state.wantPlay = saved.wantPlay;
      if (typeof saved.muted === 'boolean') state.muted = saved.muted;
      if (typeof saved.volume === 'number') state.volume = Math.min(1, Math.max(0, saved.volume));
      if (typeof saved.time === 'number' && !isNaN(saved.time)) state.time = saved.time;
    }
  } catch (e) { /* ignore storage errors */ }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        wantPlay: state.wantPlay,
        muted: state.muted,
        volume: state.volume,
        time: audio ? (audio.currentTime || 0) : state.time
      }));
    } catch (e) { /* ignore */ }
  }

 var audio = new Audio(rootPrefix + 'assets/audio/clavier-music-serene-breeze-relaxing-piano-music-305879.mp3');
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = state.muted ? 0 : state.volume;
  audio.muted = state.muted;

  audio.addEventListener('loadedmetadata', function () {
    if (state.time > 0 && state.time < (audio.duration || 32)) {
      try { audio.currentTime = state.time; } catch (e) { /* ignore */ }
    }
  });

  var ui = {};
  var pausedByMotion = false;

  function updateUI() {
    var playing = !audio.paused && !audio.ended;
    if (ui.widget) ui.widget.classList.toggle('playing', playing);
    if (ui.playBtn) {
      ui.playBtn.classList.toggle('is-playing', playing);
      ui.playBtn.setAttribute('aria-label', playing ? '배경음악 일시정지' : '배경음악 재생');
      ui.playBtn.title = playing ? '배경음악 일시정지' : '배경음악 재생';
      ui.playBtn.innerHTML = playing
        ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
    }
    if (ui.muteBtn) {
      var isMuted = state.muted || state.volume === 0;
      ui.muteBtn.setAttribute('aria-label', isMuted ? '음소거 해제' : '음소거');
      ui.muteBtn.title = isMuted ? '음소거 해제' : '음소거';
      ui.muteBtn.innerHTML = isMuted
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>';
    }
    if (ui.status) {
      if (pausedByMotion) ui.status.textContent = '모션 재생 중 대기';
      else if (state.muted) ui.status.textContent = '음소거됨';
      else ui.status.textContent = playing ? 'Ambient BGM' : 'BGM 일시정지';
    }
    if (ui.vol) ui.vol.value = String(state.muted ? 0 : state.volume);
  }

  function showPrompt() {
    if (state.dismissedPrompt || !ui.prompt) return;
    ui.prompt.hidden = false;
  }

  function hidePrompt() {
    if (ui.prompt) ui.prompt.hidden = true;
  }

  function tryPlay(userInitiated) {
    if (pausedByMotion && !userInitiated) return Promise.resolve(false);
    pausedByMotion = false;
    audio.muted = state.muted;
    audio.volume = state.muted ? 0 : state.volume;
    var p = audio.play();
    if (!p || !p.then) { updateUI(); return Promise.resolve(true); }
    return p.then(function () {
      state.wantPlay = true;
      hidePrompt();
      saveState();
      updateUI();
      return true;
    }).catch(function () {
      updateUI();
      if (!userInitiated && state.wantPlay) showPrompt();
      return false;
    });
  }

  function pauseAudio(byUser) {
    audio.pause();
    if (byUser) state.wantPlay = false;
    saveState();
    updateUI();
  }

  function initWidget(container) {
    if (!container) return;
    container.innerHTML =
      '<div class="audio-widget" id="crAudioWidget">' +
        '<button type="button" class="audio-btn" id="crAudioPlay"></button>' +
        '<span class="audio-status"><span class="audio-bars"><i></i><i></i><i></i></span><span id="crAudioStatus">Ambient BGM</span></span>' +
        '<button type="button" class="audio-btn" id="crAudioMute"></button>' +
        '<input type="range" class="audio-vol" id="crAudioVol" min="0" max="1" step="0.02" aria-label="배경음악 음량">' +
      '</div>';

    var promptEl = document.createElement('div');
    promptEl.className = 'audio-prompt';
    promptEl.id = 'crAudioPrompt';
    promptEl.hidden = true;
    promptEl.innerHTML =
      '<div class="audio-prompt-text"><strong>기업형 앰비언트 배경음악</strong>브라우저 정책으로 자동 재생이 대기 중입니다.</div>' +
      '<button type="button" class="audio-prompt-play" id="crPromptPlay">배경음악 재생</button>' +
      '<button type="button" class="audio-prompt-dismiss" id="crPromptClose" aria-label="닫기">×</button>';
    document.body.appendChild(promptEl);

    ui = {
      widget: document.getElementById('crAudioWidget'),
      playBtn: document.getElementById('crAudioPlay'),
      muteBtn: document.getElementById('crAudioMute'),
      status: document.getElementById('crAudioStatus'),
      vol: document.getElementById('crAudioVol'),
      prompt: promptEl
    };

    ui.playBtn.addEventListener('click', function () {
      if (audio.paused) tryPlay(true);
      else pauseAudio(true);
    });

    ui.muteBtn.addEventListener('click', function () {
      state.muted = !state.muted;
      if (!state.muted && state.volume === 0) state.volume = 0.4;
      audio.muted = state.muted;
      audio.volume = state.muted ? 0 : state.volume;
      if (!state.muted && audio.paused && state.wantPlay) tryPlay(true);
      saveState();
      updateUI();
    });

    ui.vol.addEventListener('input', function (e) {
      var v = parseFloat(e.target.value);
      state.volume = v;
      state.muted = v === 0;
      audio.muted = state.muted;
      audio.volume = v;
      if (v > 0 && audio.paused && state.wantPlay) tryPlay(true);
      saveState();
      updateUI();
    });

    document.getElementById('crPromptPlay').addEventListener('click', function () {
      state.muted = false;
      if (state.volume === 0) state.volume = 0.42;
      tryPlay(true);
    });

    document.getElementById('crPromptClose').addEventListener('click', function () {
      state.dismissedPrompt = true;
      hidePrompt();
    });

    updateUI();
    if (state.wantPlay) {
      tryPlay(false);
    }
  }

  window.addEventListener('beforeunload', saveState);
  setInterval(function () { if (!audio.paused) saveState(); }, 2500);

  window.CR_AUDIO = {
    init: initWidget,
    pauseForPresentation: function () {
      if (!audio.paused) {
        pausedByMotion = true;
        audio.pause();
        updateUI();
      }
      hidePrompt();
    },
    resumeAfterPresentation: function () {
      if (pausedByMotion) {
        pausedByMotion = false;
        if (state.wantPlay && !state.muted) tryPlay(true);
        else updateUI();
      }
    }
  };
})();
