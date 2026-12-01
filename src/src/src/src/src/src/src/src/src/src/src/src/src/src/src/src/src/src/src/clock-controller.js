
export function createClockController({
  onUpdate = () => {},
  use24Hour = true,
  interval = 1000
} = {}) {
  let timer = null;

  function getTime() {
    const now = new Date();

    return {
      time: now.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: !use24Hour
      }),

      date: now.toLocaleDateString(undefined, {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
      }),

      timestamp: now.getTime()
    };
  }

  function update() {
    onUpdate(getTime());
  }

  function start() {
    if (timer !== null) return;

    update();

    timer = setInterval(update, Math.max(250, interval));
  }

  function stop() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function isRunning() {
    return timer !== null;
  }

  return {
    start,
    stop,
    update,
    getTime,
    isRunning
  };
}
