


const ACTIONS = ["Backlog (To Do)", "Work In Progress", "Done"];
const STORAGE_KEY = "timesheetDataV2";

let state = {
  startDate: todayISO(),
  days: 7,
  persons: []
};

const startDateEl = document.getElementById("startDate");
const numDaysEl = document.getElementById("numDays");
const generateBtn = document.getElementById("generate");
const addPersonBtn = document.getElementById("addPerson");
const personNameEl = document.getElementById("personName");
const exportBtn = document.getElementById("exportCsv");

const headerRow = document.getElementById("headerRow");
const tbody = document.getElementById("tbody");

load();
renderHeaders();
renderBody();
wireEvents();

function wireEvents() {
  startDateEl.value = state.startDate;
  numDaysEl.value = state.days;

  generateBtn.addEventListener("click", () => {
    state.startDate = startDateEl.value || todayISO();
    state.days = Math.max(1, Math.min(14, parseInt(numDaysEl.value, 10) || 7));
    state.persons.forEach(p => {
      ACTIONS.forEach((_, ai) => {
        p.cells[ai].length = state.days;
        for (let d = 0; d < state.days; d++) {
          if (typeof p.cells[ai][d] !== "string") p.cells[ai][d] = "";
        }
      });
    });
    save();
    renderHeaders();
    renderBody();
  });

  addPersonBtn.addEventListener("click", () => {
    const name = (personNameEl.value || "").trim();
    if (!name) return;
    addPerson(name);
    personNameEl.value = "";
  });

  exportBtn.addEventListener("click", exportExcel);
}

function addPerson(name) {
  const id = Math.random().toString(36).slice(2, 10);
  const cells = ACTIONS.map(() => Array(state.days).fill(""));
  state.persons.push({ id, name, cells });
  save();
  renderBody();
}

function renderHeaders() {
  headerRow.querySelectorAll("th.date-col").forEach(th => th.remove());
  const start = new Date(state.startDate + "T00:00:00");
  for (let i = 0; i < state.days; i++) {
    const d = addDays(start, i);
    const th = document.createElement("th");
    th.className = "date-col";
    th.textContent = formatDate(d);
    headerRow.insertBefore(th, headerRow.querySelector(".delete-col"));
  }
}

function renderBody() {
  tbody.innerHTML = "";
  state.persons.forEach(person => {
    ACTIONS.forEach((action, ai) => {
      const tr = document.createElement("tr");

      if (ai === 0) {
        const nameCell = document.createElement("th");
        nameCell.className = "sticky name-col name-cell";
        nameCell.rowSpan = ACTIONS.length;
        nameCell.contentEditable = "true";
        nameCell.textContent = person.name;
        nameCell.addEventListener("input", () => {
          person.name = nameCell.textContent.trim();
          save();
        });
        tr.appendChild(nameCell);
      }

      const actionCell = document.createElement("th");
      actionCell.className = "sticky action-col action-cell";
      actionCell.textContent = action;
      tr.appendChild(actionCell);

      for (let d = 0; d < state.days; d++) {
        const td = document.createElement("td");
        const input = document.createElement("div");
        input.className = "cell";
        input.contentEditable = "true";
        input.textContent = person.cells[ai][d] || "";
        input.addEventListener("input", () => {
          person.cells[ai][d] = input.textContent;
          saveDebounced();
        });
        td.appendChild(input);
        tr.appendChild(td);
      }

      if (ai === 0) {
        const delCell = document.createElement("td");
        delCell.className = "sticky delete-col";
        delCell.rowSpan = ACTIONS.length;

        const delBtn = document.createElement("button");
        delBtn.className = "delete-btn";
        delBtn.textContent = "Delete";

        delBtn.addEventListener("click", () => {
          if (confirm(`Remove ${person.name}?`)) {
            state.persons = state.persons.filter(p => p.id !== person.id);
            save();
            renderBody();
          }
        });

        delCell.appendChild(delBtn);
        tr.appendChild(delCell);
      }

      tbody.appendChild(tr);
    });
  });
}


function exportExcel() {
  // Build headers
  const headers = ["Name", "Action"];
  const start = new Date(state.startDate + "T00:00:00");
  for (let i = 0; i < state.days; i++) headers.push(formatDate(addDays(start, i)));

  // Build rows
  const rows = [headers];
  state.persons.forEach(p => {
    ACTIONS.forEach((action, ai) => {
      const row = [p.name, action, ...p.cells[ai].map(v => v)];
      rows.push(row);
    });
  });

  // Convert to Excel worksheet
  const ws = XLSX.utils.aoa_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Timesheet");

  // Export as Excel file
  XLSX.writeFile(wb, "timesheet.xlsx");
}

/* Utilities */
function todayISO() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}
function addDays(d, days) { const x = new Date(d); x.setDate(x.getDate() + days); return x; }
function formatDate(d) {
  const dd = String(d.getDate()).padStart(2, "0");
  const mmm = d.toLocaleString("en-GB", { month: "short" });
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}-${mmm}-${yy}`;
}

/* Persistence */
let saveTimer = null;
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function saveDebounced() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 250); }
function load() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.startDate && parsed.days && Array.isArray(parsed.persons)) {
        state = parsed;
      }
    } catch {}
  }
}
