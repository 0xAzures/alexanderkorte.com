(() => {
  const key = "ak:zero-employee-blueprint:v1";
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
  const completed = boxes => boxes.filter(box => box.checked);
  let unsaved = false;

  function render() {
    const total = completed(items).length;
    const pending = items.find(box => !box.checked);
    const target = pending ? "#schritt-" + pending.value : "#abschluss";
    select("progress").value = total;
    select("#status").textContent = total + " von " + items.length + " Schritten erledigt";
    phases.forEach(({link, boxes}) => {
      link.querySelector(".count").textContent = completed(boxes).length + "/" + boxes.length;
    });
    next.href = target;
    next.textContent = pending ? "Zu Schritt " + pending.value + " ↓" : "Zum Abschluss ↓";
    start.href = total ? target : "#beispiel";
    start.firstElementChild.textContent = !total ? "Mit einem Beispiel starten" :
      pending ? "Checkliste fortsetzen" : "Zum Abschluss";
    select("#abschluss h2").textContent = pending ?
      "Dein erster Probeauftrag" : "Alle 16 Punkte erledigt. Jetzt kommt der Probelauf.";
    items.forEach(box => {
      const button = box.closest("li").querySelector(".mark");
      button.textContent = box.checked ? "Häkchen entfernen" : "Schritt abhaken";
    });
    reset.hidden = !total;
    save.textContent = unsaved ? "Speichern nicht möglich. Änderungen gelten nur auf dieser Seite." : normalMessage;
  }

  function restore() {
    try {
      const data = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(data)) items.forEach(box => box.checked = data.includes(box.value));
      unsaved = false;
    } catch {
      unsaved = true;
    }
    render();
  }

  function persist() {
    const checked = completed(items).map(box => box.value);
    try {
      if (checked.length) localStorage.setItem(key, JSON.stringify(checked));
      else localStorage.removeItem(key);
      unsaved = false;
    } catch {
      unsaved = true;
    }
    render();
  }

  const copy = select("#copy");
  copy.hidden = false;
  copy.addEventListener("click", async () => {
    const example = select("#beispieltext");
    try {
      await navigator.clipboard.writeText(example.textContent);
      select("#copied").textContent = "Kopiert.";
    } catch {
      example.focus();
      window.getSelection().selectAllChildren(example);
      select("#copied").textContent = "Bitte den markierten Text kopieren.";
    }
  });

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
  select(".try").addEventListener("click", () => {
    select("#schritt-13 details").open = true;
  });
  items.forEach(box => {
    const mark = box.closest("li").querySelector(".mark");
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

  items.forEach(box => box.addEventListener("change", persist));
  reset.addEventListener("click", () => {
    if (!window.confirm("Alle Häkchen dieser Checkliste in diesem Browser löschen?")) return;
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
