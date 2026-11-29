const integer = new Intl.NumberFormat('ru-RU');
const hours = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

function duration(seconds) {
  const rounded = Math.max(1, Math.round(seconds));
  const parts = [
    [Math.floor(rounded / 3600), 'ч'],
    [Math.floor(rounded / 60) % 60, 'мин'],
    [rounded % 60, 'с'],
  ];
  return parts.filter(([value]) => value).map(([value, unit]) => value + ' ' + unit).join(' ');
}

function bindCalculator(page, inputId, outputIds, calculate) {
  const input = page.querySelector('#' + inputId);
  const outputs = outputIds.map(id => page.querySelector('#' + id));
  function update() {
    const values = input.validity.valid ? calculate(input.valueAsNumber) : [];
    for (const [index, output] of outputs.entries()) output.value = values[index] ?? '—';
  }
  input.addEventListener('input', update);
  update();
}

export function mountTools(page) {
  page.append(document.getElementById('tools-template').content.cloneNode(true));
  for (const button of page.querySelectorAll('[data-tools-jump]')) {
    button.addEventListener('click', () => {
      const heading = page.querySelector('#' + button.dataset.toolsJump);
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({ block: 'start' });
    });
  }

  // KMA model: two hours solo, with total speed proportional to participants squared.
  bindCalculator(page, 'tools-diggers', ['tools-dig-time', 'tools-dig-speed'], diggers => {
    const speed = diggers ** 2;
    return [duration(7200 / speed), integer.format(speed) + '×'];
  });

  // KMA baseline: 455 T4 per ground and 16.5/33 hours per 712 units.
  bindCalculator(page, 'tools-grounds', ['tools-cycle', 'tools-promotion', 'tools-training', 'tools-savings'], grounds => {
    const troops = grounds * 455;
    const promotion = troops / 712 * 16.5;
    const training = troops / 712 * 33;
    return [integer.format(troops), ...[promotion, training, training - promotion].map(time => hours.format(time) + ' ч')];
  });
}
