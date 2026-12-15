const downloadButton = document.getElementById("download-booklet");

function itemsFrom(list) {
  return [...list.querySelectorAll(":scope > li")].map((item) => ({
    time: (item.querySelector("time") || {}).textContent || "",
    title: (item.querySelector("strong") || {}).textContent || "",
    note: (item.querySelector(".aside") || {}).textContent || "",
    steps: [...item.querySelectorAll(".steps li")].map((step) => step.textContent.trim())
  }));
}

async function loadPlan() {
  const html = await fetch("timeline.html?t=" + Date.now()).then((response) => response.text());
  const doc = new DOMParser().parseFromString(html, "text/html");
  const lists = [...doc.querySelectorAll("ol.timeline")];
  return {
    evening: itemsFrom(lists[0]),
    service: lists[1] ? itemsFrom(lists[1]) : []
  };
}

async function loadSeating() {
  const text = await fetch("guests.js?t=" + Date.now()).then((response) => response.text());
  const start = text.indexOf("const seating = ");
  const end = text.indexOf("const detail");
  const body = text.slice(start + "const seating = ".length, end).trim().replace(/;$/, "");
  return Function("return " + body)();
}

downloadButton.addEventListener("click", async () => {
  downloadButton.disabled = true;
  const previous = downloadButton.textContent;
  downloadButton.textContent = "Preparing PDF…";
  try {
    const { jsPDF } = window.jspdf;
    const plan = await loadPlan();
    const seating = await loadSeating();
    const pdf = new jsPDF({ unit: "pt", format: "a4" });
    const ink = [60, 42, 85];
    const muted = [109, 91, 134];
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const left = 48;
    const right = pageWidth - 48;
    let y = 56;

    function newPage() {
      pdf.addPage();
      y = 56;
    }

    function room(height) {
      if (y + height > pageHeight - 48) newPage();
    }

    function heading(text) {
      room(36);
      pdf.setFont("times", "bold");
      pdf.setFontSize(22);
      pdf.setTextColor(...ink);
      pdf.text(text, left, y);
      y += 8;
      pdf.setDrawColor(227, 215, 242);
      pdf.line(left, y, right, y);
      y += 22;
    }

    function eventLine(item) {
      const title = item.time + "   " + item.title;
      const notes = [];
      if (item.note) notes.push(item.note);
      item.steps.forEach((step, index) => notes.push((index + 1) + ".  " + step));
      const wrapped = notes.length
        ? pdf.splitTextToSize(notes.join("\n"), right - left - 8)
        : [];
      room(22 + wrapped.length * 13);
      pdf.setFont("times", "bold");
      pdf.setFontSize(13);
      pdf.setTextColor(...ink);
      pdf.text(title, left, y);
      y += 16;
      if (wrapped.length) {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(10);
        pdf.setTextColor(...muted);
        pdf.text(wrapped, left + 8, y);
        y += wrapped.length * 13 + 8;
      } else {
        y += 6;
      }
    }

    pdf.setFont("times", "bold");
    pdf.setFontSize(28);
    pdf.setTextColor(...ink);
    pdf.text("Shainy & Udara", left, y);
    y += 22;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(12);
    pdf.setTextColor(...muted);
    pdf.text("16 December 2026", left, y);
    y += 28;

    heading("Evening");
    plan.evening.forEach(eventLine);
    y += 8;
    heading("Service");
    plan.service.forEach(eventLine);

    newPage();
    heading("Guest list");
    Object.keys(seating).forEach((table) => {
      const seat = seating[table];
      const names = seat.people || [];
      if (!names.length) return;
      const label = (table === "Head" ? "Head table" : "Table " + table).replace(/\s*\(\d+\)/g, "");
      const group = seat.group ? "  ·  " + seat.group.replace(/\s*\(\d+\)/g, "") : "";
      const lines = pdf.splitTextToSize(names.join("\n"), right - left - 8);
      room(24 + lines.length * 13);
      pdf.setFont("times", "bold");
      pdf.setFontSize(14);
      pdf.setTextColor(...ink);
      pdf.text(label + group, left, y);
      y += 16;
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(40, 32, 58);
      pdf.text(lines, left + 8, y);
      y += lines.length * 13 + 14;
    });

    pdf.save("Shainy-and-Udara-timeline-and-guests.pdf");
  } catch (error) {
    downloadButton.textContent = "Could not create the PDF. Try again.";
    downloadButton.disabled = false;
    return;
  }
  downloadButton.disabled = false;
  downloadButton.textContent = previous;
});
