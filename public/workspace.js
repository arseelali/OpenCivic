const root = document.documentElement;
try {
  const theme = localStorage.getItem('appearance');
  if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
} catch { /* Follow system appearance if storage is unavailable. */ }

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.matches('[data-theme-switch]')) {
    const theme = getComputedStyle(root).colorScheme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = theme;
    try { localStorage.setItem('appearance',theme); } catch { /* This page only. */ }
  }
  if(button.dataset.open==='confirm-status'){
    const selected=Array.from(document.querySelectorAll('[name=ids]:checked'),box=>box.getAttribute('aria-label').slice(7));
    document.querySelector('[data-selection]').textContent=selected.length
      ? 'Set to '+button.form.elements.status.value+' and sign out '+selected.join(', ')+'.'
      : 'Select at least one member first.';
    button.form.elements.confirm.disabled=!selected.length;
  }
  if (button.dataset.open) document.getElementById(button.dataset.open).showModal();
  if (button.hasAttribute('data-close')) button.closest('dialog').close();
});

document.addEventListener('input', event => {
  const field = event.target;
  if (field.matches('[data-original]')) {
    field.setCustomValidity(field.valueAsNumber === Number(field.dataset.original)
      ? 'Enter a duration different from the current one.' : '');
  }
  if (field.matches('textarea[required]')) {
    field.setCustomValidity(field.value.trim() ? '' : 'Enter some text before saving.');
  }
});

document.addEventListener('DOMContentLoaded', () => {
  for(const label of document.querySelectorAll('[data-parent]:not([data-parent="0"])')){
    const parent=label.closest('form').elements['extra'+label.dataset.parent];
    const sync=()=>label.hidden=!parent || (parent.type==='checkbox' && !parent.checked) || parent.value!==label.dataset.match;
    parent?.addEventListener('input',sync);
    sync();
  }
  document.querySelector('#change-secret')?.addEventListener('change',event=>{
    const fields=document.querySelector('#secret-fields');
    fields.hidden=fields.disabled=!event.target.checked;
  });
  document.querySelector('dialog[data-error]')?.showModal();
  const filter = document.querySelector('[data-filter]');
  if (!filter) return;
  const items = Array.from(document.querySelectorAll('[data-item]'));
  function update() {
    const term = filter.value.toLowerCase().trim();
    let count = 0;
    for (const item of items) {
      item.hidden = !item.dataset.item.toLowerCase().includes(term);
      if (!item.hidden) count++;
    }
    document.querySelector('[data-no-results]').hidden = count > 0;
  }
  filter.addEventListener('input',update);
  update();
});
