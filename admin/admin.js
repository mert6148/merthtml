"use strict";

const lineCanvas = document.getElementById("lineChart");
const donutCanvas = document.getElementById("donutChart");
const sidebar = document.querySelector(".admin-sidebar");
const sidebarToggle = document.querySelector(".admin-menu-toggle");
const backdrop = document.getElementById("sidebarBackdrop");

function setupCanvas(canvas) {
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;

  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);

  const context = canvas.getContext("2d");
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, rect.width, rect.height);
  return { context, width: rect.width, height: rect.height };
}

function drawLineChart() {
  const canvasInfo = setupCanvas(lineCanvas);
  if (!canvasInfo) return;

  const { context: ctx, width, height } = canvasInfo;
  const padding = { left: 38, right: 12, top: 12, bottom: 28 };
  const labels = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
  const values = [32, 42, 38, 51, 47, 64, 58, 76, 70, 84, 79, 92];

  ctx.strokeStyle = "#edf1f6";
  ctx.lineWidth = 1;
  for (let index = 0; index < 5; index += 1) {
    const y = padding.top + (height - padding.top - padding.bottom) * index / 4;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#8a9bb0";
  ctx.font = "11px Segoe UI";
  labels.forEach((label, index) => {
    const x = padding.left + (width - padding.left - padding.right) * index / (labels.length - 1);
    ctx.textAlign = "center";
    ctx.fillText(label, x, height - 7);
  });

  const points = values.map((value, index) => ({
    x: padding.left + (width - padding.left - padding.right) * index / (values.length - 1),
    y: padding.top + (height - padding.top - padding.bottom) * (1 - value / 100),
  }));

  const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
  gradient.addColorStop(0, "rgba(40,115,93,.22)");
  gradient.addColorStop(1, "rgba(40,115,93,0)");
  ctx.beginPath();
  ctx.moveTo(points[0].x, height - padding.bottom);
  points.forEach(point => ctx.lineTo(point.x, point.y));
  ctx.lineTo(points.at(-1).x, height - padding.bottom);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.strokeStyle = "#28735d";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  points.forEach(point => {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.strokeStyle = "#28735d";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

function drawDonutChart() {
  const canvasInfo = setupCanvas(donutCanvas);
  if (!canvasInfo) return;

  const { context: ctx, width, height } = canvasInfo;
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.34;
  const values = [46, 28, 16, 10];
  const colors = ["#28735d", "#59a886", "#9dcbb0", "#cbd5e1"];
  let start = -Math.PI / 2;

  values.forEach((value, index) => {
    const end = start + Math.PI * 2 * value / 100;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, start, end);
    ctx.lineWidth = 22;
    ctx.strokeStyle = colors[index];
    ctx.stroke();
    start = end;
  });

  ctx.fillStyle = "#18352e";
  ctx.textAlign = "center";
  ctx.font = "800 22px Segoe UI";
  ctx.fillText("%46", centerX, centerY - 2);
  ctx.fillStyle = "#687b74";
  ctx.font = "12px Segoe UI";
  ctx.fillText("Organik", centerX, centerY + 18);
}

function drawCharts() {
  drawLineChart();
  drawDonutChart();
}

let resizeTimer;
window.addEventListener("resize", () => {
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(drawCharts, 120);
});

function setSidebar(open) {
  if (!sidebar || !sidebarToggle) return;
  sidebar.classList.toggle("open", open);
  sidebarToggle.setAttribute("aria-expanded", String(open));
  sidebarToggle.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
  if (backdrop) backdrop.hidden = !open;
}

sidebarToggle?.addEventListener("click", () => setSidebar(!sidebar.classList.contains("open")));
backdrop?.addEventListener("click", () => setSidebar(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") setSidebar(false);
});
sidebar?.querySelectorAll(".admin-nav a").forEach(link => {
  link.addEventListener("click", () => {
    sidebar.querySelectorAll(".admin-nav a").forEach(item => item.classList.remove("active"));
    link.classList.add("active");
    if (window.innerWidth <= 760) setSidebar(false);
  });
});

const searchInput = document.querySelector(".admin-search");
const userRows = [...document.querySelectorAll("#users tbody tr")];
searchInput?.addEventListener("input", event => {
  const term = event.target.value.trim().toLocaleLowerCase("tr-TR");
  userRows.forEach(row => {
    row.hidden = term !== "" && !row.textContent.toLocaleLowerCase("tr-TR").includes(term);
  });
});

const rangeButton = document.getElementById("rangeButton");
const rangeMenu = document.getElementById("rangeMenu");
const rangeLabel = document.getElementById("rangeLabel");

function setRangeMenu(open) {
  if (!rangeMenu || !rangeButton) return;
  rangeMenu.hidden = !open;
  rangeButton.setAttribute("aria-expanded", String(open));
}

rangeButton?.addEventListener("click", event => {
  event.stopPropagation();
  setRangeMenu(rangeMenu.hidden);
});

rangeMenu?.querySelectorAll("[data-range]").forEach(button => {
  button.addEventListener("click", () => {
    rangeLabel.textContent = `Son ${button.dataset.range} gün`;
    setRangeMenu(false);
  });
});

document.addEventListener("click", event => {
  if (rangeMenu && !rangeMenu.contains(event.target) && event.target !== rangeButton) setRangeMenu(false);
});

window.addEventListener("load", drawCharts);
