
const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("node:path");
const { SerialPort } = require("serialport");

let mainWindow = null;
let activePort = null;

function sendToRenderer(channel, data) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, data);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    minWidth: 900,
    minHeight: 650,
    backgroundColor: "#050b12",
    title: "HX RADAR SYSTEM 3D ULTIMATE",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, "index.html"));

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function reportSerialStatus(status, message = "") {
  sendToRenderer("serial:status", {
    status,
    message,
    connected: Boolean(activePort && activePort.isOpen)
  });
}

async function listSerialPorts() {
  try {
    const ports = await SerialPort.list();

    return ports.map((port) => ({
      path: port.path,
      manufacturer: port.manufacturer || "Unknown",
      serialNumber: port.serialNumber || "",
      vendorId: port.vendorId || "",
      productId: port.productId || ""
    }));
  } catch (error) {
    sendToRenderer("serial:error", error.message);
    throw error;
  }
}

function closeActivePort() {
  return new Promise((resolve, reject) => {
    if (!activePort || !activePort.isOpen) {
      activePort = null;
      resolve({ success: true, message: "Port already closed" });
      return;
    }

    const portToClose = activePort;

    portToClose.close((error) => {
      if (activePort === portToClose) {
        activePort = null;
      }

      if (error) {
        reject(error);
        return;
      }

      reportSerialStatus("disconnected", "Serial port closed");
      resolve({ success: true, message: "Serial port closed" });
    });
  });
}

ipcMain.handle("serial:list", async () => {
  return await listSerialPorts();
});

ipcMain.handle("serial:open", async (_event, options) => {
  try {
    if (activePort && activePort.isOpen) {
      await closeActivePort();
    }

    const portPath = String(options?.path || "");
    const baudRate = Number(options?.baudRate || 9600);

    const allowedBaudRates = [
      9600,
      19200,
      38400,
      57600,
      115200
    ];

    if (!portPath) {
      throw new Error("Please select a serial port");
    }

    if (!allowedBaudRates.includes(baudRate)) {
      throw new Error("Unsupported baud rate");
    }

    const port = new SerialPort({
      path: portPath,
      baudRate,
      autoOpen: false
    });

    activePort = port;

    port.on("data", (buffer) => {
      sendToRenderer("serial:data", buffer.toString("utf8"));
    });

    port.on("error", (error) => {
      sendToRenderer("serial:error", error.message);
    });

    port.on("close", () => {
      if (activePort === port) {
        activePort = null;
      }

      reportSerialStatus("disconnected", "Serial connection closed");
    });

    await new Promise((resolve, reject) => {
      port.open((error) => {
        if (error) {
          if (activePort === port) {
            activePort = null;
          }

          reject(error);
          return;
        }

        resolve();
      });
    });

    reportSerialStatus("connected", `Connected to ${portPath}`);

    return {
      success: true,
      message: `Connected to ${portPath}`
    };
  } catch (error) {
    activePort = null;
    sendToRenderer("serial:error", error.message);

    return {
      success: false,
      message: error.message
    };
  }
});

ipcMain.handle("serial:close", async () => {
  try {
    return await closeActivePort();
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
});

ipcMain.handle("serial:write", async (_event, command) => {
  try {
    if (!activePort || !activePort.isOpen) {
      throw new Error("Serial port is not connected");
    }

    const safeCommand = String(command ?? "").trim();

    if (!safeCommand || safeCommand.length > 200) {
      throw new Error("Invalid command");
    }

    await new Promise((resolve, reject) => {
      activePort.write(`${safeCommand}\n`, (error) => {
        if (error) {
          reject(error);
          return;
        }

        activePort.drain((drainError) => {
          if (drainError) {
            reject(drainError);
            return;
          }

          resolve();
        });
      });
    });

    sendToRenderer("serial:sent", safeCommand);

    return {
      success: true,
      message: "Command sent"
    };
  } catch (error) {
    sendToRenderer("serial:error", error.message);

    return {
      success: false,
      message: error.message
    };
  }
});

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("before-quit", () => {
  if (activePort && activePort.isOpen) {
    activePort.close();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
      
