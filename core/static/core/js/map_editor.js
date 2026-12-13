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



const stepsModal = document.getElementById("steps-modal");
const stepsList = document.getElementById("modal-steps-list");
const addStepForm = document.getElementById("add-step-form");
let activeCardId = null;

function updateCardProgressUI(cardId, percent) {
    document.getElementById("modal-progress").textContent = percent;
    const cardEl = document.querySelector(`.wish-card[data-id="${cardId}"]`);
    if (cardEl) {
        const percentSpan = cardEl.querySelector(".wish-card__percent");
        const bar = cardEl.querySelector(".wish-card__bar");
        if (percentSpan) percentSpan.textContent = percent;
        if (bar) bar.value = percent;
    }
}

function renderStepItem(step) {
    const li = document.createElement("li");
    li.style.cssText = "display:flex; gap:6px; align-items:center; margin-bottom:8px;";

    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.value = step.title;
    titleInput.style.flex = "1";
    titleInput.onchange = () => updateStep(step.id, { title: titleInput.value });

    const statusSelect = document.createElement("select");
    [
        ["not_started", "Не начат"],
        ["in_progress", "В процессе"],
        ["done", "Выполнен"],
    ].forEach(([val, label]) => {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = label;
        if (val === step.status) opt.selected = true;
        statusSelect.appendChild(opt);
    });
    statusSelect.onchange = () => updateStep(step.id, { status: statusSelect.value });

    const dateInput = document.createElement("input");
    dateInput.type = "date";
    dateInput.value = step.due_date || "";
    dateInput.onchange = () => updateStep(step.id, { due_date: dateInput.value });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.textContent = "🗑";
    delBtn.onclick = async () => {
        const res = await fetch(`/steps/${step.id}/delete/`, {
            method: "POST",
            headers: { "X-CSRFToken": csrfToken },
        });
        const data = await res.json();
        li.remove();
        updateCardProgressUI(activeCardId, data.progress_percent);
    };

    li.append(titleInput, statusSelect, dateInput, delBtn);
    stepsList.appendChild(li);
}

async function updateStep(stepId, payload) {
    const res = await fetch(`/steps/${stepId}/update/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrfToken,
        },
        body: JSON.stringify(payload),
    });
    const data = await res.json();
    updateCardProgressUI(activeCardId, data.progress_percent);
}

document.querySelectorAll(".wish-card__steps-btn").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
        const cardEl = e.target.closest(".wish-card");
        activeCardId = cardEl.dataset.id;

        const res = await fetch(`/cards/${activeCardId}/detail/`);
        const data = await res.json();

        document.getElementById("modal-card-title").textContent = data.title || "Цель";
        document.getElementById("modal-card-desc").textContent = data.description || "";
        updateCardProgressUI(activeCardId, data.progress_percent);

        stepsList.innerHTML = "";
        data.steps.forEach(renderStepItem);
        stepsModal.showModal();
    });
});

document.getElementById("modal-close-btn").onclick = () => stepsModal.close();

addStepForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const titleInput = document.getElementById("new-step-title");
    const dateInput = document.getElementById("new-step-date");

    const res = await fetch(`/cards/${activeCardId}/steps/create/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrfToken,
        },
        body: JSON.stringify({
            title: titleInput.value,
            due_date: dateInput.value,
        }),
    });
    if (res.ok) {
        const data = await res.json();
        renderStepItem(data.step);
        updateCardProgressUI(activeCardId, data.progress_percent);
        titleInput.value = "";
        dateInput.value = "";
    }
});