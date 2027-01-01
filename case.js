(() => {
  'use strict';

  const films = [...document.querySelectorAll('.film')];
  const clips = films.map(film => film.querySelector('video'));
  films.forEach((film, index) => {
    const movie = clips[index];
    const play = film.querySelector('.play-clip');
    if (!movie.canPlayType('video/mp4')) return;
    function poster() {
      movie.controls = false;
      play.hidden = false;
    }
    poster();
    movie.addEventListener('play', () => {
      clips.forEach(other => { if (other !== movie) other.pause(); });
    });
    play.addEventListener('click', async () => {
      try {
        await movie.play();
      } catch {
        // Keep native controls available if an autoplay policy blocks playback.
      }
      movie.controls = true;
      play.hidden = true;
      movie.focus({preventScroll:true});
    });
    movie.addEventListener('ended', () => {
      if (document.fullscreenElement) return;
      const focused = document.activeElement === movie;
      poster();
      if (focused) play.focus({preventScroll:true});
    });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clips.forEach(video => video.pause());
  });

  function selectExample(container, update) {
    const buttons = [...document.querySelectorAll(container + ' .choices button')];
    if (!buttons.length) return;
    function select(index) {
      buttons.forEach((b,i) => b.setAttribute('aria-pressed', String(i === index)));
      update(index, buttons[index]);
    }
    buttons.forEach((b,i) => b.addEventListener('click', () => select(i)));
    select(0);
  }

  const spot = document.querySelector('.spot');
  const notes = document.querySelectorAll('.notes p');
  selectExample('.board', (i, button) => {
    const [left,top,width,height] = button.dataset.area.split(',').map(n => n + '%');
    Object.assign(spot.style, {left,top,width,height});
    spot.hidden = false;
    notes.forEach((note,index) => {note.hidden = index !== i;});
  });

  // Frame comparisons use real captures and keep the corresponding caption in sync.
  document.querySelectorAll('[data-sequence]').forEach(sequence => {
    const steps = [...sequence.querySelectorAll('button')];
    const images = [...sequence.querySelectorAll('[data-frame]')];
    const descriptions = [...sequence.querySelectorAll('[data-note]')];
    if (!steps.length || images.length !== steps.length || descriptions.length !== steps.length) return;
    function show(index) {
      steps.forEach((step, i) => {
        step.setAttribute('aria-pressed', String(i === index));
        images[i].hidden = descriptions[i].hidden = i !== index;
      });
    }
    steps.forEach((step,i) => {
      step.addEventListener('click', () => show(i));
      step.addEventListener('keydown', event => {
        const n = steps.length;
        const next = {ArrowRight:(i + 1) % n, ArrowLeft:(i + n - 1) % n, Home:0, End:n - 1}[event.key];
        if (typeof next !== 'number') return;
        event.preventDefault();
        steps[next].focus({preventScroll:true});
        show(next);
      });
    });
    show(0);
  });

  const links = [...document.querySelectorAll('.contents a')];
  const sections = links.map(a => document.querySelector(a.hash));
  function markSection() {
    let current = 0;
    sections.forEach((section,i) => {
      if (section.getBoundingClientRect().top <= innerHeight * .35) current = i;
    });
    links.forEach((a,i) => {
      if (current === i) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', markSection, {passive:true});
  window.addEventListener('resize', markSection);
  markSection();
})();
