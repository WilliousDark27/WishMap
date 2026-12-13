const viewport = document.getElementById("canvas-viewport");
const stage = document.getElementById("canvas-stage");
const csrfToken = viewport.dataset.csrf;

let zoom = 1;
let panX = 0;
let panY = 0;
let topZ = 10;

document.querySelectorAll(".wish-card").forEach((el) => {
    topZ = Math.max(topZ, Number(el.dataset.z) || 1);
});

function applyStageTransform() {
    stage.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
    document.getElementById("zoom-label").textContent = `${Math.round(zoom * 100)}%`;
}

function saveCardTransform(el) {
    const cardId = el.dataset.id;
    fetch(`/cards/${cardId}/transform/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrfToken,
        },
        body: JSON.stringify({
            offset_x: parseFloat(el.dataset.x),
            offset_y: parseFloat(el.dataset.y),
            width: parseFloat(el.dataset.w),
            height: parseFloat(el.dataset.h),
            rotation: parseFloat(el.dataset.rot),
            z_index: parseInt(el.dataset.z, 10),
        }),
    });
}

// 1. Перетаскивание и изменение размера карточек через Interact.js
interact(".wish-card")
    .draggable({
        ignoreFrom: "button, .wish-card__rotate",
        listeners: {
            start(event) {
                topZ += 1;
                event.target.dataset.z = topZ;
                event.target.style.zIndex = topZ;
            },
            move(event) {
                const el = event.target;
                const x = (parseFloat(el.dataset.x) || 0) + event.dx / zoom;
                const y = (parseFloat(el.dataset.y) || 0) + event.dy / zoom;
                el.dataset.x = x;
                el.dataset.y = y;
                el.style.left = `${x}px`;
                el.style.top = `${y}px`;
            },
            end(event) {
                saveCardTransform(event.target);
            },
        },
    })
    .resizable({
        edges: { left: true, right: true, bottom: true, top: true },
        ignoreFrom: "button, .wish-card__rotate",
        listeners: {
            move(event) {
                const el = event.target;
                let x = parseFloat(el.dataset.x) || 0;
                let y = parseFloat(el.dataset.y) || 0;
                const w = Math.max(140, event.rect.width / zoom);
                const h = Math.max(140, event.rect.height / zoom);

                x += event.deltaRect.left / zoom;
                y += event.deltaRect.top / zoom;

                el.dataset.x = x;
                el.dataset.y = y;
                el.dataset.w = w;
                el.dataset.h = h;

                el.style.left = `${x}px`;
                el.style.top = `${y}px`;
                el.style.width = `${w}px`;
                el.style.height = `${h}px`;
            },
            end(event) {
                saveCardTransform(event.target);
            },
        },
    });

// 2. Поворот карточки за красную точку сверху
document.querySelectorAll(".wish-card__rotate").forEach((handle) => {
    handle.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        const card = handle.closest(".wish-card");
        const rect = card.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;

        function onMove(ev) {
            const angle = Math.atan2(ev.clientY - cy, ev.clientX - cx) * (180 / Math.PI) + 90;
            card.dataset.rot = Math.round(angle);
            card.style.transform = `rotate(${card.dataset.rot}deg)`;
        }

        function onUp() {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            saveCardTransform(card);
        }

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
    });
});

// 3. Панорамирование и зум самого холста
let isPanning = false;
let panStartX = 0;
let panStartY = 0;

viewport.addEventListener("pointerdown", (e) => {
    if (e.target !== viewport && e.target !== stage) return;
    isPanning = true;
    panStartX = e.clientX - panX;
    panStartY = e.clientY - panY;
});

window.addEventListener("pointermove", (e) => {
    if (!isPanning) return;
    panX = e.clientX - panStartX;
    panY = e.clientY - panStartY;
    applyStageTransform();
});

window.addEventListener("pointerup", () => {
    isPanning = false;
});

viewport.addEventListener("wheel", (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    zoom = Math.min(2, Math.max(0.4, zoom + delta));
    applyStageTransform();
}, { passive: false });

document.getElementById("zoom-in").onclick = () => {
    zoom = Math.min(2, zoom + 0.15);
    applyStageTransform();
};
document.getElementById("zoom-out").onclick = () => {
    zoom = Math.max(0.4, zoom - 0.15);
    applyStageTransform();
};
document.getElementById("zoom-reset").onclick = () => {
    zoom = 1; panX = 0; panY = 0;
    applyStageTransform();
};