
export function createAnimationController() {
  const systems = new Map();

  let running = true;
  let previousTime = 0;

  function register(name, updateFunction) {
    if (
      typeof name !== "string" ||
      typeof updateFunction !== "function"
    ) {
      throw new TypeError("A name and update function are required");
    }

    systems.set(name, updateFunction);

    return () => systems.delete(name);
  }

  function update(currentTime) {
    if (!running) return;

    const delta = previousTime === 0
      ? 0
      : Math.min((currentTime - previousTime) / 1000, 0.05);

    previousTime = currentTime;

    for (const updateFunction of systems.values()) {
      updateFunction(delta);
    }
  }

  function pause() {
    running = false;
    previousTime = 0;
  }

  function resume() {
    running = true;
    previousTime = 0;
  }

  function clear() {
    systems.clear();
    previousTime = 0;
  }

  return {
    register,
    update,
    pause,
    resume,
    clear
  };
}
