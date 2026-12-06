(() => {
  const storageKey = "appearance";
  const root = document.documentElement;

  function applyTheme(theme) {
    if (theme === "light" || theme === "dark") {
      root.dataset.theme = theme;
    } else {
      delete root.dataset.theme;
    }
  }

  function readTheme() {
    try {
      applyTheme(localStorage.getItem(storageKey));
    } catch {
      // The system preference remains available when storage is blocked.
    }
  }

  readTheme();

  document.addEventListener("DOMContentLoaded", () => {
    const control = document.querySelector(".theme-control");
    const options = control.querySelectorAll("input");
    const syncControl = () => {
      const theme = root.dataset.theme || "system";
      options.forEach((option) => {
        option.checked = option.value === theme;
      });
    };

    syncControl();
    control.hidden = false;

    control.addEventListener("change", (event) => {
      const theme = event.target.value;
      applyTheme(theme);
      try {
        if (theme === "system") {
          localStorage.removeItem(storageKey);
        } else {
          localStorage.setItem(storageKey, theme);
        }
      } catch {
        // The current page still uses the selected theme.
      }
    });

    window.addEventListener("pageshow", (event) => {
      if (event.persisted) {
        readTheme();
        syncControl();
      }
    });

    window.addEventListener("storage", (event) => {
      if (event.storageArea === localStorage &&
          (event.key === storageKey || event.key === null)) {
        readTheme();
        syncControl();
      }
    });
  });
})();
