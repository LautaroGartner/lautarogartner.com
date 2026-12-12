(() => {
  const form = document.querySelector('[data-contact-form]');
  if (!form) return;
  const {kind, contactLanguage: language} = form.dataset;
  const es = language === 'es';
  const button = form.querySelector('button[type=submit]');
  const status = form.querySelector('.contact-status');
  const project = form.elements.project;
  const send = button.textContent.trim();
  const labels = es ? {
    busy: 'Enviando…', done: 'Enviado', success: 'Te respondo por mail.',
    error: 'No se pudo enviar. Probá de nuevo o escribime por mail.',
    rate: 'Esperá un minuto y volvé a probar, o escribime por mail.',
    empty: 'Escribí un mensaje antes de enviarlo.'
  } : {
    busy: 'Sending…', done: 'Sent', success: 'I’ll reply by email.',
    error: 'Couldn’t send your message. Try again or email me directly.',
    rate: 'Please wait a minute before trying again, or email me directly.',
    empty: 'Please enter a message.'
  };

  // The archived service form also has a service selector and a country picker.
  const service = form.elements.service;
  const country = form.elements.phoneCountry;
  if (service) {
    const requested = new URLSearchParams(location.search).get('service');
    const option = [...service.options].find(item => item.value === requested);
    if (option) { option.hidden = false; service.value = requested; }
  }
  let countryChanged = false;
  country?.addEventListener('change', () => { countryChanged = true; });
  let prepared, pending = false, accepted = false, previous;
  function prepare() {
    return prepared ??= fetch('/api/enquiry', {cache: 'no-store', signal: AbortSignal.timeout(10000)})
      .then(async response => {
        const data = await response.json();
        if (!response.ok || !data.token) throw new Error('Form unavailable');
        if (country && !countryChanged && [...country.options].some(item => item.value === data.country)) {
          country.value = data.country;
        }
        return {token: data.token, time: Date.now()};
      }).catch(error => { prepared = null; throw error; });
  }
  function warmUp() { prepare().catch(() => {}); }
  warmUp();
  form.addEventListener('focusin', warmUp);
  project.addEventListener('input', () => project.setCustomValidity(''));
  button.disabled = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || accepted) return;
    if (!project.value.trim()) project.setCustomValidity(labels.empty);
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    const draft = JSON.stringify(values);
    // Unchanged retries reuse the signed token as the provider's idempotency key.
    if (previous && draft !== previous) prepared = null;
    previous = draft;
    pending = true;
    button.disabled = true;
    button.textContent = labels.busy;
    status.textContent = '';
    form.setAttribute('aria-busy', 'true');
    const fields = [...form.querySelectorAll('input,textarea,select')];
    fields.forEach(field => { field.disabled = true; });
    let response;
    try {
      let ticket = await prepare();
      if (Date.now() - ticket.time > 29 * 60000) {
        prepared = null;
        ticket = await prepare();
      }
      // The server rejects tokens younger than one second.
      const remaining = 1100 - (Date.now() - ticket.time);
      if (remaining > 0) await new Promise(resolve => setTimeout(resolve, remaining));
      response = await fetch('/api/enquiry', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...values, kind, language, token: ticket.token}),
        signal: AbortSignal.timeout(15000)
      });
      const data = await response.json();
      if (!response.ok || data.accepted !== true || !data.reference) throw new Error('Rejected');
      accepted = true;
      if (kind) {
        const section = form.closest('.correspondence');
        section.querySelector('h1').textContent = es ? 'Gracias por escribirme.' : 'Thanks for writing.';
        section.querySelector('p').hidden = true;
      }
      status.textContent = kind ? labels.success : labels.done;
      status.dataset.state = 'success';
      form.dataset.sent = '';
      const key = 'enquiry-accepted:' + data.reference;
      let tracked = false;
      try { tracked = sessionStorage.getItem(key) === '1'; sessionStorage.setItem(key, '1'); } catch {}
      if (!tracked) window.dispatchEvent(new CustomEvent('enquiry:accepted', {detail: {language, service: values.service}}));
    } catch {
      if (response?.status === 400) prepared = null;
      status.textContent = response?.status === 429 ? labels.rate : labels.error;
      status.dataset.state = 'error';
      window.dispatchEvent(new Event('enquiry:error'));
    } finally {
      pending = false;
      form.removeAttribute('aria-busy');
      fields.forEach(field => { field.disabled = accepted; });
      button.disabled = accepted;
      button.textContent = accepted ? labels.done : send;
      status.focus();
    }
  });
})();
