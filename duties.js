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

function table(task) {
  const wrap = document.createElement("div");
  wrap.className = "duty-wrap";
  const grid = document.createElement("table");
  grid.className = "duty-table";
  const head = document.createElement("thead");
  const headRow = document.createElement("tr");
  ["Side", "Responsible", "People on this task"].forEach((text) => {
    const cell = document.createElement("th");
    cell.textContent = text;
    headRow.appendChild(cell);
  });
  head.appendChild(headRow);
  const body = document.createElement("tbody");
  task.rows.forEach((row) => {
    const line = document.createElement("tr");
    const side = document.createElement("td");
    side.textContent = row.side;
    const responsible = document.createElement("td");
    responsible.appendChild(field(row.responsible, (value) => { row.responsible = value; }));
    const people = document.createElement("td");
    people.appendChild(field(row.people, (value) => { row.people = value; }));
    line.append(side, responsible, people);
    body.appendChild(line);
  });
  grid.append(head, body);
  wrap.appendChild(grid);
  return wrap;
}

function card(task) {
  const block = document.createElement("article");
  block.className = "qa-card";
  const title = document.createElement("p");
  title.className = "qa-q";
  title.appendChild(field(task.title, (value) => { task.title = value; }));
  block.append(title, table(task));

  if (task.done) {
    const who = document.createElement("p");
    who.className = "access-hint";
    who.textContent = "Marked done by " + task.doneBy;
    const undo = document.createElement("button");
    undo.type = "button";
    undo.className = "quiet";
    undo.textContent = "Mark not done";
    undo.addEventListener("click", async () => {
      task.done = false;
      task.doneBy = "";
      render();
      await publish();
    });
    block.append(who, undo);
    return block;
  }

  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Mark done";
  button.addEventListener("click", async () => {
    task.done = true;
    task.doneBy = me;
    render();
    await publish();
  });
  block.append(button);
  return block;
}

function render() {
  openBox.replaceChildren();
  doneBox.replaceChildren();
  const open = tasks.filter((task) => !task.done);
  const done = tasks.filter((task) => task.done);
  if (!open.length) openBox.appendChild(emptyNote("Nothing left to do."));
  if (!done.length) doneBox.appendChild(emptyNote("Nothing marked done yet."));
  open.forEach((task) => openBox.appendChild(card(task)));
  done.forEach((task) => doneBox.appendChild(card(task)));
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
