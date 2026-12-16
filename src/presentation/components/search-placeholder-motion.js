export function createSearchPlaceholderMotion({ getValues, canAnimate, render, eraseInitial = false }) {
  const typeSpeed = 70;
  const holdAfterTyping = 1050;
  const eraseFadeDuration = 140;
  let valueIndex = 0;
  let characterIndex = 0;
  let timer = 0;
  let currentValue = '';

  const draw = (value, isErasing) => {
    if (value) currentValue = value;
    render(value, isErasing);
  };

  const stop = () => {
    window.clearTimeout(timer);
    timer = 0;
  };
  const schedule = (step, delay) => {
    timer = window.setTimeout(() => {
      timer = 0;
      if (canAnimate()) step();
      else draw('', false);
    }, delay);
  };

  function typeNextCharacter() {
    const values = getValues();
    if (!values.length) return;
    const value = values[valueIndex % values.length];
    characterIndex += 1;
    draw(value.slice(0, characterIndex), false);

    if (characterIndex < value.length) {
      schedule(typeNextCharacter, typeSpeed);
      return;
    }

    schedule(() => {
      draw(value, true);
      schedule(() => {
        draw('', false);
        characterIndex = 0;
        valueIndex += 1;
        schedule(typeNextCharacter, 0);
      }, eraseFadeDuration);
    }, holdAfterTyping);
  }

  return {
    get running() { return Boolean(timer); },
    start() {
      stop();
      valueIndex = 0;
      characterIndex = 0;
      if (eraseInitial) {
        draw('', true);
        schedule(typeNextCharacter, eraseFadeDuration);
      } else {
        schedule(typeNextCharacter, 0);
      }
    },
    restore(value, typeValue = false) {
      stop();
      draw(currentValue, true);
      timer = window.setTimeout(() => {
        timer = 0;
        if (!typeValue) {
          draw(value, false);
          return;
        }

        let index = 0;
        const typeValueNext = () => {
          index += 1;
          draw(value.slice(0, index), false);
          if (index < value.length) {
            timer = window.setTimeout(typeValueNext, typeSpeed);
          }
        };
        typeValueNext();
      }, eraseFadeDuration);
    },
    stop
  };
}
