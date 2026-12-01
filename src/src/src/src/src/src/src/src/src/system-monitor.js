
export function createSystemMonitor() {
  const startedAt = Date.now();

  const state = {
    bluetooth: "DISCONNECTED",
    serial: "CLOSED",
    telemetryCount: 0,
    commandCount: 0,
    lastMessageAt: null,
    lastCommandAt: null,
    lastError: null
  };

  function setBluetoothStatus(status) {
    state.bluetooth = status;
  }

  function setSerialStatus(status) {
    state.serial = status;
  }

  function recordTelemetry() {
    state.telemetryCount += 1;
    state.lastMessageAt = Date.now();
  }

  function recordCommand() {
    state.commandCount += 1;
    state.lastCommandAt = Date.now();
  }

  function recordError(error) {
    state.lastError = String(error);
  }

  function getStatus() {
    const now = Date.now();

    return {
      ...state,
      uptimeSeconds: Math.floor((now - startedAt) / 1000),
      telemetryAgeSeconds: state.lastMessageAt === null
        ? null
        : Math.floor((now - state.lastMessageAt) / 1000)
    };
  }

  function resetCounters() {
    state.telemetryCount = 0;
    state.commandCount = 0;
  }

  return {
    setBluetoothStatus,
    setSerialStatus,
    recordTelemetry,
    recordCommand,
    recordError,
    getStatus,
    resetCounters
  };
}
