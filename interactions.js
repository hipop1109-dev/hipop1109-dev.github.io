(() => {
  'use strict';
  const korean = document.documentElement.lang === 'ko';

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const canHover = () => pointer.matches && !motion.matches;

  // Only the selected project loads a clip. Keep the primary link usable during playback.
  let current = null, timer = 0, progressFrame = 0;
  function stop() {
    clearTimeout(timer);
    cancelAnimationFrame(progressFrame);
    if (!current) return;
    const { reel, clip, button, label, progress } = current;
    current = null;
    clip.pause();
    reel.classList.remove('is-playing');
    button.textContent = korean ? '미리보기' : 'Preview';
    button.setAttribute('aria-label', label);
    progress.style.transform = '';
  }
  function updateProgress() {
    if (!current) return;
    const { clip, progress } = current;
    progress.style.transform = 'scaleX(' + (clip.currentTime / clip.duration || 0) + ')';
    progressFrame = requestAnimationFrame(updateProgress);
  }
  async function play(project, manual = false) {
    stop();
    const { reel, clip, button, label } = project;
    if (clip.error || document.hidden) return;
    const request = { ...project, manual };
    current = request;
    clip.muted = true;
    clip.currentTime = 0;
    try {
      await clip.play();
      if (current !== request) return;
      reel.classList.add('is-playing');
      button.textContent = korean ? '정지' : 'Stop';
      button.setAttribute('aria-label', korean ? label + ' 정지' : label.replace('Preview', 'Stop preview of'));
      if (!motion.matches) updateProgress();
    } catch (error) {
      if (error.name === 'NotAllowedError') reel.classList.remove('hover-preview');
      if (current === request) stop();
    }
  }
  const visibility = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.target === current?.reel && !entry.isIntersecting)) stop();
  });
  document.querySelectorAll('.reel').forEach(reel => {
    const clip = reel.querySelector('video');
    if (!clip.canPlayType('video/mp4')) return;
    const button = reel.querySelector('button');
    const label = button.getAttribute('aria-label');
    const progress = reel.querySelector('.progress');
    const project = { reel, clip, button, label, progress };
    button.hidden = false;
    if (!navigator.connection?.saveData && !navigator.maxTouchPoints) reel.classList.add('hover-preview');
    visibility.observe(reel);
    // A page scrolling under a stationary mouse should not trigger playback.
    let visited = false;
    reel.addEventListener('pointermove', event => {
      if (visited || !canHover() || !reel.classList.contains('hover-preview') || event.pointerType !== 'mouse' || current?.reel === reel) return;
      if (!event.movementX && !event.movementY) return;
      visited = true;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (current?.reel !== reel && reel.matches(':hover')) play(project);
      }, 340);
    });
    reel.addEventListener('pointerleave', () => {
      visited = false;
      clearTimeout(timer);
      if (current?.reel === reel && !current.manual) stop();
    });
    button.addEventListener('click', () => {
      if (current?.reel === reel) stop();
      else play(project, true);
    });
    reel.querySelector('a').addEventListener('click', stop);
    clip.addEventListener('ended', () => { if (current?.clip === clip) stop(); });
    clip.addEventListener('error', () => {
      if (current?.clip === clip) stop();
      button.hidden = true;
    });
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  motion.addEventListener('change', stop);
  pointer.addEventListener('change', stop);
})();
