/** Reuse the existing news form feedback markup and its .body typography. */
export function bindFormFeedback(form, kind, service, messages) {
  const feedback = document.createElement('p');
  feedback.className = 'body';
  feedback.setAttribute('role', 'status');
  let submitting = false;
  form.addEventListener('submit', async event => {
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (submitting) return;
    submitting = true;
    // Values cross the repository boundary only; the mock does not log, store
    // or transmit them. A future adapter receives the same submission shape.
    try {
      const fields = Object.fromEntries(new FormData(form));
      const result = await service.submit({ kind, fields });
      if (!['unavailable', 'accepted'].includes(result.status)) throw new Error('Unsupported form result');
      feedback.textContent = messages[kind][result.status];
    } catch {
      feedback.textContent = messages[kind].error;
    } finally {
      submitting = false;
    }
    if (!feedback.isConnected) form.append(feedback);
  });
}

/** Shared inline email error state for newsletter fields. */
export function bindEmailValidation(form) {
  const input = form.querySelector('input[type="email"]');
  if (!input || form.dataset.emailValidationBound) return;
  form.dataset.emailValidationBound = 'true';
  let error = form.querySelector('.mk-field-error');
  if (!error) {
    error = document.createElement('p');
    error.className = 'mk-field-error body';
    error.id = 'mk-footer-email-error';
    error.setAttribute('role', 'status');
    error.setAttribute('aria-live', 'polite');
    error.hidden = true;
    form.append(error);
  }
  input.setAttribute('aria-describedby', error.id);
  form.noValidate = true;
  const clearError = () => {
    form.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
    error.hidden = true;
    error.textContent = '';
  };
  input.addEventListener('focus', clearError);
  input.addEventListener('input', clearError);
  form.addEventListener('submit', (event) => {
    if (input.validity.valid) {
      clearError();
      return;
    }
    event.preventDefault();
    form.classList.add('is-invalid');
    input.setAttribute('aria-invalid', 'true');
    error.textContent = input.validity.valueMissing ? 'Введите email' : 'Введите корректный email';
    error.hidden = false;
  });
}
