const file = location.pathname.split("/").pop() || "index.html";
const name = sessionStorage.getItem("weddingUser");

WeddingAccess.ready().then(() => {
  if (!WeddingAccess.can(file, name)) {
    location.replace("index.html");
    return;
  }
  document.body.hidden = false;
  const who = document.getElementById("who");
  if (who) who.textContent = name;
  WeddingAccess.mount(file);
});
