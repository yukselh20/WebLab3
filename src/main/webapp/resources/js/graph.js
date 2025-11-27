"use strict";

// --- Global State ---
let scale = 0;
let origin = { x: 0, y: 0 };
let isPanning = false;
let hasDragged = false;
let panStart = { x: 0, y: 0 };
let temporaryPoints = []; // Buffer for the point currently being processed

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    initializeGraph();
});

function initializeGraph() {
    const canvas = document.getElementById('graphCanvas');
    if (!canvas) return;

    // 1. Setup Resize Logic
    window.addEventListener('resize', () => resizeCanvas(canvas));
    resizeCanvas(canvas);

    // 2. Attach Listeners (only once)
    if (!canvas.dataset.listenersAttached) {
        attachGraphListeners(canvas);
        canvas.dataset.listenersAttached = "true";
    }

    // 3. R-Input Listener
    const rInput = document.querySelector('[id*="rInput"] input');
    if (rInput) {
        rInput.onchange = redrawGraph;
        rInput.onkeyup = redrawGraph;
    }
}

function resizeCanvas(canvas) {
    const container = canvas.parentElement;
    const availableWidth = container.clientWidth;
    if (availableWidth === 0) return;

    canvas.width = availableWidth;
    canvas.height = availableWidth;

    origin.x = availableWidth / 2;
    origin.y = availableWidth / 2;
    scale = availableWidth / 12;

    redrawGraph();
}

function attachGraphListeners(canvas) {
    // Zoom
    canvas.addEventListener('wheel', (event) => {
        event.preventDefault();
        const zoomIntensity = 0.05;
        const wheel = event.deltaY < 0 ? 1 : -1;
        const zoom = Math.exp(wheel * zoomIntensity);
        const newScale = scale * zoom;
        if (newScale < 10 || newScale > 500) return;

        const mousePos = toMath(event.offsetX, event.offsetY);
        scale = newScale;
        origin.x = event.offsetX - mousePos.x * scale;
        origin.y = event.offsetY + mousePos.y * scale;
        redrawGraph();
    });

    // Pan Start
    canvas.addEventListener('mousedown', (event) => {
        isPanning = true;
        hasDragged = false;
        panStart.x = event.clientX;
        panStart.y = event.clientY;
        canvas.style.cursor = 'grabbing';
    });

    // Pan Move
    canvas.addEventListener('mousemove', (event) => {
        if (isPanning) {
            const dx = event.clientX - panStart.x;
            const dy = event.clientY - panStart.y;
            if (!hasDragged && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) hasDragged = true;

            if (hasDragged) {
                origin.x += dx;
                origin.y += dy;
                panStart.x = event.clientX;
                panStart.y = event.clientY;
                redrawGraph();
            }
        }
    });

    // Click / Pan End
    canvas.addEventListener('mouseup', (event) => {
        canvas.style.cursor = 'crosshair';
        if (isPanning && !hasDragged) {
            handleCanvasClick(event, canvas);
        }
        isPanning = false;
        hasDragged = false;
    });

    canvas.addEventListener('mouseleave', () => {
        canvas.style.cursor = 'default';
        isPanning = false;
    });
    canvas.addEventListener('mouseenter', () => {
        canvas.style.cursor = 'crosshair';
    });
}

// --- Drawing ---
function redrawGraph() {
    const canvas = document.getElementById('graphCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const rValue = getCurrentRValue();

    if (rValue > 0) drawAreaShape(ctx, rValue);
    drawGrid(ctx, canvas.width, canvas.height);

    // Draw both Table Points AND Temporary Points
    const persistedPoints = getPointsFromTable();
    const allPoints = [...persistedPoints, ...temporaryPoints];
    allPoints.forEach(p => drawSinglePoint(ctx, p, rValue));

    if (rValue > 0) drawLabels(ctx, rValue);
}

function drawAreaShape(ctx, r) {
    const center = toPixels(0, 0);
    const rPx = r * scale;

    ctx.fillStyle = 'rgba(0, 188, 212, 0.6)';
    ctx.strokeStyle = '#0097a7';
    ctx.lineWidth = 1;
    ctx.beginPath();

    // Q1 Square
    const topRight = toPixels(r, r);
    ctx.moveTo(center.x, center.y);
    ctx.lineTo(topRight.x, center.y);
    ctx.lineTo(topRight.x, topRight.y);
    ctx.lineTo(center.x, topRight.y);

    // Q2 Quarter Circle
    ctx.moveTo(center.x, center.y);
    ctx.arc(center.x, center.y, rPx, Math.PI, 1.5 * Math.PI, false);

    // Q3 Triangle
    ctx.moveTo(center.x, center.y);
    const triLeft = toPixels(-r, 0);
    const triBot = toPixels(0, -r/2);
    ctx.lineTo(triLeft.x, triLeft.y);
    ctx.lineTo(triBot.x, triBot.y);
    ctx.lineTo(center.x, center.y);

    ctx.fill();
    ctx.closePath();
    ctx.stroke();
}

function drawGrid(ctx, w, h) {
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const startX = Math.floor((0 - origin.x) / scale) * scale + origin.x;
    const startY = Math.floor((0 - origin.y) / scale) * scale + origin.y;

    for (let x = startX; x < w; x += scale) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = startY; y < h; y += scale) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();

    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, origin.y); ctx.lineTo(w, origin.y);
    ctx.moveTo(origin.x, 0); ctx.lineTo(origin.x, h);
    ctx.stroke();
}

function drawSinglePoint(ctx, point, currentR) {
    const p = toPixels(point.x, point.y);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, 2 * Math.PI);

    let isHit = point.hit;
    if (isHit === undefined) {
        isHit = isPointInArea(point.x, point.y, currentR);
    }

    ctx.fillStyle = isHit ? '#4CAF50' : '#F44336';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.stroke();
}

function drawLabels(ctx, r) {
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const drawText = (text, mx, my, ox=0, oy=0) => {
        const p = toPixels(mx, my);
        ctx.fillText(text, p.x + ox, p.y + oy);
    };

    const valR = parseFloat(r).toString();
    const valHalf = parseFloat(r / 2).toString();
    const valNegR = parseFloat(-r).toString();
    const valNegHalf = parseFloat(-r / 2).toString();

    // X Axis Labels
    drawText(valR, r, 0, 0, 15);
    drawText(valHalf, r/2, 0, 0, 15);
    drawText(valNegHalf, -r/2, 0, 0, 15);
    drawText(valNegR, -r, 0, 0, 15);

    // Y Axis Labels (e.g., "2", "1", "-1", "-2")
    drawText(valR, 0, r, -20, 0);
    drawText(valHalf, 0, r/2, -20, 0);
    drawText(valNegHalf, 0, -r/2, -20, 0);
}

function handleCanvasClick(event, canvas) {
    const rValue = getCurrentRValue();
    if (!rValue || rValue <= 0) {
        alert('Please select a valid Radius (R).');
        return;
    }

    const rect = canvas.getBoundingClientRect();
    const mathCoords = toMath(event.clientX - rect.left, event.clientY - rect.top);

    temporaryPoints.push({
        x: mathCoords.x,
        y: mathCoords.y,
        r: rValue,
        hit: isPointInArea(mathCoords.x, mathCoords.y, rValue)
    });

    redrawGraph();

    // 2. Send to server
    if (window.sendClickCoords) {
        sendClickCoords([
            { name: 'clickX', value: mathCoords.x.toString() },
            { name: 'clickY', value: mathCoords.y.toString() }
        ]);
    }
}

function isPointInArea(x, y, r) {
    if (r <= 0) return false;
    if (x >= 0 && y >= 0) return x <= r && y <= r;
    if (x <= 0 && y >= 0) return (x*x + y*y) <= (r*r);
    if (x <= 0 && y <= 0) return (x + 2*y + r) >= 0;
    return false;
}

function toPixels(mx, my) {
    return { x: origin.x + mx * scale, y: origin.y - my * scale };
}
function toMath(px, py) {
    return { x: (px - origin.x) / scale, y: (origin.y - py) / scale };
}

function getCurrentRValue() {
    const rInput = document.querySelector('[id*="rInput"] input');
    if (rInput && rInput.value) return parseFloat(rInput.value);
    const rSpan = document.getElementById('currentRValue');
    return rSpan ? parseFloat(rSpan.textContent) : 1.0;
}

function getPointsFromTable() {
    const points = [];
    const rows = document.querySelectorAll('#mainForm\\:resultsTable_data tr');

    rows.forEach(row => {
        const cells = row.children;
        if (cells.length >= 4 && row.getAttribute('data-ri')) {


            const getText = (cell) => {
                const hidden = cell.querySelector('.exact-value');
                return hidden ? hidden.innerText : cell.innerText;
            };

            const xText = getText(cells[0]);
            const yText = getText(cells[1]);
            const rText = getText(cells[2]);

            const x = parseFloat(xText.replace(',', '.'));
            const y = parseFloat(yText.replace(',', '.'));
            const r = parseFloat(rText.replace(',', '.'));

            const hitText = cells[3].innerText.toLowerCase();
            const hit = hitText.includes("hit") || hitText.includes("true");

            if (!isNaN(x) && !isNaN(y) && !isNaN(r)) {
                points.push({ x, y, r, hit });
            }
        }
    });
    return points;
}


window.updateRValueAndRedraw = function() {
    const rInput = document.querySelector('[id*="rInput"] input');
    const rSpan = document.getElementById('currentRValue');
    if (rInput && rSpan) rSpan.textContent = rInput.value;


    temporaryPoints = [];

    redrawGraph();
};

if (window.PrimeFaces) {
    PrimeFaces.ajax.addOnComplete(function(data) {
        if (data.source && (data.source.id.includes('resultsTable') || data.source.id.includes('rInput'))) {
            temporaryPoints = [];
            redrawGraph();
        }
    });
}