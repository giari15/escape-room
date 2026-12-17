javascript
const mainCanvas = document.getElementById('main-canvas');
const mainCtx = mainCanvas.getContext('2d');
const onionCanvas = document.getElementById('onion-canvas');
const onionCtx = onionCanvas.getContext('2d');
const uiCanvas = document.getElementById('ui-canvas');
const uiCtx = uiCanvas.getContext('2d');

// Stato dell'applicazione
let frames = [];
let currentFrameIndex = 0;
let currentLayerIndex = 0;
let currentTool = 'brush'; // 'brush', 'eraser', 'select'
let isDrawing = false;
let isPlaying = false;
let playInterval = null;

// Variabili per selezione e copia/incolla
let selectionRect = null;
let startX = 0, startY = 0;
let clipboardImage = null;

// Inizializzazione
function createLayer(name) {
    const c = document.createElement('canvas');
    c.width = mainCanvas.width;
    c.height = mainCanvas.height;
    return { name: name, canvas: c, visible: true };
}

function createFrame() {
    return {
        layers: [createLayer('Livello 1')]
    };
}

function init() {
    frames.push(createFrame());
    renderAll();
}

// Rendering del Canvas principale e Onion Skin
function renderAll() {
    mainCtx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
    onionCtx.clearRect(0, 0, onionCanvas.width, onionCanvas.height);

    // 1. Disegna Onion Skin (Frame precedente)
    const showOnion = document.getElementById('onion-skin').checked;
    if (showOnion && currentFrameIndex > 0 && !isPlaying) {
        const prevFrame = frames[currentFrameIndex - 1];
        onionCtx.save();
        onionCtx.globalAlpha = 0.25;
        prevFrame.layers.forEach(layer => {
            if (layer.visible) onionCtx.drawImage(layer.canvas, 0, 0);
        });
        onionCtx.restore();
    }

    // 2. Disegna tutti i livelli visibili del Frame corrente
    const frame = frames[currentFrameIndex];
    frame.layers.forEach(layer => {
        if (layer.visible) {
            mainCtx.drawImage(layer.canvas, 0, 0);
        }
    });

    updateLayersUI();
    updateTimelineUI();
}

// Gestione Disegno e Selezione
uiCanvas.addEventListener('mousedown', (e) => {
    if (isPlaying) return;
    const rect = uiCanvas.getBoundingClientRect();
    startX = e.clientX - rect.left;
    startY = e.clientY - rect.top;
    isDrawing = true;

    const activeLayer = frames[currentFrameIndex].layers[currentLayerIndex];
    if (!activeLayer.visible) return;
    const ctx = activeLayer.canvas.getContext('2d');

    if (currentTool === 'brush' || currentTool === 'eraser') {
        uiCtx.clearRect(0, 0, uiCanvas.width, uiCanvas.height);
        selectionRect = null;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = document.getElementById('brush-size').value;

        if (currentTool === 'eraser') {
            ctx.globalCompositeOperation = 'destination-out';
        } else {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = document.getElementById('color-picker').value;
        }
    }
});

uiCanvas.addEventListener('mousemove', (e) => {
    if (!isDrawing) return;
    const rect = uiCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (currentTool === 'brush' || currentTool === 'eraser') {
        const activeLayer = frames[currentFrameIndex].layers[currentLayerIndex];
        const ctx = activeLayer.canvas.getContext('2d');
        ctx.lineTo(x, y);
        ctx.stroke();
        renderAll();
    } else if (currentTool === 'select') {
        uiCtx.clearRect(0, 0, uiCanvas.width, uiCanvas.height);
        uiCtx.strokeStyle = '#007acc';
        uiCtx.setLineDash([5, 5]);
        uiCtx.lineWidth = 2;
        const w = x - startX;
        const h = y - startY;
        uiCtx.strokeRect(startX, startY, w, h);
        selectionRect = { x: Math.min(startX, x), y: Math.min(startY, y), w: Math.abs(w), h: Math.abs(h) };
    }
});

uiCanvas.addEventListener('mouseup', () => {
    isDrawing = false;
    updateTimelineUI();
});

// Copia e Incolla Selezione
document.getElementById('btn-copy').addEventListener('click', () => {
    if (!selectionRect || selectionRect.w === 0 || selectionRect.h === 0) {
        alert('Seleziona prima un area con lo strumento Seleziona!');
        return;
    }
    const activeLayer = frames[currentFrameIndex].layers[currentLayerIndex];
    const ctx = activeLayer.canvas.getContext('2d');
    clipboardImage = ctx.getImageData(selectionRect.x, selectionRect.y, selectionRect.w, selectionRect.h);
    alert('Area copiata! Puoi incollarla anche su un altro frame o livello.');
});

document.getElementById('btn-paste').addEventListener('click', () => {
    if (!clipboardImage) {
        alert('Nessun disegno copiato in memoria!');
        return;
    }
    const activeLayer = frames[currentFrameIndex].layers[currentLayerIndex];
    const ctx = activeLayer.canvas.getContext('2d');
    
    // Crea un canvas temporaneo per rispettare le trasparenze
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = clipboardImage.width;
    tempCanvas.height = clipboardImage.height;
    tempCanvas.getContext('2d').putImageData(clipboardImage, 0, 0);

    // Incolla leggermente spostato per renderlo visibile
    const pasteX = selectionRect ? selectionRect.x + 20 : 50;
    const pasteY = selectionRect ? selectionRect.y + 20 : 50;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(tempCanvas, pasteX, pasteY);
    
    uiCtx.clearRect(0, 0, uiCanvas.width, uiCanvas.height);
    renderAll();
});

// Gestione Strumenti
function setTool(toolName) {
    currentTool = toolName;
    document.querySelectorAll('.toolbar button').forEach(b => b.classList.remove('active'));
    document.getElementById(`tool-${toolName}`).classList.add('active');
}

document.getElementById('tool-brush').addEventListener('click', () => setTool('brush'));
document.getElementById('tool-eraser').addEventListener('click', () => setTool('eraser'));
document.getElementById('tool-select').addEventListener('click', () => setTool('select'));

document.getElementById('btn-clear-layer').addEventListener('click', () => {
    const activeLayer = frames[currentFrameIndex].layers[currentLayerIndex];
    const ctx = activeLayer.canvas.getContext('2d');
    ctx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
    renderAll();
});

document.getElementById('onion-skin').addEventListener('change', renderAll);

// Gestione Livelli
function updateLayersUI() {
    const list = document.getElementById('layers-list');
    list.innerHTML = '';
    const layers = frames[currentFrameIndex].layers;

    // Mostra i livelli dall'alto verso il basso
    for (let i = layers.length - 1; i >= 0; i--) {
        const li = document.createElement('li');
        li.className = `layer-item ${i === currentLayerIndex ? 'active' : ''}`;
        
        const title = document.createElement('span');
        title.textContent = layers[i].name;
        title.onclick = () => { currentLayerIndex = i; renderAll(); };

        const controls = document.createElement('div');
        
        const eyeBtn = document.createElement('button');
        eyeBtn.textContent = layers[i].visible ? '👁️' : '🙈';
        eyeBtn.onclick = (e) => {
            e.stopPropagation();
            layers[i].visible = !layers[i].visible;
            renderAll();
        };

        const delBtn = document.createElement('button');
        delBtn.textContent = '🗑️';
        delBtn.onclick = (e) => {
            e.stopPropagation();
            if (layers.length > 1) {
                layers.splice(i, 1);
                currentLayerIndex = Math.max(0, currentLayerIndex - 1);
                renderAll();
            }
        };

        controls.appendChild(eyeBtn);
        controls.appendChild(delBtn);
        li.appendChild(title);
        li.appendChild(controls);
        list.appendChild(li);
    }
}

document.getElementById('btn-add-layer').addEventListener('click', () => {
    const layers = frames[currentFrameIndex].layers;
    layers.push(createLayer(`Livello ${layers.length + 1}`));
    currentLayerIndex = layers.length - 1;
    renderAll();
});

// Gestione Timeline e Frame
function updateTimelineUI() {
    const container = document.getElementById('frames-list');
    container.innerHTML = '';

    frames.forEach((frame, index) => {
        const box = document.createElement('div');
        box.className = `frame-box ${index === currentFrameIndex ? 'active' : ''}`;
        
        // Crea miniatura
        const thumb = document.createElement('canvas');
        thumb.width = 90;
        thumb.height = 75;
        const tCtx = thumb.getContext('2d');
        frame.layers.forEach(l => {
            if (l.visible) tCtx.drawImage(l.canvas, 0, 0, 90, 75);
        });

        const label = document.createElement('span');
        label.textContent = index + 1;

        box.appendChild(thumb);
        box.appendChild(label);
        box.onclick = () => {
            currentFrameIndex = index;
            currentLayerIndex = Math.min(currentLayerIndex, frames[index].layers.length - 1);
            renderAll();
        };
        container.appendChild(box);
    });
}

document.getElementById('btn-add-frame').addEventListener('click', () => {
    frames.splice(currentFrameIndex + 1, 0, createFrame());
    currentFrameIndex++;
    currentLayerIndex = 0;
    renderAll();
});

document.getElementById('btn-dup-frame').addEventListener('click', () => {
    const current = frames[currentFrameIndex];
    const clonedLayers = current.layers.map(layer => {
        const newLayer = createLayer(layer.name);
        newLayer.visible = layer.visible;
        newLayer.canvas.getContext('2d').drawImage(layer.canvas, 0, 0);
        return newLayer;
    });
    frames.splice(currentFrameIndex + 1, 0, { layers: clonedLayers });
    currentFrameIndex++;
    renderAll();
});