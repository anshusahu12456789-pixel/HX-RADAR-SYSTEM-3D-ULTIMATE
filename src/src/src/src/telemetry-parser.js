
export function parseTelemetry(message) {
  if (typeof message !== "string") {
    return null;
  }

  const line = message.trim();

  if (!line) {
    return null;
  }

  if (line.startsWith("COMMAND_RECEIVED:")) {
    return {
      type: "acknowledgement",
      command: line.slice("COMMAND_RECEIVED:".length).trim()
    };
  }

  const values = {};

  for (const part of line.split(",")) {
    const separator = part.indexOf(":");

    if (separator === -1) continue;

    const key = part.slice(0, separator).trim().toUpperCase();
    const value = part.slice(separator + 1).trim();

    if (key) {
      values[key] = value;
    }
  }

  const distance = Number(values.DISTANCE);
  const angle = Number(values.ANGLE);
  const signal = values.SIGNAL === undefined
    ? null
    : Number(values.SIGNAL);

  const detection = Number(values.DETECTION);

  if (
    !Number.isFinite(distance) ||
    !Number.isFinite(angle) ||
    distance < 0 ||
    angle < 0 ||
    angle > 180
  ) {
    return null;
  }

  if (
    signal !== null &&
    (!Number.isFinite(signal) || signal < 0 || signal > 100)
  ) {
    return null;
  }

  if (detection !== 0 && detection !== 1) {
    return null;
  }

  return {
    type: "telemetry",
    distance,
    angle,
    signal,
    detection
  };
}
