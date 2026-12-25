for (const button of document.querySelectorAll('.peek')) {
  const input = document.getElementById(button.getAttribute('aria-controls'));
  const label = button.getAttribute('aria-label');
  function reveal(visible) {
    input.type = visible ? 'text' : 'password';
    button.setAttribute('aria-label', visible ? label.replace('Show', 'Hide') : label);
  }
  button.hidden = false;
  button.addEventListener('click', () => reveal(input.type === 'password'));
  window.addEventListener('pagehide', () => reveal(false));
}

const password = document.getElementById('password');
const confirmation = document.getElementById('confirmation');
if (confirmation) {
  const match = document.getElementById('match');
  const rules = Array.from(document.querySelectorAll('#requirements li'), item => ({
    item, pattern: new RegExp(item.dataset.pattern, 'u'),
  }));

  function check() {
    let valid = true;
    for (const { item, pattern } of rules) {
      const met = pattern.test(password.value);
      if (!met) valid = false;
      if (met === item.classList.contains('met')) continue;
      item.classList.toggle('met', met);
      item.querySelector('b').textContent = met ? '✓' : '×';
      item.querySelector('span').textContent = met ? 'Met: ' : 'Missing: ';
    }
    password.setCustomValidity(valid ? '' : 'Meet all the password requirements below.');
    const same = password.value === confirmation.value;
    const message = same ? 'Passwords match.' : 'Passwords do not match.';
    confirmation.setCustomValidity(same ? '' : message);
    const feedback = confirmation.value ? message : '';
    if (match.textContent !== feedback) match.textContent = feedback;
    match.classList.toggle('error', !same);
  }
  for (const field of [password, confirmation]) {
    field.addEventListener('input', check);
    field.addEventListener('change', check);
  }
  window.addEventListener('pageshow', check);
  check();
}
