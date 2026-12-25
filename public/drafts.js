const form = document.querySelector('.entry');
function syncMode() {
  for (const input of form.querySelectorAll('fieldset .pair input')) {
    input.disabled = !input.closest('.pair').classList.contains(form.elements.mode.value);
  }
}
syncMode();
form.addEventListener('change', syncMode);

if (form.dataset.state === 'draft') {
  const label = form.querySelector('[role=status]');
  let timer, pending, dirty = false, leaving = false;
  async function save() {
    if (pending || leaving) return;
    dirty = false;
    const body = new URLSearchParams(new FormData(form));
    body.delete('proof');
    body.set('action','auto');
    label.textContent = 'Saving…';
    pending = fetch(form.getAttribute('action'), {method:'POST',body}).then(async response => {
      if (!response.ok) throw new Error();
      const { revision } = await response.json();
      if (revision !== Number(form.elements.revision.value) + 1) throw new Error();
      form.elements.revision.value = revision;
      if (!dirty) label.textContent = form.elements.proof.files.length ? 'Text saved. Save draft to upload selected files.' : 'Draft saved privately.';
    }).catch(() => {
      label.textContent = 'Could not confirm save. Check My hours before retrying.';
      dirty = true;
      clearTimeout(timer);
    });
    await pending;
    pending = null;
    if (dirty && label.textContent === 'Changes waiting to save…') schedule();
  }
  function schedule() {
    dirty = true;
    label.textContent = 'Changes waiting to save…';
    clearTimeout(timer);
    timer = setTimeout(save, 650);
  }
  form.addEventListener('input', schedule);
  form.addEventListener('submit', async event => {
    if (leaving) return;
    clearTimeout(timer);
    leaving = true;
    if (pending) {
      event.preventDefault();
      await pending;
      leaving = false;
      form.requestSubmit(event.submitter);
    }
  });
  window.addEventListener('beforeunload', event => {
    if (!leaving && (dirty || pending)) {
      event.preventDefault();
      event.returnValue = true;
    }
  });
}
