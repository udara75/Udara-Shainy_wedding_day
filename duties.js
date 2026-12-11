const LOCAL_KEY = "weddingDuties";
const REMOVED_KEY = "weddingDutiesRemoved";
const TOKEN_KEY = "weddingGithubToken";
const REPO = "udara75/Udara-Shainy_wedding_day";
const FILE = "duties.json";
const openBox = document.getElementById("open");
const doneBox = document.getElementById("done");
const status = document.getElementById("save-status");
const me = sessionStorage.getItem("weddingUser") || "Someone";
const canEdit = me === "Udara" || me === "Shainy";

let tasks = [];
let fileSha = "";
let editingId = "";

function setStatus(text) {
  status.textContent = text;
}

function localTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

function remember() {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(tasks));
}

function removedTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(REMOVED_KEY) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch (error) {
    return {};
  }
}

function emptyNote(text) {
  const note = document.createElement("p");
  note.className = "lead";
  note.textContent = text;
  return note;
}

function field(value, onInput, type) {
  const input = document.createElement("input");
  if (type) input.type = type;
  input.value = value || "";
  input.addEventListener("input", () => onInput(input.value));
  return input;
}

function cell(node) {
  const box = document.createElement("td");
  box.appendChild(node);
  return box;
}

function textCell(text) {
  const box = document.createElement("td");
  box.textContent = text;
  return box;
}

function taskRow(task) {
  const line = document.createElement("tr");
  const udara = task.rows[0] || { responsible: "", people: "" };
  const shainy = task.rows[1] || { responsible: "", people: "" };
  const editing = canEdit && editingId === task.id;
  const fromInput = field(task.timeFrom || task.time, () => {}, "time");
  const toInput = field(task.timeTo, () => {}, "time");
  const titleInput = field(task.title, () => {});
  const udaraResponsible = field(udara.responsible, () => {});
  const udaraPeople = field(udara.people, () => {});
  const shainyResponsible = field(shainy.responsible, () => {});
  const shainyPeople = field(shainy.people, () => {});

  if (editing) {
    line.append(
      cell(fromToFields(fromInput, toInput)),
      cell(titleInput),
      cell(udaraResponsible),
      cell(udaraPeople),
      cell(shainyResponsible),
      cell(shainyPeople)
    );
  } else {
    line.append(
      textCell(showRange(task)),
      textCell(task.title),
      textCell(udara.responsible),
      textCell(udara.people),
      textCell(shainy.responsible),
      textCell(shainy.people)
    );
  }

  const action = document.createElement("td");
  const actions = document.createElement("div");
  actions.className = "duty-actions";
  if (editing) {
    const save = document.createElement("button");
    save.type = "button";
    save.textContent = "Save";
    save.addEventListener("click", async () => {
      task.timeFrom = fromInput.value;
      task.timeTo = toInput.value;
      delete task.time;
      task.title = titleInput.value.trim();
      if (!task.rows[0]) task.rows[0] = { side: "Udara's side", responsible: "", people: "" };
      if (!task.rows[1]) task.rows[1] = { side: "Shainy's side", responsible: "", people: "" };
      task.rows[0].responsible = udaraResponsible.value.trim();
      task.rows[0].people = udaraPeople.value.trim();
      task.rows[1].responsible = shainyResponsible.value.trim();
      task.rows[1].people = shainyPeople.value.trim();
      task.updated = Date.now();
      editingId = "";
      render();
      await publish();
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "quiet";
    remove.textContent = "Delete";
    remove.addEventListener("click", async () => {
      tasks = tasks.filter((item) => item.id !== task.id);
      const removed = removedTasks();
      removed[task.id] = Date.now();
      localStorage.setItem(REMOVED_KEY, JSON.stringify(removed));
      editingId = "";
      render();
      await publish();
    });
    actions.append(save, remove);
  } else if (canEdit) {
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "quiet";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => {
      editingId = task.id;
      render();
    });
    actions.appendChild(edit);
  }
  if (!editing) {
    if (task.done) {
      const who = document.createElement("span");
      who.className = "access-hint";
      who.textContent = "Done by " + task.doneBy;
      const undo = document.createElement("button");
      undo.type = "button";
      undo.className = "quiet";
      undo.textContent = "Undo";
      undo.addEventListener("click", async () => {
        task.done = false;
        task.doneBy = "";
        task.updated = Date.now();
        render();
        await publish();
      });
      actions.append(who, undo);
    } else {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Mark done";
      button.addEventListener("click", async () => {
        task.done = true;
        task.doneBy = me;
        task.updated = Date.now();
        render();
        await publish();
      });
      actions.appendChild(button);
    }
  }
  action.appendChild(actions);
  line.appendChild(action);
  return line;
}

function board(list) {
  const wrap = document.createElement("div");
  wrap.className = "duty-wrap";
  const grid = document.createElement("table");
  grid.className = "duty-table";
  const head = document.createElement("thead");
  const headRow = document.createElement("tr");
  ["Time", "Task", "Udara's responsible", "Udara's people", "Shainy's responsible", "Shainy's people", ""].forEach((text) => {
    const cellHead = document.createElement("th");
    cellHead.textContent = text;
    headRow.appendChild(cellHead);
  });
  head.appendChild(headRow);
  const body = document.createElement("tbody");
  list.forEach((task) => body.appendChild(taskRow(task)));
  grid.append(head, body);
  wrap.appendChild(grid);
  return wrap;
}

function showTime(value) {
  if (!value) return "";
  const parts = value.split(":");
  const hour = Number(parts[0]);
  const suffix = hour >= 12 ? "PM" : "AM";
  const twelve = hour % 12 || 12;
  return twelve + ":" + parts[1] + " " + suffix;
}

function showRange(task) {
  const from = showTime(task.timeFrom || task.time);
  const to = showTime(task.timeTo);
  if (from && to) return from + " – " + to;
  return from || to;
}

function fromToFields(fromInput, toInput) {
  const wrap = document.createElement("div");
  wrap.className = "duty-range";
  wrap.append(fromInput, document.createTextNode(" to "), toInput);
  return wrap;
}

function byTime(a, b) {
  const left = a.timeFrom || a.time || "99:99";
  const right = b.timeFrom || b.time || "99:99";
  return left.localeCompare(right);
}

function render() {
  remember();
  openBox.replaceChildren();
  doneBox.replaceChildren();
  const open = tasks.filter((task) => !task.done).sort(byTime);
  const done = tasks.filter((task) => task.done).sort(byTime);
  if (!open.length) openBox.appendChild(emptyNote("Nothing left to do."));
  else openBox.appendChild(board(open));
  if (!done.length) doneBox.appendChild(emptyNote("Nothing marked done yet."));
  else doneBox.appendChild(board(done));
}

function encode(data) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(data, null, 2) + "\n")));
}

async function readRemote() {
  const urls = [
    "https://raw.githubusercontent.com/" + REPO + "/main/" + FILE + "?t=" + Date.now(),
    FILE + "?t=" + Date.now()
  ];
  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (!response.ok) continue;
      const data = await response.json();
      if (Array.isArray(data)) return data;
    } catch (error) {
      /* try the next copy */
    }
  }
  return null;
}

function merge(remote) {
  const local = localTasks();
  const localById = new Map(local.map((item) => [item.id, item]));
  const removed = removedTasks();
  const seen = new Set();
  const merged = [];
  remote.forEach((item) => {
    if (!item || !item.id) return;
    seen.add(item.id);
    if ((removed[item.id] || 0) > (item.updated || 0)) return;
    const mine = localById.get(item.id);
    if (mine && (mine.updated || 0) > (item.updated || 0)) merged.push(mine);
    else merged.push(item);
  });
  local.forEach((item) => {
    if (item && item.id && !seen.has(item.id) && !removed[item.id]) merged.push(item);
  });
  tasks = merged;
  remember();
}

async function publish() {
  remember();
  const token = (localStorage.getItem(TOKEN_KEY) || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) {
    setStatus("Saved on this screen only. Add the GitHub token, then save, so other people can see it.");
    return;
  }
  setStatus("Saving…");
  fileSha = "";
  const current = await fetch("https://api.github.com/repos/" + REPO + "/contents/" + FILE, {
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" }
  });
  if (current.ok) fileSha = (await current.json()).sha;
  const body = {
    message: "Update wedding duties",
    content: encode(tasks),
    branch: "main"
  };
  if (fileSha) body.sha = fileSha;
  const saved = await fetch("https://api.github.com/repos/" + REPO + "/contents/" + FILE, {
    method: "PUT",
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });
  if (!saved.ok) {
    let reason = "GitHub refused the save.";
    try {
      const detail = await saved.json();
      if (detail && detail.message) reason = detail.message;
    } catch (error) {
      reason = "GitHub refused the save (" + saved.status + ").";
    }
    setStatus(reason + " Use a token with Contents set to Read and write for this repository.");
    return;
  }
  fileSha = (await saved.json()).content.sha;
  localStorage.removeItem(REMOVED_KEY);
  setStatus("Saved. Other people will see it after the site updates.");
}

document.getElementById("add-task").addEventListener("submit", async (event) => {
  event.preventDefault();
  const timeFrom = document.getElementById("task-from");
  const timeTo = document.getElementById("task-to");
  const title = document.getElementById("task-title");
  const udaraResponsible = document.getElementById("udara-responsible");
  const udaraPeople = document.getElementById("udara-people");
  const shainyResponsible = document.getElementById("shainy-responsible");
  const shainyPeople = document.getElementById("shainy-people");
  tasks.push({
    id: Date.now().toString(),
    timeFrom: timeFrom.value,
    timeTo: timeTo.value,
    title: title.value.trim(),
    done: false,
    doneBy: "",
    updated: Date.now(),
    rows: [
      { side: "Udara's side", responsible: udaraResponsible.value.trim(), people: udaraPeople.value.trim() },
      { side: "Shainy's side", responsible: shainyResponsible.value.trim(), people: shainyPeople.value.trim() }
    ]
  });
  event.target.reset();
  render();
  await publish();
});

document.getElementById("save-duties").addEventListener("click", () => publish());

document.getElementById("token-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const tokenInput = document.getElementById("github-token");
  const token = tokenInput.value.trim();
  if (!token) return;
  localStorage.setItem(TOKEN_KEY, token);
  tokenInput.value = "";
  setStatus("Token saved. Saving the current list.");
  await publish();
});

async function start() {
  tasks = localTasks();
  render();
  const remote = await readRemote();
  if (remote) merge(remote);
  render();
  if (!canEdit) {
    document.getElementById("add-task").hidden = true;
    document.getElementById("token-form").hidden = true;
    document.getElementById("save-duties").hidden = true;
    document.querySelector(".lead").textContent = "You can mark a task done. Udara and Shainy can edit or delete tasks.";
    return;
  }
  if (!localStorage.getItem(TOKEN_KEY)) {
    setStatus("Add the GitHub token once on this browser so saved tasks are stored for everyone.");
  }
}

start();
