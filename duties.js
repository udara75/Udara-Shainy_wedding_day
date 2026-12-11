const KEY = "weddingDuties";
const openBox = document.getElementById("open");
const doneBox = document.getElementById("done");
const me = sessionStorage.getItem("weddingUser") || "Someone";

const tasks = [
  { id: "sample-1", person: "Udara", title: "Sample task", detail: "Replace this with a real duty." }
];

function loadMarks() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch (error) {
    return {};
  }
}

let marks = loadMarks();

function emptyNote(text) {
  const note = document.createElement("p");
  note.className = "lead";
  note.textContent = text;
  return note;
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(marks));
}

function card(task, mark) {
  const block = document.createElement("article");
  block.className = "qa-card";
  const title = document.createElement("p");
  title.className = "qa-q";
  title.textContent = task.title;
  const detail = document.createElement("p");
  detail.textContent = task.detail;
  const owner = document.createElement("p");
  owner.className = "access-hint";
  owner.textContent = "Responsible: " + task.person;
  block.append(title, detail, owner);

  if (mark && mark.done) {
    const who = document.createElement("p");
    who.className = "access-hint";
    who.textContent = "Marked done by " + mark.by;
    const undo = document.createElement("button");
    undo.type = "button";
    undo.className = "quiet";
    undo.textContent = "Mark not done";
    undo.addEventListener("click", () => {
      delete marks[task.id];
      save();
      render();
    });
    block.append(who, undo);
    return block;
  }

  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Mark done";
  button.addEventListener("click", () => {
    marks[task.id] = { done: true, by: me };
    save();
    render();
  });
  block.append(button);
  return block;
}

function render() {
  openBox.replaceChildren();
  doneBox.replaceChildren();
  const open = tasks.filter((task) => !(marks[task.id] && marks[task.id].done));
  const done = tasks.filter((task) => marks[task.id] && marks[task.id].done);
  if (!open.length) openBox.appendChild(emptyNote("Nothing left to do."));
  if (!done.length) doneBox.appendChild(emptyNote("Nothing marked done yet."));
  open.forEach((task) => openBox.appendChild(card(task, marks[task.id])));
  done.forEach((task) => doneBox.appendChild(card(task, marks[task.id])));
}

render();
