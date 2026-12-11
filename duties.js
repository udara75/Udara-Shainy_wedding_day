const TOKEN_KEY = "weddingGithubToken";
const REPO = "udara75/Udara-Shainy_wedding_day";
const FILE = "duties.json";
const openBox = document.getElementById("open");
const doneBox = document.getElementById("done");
const status = document.getElementById("save-status");
const me = sessionStorage.getItem("weddingUser") || "Someone";

let tasks = [];
let fileSha = "";

function setStatus(text) {
  status.textContent = text;
}

function emptyNote(text) {
  const note = document.createElement("p");
  note.className = "lead";
  note.textContent = text;
  return note;
}

function field(value, onInput) {
  const input = document.createElement("input");
  input.value = value;
  input.addEventListener("input", () => onInput(input.value));
  return input;
}

function cell(node) {
  const box = document.createElement("td");
  box.appendChild(node);
  return box;
}

function taskRow(task) {
  const line = document.createElement("tr");
  const udara = task.rows[0] || { responsible: "", people: "" };
  const shainy = task.rows[1] || { responsible: "", people: "" };
  line.append(
    cell(field(task.title, (value) => { task.title = value; })),
    cell(field(udara.responsible, (value) => { udara.responsible = value; })),
    cell(field(udara.people, (value) => { udara.people = value; })),
    cell(field(shainy.responsible, (value) => { shainy.responsible = value; })),
    cell(field(shainy.people, (value) => { shainy.people = value; }))
  );

  const action = document.createElement("td");
  if (task.done) {
    action.textContent = "Done by " + task.doneBy;
    const undo = document.createElement("button");
    undo.type = "button";
    undo.className = "quiet";
    undo.textContent = "Undo";
    undo.addEventListener("click", async () => {
      task.done = false;
      task.doneBy = "";
      render();
      await publish();
    });
    action.appendChild(undo);
  } else {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Mark done";
    button.addEventListener("click", async () => {
      task.done = true;
      task.doneBy = me;
      render();
      await publish();
    });
    action.appendChild(button);
  }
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
  ["Task", "Udara responsible", "Udara people", "Shainy responsible", "Shainy people", ""].forEach((text) => {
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

function render() {
  openBox.replaceChildren();
  doneBox.replaceChildren();
  const open = tasks.filter((task) => !task.done);
  const done = tasks.filter((task) => task.done);
  if (!open.length) openBox.appendChild(emptyNote("Nothing left to do."));
  else openBox.appendChild(board(open));
  if (!done.length) doneBox.appendChild(emptyNote("Nothing marked done yet."));
  else doneBox.appendChild(board(done));
}

function encode(data) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(data, null, 2) + "\n")));
}

async function publish() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) {
    setStatus("Saved on this screen only. Add the GitHub token, then save, so other people can see it.");
    return;
  }
  setStatus("Saving…");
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
    setStatus("Could not save. Check that the token can edit this repository.");
    return;
  }
  fileSha = (await saved.json()).content.sha;
  setStatus("Saved. Other people will see it after the site updates.");
}

document.getElementById("add-task").addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = document.getElementById("task-title");
  const udaraResponsible = document.getElementById("udara-responsible");
  const udaraPeople = document.getElementById("udara-people");
  const shainyResponsible = document.getElementById("shainy-responsible");
  const shainyPeople = document.getElementById("shainy-people");
  tasks.push({
    id: Date.now().toString(),
    title: title.value.trim(),
    done: false,
    doneBy: "",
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
  try {
    const response = await fetch(FILE + "?t=" + Date.now());
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data)) tasks = data;
    }
  } catch (error) {
    tasks = [];
  }
  render();
  if (!localStorage.getItem(TOKEN_KEY)) {
    setStatus("Add the GitHub token once on this browser so saved tasks are stored for everyone.");
  }
}

start();
