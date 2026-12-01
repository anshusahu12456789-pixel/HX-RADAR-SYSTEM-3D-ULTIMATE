
import { initializeScenes } from "./scenes.js";
import { initializeAnalytics } from "./analytics.js";

const $ = (id) => document.getElementById(id);

const state = {
  serialConnected: false,
  scanning: false,
  manualMode: false,
  detections: 0,
  lastDetection: false,
  lastDataTime: 0,
  serialBuffer: ""
};

let scenes = null;
let analytics = null;

function logEvent(message, type = "normal") {
  const log = $("eventLog");
  if (!log) return;

  const entry = document.createElement("div");
  entry.className = "log-entry";
  entry.textContent =
    `[${new Date().toLocaleTimeString()}] ${message}`;
  entry.dataset.type = type;

  log.appendChild(entry);
  log.scrollTop = log.scrollHeight;

  while (log.children.length > 150) {
    log.removeChild(log.firstChild);
  }
}

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = String(value);
}

function setIndicator(id, connected) {
  const element = $(id);
  if (!element) return;

  element.style.background =
    connected ? "#35ff9a" : "#ffad42";
}

function updateConnectionStatus(connected, message = "") {
  state.serialConnected = connected;

  setText(
    "connectionStatus",
    connected ? "HC-05 CONNECTED" : "DISCONNECTED"
  );

  setText(
    "serialStatus",
    message || (connected ? "PORT OPEN" : "PORT CLOSED")
  );

  setText(
    "dataReceptionStatus",
    connected ? "WAITING FOR DATA" : "NO DATA"
  );

  setIndicator("bluetoothIndicator", connected);
}

function updateSystemClock() {
  setText("systemClock", new Date().toLocaleTimeString());
}

function getSerialAPI() {
  return window.hxRadar?.serial || null;
}

async function sendCommand(command) {
  const serial = getSerialAPI();

  if (!state.serialConnected || !serial) {
    logEvent(
      `Command not sent: ${command}. Hardware disconnected.`,
      "warning"
    );
    return false;
  }

  try {
    const result = await serial.write(command);

    if (!result?.success) {
      logEvent(
        `Command failed: ${result?.message || "Unknown error"}`,
        "error"
      );
      return false;
    }

    logEvent(`COMMAND SENT: ${command}`);
    return true;
  } catch (error) {
    logEvent(
      `Communication error: ${error.message}`,
      "error"
    );
    return false;
  }
}

async function refreshSerialPorts() {
  const serial = getSerialAPI();
  const select = $("serialPort");

  if (!serial || !select) {
    logEvent("Serial API or port selector unavailable.", "error");
    return;
  }

  try {
    const ports = await serial.listPorts();

    select.replaceChildren();

    const firstOption = document.createElement("option");
    firstOption.value = "";
    firstOption.textContent = "SELECT PORT";
    select.appendChild(firstOption);

    for (const port of ports) {
      const option = document.createElement("option");
      option.value = port.path;
      option.textContent =
        `${port.path} — ${port.manufacturer || "Unknown device"}`;

      select.appendChild(option);
    }

    logEvent(`Serial ports found: ${ports.length}`);
  } catch (error) {
    logEvent(
      `Port search failed: ${error.message}`,
      "error"
    );
  }
}

async function openSerialConnection() {
  const serial = getSerialAPI();
  const path = $("serialPort")?.value;
  const baudRate = Number($("baudRate")?.value || 9600);

  if (!serial) {
    logEvent("Serial API unavailable.", "error");
    return;
  }

  if (!path) {
    logEvent("Select a serial port first.", "warning");
    return;
  }

  try {
    setText("serialStatus", "CONNECTING...");

    const result = await serial.open({
      path,
      baudRate
    });

    if (result.success) {
      updateConnectionStatus(true, result.message);
      logEvent(result.message || "Serial connection opened.");
    } else {
      updateConnectionStatus(false, result.message);
      logEvent(
        `Connection failed: ${result.message}`,
        "error"
      );
    }
  } catch (error) {
    updateConnectionStatus(false, error.message);
    logEvent(
      `Connection error: ${error.message}`,
      "error"
    );
  }
}

async function closeSerialConnection() {
  const serial = getSerialAPI();

  if (!serial) {
    updateConnectionStatus(false);
    return;
  }

  try {
    const result = await serial.close();

    updateConnectionStatus(false, result.message);
    logEvent(result.message || "Serial connection closed.");
  } catch (error) {
    logEvent(
      `Disconnect error: ${error.message}`,
      "error"
    );
  }
}

function updateSensorReadings(values) {
  const distance = values.DISTANCE;
  const angle = values.ANGLE;
  const signal = values.SIGNAL;
  const detection = values.DETECTION;

  const validDistance =
    Number.isFinite(distance) && distance >= 0;

  const validAngle =
    Number.isFinite(angle) && angle >= 0 && angle <= 360;

  const validSignal =
    Number.isFinite(signal) && signal >= 0 && signal <= 100;

  const validDetection =
    detection === 0 || detection === 1;

  if (validDistance) {
    setText("distanceValue", distance.toFixed(1));
  }

  if (validAngle) {
    setText("angleValue", angle.toFixed(0));
  }

  const detected = detection === 1;

  if (validDetection && detected && !state.lastDetection) {
    state.detections++;
    setText("detectionCount", state.detections);
    logEvent("NEW DETECTION REGISTERED.", "warning");
  }

  if (validDetection) {
    state.lastDetection = detected;
  }

  if (
    validDistance ||
    validAngle ||
    validSignal
  ) {
    analytics?.updateSensorData({
      distance: validDistance ? distance : null,
      angle: validAngle ? angle : null,
      signal: validSignal ? signal : null,
      detection: detected
    });
  }
}

function processTelemetryLine(rawMessage) {
  const message = String(rawMessage).trim();

  if (!message) return;

  logEvent(`RECEIVED: ${message}`);

  if (message.startsWith("COMMAND_RECEIVED:")) {
    logEvent(
      `ARDUINO ACKNOWLEDGEMENT: ${message.substring(18)}`
    );
    return;
  }

  const values = {};

  for (const part of message.split(",")) {
    const separator = part.indexOf(":");

    if (separator < 0) continue;

    const key = part
      .substring(0, separator)
      .trim()
      .toUpperCase();

    const value = part
      .substring(separator + 1)
      .trim();

    if (!key || value === "") continue;

    const number = Number(value);

    if (Number.isFinite(number)) {
      values[key] = number;
    }
  }

  if (
    !Number.isFinite(values.DISTANCE) &&
    !Number.isFinite(values.ANGLE) &&
    !Number.isFinite(values.SIGNAL)
  ) {
    logEvent("Invalid sensor telemetry.", "warning");
    return;
  }

  updateSensorReadings(values);
}

function processIncomingData(rawData) {
  state.lastDataTime = Date.now();

  setText("dataReceptionStatus", "DATA RECEIVED");

  state.serialBuffer += String(rawData);

  const lines = state.serialBuffer.split(/\r?\n/);

  state.serialBuffer = lines.pop() || "";

  for (const line of lines) {
    processTelemetryLine(line);
  }

  if (state.serialBuffer.length > 4096) {
    state.serialBuffer = "";
    logEvent("Serial buffer reset.", "warning");
  }
}

function initializeDisplay() {
  try {
    scenes = initializeScenes({
      logEvent,
      getElement: $
    });

    logEvent("3D scene system initialized.");
  } catch (error) {
    logEvent(
      `3D initialization error: ${error.message}`,
      "error"
    );
  }

  try {
    analytics = initializeAnalytics({
      distanceChart: $("distanceChart"),
      angleChart: $("angleChart"),
      signalChart: $("signalChart"),
      historyChart: $("historyChart")
    });

    logEvent("Analytics system initialized.");
  } catch (error) {
    logEvent(
      `Analytics initialization error: ${error.message}`,
      "error"
    );
  }
}

function initializeObjectControls() {
  document.querySelectorAll("[data-camera]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.camera;
      const position = button.dataset.position;

      scenes?.setCamera(target, position);

      logEvent(`${target} camera: ${position}`);
    });
  });

  document.querySelectorAll("[data-zoom]").forEach((button) => {
    button.addEventListener("click", () => {
      scenes?.zoom(
        button.dataset.target,
        button.dataset.zoom
      );
    });
  });
}

function initializeHardwareControls() {
  document.querySelectorAll("[data-hardware]").forEach((button) => {
    button.addEventListener("click", async () => {
      const device = button.dataset.hardware;
      const value = button.dataset.state;

      if (!device || !value) {
        logEvent("Invalid hardware control.", "error");
        return;
      }

      const command =
        `${device.toUpperCase()}_${value.toUpperCase()}`;

      const sent = await sendCommand(command);

      if (sent) {
        logEvent(`${device.toUpperCase()} ${value.toUpperCase()}`);
      }
    });
  });
}

function initializeRadarControls() {
  $("radarAuto")?.addEventListener("click", async () => {
    const sent = await sendCommand("RADAR_AUTO");

    if (sent) {
      state.scanning = true;
      state.manualMode = false;

      logEvent("RADAR AUTO MODE ACTIVATED.");
    }
  });

  $("radarManual")?.addEventListener("click", async () => {
    const sent = await sendCommand("RADAR_MANUAL");

    if (sent) {
      state.manualMode = true;
      state.scanning = false;

      logEvent("RADAR MANUAL MODE ACTIVATED.");
    }
  });

  $("radarLeft")?.addEventListener("click", () => {
    sendCommand("RADAR_LEFT");
  });

  $("radarRight")?.addEventListener("click", () => {
    sendCommand("RADAR_RIGHT");
  });

  $("radarCenter")?.addEventListener("click", () => {
    sendCommand("RADAR_CENTER");
  });

  $("radarStop")?.addEventListener("click", async () => {
    const sent = await sendCommand("RADAR_STOP");

    if (sent) {
      state.scanning = false;
      logEvent("RADAR SCANNING STOPPED.");
    }
  });
}

function initializeThemeControls() {
  const themeButton = $("themeToggle");

  themeButton?.addEventListener("click", () => {
    const isLight =
      document.body.classList.toggle("light-theme");

    themeButton.textContent =
      isLight ? "DARK MODE" : "LIGHT MODE";

    logEvent(
      `Appearance changed to ${isLight ? "light" : "dark"}`
    );
  });

  $("displayMode")?.addEventListener("change", (event) => {
    scenes?.setDisplayMode(event.target.value);

    logEvent(`Display mode: ${event.target.value}`);
  });
}

function initializeSerialControls() {
  const serial = getSerialAPI();

  if (!serial) {
    logEvent("HC-05 serial API unavailable.", "error");
    return;
  }

  $("refreshPorts")?.addEventListener(
    "click",
    refreshSerialPorts
  );

  $("connectSerial")?.addEventListener(
    "click",
    openSerialConnection
  );

  $("disconnectSerial")?.addEventListener(
    "click",
    closeSerialConnection
  );

  $("connectBluetooth")?.addEventListener(
    "click",
    openSerialConnection
  );

  $("disconnectBluetooth")?.addEventListener(
    "click",
    closeSerialConnection
  );

  serial.onData(processIncomingData);

  serial.onStatus((status) => {
    updateConnectionStatus(
      status.connected,
      status.message || status.status
    );

    logEvent(`SERIAL STATUS: ${status.status}`);
  });

  serial.onError((message) => {
    logEvent(`SERIAL ERROR: ${message}`, "error");
  });

  serial.onSent((command) => {
    logEvent(`SERIAL TRANSMISSION: ${command}`);
  });

  refreshSerialPorts();
}

function initializeLogControls() {
  $("clearLog")?.addEventListener("click", () => {
    const log = $("eventLog");

    if (log) log.replaceChildren();

    logEvent("Event log cleared.");
  });
}

function initializeApplication() {
  setText("systemStatus", "SYSTEM ONLINE");
  setIndicator("systemIndicator", true);

  updateConnectionStatus(false);
  updateSystemClock();

  setInterval(updateSystemClock, 1000);

  initializeDisplay();
  initializeObjectControls();
  initializeHardwareControls();
  initializeRadarControls();
  initializeThemeControls();
  initializeSerialControls();
  initializeLogControls();

  logEvent("HX RADAR SYSTEM 3D ULTIMATE initialized.");
}

initializeApplication();
            
