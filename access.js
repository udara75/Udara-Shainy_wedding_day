const WeddingAccess = (() => {
  const people = [
    "Udara", "Shainy", "Grandeezza", "VMASTER", "Senuri-Deco", "WIFI music",
    "Naveen", "Roshen", "Sewwandi", "Shehan", "Sandani", "Dilki", "Udari",
    "Shashik", "Samith", "Ruchira", "Ruwan", "Sanda", "Dulitha"
  ];

  const everyone = people.slice();
  const defaults = {
    "decorations.html": everyone,
    "guests.html": ["Udara", "Shainy", "Grandeezza"],
    "menu.html": ["Udara", "Shainy", "Grandeezza", "Roshen", "Shehan", "Shashik"],
    "timeline.html": everyone,
    "saxophone.html": ["Udara", "Shainy", "Naveen", "Ruwan", "Grandeezza", "WIFI music"],
    "questions.html": ["Udara", "Shainy"],
    "band.html": ["Udara", "Shainy", "Naveen", "Ruwan", "Grandeezza", "WIFI music"],
    "duties.html": [
      "Udara", "Shainy", "Naveen", "Roshen", "Sewwandi", "Shehan", "Sandani",
      "Dilki", "Udari", "Shashik", "Samith", "Ruchira", "Ruwan", "Sanda", "Dulitha"
    ]
  };

  const TOKEN_KEY = "weddingGithubToken";
  const REPO = "udara75/Udara-Shainy_wedding_day";
  const FILE = "access.json";

  let lists = null;
  let fileSha = "";

  const readyPromise = fetch("access.json?t=" + Date.now())
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      if (data && typeof data === "object") lists = data;
    })
    .catch(() => {});

  const dutiesOff = ["Grandeezza", "VMASTER", "Senuri-Deco", "WIFI music"];

  function allowed(file) {
    let list = (lists && lists[file]) || defaults[file] || [];
    if (file === "duties.html") list = list.filter((name) => !dutiesOff.includes(name));
    return list.includes("Udara") ? list.slice() : ["Udara"].concat(list);
  }

  function can(file, name) {
    return Boolean(name) && allowed(file).includes(name);
  }

  function label(file) {
    const list = allowed(file);
    if (people.every((person) => list.includes(person))) return "Everyone";
    return list.join(", ");
  }

  function encode(data) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(data, null, 2) + "\n")));
  }

  async function publish(status) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      status.textContent = "Add the GitHub token once on this browser, then save again. That is what updates the list for everyone else.";
      return;
    }
    const current = await fetch("https://api.github.com/repos/" + REPO + "/contents/" + FILE, {
      headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" }
    });
    if (current.ok) fileSha = (await current.json()).sha;
    const body = {
      message: "Update who can open each page",
      content: encode(lists),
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
      status.textContent = "Could not save. Check that the token can edit this repository.";
      return;
    }
    fileSha = (await saved.json()).content.sha;
    status.textContent = "Saved. Other people will see the new names after the site updates.";
  }

  function mount(file) {
    if (sessionStorage.getItem("weddingUser") !== "Udara") return;
    const main = document.querySelector("main");
    if (!main || document.getElementById("access-box")) return;

    const box = document.createElement("section");
    box.id = "access-box";
    box.className = "access-box";

    const title = document.createElement("p");
    title.className = "kicker";
    title.textContent = "Who can open this page";
    box.appendChild(title);

    const current = document.createElement("p");
    current.className = "access-now";
    current.textContent = label(file);
    box.appendChild(current);

    const chosen = new Set(allowed(file));
    people.forEach((person) => {
      const row = document.createElement("label");
      row.className = "access-person";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.value = person;
      input.checked = chosen.has(person);
      input.disabled = person === "Udara";
      input.addEventListener("change", () => {
        if (input.checked) chosen.add(person);
        else chosen.delete(person);
        current.textContent = people.every((name) => chosen.has(name))
          ? "Everyone"
          : [...chosen].join(", ");
      });
      row.append(input, document.createTextNode(person));
      box.appendChild(row);
    });

    const status = document.createElement("p");
    status.className = "access-hint";
    status.setAttribute("role", "status");

    if (!localStorage.getItem(TOKEN_KEY)) {
      const tokenInput = document.createElement("input");
      tokenInput.type = "password";
      tokenInput.autocomplete = "off";
      tokenInput.placeholder = "GitHub token, same one as Questions";
      const tokenButton = document.createElement("button");
      tokenButton.type = "button";
      tokenButton.className = "quiet";
      tokenButton.textContent = "Save token on this browser";
      tokenButton.addEventListener("click", () => {
        const token = tokenInput.value.trim();
        if (!token) return;
        localStorage.setItem(TOKEN_KEY, token);
        tokenInput.value = "";
        status.textContent = "Token saved. Tick the names, then save the list.";
      });
      box.append(tokenInput, tokenButton);
    }

    const save = document.createElement("button");
    save.type = "button";
    save.textContent = "Save names";
    save.addEventListener("click", async () => {
      if (!lists) lists = {};
      lists[file] = people.filter((person) => chosen.has(person));
      status.textContent = "Saving…";
      try {
        await publish(status);
      } catch (error) {
        status.textContent = "Could not save. Check the connection and the token.";
      }
    });
    box.append(save, status);

    const back = main.querySelector(".back");
    if (back) back.insertAdjacentElement("afterend", box);
    else main.prepend(box);
  }

  return { can, label, mount, ready: () => readyPromise };
})();
