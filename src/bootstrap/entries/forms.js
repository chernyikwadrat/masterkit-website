import { getSiteApplication } from '../site-application.js';
import { bindFormFeedback, bindEmailValidation } from '../../presentation/components/form-feedback.js';
import { formMessages } from '../../config/forms.js';

document.querySelectorAll('.home-news-subscribe, .mk-site-footer__email').forEach(bindEmailValidation);

// Keep the existing valid submission behavior on the homepage.
if (!document.body.classList.contains('home-page')) {
  const { forms } = getSiteApplication();
  for (const [selector, kind] of [['.mk-site-footer__email', 'newsletter'], ['.contact-form', 'contact']]) {
    document.querySelectorAll(selector).forEach(form => bindFormFeedback(form, kind, forms, formMessages));
  }
}
