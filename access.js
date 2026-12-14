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

  let lists = cloneDefaults();
  let fileSha = "";
  let loading = null;

  const dutiesOff = ["Grandeezza", "VMASTER", "Senuri-Deco", "WIFI music"];

  function cloneDefaults() {
    const out = {};
    Object.keys(defaults).forEach((file) => {
      out[file] = defaults[file].slice();
    });
    return out;
  }

  function sanitizeList(file, raw) {
    if (!Array.isArray(raw)) return defaults[file].slice();
    const allowed = new Set(people);
    const seen = new Set();
    const out = [];
    raw.forEach((name) => {
      if (!allowed.has(name) || seen.has(name)) return;
      seen.add(name);
      out.push(name);
    });
    if (!out.includes("Udara")) out.unshift("Udara");
    return out;
  }

  function mergeRemote(data) {
    lists = cloneDefaults();
    if (!data || typeof data !== "object") return;
    Object.keys(defaults).forEach((file) => {
      if (Array.isArray(data[file])) lists[file] = sanitizeList(file, data[file]);
    });
  }

  async function fetchAccessJson() {
    const sources = [
      "access.json?t=" + Date.now(),
      "https://raw.githubusercontent.com/" + REPO + "/main/" + FILE + "?t=" + Date.now()
    ];
    for (const url of sources) {
      try {
        const response = await fetch(url);
        if (!response.ok) continue;
        return await response.json();
      } catch (_) {
        /* try next source */
      }
    }
    return null;
  }

  async function loadLists() {
    mergeRemote(await fetchAccessJson());
  }

  const readyPromise = (loading = loadLists());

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

  async function fetchFileSha(token) {
    const current = await fetch("https://api.github.com/repos/" + REPO + "/contents/" + FILE, {
      headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" }
    });
    if (!current.ok) return "";
    return (await current.json()).sha || "";
  }

  async function publish(status, retry = true) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      status.textContent =
        "Add the GitHub token once on this browser, then save again. That is what updates the list for everyone else.";
      return false;
    }

    fileSha = await fetchFileSha(token);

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
      if (saved.status === 409 && retry) {
        return publish(status, false);
      }
      let detail = "";
      try {
        const err = await saved.json();
        if (err && err.message) detail = " (" + err.message + ")";
      } catch (_) {}
      status.textContent = "Could not save. Check that the token can edit this repository." + detail;
      return false;
    }

    fileSha = (await saved.json()).content.sha;
    status.textContent = "Saved. Others see the new names after they refresh the site (wait ~1 min on GitHub Pages).";
    return true;
  }

  function setListForFile(file, chosen) {
    if (!lists) lists = cloneDefaults();
    lists[file] = people.filter((person) => chosen.has(person));
    if (!lists[file].includes("Udara")) lists[file].unshift("Udara");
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
    const inputs = [];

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
        chosen.add("Udara");
        current.textContent = people.every((name) => chosen.has(name))
          ? "Everyone"
          : [...chosen].join(", ");
      });
      inputs.push(input);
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
      tokenInput.placeholder = "GitHub token (same as Questions page)";
      const tokenButton = document.createElement("button");
      tokenButton.type = "button";
      tokenButton.className = "quiet";
      tokenButton.textContent = "Save token on this browser";
      tokenButton.addEventListener("click", () => {
        const token = tokenInput.value.trim();
        if (!token) return;
        localStorage.setItem(TOKEN_KEY, token);
        tokenInput.value = "";
        status.textContent = "Token saved. Tick names, then click Save names.";
      });
      box.append(tokenInput, tokenButton);
    }

    const reloadButton = document.createElement("button");
    reloadButton.type = "button";
    reloadButton.className = "quiet";
    reloadButton.textContent = "Reload from site";
    reloadButton.addEventListener("click", async () => {
      status.textContent = "Loading…";
      await loadLists();
      const fresh = new Set(allowed(file));
      chosen.clear();
      fresh.forEach((name) => chosen.add(name));
      inputs.forEach((input) => {
        input.checked = fresh.has(input.value);
      });
      current.textContent = label(file);
      status.textContent = "Reloaded. Checkboxes now match access.json on the site.";
    });

    const save = document.createElement("button");
    save.type = "button";
    save.textContent = "Save names";
    save.addEventListener("click", async () => {
      await loading;
      setListForFile(file, chosen);
      status.textContent = "Saving…";
      save.disabled = true;
      try {
        const ok = await publish(status);
        if (ok) {
          current.textContent = label(file);
        }
      } catch (error) {
        status.textContent = "Could not save. Check the connection and the token.";
      } finally {
        save.disabled = false;
      }
    });

    box.append(reloadButton, save, status);

    const back = main.querySelector(".back");
    if (back) back.insertAdjacentElement("afterend", box);
    else main.prepend(box);
  }

  return {
    can,
    label,
    mount,
    ready: () => readyPromise,
    reload: loadLists,
    getLists: () => lists
  };
})();