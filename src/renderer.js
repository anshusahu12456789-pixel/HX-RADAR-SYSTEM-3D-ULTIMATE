
import { initializeScenes } from "./scenes.js";
import Chart from "chart.js/auto";

const $ = (id) => document.getElementById(id);

const state = {
  serialConnected: false,
  scanning: false,
  manualMode: false,
  detections: 0,
  lastDetection: false,
  serialBuffer: "",
  scenes: null,
  charts: {},
  lastTelemetry: null
};

const RADAR_MAX_DISTANCE_CM = 20;
const RADAR_VISUAL_RADIUS = 5;

function logEvent(message, type = "normal") {
  const log = $("eventLog");
  if (!log) return;

  const entry = document.createElement("div");
  entry.className = `log-entry ${type}`;
  entry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;

  log.appendChild(entry);
  log.scrollTop = log.scrollHeight;
}

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = String(value);
}

function setIndicator(id, color) {
  const element = $(id);
  if (element) element.style.backgroundColor = color;
}

function getSerialAPI() {
  return window.hxRadar?.serial;
}

function updateConnectionStatus(connected, message = "") {
  state.serialConnected = connected;

  setText(
    "connectionStatus",
    message || (connected ? "HC-05 CONNECTED" : "DISCONNECTED")
  );

  setText("serialStatus", connected ? "CONNECTED" : "DISCONNECTED");
  setText(
    "dataReceptionStatus",
    connected ? "WAITING FOR DATA" : "NO CONNECTION"
  );
  setText(
    "systemStatus",
    connected ? "SYSTEM ONLINE" : "SYSTEM OFFLINE"
  );

  setIndicator("systemIndicator", connected ? "#00ff88" : "#ff3333");
  setIndicator("bluetoothIndicator", connected ? "#00ff88" : "#ff3333");
}

async function sendCommand(command) {
  const serial = getSerialAPI();

  if (!serial || !state.serialConnected) {
    logEvent("Cannot send command: serial is disconnected", "error");
    return false;
  }

  try {
    // main.js adds the newline before transmission.
    const result = await serial.write(command);

    if (result && result.success === false) {
      logEvent(result.message || `Command failed: ${command}`, "error");
      return false;
    }

    logEvent(`Command sent: ${command}`, "sent");
    return true;
  } catch (error) {
    logEvent(`Send error: ${error.message}`, "error");
    return false;
  }
}

async function refreshSerialPorts() {
  const serial = getSerialAPI();
  const select = $("serialPort");

  if (!serial || !select) return;

  try {
    const ports = await serial.listPorts();
    select.innerHTML = "";

    if (!Array.isArray(ports) || ports.length === 0) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No COM ports found";
      select.appendChild(option);
      return;
    }

    ports.forEach((port) => {
      const option = document.createElement("option");
      option.value = port.path;
      option.textContent =
        `${port.path} ${port.manufacturer || ""}`.trim();
      select.appendChild(option);
    });

    logEvent("Serial ports refreshed");
  } catch (error) {
    logEvent(`Port listing error: ${error.message}`, "error");
  }
}

async function openSerialConnection() {
  const serial = getSerialAPI();
  const port = $("serialPort")?.value;
  const baudRate = Number($("baudRate")?.value || 9600);

  if (!serial || !port) {
    logEvent("Select a valid serial port first", "error");
    return;
  }

  try {
    setText("serialStatus", "CONNECTING...");

    const result = await serial.open({
      path: port,
      baudRate
    });

    if (result && result.success === false) {
      updateConnectionStatus(false, "CONNECTION FAILED");
      logEvent(result.message || "Serial connection failed", "error");
      return;
    }

    updateConnectionStatus(true);
    logEvent(`Serial connected: ${port} at ${baudRate} baud`, "success");
  } catch (error) {
    updateConnectionStatus(false, "CONNECTION FAILED");
    logEvent(`Connection error: ${error.message}`, "error");
  }
}

async function closeSerialConnection() {
  const serial = getSerialAPI();
  if (!serial) return;

  try {
    const result = await serial.close();

    if (result && result.success === false) {
      logEvent(result.message || "Disconnect failed", "error");
      return;
    }

    updateConnectionStatus(false);
    logEvent("Serial connection closed");
  } catch (error) {
    logEvent(`Disconnect error: ${error.message}`, "error");
  }
}

function createChart(id, label, color, yTitle) {
  const canvas = $(id);
  if (!canvas) return null;

  return new Chart(canvas, {
    type: "line",
    data: {
      labels: [],
      datasets: [{
        label,
        data: [],
        borderColor: color,
        backgroundColor: `${color}22`,
        borderWidth: 2,
        pointRadius: 2,
        tension: 0.25,
        fill: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        x: {
          ticks: { color: "#9aa9a3" },
          grid: { color: "#244238" }
        },
        y: {
          beginAtZero: true,
          ticks: { color: "#9aa9a3" },
          grid: { color: "#244238" },
          title: {
            display: true,
            text: yTitle,
            color: "#9aa9a3"
          }
        }
      },
      plugins: {
        legend: {
          labels: { color: "#d9eee5" }
        }
      }
    }
  });
}

function initializeAnalytics() {
  state.charts.distance = createChart(
    "distanceChart", "Distance", "#00ff99", "Distance (cm)"
  );

  state.charts.angle = createChart(
    "angleChart", "Angle", "#38bdf8", "Angle (degrees)"
  );

  state.charts.signal = createChart(
    "signalChart", "Signal Strength", "#facc15", "Signal (%)"
  );

  state.charts.history = createChart(
    "historyChart", "Detection History", "#fb7185", "Detection"
  );
}

function updateChart(chart, value) {
  if (!chart || !Number.isFinite(value)) return;

  chart.data.labels.push(new Date().toLocaleTimeString());
  chart.data.datasets[0].data.push(value);

  while (chart.data.labels.length > 30) {
    chart.data.labels.shift();
    chart.data.datasets[0].data.shift();
  }

  chart.update("none");
}

function updateSensorReadings(values) {
  const distance = values.DISTANCE;
  const angle = values.ANGLE;
  const signal = values.SIGNAL;
  const detection = values.DETECTION;

  if (Number.isFinite(distance)) {
    setText("distanceValue", `${distance.toFixed(1)} cm`);
    updateChart(state.charts.distance, distance);
  }

  if (Number.isFinite(angle)) {
    setText("angleValue", `${angle.toFixed(1)}°`);
    updateChart(state.charts.angle, angle);
  }

  if (Number.isFinite(signal)) {
    updateChart(state.charts.signal, signal);
  }

  if (Number.isFinite(detection)) {
    updateChart(state.charts.history, detection);
  }

  if (detection === 1 && !state.lastDetection) {
    state.detections++;
    setText("detectionCount", state.detections);
    logEvent("New detection received", "success");
  }

  state.lastDetection = detection === 1;

  if (
    Number.isFinite(distance) &&
    Number.isFinite(angle) &&
    state.scenes?.addRadarObservation
  ) {
    const visualDistance =
      Math.min(distance, RADAR_MAX_DISTANCE_CM) /
      RADAR_MAX_DISTANCE_CM *
      RADAR_VISUAL_RADIUS;

    state.scenes.addRadarObservation(angle, visualDistance);
  }

  state.lastTelemetry = values;
  setText("dataReceptionStatus", "LIVE DATA RECEIVED");
}

function processTelemetryLine(line) {
  const message = line.trim();
  if (!message) return;

  logEvent(`Received: ${message}`, "received");

  const acknowledgement = "COMMAND_RECEIVED:";

  if (message.startsWith(acknowledgement)) {
    const command = message.slice(acknowledgement.length);
    logEvent(`Arduino acknowledged: ${command}`, "success");
    return;
  }

  const values = {};

  message.split(",").forEach((part) => {
    const separator = part.indexOf(":");
    if (separator === -1) return;

    const key = part.slice(0, separator).trim().toUpperCase();
    const value = Number(part.slice(separator + 1).trim());

    if (Number.isFinite(value)) {
      values[key] = value;
    }
  });

  if (
    Number.isFinite(values.DISTANCE) &&
    Number.isFinite(values.ANGLE)
  ) {
    updateSensorReadings(values);
  }
}

function processIncomingData(data) {
  state.serialBuffer += String(data ?? "");

  const lines = state.serialBuffer.split(/\r?\n/);
  state.serialBuffer = lines.pop() || "";

  lines.forEach(processTelemetryLine);

  if (state.serialBuffer.length > 4096) {
    state.serialBuffer = "";
    logEvent("Serial buffer cleared: oversized incomplete message", "error");
  }
}

function initializeSerialEvents() {
  const serial = getSerialAPI();

  if (!serial) {
    logEvent("HX RADAR serial API not available", "error");
    return;
  }

  serial.onData(processIncomingData);

  serial.onStatus((status) => {
    logEvent(`Serial status: ${JSON.stringify(status)}`);

    if (status?.connected === true) {
      updateConnectionStatus(true, status.message || "HC-05 CONNECTED");
    } else if (status?.connected === false) {
      updateConnectionStatus(false, status.message || "DISCONNECTED");
    }
  });

  serial.onError((error) => {
    logEvent(`Serial error: ${error?.message || error}`, "error");
  });

  serial.onSent((data) => {
    logEvent(`Serial transmitted: ${data}`, "sent");
  });
}

function initializeSceneSystem() {
  state.scenes = initializeScenes({
    logEvent,
    getElement: $
  });

  if (!state.scenes) {
    logEvent("3D scene initialization failed", "error");
  }
}

function initializeConnectionControls() {
  $("refreshPorts")?.addEventListener("click", refreshSerialPorts);
  $("connectSerial")?.addEventListener("click", openSerialConnection);
  $("disconnectSerial")?.addEventListener("click", closeSerialConnection);

  $("connectBluetooth")?.addEventListener("click", openSerialConnection);
  $("disconnectBluetooth")?.addEventListener("click", closeSerialConnection);
}

function initializeSceneControls() {
  document.querySelectorAll("[data-camera]").forEach((button) => {
    // Zoom buttons also have data-camera; don't treat them as camera-position buttons.
    if (button.dataset.zoom) return;

    button.addEventListener("click", () => {
      const target = button.dataset.camera;
      const position = button.dataset.position;

      state.scenes?.setCamera?.(target, position);

      if (target === "aircraft") {
        state.scenes?.setAircraftDirection?.(position);
      }

      logEvent(`${target} camera: ${position}`);
    });
  });

  document.querySelectorAll("[data-zoom]").forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.camera;
      const direction = button.dataset.zoom;

      state.scenes?.zoom?.(target, direction);
      logEvent(`${target} zoom: ${direction}`);
    });
  });

  $("displayMode")?.addEventListener("change", (event) => {
    const mode = event.target.value;
    state.scenes?.setDisplayMode?.(mode);
    logEvent(`Display mode changed: ${mode}`);
  });
}

function initializeHardwareControls() {
  document.querySelectorAll("[data-hardware]").forEach((button) => {
    button.addEventListener("click", async () => {
      const device = button.dataset.hardware;
      const desiredState = button.dataset.state;

      if (
        !device ||
        !["on", "off"].includes(desiredState)
      ) {
        logEvent("Invalid hardware control configuration", "error");
        return;
      }

      // Send the exact state of the button clicked.
      const command =
        `${device.toUpperCase()}_${desiredState.toUpperCase()}`;

      const sent = await sendCommand(command);

      if (sent) {
        document
          .querySelectorAll(`[data-hardware="${device}"]`)
          .forEach((control) => {
            control.classList.toggle(
              "active",
              control.dataset.state === desiredState
            );
          });

        logEvent(`${device} ${desiredState}`);
      }
    });
  });
}

function initializeRadarControls() {
  const commands = {
    radarAuto: "RADAR_AUTO",
    radarManual: "RADAR_MANUAL",
    radarLeft: "RADAR_LEFT",
    radarRight: "RADAR_RIGHT",
    radarCenter: "RADAR_CENTER",
    radarStop: "RADAR_STOP"
  };

  Object.entries(commands).forEach(([id, command]) => {
    $(id)?.addEventListener("click", async () => {
      const sent = await sendCommand(command);
      if (!sent) return;

      state.scanning = command !== "RADAR_STOP";

      state.manualMode =
        command === "RADAR_MANUAL" ||
        command === "RADAR_LEFT" ||
        command === "RADAR_RIGHT" ||
        command === "RADAR_CENTER";

      logEvent(`Radar command: ${command}`);
    });
  });
}

function initializeThemeControls() {
  $("themeToggle")?.addEventListener("click", () => {
    document.body.classList.toggle("light-theme");

    const light = document.body.classList.contains("light-theme");

    setText("themeToggle", light ? "DARK MODE" : "LIGHT MODE");
    logEvent(`Theme changed: ${light ? "Light" : "Dark"}`);
  });
}

function initializeLogControls() {
  $("clearLog")?.addEventListener("click", () => {
    const log = $("eventLog");
    if (log) log.innerHTML = "";
  });
}

function initializeClock() {
  const update = () => {
    const now = new Date();

    setText("systemClock", now.toLocaleTimeString());
    setText("systemDate", now.toLocaleDateString());
  };

  update();
  setInterval(update, 1000);
}

function initializeApplication() {
  initializeSceneSystem();
  initializeAnalytics();

  initializeSerialEvents();
  initializeConnectionControls();
  initializeSceneControls();
  initializeHardwareControls();
  initializeRadarControls();
  initializeThemeControls();
  initializeLogControls();
  initializeClock();

  updateConnectionStatus(false);
  refreshSerialPorts();

  logEvent("HX RADAR SYSTEM 3D ULTIMATE initialized", "success");
}

window.addEventListener("DOMContentLoaded", initializeApplication);
      
