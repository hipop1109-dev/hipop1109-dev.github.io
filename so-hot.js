(() => {
  'use strict';
  const guide = document.querySelector('.arc');
  const phases = [...guide.querySelectorAll('.choices button')];
  const images = [...guide.querySelectorAll('.screen img')];
  const captions = [...guide.querySelectorAll('.notes p')];
  phases.forEach((button,i) => button.addEventListener('click', () => {
    phases.forEach((b,j) => {
      b.setAttribute('aria-pressed',String(i===j));
      images[j].hidden = captions[j].hidden = i!==j;
    });
  }));

  const offset = document.getElementById('offset');
  const delta = document.getElementById('delta');
  const judgement = document.getElementById('judgement');
  const fuel = document.getElementById('fuel');

  // Standing pass with an initial strength of 40%. No burn or movement during the comparison.
  function update() {
    const ms = offset.valueAsNumber;
    const timing = ms === 0 ? 'On arrival' : Math.abs(ms) + ' ms ' + (ms < 0 ? 'early' : 'late');
    const valid = ms >= -130 && ms <= 100;
    const bonus = !valid ? 0 : Math.abs(ms) <= 45 ? 15 : 8;
    delta.textContent = timing;
    offset.setAttribute('aria-valuetext', timing);
    judgement.textContent = !valid ? 'Missed catch' : bonus === 15 ? 'Precise catch' : 'Regular catch';
    fuel.textContent = '40% → ' + (40 + bonus) + '%';
  }

  offset.addEventListener('input', update);
  update();
})();
