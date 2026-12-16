window.MasterKitMachineRowSurface = (() => {
  const createAnimator = ({surface, motionSeconds, reducedMotion}) => {
    let activeTableAnimation = null;

    const animateMobilePanel = (key, open) => {
      const card = surface?.querySelector(`[data-mobile-group="${CSS.escape(key)}"], [data-compat-surface-group="${CSS.escape(key)}"]`);
      const panel = card?.querySelector('.mk-machine-row-showcase__mobile-panel');
      const trigger = card?.querySelector('[data-mobile-group-toggle], [data-compat-surface-group-toggle]');
      if (!card || !panel || !trigger) return;
      activeTableAnimation?.cancel?.();
      const duration = Math.round(motionSeconds('--mk-motion-accordion') * 1000);
      const fastDuration = Math.round(motionSeconds('--mk-motion-fast') * 1000);
      const easing = getComputedStyle(document.documentElement).getPropertyValue('--mk-ease-accordion').trim() || 'linear';
      trigger.setAttribute('aria-expanded', String(open));
      card.classList.toggle('is-open', open);

      if (!panel._mkPanelPadding) {
        const computed = getComputedStyle(panel);
        panel._mkPanelPadding = {
          top: computed.paddingTop,
          bottom: computed.paddingBottom
        };
      }

      panel.hidden = false;
      panel.style.overflow = 'hidden';
      if (open) {
        panel.style.paddingTop = panel._mkPanelPadding.top;
        panel.style.paddingBottom = panel._mkPanelPadding.bottom;
      }

      const fromHeight = panel.getBoundingClientRect().height;
      const toHeight = open ? panel.scrollHeight : 0;
      panel.style.transition = 'none';
      panel.style.height = `${fromHeight}px`;
      panel.style.opacity = open ? '0' : '1';

      const transition = {
        timer: null,
        end: null,
        cancel() {
          if (this.timer) window.clearTimeout(this.timer);
          if (this.end) panel.removeEventListener('transitionend', this.end);
          if (activeTableAnimation === this) activeTableAnimation = null;
          panel.style.transition = '';
          panel.style.height = panel.getBoundingClientRect().height > 0 ? `${panel.getBoundingClientRect().height}px` : '0px';
          panel.style.overflow = '';
          panel.hidden = false;
        }
      };
      activeTableAnimation = transition;
      if (reducedMotion.matches || Math.abs(fromHeight - toHeight) < 1) {
        panel.style.height = open ? 'auto' : '0px';
        panel.style.opacity = open ? '1' : '0';
        panel.style.paddingTop = open ? panel._mkPanelPadding.top : '0px';
        panel.style.paddingBottom = open ? panel._mkPanelPadding.bottom : '0px';
        panel.style.transition = 'none';
        panel.style.overflow = '';
        panel.hidden = !open;
        activeTableAnimation = null;
        return;
      }
      requestAnimationFrame(() => {
        if (activeTableAnimation !== transition) return;
        panel.style.transition = `height ${duration}ms ${easing}, padding ${duration}ms ${easing}, opacity ${fastDuration}ms ease`;
        panel.style.height = `${toHeight}px`;
        panel.style.paddingTop = open ? panel._mkPanelPadding.top : '0px';
        panel.style.paddingBottom = open ? panel._mkPanelPadding.bottom : '0px';
        panel.style.opacity = open ? '1' : '0';
      });
      transition.end = event => {
        if (event.propertyName !== 'height') return;
        finish();
      };
      const finish = () => {
        if (activeTableAnimation !== transition) return;
        activeTableAnimation = null;
        if (transition.timer) window.clearTimeout(transition.timer);
        panel.removeEventListener('transitionend', transition.end);
        panel.style.transition = '';
        panel.style.height = open ? 'auto' : '0px';
        panel.style.opacity = open ? '1' : '0';
        panel.style.paddingTop = open ? panel._mkPanelPadding.top : '0px';
        panel.style.paddingBottom = open ? panel._mkPanelPadding.bottom : '0px';
        panel.style.overflow = '';
        panel.hidden = !open;
      };
      panel.addEventListener('transitionend', transition.end);
      transition.timer = window.setTimeout(() => {
        finish();
      }, duration + 50);
    };

    return {animateMobilePanel};
  };

  return {createAnimator};
})();
