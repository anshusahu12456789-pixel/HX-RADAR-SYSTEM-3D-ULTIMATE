
const COMMANDS = {
  redOn: "RED_ON",
  redOff: "RED_OFF",
  greenOn: "GREEN_ON",
  greenOff: "GREEN_OFF",
  yellowOn: "YELLOW_ON",
  yellowOff: "YELLOW_OFF",
  buzzerOn: "BUZZER_ON",
  buzzerOff: "BUZZER_OFF",
  radarAuto: "RADAR_AUTO",
  radarManual: "RADAR_MANUAL",
  radarLeft: "RADAR_LEFT",
  radarRight: "RADAR_RIGHT",
  radarCenter: "RADAR_CENTER",
  radarStop: "RADAR_STOP"
};

export function createHardwareController(sendCommand) {
  if (typeof sendCommand !== "function") {
    throw new TypeError("sendCommand must be a function");
  }

  function send(name) {
    const command = COMMANDS[name];

    if (!command) {
      throw new Error(`Unknown hardware command: ${name}`);
    }

    return sendCommand(command);
  }

  return {
    redOn: () => send("redOn"),
    redOff: () => send("redOff"),

    greenOn: () => send("greenOn"),
    greenOff: () => send("greenOff"),

    yellowOn: () => send("yellowOn"),
    yellowOff: () => send("yellowOff"),

    buzzerOn: () => send("buzzerOn"),
    buzzerOff: () => send("buzzerOff"),

    radarAuto: () => send("radarAuto"),
    radarManual: () => send("radarManual"),
    radarLeft: () => send("radarLeft"),
    radarRight: () => send("radarRight"),
    radarCenter: () => send("radarCenter"),
    radarStop: () => send("radarStop")
  };
}
