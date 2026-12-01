
import { createHardwareController } from "./hardware-controller.js";
import { parseTelemetry } from "./telemetry-parser.js";
import { createRadarDataController } from "./radar-data-controller.js";

export function createHXRadarCore({
  sendCommand,
  radarScene,
  onTelemetry = () => {},
  onAcknowledgement = () => {},
  onInvalidMessage = () => {}
}) {
  if (typeof sendCommand !== "function") {
    throw new TypeError("A serial sendCommand function is required");
  }

  if (
    !radarScene ||
    typeof radarScene.addObservation !== "function" ||
    typeof radarScene.clearObservations !== "function"
  ) {
    throw new TypeError("A valid radar scene is required");
  }

  const hardware = createHardwareController(sendCommand);
  const radarData = createRadarDataController(radarScene);

  function processMessage(message) {
    const result = parseTelemetry(message);

    if (!result) {
      onInvalidMessage(message);
      return false;
    }

    if (result.type === "acknowledgement") {
      onAcknowledgement(result.command);
      return true;
    }

    radarData.addReading(
      result.distance,
      result.angle
    );

    onTelemetry(result);

    return true;
  }

  function clearDetections() {
    radarData.clearHistory();
  }

  function getDetectionHistory() {
    return radarData.getHistory();
  }

  return {
    hardware,
    processMessage,
    clearDetections,
    getDetectionHistory
  };
}
