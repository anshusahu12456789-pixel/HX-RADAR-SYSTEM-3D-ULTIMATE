
const THEMES = {
  dark: {
    background: "#07110e",
    panel: "#0c1b16",
    text: "#e2fff0",
    muted: "#8ba99a",
    border: "#234b38",
    accent: "#39ff88"
  },

  light: {
    background: "#edf4f0",
    panel: "#ffffff",
    text: "#14251c",
    muted: "#617568",
    border: "#c7d9ce",
    accent: "#087d45"
  }
};

export function createThemeController(
  root = document.documentElement,
  onChange = () => {}
) {
  let currentTheme = "dark";

  function setTheme(theme) {
    if (!THEMES[theme]) return false;

    currentTheme = theme;

    const colors = THEMES[theme];

    for (const [name, value] of Object.entries(colors)) {
      root.style.setProperty(`--hx-${name}`, value);
    }

    root.dataset.theme = theme;

    onChange({
      name: theme,
      colors: { ...colors }
    });

    return true;
  }

  function toggle() {
    return setTheme(
      currentTheme === "dark" ? "light" : "dark"
    );
  }

  function getTheme() {
    return currentTheme;
  }

  function getAvailableThemes() {
    return Object.keys(THEMES);
  }

  setTheme("dark");

  return {
    setTheme,
    toggle,
    getTheme,
    getAvailableThemes
  };
      }
    
