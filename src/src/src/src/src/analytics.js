
import Chart from "chart.js/auto";

const MAX_POINTS = 30;

export function initializeAnalytics({
  distanceChart,
  angleChart,
  signalChart,
  historyChart
}) {
  const labels = [];

  const distanceData = [];
  const angleData = [];
  const signalData = [];
  const historyData = [];

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: 250
    },
    plugins: {
      legend: {
        display: false
      }
    },
    scales: {
      x: {
        ticks: {
          color: "#8ba99c",
          maxTicksLimit: 6
        },
        grid: {
          color: "rgba(70, 130, 100, 0.12)"
        }
      },
      y: {
        ticks: {
          color: "#8ba99c"
        },
        grid: {
          color: "rgba(70, 130, 100, 0.18)"
        }
      }
    }
  };

  function createLineChart(canvas, label, color, data, yTitle) {
    if (!canvas) {
      return null;
    }

    return new Chart(canvas, {
      type: "line",
      data: {
        labels: [...labels],
        datasets: [{
          label,
          data: [...data],
          borderColor: color,
          backgroundColor: `${color}22`,
          borderWidth: 2,
          pointRadius: 2,
          pointHoverRadius: 5,
          fill: true,
          tension: 0.3
        }]
      },
      options: {
        ...commonOptions,
        scales: {
          ...commonOptions.scales,
          y: {
            ...commonOptions.scales.y,
            title: {
              display: true,
              text: yTitle,
              color: "#8ba99c"
            }
          }
        }
      }
    });
  }

  const distance = createLineChart(
    distanceChart,
    "Distance",
    "#00ff99",
    distanceData,
    "Distance"
  );

  const angle = createLineChart(
    angleChart,
    "Angle",
    "#00cfff",
    angleData,
    "Degrees"
  );

  const signal = createLineChart(
    signalChart,
    "Signal",
    "#ffb347",
    signalData,
    "Signal strength"
  );

  const history = createLineChart(
    historyChart,
    "Detection history",
    "#ff5c5c",
    historyData,
    "Detection"
  );

  function refreshChart(chart, values) {
    if (!chart) {
      return;
    }

    chart.data.labels = [...labels];
    chart.data.datasets[0].data = [...values];
    chart.update("none");
  }

  function updateSensorData(reading) {
    if (!reading || typeof reading !== "object") {
      return;
    }

    const {
      distance: distanceValue,
      angle: angleValue,
      signal: signalValue,
      detection
    } = reading;

    const validDistance = Number.isFinite(distanceValue);
    const validAngle = Number.isFinite(angleValue);
    const validSignal = Number.isFinite(signalValue);

    if (!validDistance && !validAngle && !validSignal) {
      return;
    }

    const timestamp = new Date().toLocaleTimeString();

    labels.push(timestamp);
    distanceData.push(validDistance ? distanceValue : null);
    angleData.push(validAngle ? angleValue : null);
    signalData.push(validSignal ? signalValue : null);

    historyData.push(
      detection === true || detection === 1 ? 1 : 0
    );

    while (labels.length > MAX_POINTS) {
      labels.shift();
      distanceData.shift();
      angleData.shift();
      signalData.shift();
      historyData.shift();
    }

    refreshChart(distance, distanceData);
    refreshChart(angle, angleData);
    refreshChart(signal, signalData);
    refreshChart(history, historyData);
  }

  function destroy() {
    distance?.destroy();
    angle?.destroy();
    signal?.destroy();
    history?.destroy();
  }

  return {
    updateSensorData,
    destroy
  };
}
