/* --- LÓGICA COMPLETA DEL SISTEMA--- */

const WEEKS_PER_YEAR = 52;
const STORAGE_KEY_PREFIX = "traducciones_coppermind_";
const YEAR_STORAGE_KEY = "traducciones_coppermind_year";
let currentYear = new Date().getFullYear();
let data = [];
let chart = null;

/* Fechas */
function getFirstISOWeekStart(year) {
	const d = new Date(year, 0, 4);
	const day = d.getDay() || 7;
	if (day !== 1) d.setDate(d.getDate() - (day - 1));
	return d;
}
function getWeekStartDate(year, weekIndex) {
	const first = getFirstISOWeekStart(year);
	const d = new Date(first);
	d.setDate(d.getDate() + weekIndex * 7);
	return d;
}
function formatDate(d) {
	return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}
function formatDateForCalendar(d) {
	return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
}

/* Datos */
function getStorageKeyForYear(year) {
	return STORAGE_KEY_PREFIX + year;
}
function loadYear(year) {
	const stored = localStorage.getItem(getStorageKeyForYear(year));
	data = stored ? JSON.parse(stored) : Array(WEEKS_PER_YEAR).fill(0);
}
function saveYear(year) {
	localStorage.setItem(getStorageKeyForYear(year), JSON.stringify(data));
	localStorage.setItem(YEAR_STORAGE_KEY, String(year));
}

/* Estadísticas */
function calculateStats() {
	const total = data.reduce((a, b) => a + b, 0);
	const weeksMet = data.filter((v) => v >= 1).length;

	const today = new Date();
	let currentStreak = 0;
	if (today.getFullYear() === currentYear) {
		const idx = getCurrentWeekIndex(today, currentYear);
		if (idx !== null) {
			for (let i = idx; i >= 0; i--) {
				if (data[i] >= 1) currentStreak++;
				else break;
			}
		}
	}

	let bestStreak = 0,
		temp = 0;
	for (let v of data) {
		if (v >= 1) {
			temp++;
			bestStreak = Math.max(bestStreak, temp);
		} else temp = 0;
	}

	return { total, weeksMet, currentStreak, bestStreak };
}
function getCurrentWeekIndex(date, year) {
	const first = getFirstISOWeekStart(year);
	if (date < first) return null;
	const diffDays = Math.floor((date - first) / (1000 * 60 * 60 * 24));
	const weekIndex = Math.floor(diffDays / 7);
	return weekIndex >= 0 && weekIndex < WEEKS_PER_YEAR ? weekIndex : null;
}

/* UI */
function updateSummary() {
	const s = calculateStats();
	document.getElementById("totalArticles").textContent = s.total;
	document.getElementById("weeksMet").textContent = s.weeksMet;
	document.getElementById("currentStreak").textContent = s.currentStreak;
	document.getElementById("bestStreak").textContent = s.bestStreak;
}
function getRowClass(value) {
	if (value === 0) return "week-none";
	if (value === 1) return "week-one";
	return "week-more";
}
function openCalendarForWeek(i) {
	const start = getWeekStartDate(currentYear, i);
	const end = new Date(start);
	end.setDate(end.getDate() + 1);
	const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent("Traducción Coppermind - Semana " + (i + 1))}&details=${encodeURIComponent("Registro semanal")}&dates=${formatDateForCalendar(start)}/${formatDateForCalendar(end)}`;
	window.open(url, "_blank");
}

function buildWeeksTable() {
	const tbody = document.querySelector("#weeksTable tbody");
	tbody.innerHTML = "";

	for (let i = 0; i < WEEKS_PER_YEAR; i++) {
		const val = data[i];
		const tr = document.createElement("tr");
		tr.className = getRowClass(val);

		tr.innerHTML = `
            <td>${i + 1}</td>
            <td>${formatDate(getWeekStartDate(currentYear, i))}</td>
            <td><input type="number" min="0" class="form-control form-control-sm text-center" value="${val}" data-week-index="${i}"></td>
            <td>
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-primary btn-plus" data-week-index="${i}">+1</button>
                    <button class="btn btn-outline-secondary btn-minus" data-week-index="${i}">-1</button>
                    <button class="btn btn-outline-danger btn-zero" data-week-index="${i}">0</button>
                </div>
            </td>
            <td><button class="btn btn-sm btn-outline-success btn-calendar" data-week-index="${i}">Crear evento</button></td>
        `;
		tbody.appendChild(tr);
	}

	tbody.querySelectorAll("input").forEach((input) => {
		input.addEventListener("change", () => {
			const i = parseInt(input.dataset.weekIndex);
			data[i] = Math.max(0, parseInt(input.value) || 0);
			saveYear(currentYear);
			updateSummary();
			updateChart();
			input.closest("tr").className = getRowClass(data[i]);
		});
	});

	tbody.querySelectorAll(".btn-plus").forEach((btn) => {
		btn.addEventListener("click", () => {
			const i = parseInt(btn.dataset.weekIndex);
			data[i]++;
			saveYear(currentYear);
			refreshRow(i);
		});
	});

	tbody.querySelectorAll(".btn-minus").forEach((btn) => {
		btn.addEventListener("click", () => {
			const i = parseInt(btn.dataset.weekIndex);
			data[i] = Math.max(0, data[i] - 1);
			saveYear(currentYear);
			refreshRow(i);
		});
	});

	tbody.querySelectorAll(".btn-zero").forEach((btn) => {
		btn.addEventListener("click", () => {
			const i = parseInt(btn.dataset.weekIndex);
			data[i] = 0;
			saveYear(currentYear);
			refreshRow(i);
		});
	});

	tbody.querySelectorAll(".btn-calendar").forEach((btn) => {
		btn.addEventListener("click", () => {
			openCalendarForWeek(parseInt(btn.dataset.weekIndex));
		});
	});
}

function refreshRow(i) {
	const row = document.querySelector("#weeksTable tbody").children[i];
	row.querySelector("input").value = data[i];
	row.className = getRowClass(data[i]);
	updateSummary();
	updateChart();
}

/* Gráfico */
function updateChart() {
	const ctx = document.getElementById("yearChart").getContext("2d");
	const labels = Array.from({ length: WEEKS_PER_YEAR }, (_, i) => `S${i + 1}`);

	if (chart) {
		chart.data.labels = labels;
		chart.data.datasets[0].data = data;
		chart.update();
		return;
	}

	chart = new Chart(ctx, {
		type: "bar",
		data: {
			labels,
			datasets: [
				{
					label: "Artículos por semana",
					data,
					backgroundColor: "#89341F99",
					borderColor: "#89341F",
					borderWidth: 1,
				},
			],
		},
		options: {
			scales: {
				y: {
					beginAtZero: true,
					title: { display: true, text: "Artículos" },

					// Evitar decimales
					ticks: {
						stepSize: 1,
						callback: function (value) {
							return Number.isInteger(value) ? value : null;
						},
					},

					// Ajuste automático del máximo sin deformar el gráfico
					suggestedMax: Math.max(5, Math.max(...data)),
				},
				x: { title: { display: true, text: "Semana" } },
			},
		},
	});
}

/* CSV */
function exportCsv() {
	let csv = "Semana,InicioSemana,Articulos\n";
	for (let i = 0; i < WEEKS_PER_YEAR; i++) {
		csv += `${i + 1},${formatDate(getWeekStartDate(currentYear, i))},${data[i]}\n`;
	}
	const blob = new Blob([csv], { type: "text/csv" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = `traducciones_${currentYear}.csv`;
	a.click();
	URL.revokeObjectURL(url);
}

/* Notificaciones */
let notificationsEnabled = false;
function requestNotifications() {
	Notification.requestPermission().then((p) => {
		if (p === "granted") notificationsEnabled = true;
	});
}

/* Año */
function initYearSelect() {
	const select = document.getElementById("yearSelect");
	const y = new Date().getFullYear();
	[y - 1, y, y + 1].forEach((yr) => {
		const opt = document.createElement("option");
		opt.value = yr;
		opt.textContent = yr;
		if (yr === currentYear) opt.selected = true;
		select.appendChild(opt);
	});
	select.addEventListener("change", () => {
		currentYear = parseInt(select.value);
		saveYear(currentYear);
		loadYear(currentYear);
		buildWeeksTable();
		updateSummary();
		updateChart();
	});
}

/* Init */
function init() {
	const storedYear = localStorage.getItem(YEAR_STORAGE_KEY);
	if (storedYear) currentYear = parseInt(storedYear);

	loadYear(currentYear);
	initYearSelect();
	buildWeeksTable();
	updateSummary();
	updateChart();

	document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);
	document.getElementById("resetYearBtn").addEventListener("click", () => {
		if (confirm("¿Reiniciar datos del año?")) {
			data = Array(WEEKS_PER_YEAR).fill(0);
			saveYear(currentYear);
			buildWeeksTable();
			updateSummary();
			updateChart();
		}
	});
	document
		.getElementById("enableNotificationsBtn")
		.addEventListener("click", requestNotifications);
}

document.addEventListener("DOMContentLoaded", init);
