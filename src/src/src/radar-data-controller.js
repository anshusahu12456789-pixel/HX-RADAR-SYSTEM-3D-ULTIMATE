
export function createRadarDataController(radarScene) {
  const detectionHistory = [];
  const maximumHistory = 100;

  const maximumDistanceCm = 20;
  const radarVisualRadius = 5;

  function addReading(distance, angle) {
    const parsedDistance = Number(distance);
    const parsedAngle = Number(angle);

    if (
      !Number.isFinite(parsedDistance) ||
      !Number.isFinite(parsedAngle) ||
      parsedDistance < 0 ||
      parsedAngle < 0 ||
      parsedAngle > 180
    ) {
      return false;
    }

    const visualDistance =
      Math.min(parsedDistance, maximumDistanceCm) /
      maximumDistanceCm *
      radarVisualRadius;

    if (typeof radarScene?.addObservation !== "function") {
      return false;
    }

    radarScene.addObservation(
      parsedAngle,
      visualDistance
    );

    detectionHistory.push({
      distance: parsedDistance,
      angle: parsedAngle,
      timestamp: Date.now()
    });

    if (detectionHistory.length > maximumHistory) {
      detectionHistory.shift();
    }

    return true;
  }

  function clearHistory() {
    detectionHistory.length = 0;
    radarScene?.clearObservations?.();
  }

  function getHistory() {
    return detectionHistory.map((item) => ({ ...item }));
  }

  return {
    addReading,
    clearHistory,
    getHistory
  };
}
