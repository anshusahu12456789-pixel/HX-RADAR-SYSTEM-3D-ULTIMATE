
const DISPLAY_MODES = {
  airforce: {
    name: "Air Force",
    background: "#06140f",
    primary: "#39ff88",
    secondary: "#a5ffc8",
    accent: "#00b86b"
  },

  navy: {
    name: "Navy",
    background: "#061525",
    primary: "#35baff",
    secondary: "#a4dcff",
    accent: "#087fc0"
  },

  thermal: {
    name: "Thermal",
    background: "#211008",
    primary: "#ff8a32",
    secondary: "#ffd166",
    accent: "#e44720"
  },

  robotic: {
    name: "Robotic",
    background: "#07131c",
    primary: "#35f5ff",
    secondary: "#a7fbff",
    accent: "#008eaa"
  }
};

export function createDisplayModeController(onChange = () => {}) {
  let currentMode = "airforce";

  function setMode(mode) {
    const selected = DISPLAY_MODES[mode];

    if (!selected) {
      return false;
    }

    currentMode = mode;

    onChange({
      id: mode,
      ...selected
    });

    return true;
  }

  function getMode() {
    return {
      id: currentMode,
      ...DISPLAY_MODES[currentMode]
    };
  }

  function getAvailableModes() {
    return Object.keys(DISPLAY_MODES);
  }

  return {
    setMode,
    getMode,
    getAvailableModes
  };
}
