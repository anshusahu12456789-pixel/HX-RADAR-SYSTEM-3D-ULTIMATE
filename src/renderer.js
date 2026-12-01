
import { initializeScenes } from "./scenes.js";
import { initializeAnalytics } from "./analytics.js";

const $ = (id) => document.getElementById(id);

const state = {
  serialConnected: false,
  scanning: false,
  manualMode: false,
  detections: 0,
  lastDataTime: 0
};

function logEvent(message, type = "normal") {
  const log = $("eventLog");
  if (!log) return;

  const entry = document.createElement("div");
  entry.className = "log-entry";
  entry.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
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

  element.style.background = connected ? "#35ff9a" : "#ffad42";
  element.style.color = connected ? "#35ff9a" : "#ffad42";
}

function updateConnectionStatus(connected, message = "") {
  state.serialConnected = connected;

  setText(
    "bluetoothStatus",
    connected ? "HC-05 CONNECTED" : "HC-05 DISCONNECTED"
  );

  setText(
    "connectionInfo",
    connected ? "CONNECTED" : "DISCONNECTED"
  );

  setText(
    "hardwareStatus",
    connected ? "HARDWARE CONNECTED" : "HARDWARE NOT CONNECTED"
  );

  setText(
    "serialStatus",
    message || (connected ? "PORT OPEN" : "PORT CLOSED")
  );

  setIndicator("bluetoothIndicator", connected);

  if (connected) {
    setText("dataReception", "WAITING FOR DATA");
  } else {
    setText("dataReception", "NO DATA");
  }
}

function updateSystemClock() {
  setText("systemClock", new Date().toLocaleTimeString());
}

async function sendCommand(command) {
  if (!state.serialConnected) {
    logEvent(`Command not sent: ${command}. Hardware disconnected.`, "warning");
    return false;
  }

  try {
    const result = await window.hxRadar.serial.write(command);

    if (!result.success) {
      logEvent(`Command failed: ${result.message}`, "error");
      return false;
    }

    logEvent(`COMMAND SENT: ${command}`);
    return true;
  } catch (error) {
    logEvent(`Communication error: ${error.message}`, "error");
    return false;
  }
}

async function refreshSerialPorts() {
  const select = $("serialPort");
  if (!select) return;

  try {
    const ports = await window.hxRadar.serial.listPorts();
    select.replaceChildren();

    const firstOption = document.createElement("option");
    firstOption.value = "";
    firstOption.textContent = "SELECT PORT";
    select.appendChild(firstOption);

    for (const port of ports) {
      const option = document.createElement("option");
      option.value = port.path;
      option.textContent = `${port.path} — ${port.manufacturer}`;
      select.appendChild(option);
    }

    logEvent(`Serial ports found: ${ports.length}`);
  } catch (error) {
    logEvent(`Port search failed: ${error.message}`, "error");
  }
}

async function openSerialConnection() {
  const path = $("serialPort")?.value;
  const baudRate = Number($("baudRate")?.value || 9600);

  if (!path) {
    logEvent("Select a serial port first.", "warning");
    return;
  }

  try {
    setText("serialStatus", "CONNECTING...");

    const result = await window.hxRadar.serial.open({
      path,
      baudRate
    });

    if (result.success) {
      updateConnectionStatus(true, result.message);
      logEvent(result.message);
    } else {
      updateConnectionStatus(false, result.message);
      logEvent(`Connection failed: ${result.message}`, "error");
    }
  } catch (error) {
    updateConnectionStatus(false, error.message);
    logEvent(`Connection error: ${error.message}`, "error");
  }
}

async function closeSerialConnection() {
  try {
    const result = await window.hxRadar.serial.close();

    updateConnectionStatus(false, result.message);
    logEvent(result.message);
  } catch (error) {
    logEvent(`Disconnect error: ${error.message}`, "error");
  }
}

function processIncomingData(rawData) {
  state.lastDataTime = Date.now();
  setText("dataReception", "DATA RECEIVED");

  const message = String(rawData).trim();

  if (!message) return;

  logEvent(`RECEIVED: ${message}`);

  // Expected sensor format:
  // DISTANCE:25,ANGLE:90,SIGNAL:80
  const values = {};

  for (const part of message.split(",")) {
    const [key, value] = part.split(":");

    if (key && value !== undefined) {
      values[key.trim().toUpperCase()] = Number(value.trim());
    }
  }

  const distance = values.DISTANCE;
  const angle = values.ANGLE;
  const signal = values.SIGNAL;

  const validDistance =
    Number.isFinite(distance) && distance >= 0;

  const validAngle =
    Number.isFinite(angle) && angle >= 0 && angle <= 360;

  const validSignal =
    Number.isFinite(signal) && signal >= 0 && signal <= 100;

  if (validDistance) {
    setText("distanceValue", distance.toFixed(1));
  }

  if (validAngle) {
    setText("angleValue", angle.toFixed(0));
  }

  if (values.DETECTION === 1) {
    state.detections++;
    setText("detectionCount", state.detections);
  }

  if (validDistance || validAngle || validSignal) {
    analytics?.updateSensorData({
      distance: validDistance ? distance : null,
      angle: validAngle ? angle : null,
      signal: validSignal ? signal : null
    });
  }
}

let scenes = null;
let analytics = null;

function initializeDisplay() {
  try {
    scenes = initializeScenes({
      logEvent,
      getElement: $
    });

    logEvent("3D scene system initialized.");
  } catch (error) {
    logEvent(`3D initialization error: ${error.message}`, "error");
  }

  try {
    analytics = initializeAnalytics({
      distanceCanvas: $("distanceChart"),
      angleCanvas: $("angleChart"),
      signalCanvas: $("signalChart"),
      historyCanvas: $("historyChart")
    });

    logEvent("Analytics system initialized.");
  } catch (error) {
    logEvent(`Analytics initialization error: ${error.message}`, "error");
  }
}

function initializeObjectControls() {
  document.querySelectorAll("[data-camera]").forEach((button) => {
    button.addEventListener("click", () => {
      scenes?.setCamera(
        button.dataset.target,
        button.dataset.camera
      );

      logEvent(
        `${button.dataset.target} camera: ${button.dataset.camera}`
      );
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
      const value = button.dataset.value;

      const command = `${device.toUpperCase()}_${value.toUpperCase()}`;

      const sent = await sendCommand(command);

      if (sent) {
        const stateId = `${device}LedState`;
        const targetId = device === "buzzer"
          ? "buzzerState"
          : stateId;

        setText(targetId, value.toUpperCase());
      }
    });
  });
}

function initializeRadarControls() {
  $("radarAuto")?.addEventListener("click", async () => {
    state.scanning = true;
    state.manualMode = false;

    setText("radarModeLabel", "AUTO MODE");
    setText("scanStatus", "AUTO SCANNING");

    await sendCommand("RADAR_AUTO");
  });

  $("radarManual")?.addEventListener("click", async () => {
    state.manualMode = true;
    state.scanning = false;

    setText("radarModeLabel", "MANUAL MODE");
    setText("scanStatus", "MANUAL CONTROL");

    await sendCommand("RADAR_MANUAL");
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
    state.scanning = false;

    setText("scanStatus", "STOPPED");

    await sendCommand("RADAR_STOP");
  });
}

function initializeThemeControls() {
  $("themeMode")?.addEventListener("change", (event) => {
    document.body.classList.toggle(
      "light-theme",
      event.target.value === "light"
    );

    logEvent(`Appearance changed to ${event.target.value}`);
  });

  $("displayMode")?.addEventListener("change", (event) => {
    scenes?.setDisplayMode(event.target.value);
    logEvent(`Display mode: ${event.target.value}`);
  });
}

function initializeSerialControls() {
  $("refreshPorts")?.addEventListener("click", refreshSerialPorts);

  $("openSerial")?.addEventListener("click", openSerialConnection);

  $("closeSerial")?.addEventListener("click", closeSerialConnection);

  $("connectBluetooth")?.addEventListener(
    "click",
    openSerialConnection
  );

  $("disconnectBluetooth")?.addEventListener(
    "click",
    closeSerialConnection
  );

  window.hxRadar.serial.onData(processIncomingData);

  window.hxRadar.serial.onStatus((status) => {
    updateConnectionStatus(
      status.connected,
      status.message || status.status
    );

    logEvent(`SERIAL STATUS: ${status.status}`);
  });

  window.hxRadar.serial.onError((message) => {
    logEvent(`SERIAL ERROR: ${message}`, "error");
  });

  window.hxRadar.serial.onSent((command) => {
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
      
