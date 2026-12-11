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
    "duties.html": everyone
  };

  function allowed(file) {
    const list = defaults[file] || [];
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

    const hint = document.createElement("p");
    hint.className = "access-hint";
    hint.textContent = "This is the shared list. A name saved only in one browser cannot open the page.";
    box.appendChild(hint);

    const back = main.querySelector(".back");
    if (back) back.insertAdjacentElement("afterend", box);
    else main.prepend(box);
  }

  return { can, label, mount };
})();
