(() => {
  const key = "ak:blueprint:" + document.querySelector("main").dataset.guide + ":v3";
  const skipped = new Set();
  const resolved = box => box.checked || skipped.has(box.value);
  const select = selector => document.querySelector(selector);
  const items = [...document.querySelectorAll(".phase input[type=checkbox]")];
  const phases = [...document.querySelectorAll(".phase")].map(section => ({
    section,
    link: select('aside a[href="#' + section.id + '"]'),
    boxes: [...section.querySelectorAll("input")]
  }));
  const start = select(".start");
  const next = select("#next");
  const reset = select("#reset");
  const save = select("#save");
  const normalMessage = save.textContent;
  const completed = boxes => boxes.filter(resolved);
  let unsaved = false;

  function render() {
    const total = completed(items).length;
    const pending = items.find(box => !resolved(box));
    const target = pending ? "#schritt-" + pending.value : "#abschluss";
    select("progress").value = total;
    select("#status").textContent = skipped.size
      ? (total - skipped.size) + " erledigt · " + skipped.size + " übersprungen"
      : total + " von " + items.length + " Schritten erledigt";
    phases.forEach(({link, boxes}) => {
      link.querySelector(".count").textContent = completed(boxes).length + "/" + boxes.length;
    });
    next.href = target;
    next.textContent = pending ? "Zu Schritt " + pending.value + " ↓" : "Zum Abschluss ↓";
    start.href = total ? target : "#beispiel";
    start.firstElementChild.textContent = !total ? "Mit einem Beispiel starten" :
      pending ? "Checkliste fortsetzen" : "Zum Abschluss";
    items.forEach(box => {
      const row = box.closest("li");
      const button = row.querySelector(".mark");
      const skip = row.querySelector(".skip");
      if (skip) {
        const ignored = skipped.has(box.value);
        skip.hidden = box.checked;
        skip.setAttribute("aria-pressed", String(ignored));
        skip.textContent = ignored ? "Übersprungen · wieder aufnehmen" : "Überspringen";
        row.classList.toggle("skipped", ignored);
      }
      button.textContent = box.checked ? "Häkchen entfernen" : "Schritt abhaken";
    });
    reset.hidden = !total;
    save.textContent = unsaved ? "Speichern nicht möglich. Änderungen gelten nur auf dieser Seite." : normalMessage;
  }

  function restore() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(data)) {
        skipped.clear();
        items.forEach(box => {
          box.checked = data.includes(box.value);
          if (!box.checked && data.includes("skip:" + box.value) && box.closest("li").querySelector(".skip")) {
            skipped.add(box.value);
          }
        });
      }
      unsaved = false;
    } catch {
      unsaved = true;
    }
    render();
  }

  function persist() {
    const checked = completed(items).map(box => box.checked ? box.value : "skip:" + box.value);
    try {
      if (checked.length) localStorage.setItem(key, JSON.stringify(checked));
      else localStorage.removeItem(key);
      unsaved = false;
    } catch {
      unsaved = true;
    }
    render();
  }

  const guides = [...document.querySelectorAll(".phase details")];
  const expand = select("#expand");
  function syncExpand() {
    expand.textContent = guides.every(guide => guide.open) ?
      "Alle Erklärungen schließen" : "Alle Erklärungen öffnen";
  }
  expand.hidden = false;
  expand.addEventListener("click", () => {
    const open = !guides.every(guide => guide.open);
    guides.forEach(guide => guide.open = open);
    syncExpand();
  });
  guides.forEach(guide => guide.addEventListener("toggle", syncExpand));
  items.forEach(box => {
    const mark = box.closest("li").querySelector(".mark");
    const skip = box.closest("li").querySelector(".skip");
    if (skip) {
      skip.addEventListener("click", () => {
        if (skipped.has(box.value)) skipped.delete(box.value);
        else skipped.add(box.value);
        persist();
      });
    }
    box.addEventListener("change", () => {
      skipped.delete(box.value);
      persist();
    });
    mark.hidden = false;
    mark.addEventListener("click", () => box.click());
  });

  // Include all instructions in printouts, then restore the reading position.
  let printState;
  window.addEventListener("beforeprint", () => {
    if (printState) return;
    printState = guides.map(guide => guide.open);
    guides.forEach(guide => guide.open = true);
  });
  window.addEventListener("afterprint", () => {
    if (!printState) return;
    guides.forEach((guide, index) => guide.open = printState[index]);
    printState = null;
  });

  reset.addEventListener("click", () => {
    if (!window.confirm("Den Fortschritt dieser Liste in diesem Browser zurücksetzen?")) return;
    skipped.clear();
    items.forEach(box => box.checked = false);
    persist();
    next.focus({preventScroll: true});
  });
  select("#print").addEventListener("click", () => window.print());
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) restore();
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted && !unsaved) restore();
  });

  // Mark the section at the top of the reading area.
  let current;
  function showSection() {
    const active = phases.filter(({section}) => section.getBoundingClientRect().top <= 150).pop();
    if (active === current) return;
    if (current) current.link.removeAttribute("aria-current");
    if (active) active.link.setAttribute("aria-current", "location");
    current = active;
  }
  window.addEventListener("scroll", showSection, {passive: true});
  window.addEventListener("resize", showSection);
  restore();
  select(".tracker").hidden = false;
  select("#print").hidden = save.hidden = false;
  showSection();
})();
