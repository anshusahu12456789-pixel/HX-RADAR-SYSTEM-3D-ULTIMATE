
import { initializeScenes } from "./scenes.js";
import { initializeAnalytics } from "./analytics.js";

const $ = (id) => document.getElementById(id);

const RADAR_MAX_DISTANCE_CM = 20;
const RADAR_VISUAL_RADIUS = 5;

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

function logEvent(message) {
  const log = $("eventLog");
  if (!log) return;

  const time = new Date().toLocaleTimeString();
  const entry = document.createElement("div");

  entry.textContent = `[${time}] ${message}`;
  log.prepend(entry);

  while (log.children.length > 200) {
    log.removeChild(log.lastChild);
  }
}

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = value;
}

function setIndicator(id, active) {
  const element = $(id);
  if (!element) return;

  element.classList.toggle("active", Boolean(active));
}

function updateConnectionStatus(message) {
  setText("connectionStatus", message);
  setText("serialStatus", message);

  setIndicator(
    "bluetoothIndicator",
    state.serialConnected
  );
}

function updateSystemClock() {
  const now = new Date();

  setText("systemClock", now.toLocaleTimeString());
  setText("systemDate", now.toLocaleDateString());
}

function getSerialAPI() {
  return window.hxRadar?.serial || null;
}

async function sendCommand(command) {
  const serial = getSerialAPI();

  if (!serial || !state.serialConnected) {
    logEvent(`Command not sent: ${command}`);
    return;
  }

  try {
    await serial.write(command + "\n");
    logEvent(`Command sent: ${command}`);
  } catch (error) {
    logEvent(`Command error: ${error.message}`);
  }
}

async function refreshSerialPorts() {
  const serial = getSerialAPI();
  const selector = $("serialPort");

  if (!serial || !selector) return;

  try {
    const ports = await serial.listPorts();

    selector.innerHTML = "";

    for (const port of ports) {
      const option = document.createElement("option");
      option.value = port.path;
      option.textContent = port.path;
      selector.appendChild(option);
    }

    logEvent(`${ports.length} serial port(s) found`);
  } catch (error) {
    logEvent(`Port listing error: ${error.message}`);
  }
}

async function openSerialConnection() {
  const serial = getSerialAPI();
  const port = $("serialPort")?.value;
  const baudRate = Number($("baudRate")?.value || 9600);

  if (!serial || !port) {
    logEvent("Select a serial port first");
    return;
  }

  try {
    await serial.open(port, baudRate);

    state.serialConnected = true;
    updateConnectionStatus("CONNECTED");
    logEvent(`Serial connected: ${port} at ${baudRate}`);
  } catch (error) {
    state.serialConnected = false;
    updateConnectionStatus("CONNECTION FAILED");
    logEvent(`Connection error: ${error.message}`);
  }
}

async function closeSerialConnection() {
  const serial = getSerialAPI();

  if (!serial) return;

  try {
    await serial.close();
  } catch (error) {
    logEvent(`Disconnect error: ${error.message}`);
  }

  state.serialConnected = false;
  state.serialBuffer = "";

  updateConnectionStatus("DISCONNECTED");
  setText("dataReceptionStatus", "WAITING FOR DATA");

  logEvent("Serial disconnected");
}

function updateSensorReadings(values) {
  const distance = Number(values.distance);
  const angle = Number(values.angle);
  const signal = Number(values.signal);

  const validDistance =
    Number.isFinite(distance) &&
    distance >= 0;

  const validAngle =
    Number.isFinite(angle) &&
    angle >= 0 &&
    angle <= 360;

  const validSignal =
    Number.isFinite(signal) &&
    signal >= 0 &&
    signal <= 100;

  const detected =
    values.detection === 1 ||
    values.detection === true;

  if (!validDistance || !validAngle) {
    logEvent("Invalid distance or angle reading");
    return;
  }

  state.lastDataTime = Date.now();

  setText("distanceValue", `${distance.toFixed(1)} cm`);
  setText("angleValue", `${angle.toFixed(0)}°`);

  if (detected && !state.lastDetection) {
    state.detections++;
    setText("detectionCount", state.detections);
  }

  state.lastDetection = detected;

  // Convert actual centimetres to the 3D radar's 0–5 radius.
  if (
    detected &&
    distance <= RADAR_MAX_DISTANCE_CM
  ) {
    const radarDistance =
      (distance / RADAR_MAX_DISTANCE_CM) *
      RADAR_VISUAL_RADIUS;

    scenes?.addRadarObservation(
      angle,
      radarDistance
    );
  }

  // Update graphs only with actual received sensor values.
  analytics?.updateSensorData({
    distance,
    angle,
    signal: validSignal ? signal : null,
    detection: detected
  });

  setText("dataReceptionStatus", "DATA RECEIVED");
}

function processTelemetryLine(message) {
  message = message.trim();

  if (!message) return;

  // Handle Arduino command acknowledgements.
  const acknowledgement = "COMMAND_RECEIVED:";

  if (message.startsWith(acknowledgement)) {
    const command = message.slice(acknowledgement.length);
    logEvent(`Arduino acknowledged: ${command}`);
    return;
  }

  const values = {};

  for (const item of message.split(",")) {
    const separator = item.indexOf(":");

    if (separator === -1) continue;

    const key = item
      .slice(0, separator)
      .trim()
      .toUpperCase();

    const value = item
      .slice(separator + 1)
      .trim();

    if (key === "DISTANCE") {
      values.distance = Number(value);
    }

    if (key === "ANGLE") {
      values.angle = Number(value);
    }

    if (key === "SIGNAL") {
      values.signal = Number(value);
    }

    if (key === "DETECTION") {
      values.detection = Number(value);
    }
  }

  if (
    Number.isFinite(values.distance) &&
    Number.isFinite(values.angle)
  ) {
    updateSensorReadings(values);
  }
}

function processIncomingData(data) {
  state.serialBuffer += String(data);

  const lines = state.serialBuffer.split(/\r?\n/);
  state.serialBuffer = lines.pop() || "";

  for (const line of lines) {
    processTelemetryLine(line);
  }
}

function initializeDisplay() {
  analytics = initializeAnalytics({
    distanceChart: $("distanceChart"),
    angleChart: $("angleChart"),
    signalChart: $("signalChart"),
    historyChart: $("historyChart")
  });
}

function initializeObjectControls() {
  document.querySelectorAll("[data-camera]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.camera;
      const position = button.dataset.position;

      if (!target || !position) return;

      scenes?.setCamera(target, position);

      // Aircraft direction integration.
      if (target === "aircraft") {
        scenes?.setAircraftDirection(position);
      }

      logEvent(`${target.toUpperCase()} control: ${position}`);
    });
  });

  document.querySelectorAll("[data-zoom]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.target;
      const direction = button.dataset.zoom;

      if (!target || !direction) return;

      scenes?.zoom(target, direction);
      logEvent(`${target} zoom: ${direction}`);
    });
  });
}

function initializeHardwareControls() {
  document.querySelectorAll("[data-hardware]").forEach((button) => {
    button.addEventListener("click", () => {
      const hardware = button.dataset.hardware;
      const action = button.dataset.state;

      if (!hardware || !action) return;

      const command =
        `${hardware.toUpperCase()}_${action.toUpperCase()}`;

      sendCommand(command);
    });
  });
}

function initializeRadarControls() {
  const controls = {
    radarAuto: "RADAR_AUTO",
    radarManual: "RADAR_MANUAL",
    radarLeft: "RADAR_LEFT",
    radarRight: "RADAR_RIGHT",
    radarCenter: "RADAR_CENTER",
    radarStop: "RADAR_STOP"
  };

  for (const [id, command] of Object.entries(controls)) {
    const button = $(id);

    if (!button) continue;

    button.addEventListener("click", () => {
      state.scanning = command === "RADAR_AUTO";
      state.manualMode = command === "RADAR_MANUAL";

      sendCommand(command);
    });
  }
}

function initializeThemeControls() {
  $("themeToggle")?.addEventListener("click", () => {
    document.body.classList.toggle("light-theme");

    logEvent(
      document.body.classList.contains("light-theme")
        ? "Light appearance enabled"
        : "Dark appearance enabled"
    );
  });
}

function initializeDisplayMode() {
  $("displayMode")?.addEventListener("change", (event) => {
    const mode = event.target.value;

    scenes?.setDisplayMode(mode);
    logEvent(`Display mode: ${mode}`);
  });
}

function initializeSerialControls() {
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
}

function initializeSerialEvents() {
  const serial = getSerialAPI();

  if (!serial) {
    logEvent("Serial API unavailable. Run the Electron desktop app.");
    return;
  }

  serial.onData((data) => {
    processIncomingData(data);
  });

  serial.onStatus((status) => {
    logEvent(`Serial status: ${JSON.stringify(status)}`);
  });

  serial.onError((error) => {
    logEvent(`Serial error: ${error}`);
  });

  serial.onSent((data) => {
    logEvent(`Serial transmission: ${data}`);
  });
}

function initializeLogControls() {
  $("clearLog")?.addEventListener("click", () => {
    const log = $("eventLog");
    if (log) log.innerHTML = "";

    logEvent("Event log cleared");
  });
}

function initializeApplication() {
  updateSystemClock();
  setInterval(updateSystemClock, 1000);

  scenes = initializeScenes({
    logEvent,
    getElement: $
  });

  initializeDisplay();
  initializeObjectControls();
  initializeHardwareControls();
  initializeRadarControls();
  initializeThemeControls();
  initializeDisplayMode();
  initializeSerialControls();
  initializeSerialEvents();
  initializeLogControls();

  refreshSerialPorts();

  updateConnectionStatus("DISCONNECTED");

  logEvent("HX RADAR SYSTEM 3D initialized");
}

initializeApplication();
