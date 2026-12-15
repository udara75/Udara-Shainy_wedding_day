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

  const REPO = "udara75/Udara-Shainy_wedding_day";
  const FILE = "access.json";
  const BIN = "https://api.npoint.io/55bac8dcd9f7f9de5149";
  const LOCAL_KEY = "weddingAccessLists";

  let lists = cloneDefaults();
  let savedAt = 0;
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

  function remember() {
    localStorage.setItem(LOCAL_KEY, JSON.stringify({ updated: savedAt, lists: lists }));
  }

  function localSaved() {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null");
      if (saved && saved.lists && typeof saved.lists === "object") return saved;
    } catch (error) {
      /* keep the built-in list */
    }
    return null;
  }

  function unwrap(data) {
    if (!data || typeof data !== "object") return null;
    if (data.lists && typeof data.lists === "object") {
      return { updated: Number(data.updated) || 0, lists: data.lists };
    }
    if (Array.isArray(data["guests.html"]) || Array.isArray(data["timeline.html"])) {
      return { updated: 0, lists: data };
    }
    return null;
  }

  async function fetchAccessJson() {
    const sources = [
      BIN + "?t=" + Date.now(),
      "access.json?t=" + Date.now(),
      "https://raw.githubusercontent.com/" + REPO + "/main/" + FILE + "?t=" + Date.now()
    ];
    for (const url of sources) {
      try {
        const response = await fetch(url, { cache: "no-store" });
        if (!response.ok) continue;
        const packed = unwrap(await response.json());
        if (packed) return packed;
      } catch (_) {
        /* try next source */
      }
    }
    return null;
  }

  async function loadLists() {
    const local = localSaved();
    const remote = await fetchAccessJson();
    const chosen = local && (!remote || local.updated > remote.updated) ? local : remote;
    if (!chosen) return;
    savedAt = chosen.updated || 0;
    mergeRemote(chosen.lists);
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

  async function publish(status) {
    let saved;
    try {
      savedAt = Date.now();
      remember();
      saved = await fetch(BIN, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updated: savedAt, lists: lists })
      });
    } catch (error) {
      status.textContent = "Could not save the shared list. Check the connection and try again.";
      return false;
    }
    if (!saved.ok) {
      status.textContent = "Could not save the shared list. Try again.";
      return false;
    }
    status.textContent = "Saved. Other people see the new names when they refresh.";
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
      status.textContent = "Reloaded the shared list.";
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
        status.textContent = "Could not save. Check the connection and try again.";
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