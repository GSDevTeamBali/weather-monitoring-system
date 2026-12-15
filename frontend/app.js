const API_URL = location.protocol === "https:" ? "/api" : "http://194.163.180.135:3033";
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
const pressureChart = createChart("pressure-chart", "hPa");
const humidityChart = createChart("humidity-chart", "%");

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

const timeFilterEl = document.getElementById("time-filter");
const deviceFilterEl = document.getElementById("device-filter");

let allReadings = [];
let allDevices = [];

// The API returns UTC timestamps without a timezone suffix.
function parseTime(value) {
  return new Date(/Z|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}Z`);
}

function deviceColor(deviceId) {
  return COLORS[allDevices.indexOf(deviceId) % COLORS.length];
}

function groupByDevice(readings, field) {
  const byDevice = new Map();
  for (const reading of readings) {
    if (!byDevice.has(reading.device_id)) {
      byDevice.set(reading.device_id, []);
    }
    byDevice.get(reading.device_id).push({
      x: reading.time,
      y: reading[field],
    });
  }
  return byDevice;
}

function updateChart(chart, readings, field) {
  const byDevice = groupByDevice(readings, field);
  const devices = [...byDevice.keys()].sort();
  chart.data.datasets = devices.map((deviceId) => ({
    label: deviceId,
    data: byDevice.get(deviceId),
    borderColor: deviceColor(deviceId),
    backgroundColor: deviceColor(deviceId),
    tension: 0.2,
    pointRadius: 3,
  }));
  chart.update();
}

function updateDeviceFilter() {
  const selected = deviceFilterEl.value;
  deviceFilterEl.replaceChildren(
    new Option("All devices", "all"),
    ...allDevices.map((deviceId) => new Option(deviceId, deviceId)),
  );
  deviceFilterEl.value = allDevices.includes(selected) ? selected : "all";
}

function filterReadings() {
  const range = timeFilterEl.value;
  const device = deviceFilterEl.value;
  const since = range === "all" ? null : Date.now() - Number(range);
  return allReadings.filter(
    (reading) =>
      (since === null || reading.time >= since) &&
      (device === "all" || reading.device_id === device),
  );
}

function render() {
  const readings = filterReadings();
  updateChart(temperatureChart, readings, "temperature");
  updateChart(pressureChart, readings, "pressure");
  updateChart(humidityChart, readings, "humidity");
  statusEl.textContent = `${readings.length} of ${allReadings.length} reading(s)`;
  statusEl.className = "ok";
}

async function loadReadings() {
    try{
        const response = await fetch(`${API_URL}/readings`);
        if(!response.ok){
            throw new Error(`HTTP ${response.status}`);
        }
        const readings = await response.json();
        allReadings = readings.map((reading) => ({ ...reading, time: parseTime(reading.recorded_at) }));
        const devices = [...new Set(allReadings.map((reading) => reading.device_id))].sort();
        if (devices.join("\n") !== allDevices.join("\n")) {
            allDevices = devices;
            updateDeviceFilter();
        }
        render();

    }catch(error){
        statusEl.textContent = `API error: ${error.message}`;
        statusEl.className = "error";
    }
}

timeFilterEl.addEventListener("change", render);
deviceFilterEl.addEventListener("change", render);

loadReadings();
setInterval(loadReadings, REFRESH_MS);