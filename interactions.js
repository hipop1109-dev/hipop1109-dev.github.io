(() => {
  'use strict';

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const canHover = () => pointer.matches && !motion.matches;

  // The divider follows the pointer by a few pixels and settles at rest.
  const line = document.querySelector('.elastic');
  const path = line.querySelector('path');
  const straight = path.getAttribute('d');
  let x = 300, y = 0, target = 0, velocity = 0, frame = 0, previousTime = 0;

  function settle(now) {
    const step = Math.min((now - previousTime) / 16.67, 1.5);
    previousTime = now;
    velocity = (velocity + (target - y) * 0.16 * step) * Math.pow(0.63, step);
    y += velocity * step;
    const quiet = Math.abs(target - y) < 0.04 && Math.abs(velocity) < 0.04;
    if (quiet) y = target;
    const d = 21 + y;
    path.setAttribute('d', y === 0 ? straight :
      `M0 21 C${x * .52} 21 ${x * .73} ${d} ${x} ${d} C${x + (600-x) * .27} ${d} ${x + (600-x) * .48} 21 600 21`);
    frame = quiet ? 0 : requestAnimationFrame(settle);
    if (quiet) velocity = 0;
  }
  function bend(value) {
    target = value;
    if (!frame) {
      previousTime = performance.now();
      frame = requestAnimationFrame(settle);
    }
  }
  line.addEventListener('pointermove', event => {
    if (!canHover() || event.pointerType === 'touch') return;
    const bounds = line.getBoundingClientRect();
    x = Math.min(552, Math.max(48, 600 * (event.clientX - bounds.left) / bounds.width));
    line.classList.add('touched');
    bend(3 + 5 * (2 * (event.clientY - bounds.top) / bounds.height - 1));
  });
  line.addEventListener('pointerleave', () => {
    line.classList.remove('touched');
    if (canHover()) bend(0);
  });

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
    button.textContent = 'Preview';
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
      button.textContent = 'Stop';
      button.setAttribute('aria-label', label.replace('Preview', 'Stop preview of'));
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
  function reset() {
    stop();
    cancelAnimationFrame(frame);
    y = target = frame = velocity = 0;
    path.setAttribute('d', straight);
    line.classList.remove('touched');
  }
  motion.addEventListener('change', reset);
  pointer.addEventListener('change', reset);
})();
