const API_URL = "http://194.163.180.135:3033";
const REFRESH_MS = 5000;

const COLORS = [
  "#3d8bfd",
  "#3dd68c",
  "#f0b429",
  "#f07178",
  "#c792ea",
  "#89ddff",
];

const statusEl = document.getElementById("status");
const temperatureChart = createChart("temperature-chart", "°C");

function createChart(canvasId, unit) {
  return new Chart(document.getElementById(canvasId), {
    type: "line",
    data: { datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "nearest", intersect: false },
      scales: {
        x: {
          type: "time",
          time: { tooltipFormat: "yyyy-MM-dd HH:mm:ss" },
          ticks: { color: "#8b9bb0", maxRotation: 0 },
          grid: { color: "rgba(42, 53, 68, 0.8)" },
        },
        y: {
          ticks: { color: "#8b9bb0", callback: (v) => `${v} ${unit}` },
          grid: { color: "rgba(42, 53, 68, 0.8)" },
        },
      },
      plugins: {
        legend: { labels: { color: "#e7ecf3" } },
      },
    },
  });
}

function updateTemperatureChart(readings) {
  temperatureChart.data.datasets = [
    {
      label: "temperature",
      data: readings.map((reading) => ({
        x: reading.recorded_at,
        y: reading.temperature,
      })),
      borderColor: COLORS[0],
      backgroundColor: COLORS[0],
      tension: 0.2,
      pointRadius: 3,
    },
  ];
  temperatureChart.update();
}

async function loadReadings() {
    try{
        const response = await fetch(`${API_URL}/readings`);
        if(!response.ok){
            throw new Error(`HTTP ${response.status}`);
        }
        const readings = await response.json();
        updateTemperatureChart(readings);
        statusEL.textContent=`${readings.length} readings(s)`;
        statusEL.className = "ok";

    }catch(error){
        statusEl.textContent = "API error: {error.message}";
        statusEL.className = "error";
    }
}

loadReadings();
setInterval(loadReadings, REFRESH_MS);