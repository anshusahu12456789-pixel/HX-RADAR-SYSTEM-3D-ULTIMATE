
const { contextBridge, ipcRenderer } = require("electron");

const allowedEvents = [
  "serial:data",
  "serial:status",
  "serial:error",
  "serial:sent"
];

function subscribe(channel, callback) {
  if (!allowedEvents.includes(channel)) {
    throw new Error("Unsupported event channel");
  }

  if (typeof callback !== "function") {
    throw new TypeError("Callback must be a function");
  }

  const listener = (_event, data) => {
    callback(data);
  };

  ipcRenderer.on(channel, listener);

  return () => {
    ipcRenderer.removeListener(channel, listener);
  };
}

contextBridge.exposeInMainWorld("hxRadar", {
  serial: {
    listPorts() {
      return ipcRenderer.invoke("serial:list");
    },

    open(options) {
      return ipcRenderer.invoke("serial:open", {
        path: String(options?.path || ""),
        baudRate: Number(options?.baudRate || 9600)
      });
    },

    close() {
      return ipcRenderer.invoke("serial:close");
    },

    write(command) {
      return ipcRenderer.invoke("serial:write", String(command ?? ""));
    },

    onData(callback) {
      return subscribe("serial:data", callback);
    },

    onStatus(callback) {
      return subscribe("serial:status", callback);
    },

    onError(callback) {
      return subscribe("serial:error", callback);
    },

    onSent(callback) {
      return subscribe("serial:sent", callback);
    }
  }
});
