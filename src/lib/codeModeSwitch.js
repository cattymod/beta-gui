const ID = "block-mode-switcher";

const TARGET =
  'ul.react-tabs_react-tabs__tab-list_17Wee.gui_tab-list_87TYM[role="tablist"]';

const CSS = `
#${ID} {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: 8px;
  flex-shrink: 0;
}

#${ID} button {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--bms-icon-color);
  cursor: pointer;
  opacity: .48;
  transition: background .15s, opacity .15s;
}

#${ID} button.active {
  opacity: 1;
  background: var(--bms-active-bg);
}

#${ID} button:hover {
  opacity: 1;
  background: var(--bms-hover-bg);
}

#${ID} svg {
  width: 24px;
  height: 24px;
}

#${ID} img {
  width: 20px;
  height: 20px;
  object-fit: contain;
  filter: var(--bms-image-filter);
}
`;

let observer;
let themeTimer;
let styleElement;

function updateTheme() {
  let theme = null;

  try {
    const data = JSON.parse(
      localStorage.getItem("tw:theme") || "{}"
    );
    theme = data.gui;
  } catch (error) {}

  const dark =
    theme === "dark" ||
    theme === "midnight" ||
    (!["light", "dark", "midnight"].includes(theme) &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  const root = document.documentElement;

  root.style.setProperty("--bms-icon-color", dark ? "#fff" : "#333");

  root.style.setProperty(
    "--bms-image-filter",
    dark ? "brightness(0) invert(1)" : "brightness(0) invert(.2)"
  );

  root.style.setProperty(
    "--bms-active-bg",
    dark ? "rgba(255,255,255,.13)" : "rgba(0,0,0,.10)"
  );

  root.style.setProperty(
    "--bms-hover-bg",
    dark ? "rgba(255,255,255,.10)" : "rgba(0,0,0,.07)"
  );
}

function install() {
  document.querySelectorAll(TARGET).forEach((ul) => {
    if (ul.querySelector(`#${ID}`)) return;

    const lastTab = Array.from(ul.children)
      .filter((element) => element.matches("li[role='tab']"))
      .at(-1);

    if (!lastTab) return;

    const switcher = document.createElement("div");
    switcher.id = ID;

    switcher.innerHTML = `
      <button
        class="active"
        type="button"
        title="Stacking Blocks"
        aria-label="Stacking Blocks"
        aria-pressed="true"
      >
        <svg xmlns="http://www.w3.org/2000/svg"
          width="24" height="24" viewBox="0 0 24 24"
          fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round"
          stroke-linejoin="round">
          <path d="M19 5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-5.586a1 1 0 0 0-.707.293l-1.414 1.414a1 1 0 0 1-.707.293H8.414a1 1 0 0 1-.707-.293l-1.414-1.414A1 1 0 0 0 5.586 20H5a2 2 0 0 1-2-2V5.286c0-.394.11-.785.36-1.09a6 6 0 0 1 9.168-.133C12.996 4.6 13.637 5 14.35 5z"/>
          <path d="M21 12h-7.586a1 1 0 0 0-.707.293l-1.414 1.414a1 1 0 0 1-.707.293H8.414a1 1 0 0 1-.707-.293l-1.414-1.414A1 1 0 0 0 5.586 12H3"/>
        </svg>
      </button>

      <button
        type="button"
        title="Horizontal Blocks"
        aria-label="Horizontal Blocks"
        aria-pressed="false"
      >
        <img
          src="https://jr.cattymod.app/app/inapp/images/gohome.png"
          alt=""
        >
      </button>

      <button
        type="button"
        title="Text Coding"
        aria-label="Text Coding"
        aria-pressed="false"
      >
        <svg xmlns="http://www.w3.org/2000/svg"
          width="24" height="24" viewBox="0 0 24 24"
          fill="none" stroke="currentColor"
          stroke-width="2" stroke-linecap="round"
          stroke-linejoin="round"
          class="lucide lucide-code-xml preview-icon">
          <path d="m18 16 4-4-4-4"/>
          <path d="m6 8-4 4 4 4"/>
          <path d="m14.5 4-5 16"/>
        </svg>
      </button>
    `;

    const [stack, horizontal, textCoding] = switcher.children;

    stack.addEventListener("click", () => {
      stack.classList.add("active");
      horizontal.classList.remove("active");
      textCoding.classList.remove("active");

      stack.setAttribute("aria-pressed", "true");
      horizontal.setAttribute("aria-pressed", "false");
      textCoding.setAttribute("aria-pressed", "false");
    });

    horizontal.addEventListener("click", () => {
      window.location.href = "https://jr.cattymod.app";
    });

    textCoding.addEventListener("click", () => {
      window.location.href = "https://code.cattymod.app";
    });

    lastTab.after(switcher);
  });
}

export function initCodeModeSwitch() {
  destroyCodeModeSwitch();

  // Do not initialize if the setting is disabled.
  if (localStorage.getItem("cattymod:codeModeSwitch") === "false") {
    return;
  }

  styleElement = document.createElement("style");
  styleElement.id = `${ID}-style`;
  styleElement.textContent = CSS;
  document.head.appendChild(styleElement);

  updateTheme();
  install();

  observer = new MutationObserver(() => {
    install();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  themeTimer = setInterval(() => {
    updateTheme();
    install();
  }, 250);
}

export function destroyCodeModeSwitch() {
  observer?.disconnect();
  observer = null;

  if (themeTimer) {
    clearInterval(themeTimer);
    themeTimer = null;
  }

  document.getElementById(ID)?.remove();
  document.getElementById(`${ID}-style`)?.remove();

  styleElement = null;
}
