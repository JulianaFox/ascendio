function mountViewSwitcher(scope, label, panels, savedView, onSelect) {
  const switcher = document.querySelector(`#${scope}-switcher`);
  switcher.append(document.querySelector("#view-switcher-template").content.cloneNode(true));
  const previous = switcher.querySelector(".view-switcher-prev");
  const next = switcher.querySelector(".view-switcher-next");
  const toggle = switcher.querySelector(".view-switcher-toggle");
  const options = switcher.querySelector(".view-switcher-options");
  const currentIcon = toggle.querySelector(".view-switcher-icon");
  const currentName = toggle.querySelector(".view-switcher-name");
  switcher.setAttribute("role", "group");
  switcher.setAttribute("aria-label", `${label} sections`);
  previous.setAttribute("aria-label", `Previous ${label} section`);
  next.setAttribute("aria-label", `Next ${label} section`);
  options.id = `${scope}-view-options`;
  toggle.setAttribute("aria-controls", options.id);

  let selected = -1;

  const views = Array.from(panels, (panel, index) => {
    const key = panel.id.slice(scope.length + 1);
    const name = panel.getAttribute("aria-label");
    const icon = `var(--${key}-icon, url("${new URL(mindspaceIcon(key), document.baseURI)}"))`;
    const option = document.createElement("button");
    const content = document.createElement("span");
    const optionIcon = document.createElement("span");
    option.type = "button";
    option.setAttribute("aria-controls", panel.id);
    optionIcon.className = "view-switcher-icon";
    optionIcon.setAttribute("aria-hidden", "true");
    optionIcon.style.setProperty("--view-icon", icon);
    content.className = "view-switcher-content";
    content.append(optionIcon, name);
    option.append(content);
    option.addEventListener("click", () => {
      choose(index);
      toggle.focus({ preventScroll: true });
      close();
    });
    options.append(option);
    return { key, name, icon, option, panel };
  });

  function setBadge(element,count) {
    if (count) element.dataset.pending = count;
    else delete element.dataset.pending;
  }

  function setPending(key,count) {
    const view = views.find(v => v.key === key);
    view.count = count;
    setBadge(view.option.querySelector(".view-switcher-content"),count);
    if (views[selected] === view) setBadge(toggle,count);
  }

  function select(index) {
    if (selected === index) return;
    selected = index;
    const { name, icon } = views[index];
    currentName.textContent = name;
    setBadge(toggle,views[index].count);
    currentIcon.style.setProperty("--view-icon", icon);
    views.forEach(({ option, panel }, viewIndex) => {
      const active = viewIndex === index;
      panel.classList.toggle("hidden", !active);
      if (active) option.setAttribute("aria-current", "true");
      else option.removeAttribute("aria-current");
    });
  }

  function choose(index) {
    if (selected === index) return;
    onSelect(views[index].key);
    select(index);
  }

  function restore(key) {
    select(Math.max(0, views.findIndex((view) => view.key === key)));
  }

  function close() {
    if (options.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    if (options.matches(":popover-open")) options.hidePopover();
    toggle.setAttribute("aria-expanded", "false");
  }

  function positionOptions() {
    if (!options.matches(":popover-open")) return;
    const { bottom, left, width } = switcher.getBoundingClientRect();
    const spaceBelow = document.documentElement.clientHeight - bottom - 8;
    options.style.left = `${left}px`;
    options.style.width = `${width}px`;
    options.style.maxHeight = `${Math.max(0, spaceBelow)}px`;
    options.style.top = `${bottom}px`;
  }

  toggle.addEventListener("click", (event) => {
    if (toggle.getAttribute("aria-expanded") === "true") {
      close();
      return;
    }
    options.showPopover();
    positionOptions();
    toggle.setAttribute("aria-expanded", "true");
    if (event.detail === 0) views[selected].option.focus();
    else toggle.focus({ preventScroll: true });
  });
  for (const [button, step] of [[previous, -1], [next, 1]]) {
    button.addEventListener("click", () => {
      choose((selected + step + views.length) % views.length);
      close();
    });
  }
  switcher.addEventListener("keydown", (event) => {
    if (!options.matches(":popover-open") || event.defaultPrevented || event.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const focused = views.findIndex(view => view.option === event.target);
    const index = focused < 0 ? selected : focused;
    const step = event.key === "ArrowDown" ? 1 : -1;
    views[(index + step + views.length) % views.length].option.focus();
  });
  // WebKit can focus the parent dialog on mousedown and dismiss the menu before click.
  options.addEventListener("mousedown", (event) => {
    if (event.button === 0 && event.target.closest("button")) event.preventDefault();
  });
  switcher.addEventListener("focusout", ({ relatedTarget }) => {
    if (relatedTarget && !switcher.contains(relatedTarget)) close();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!switcher.contains(event.target)) close();
  });
  window.addEventListener("resize", positionOptions);
  window.addEventListener("scroll", positionOptions, { capture: true, passive: true });

  restore(savedView);
  return { close, toggle, previous, next, restore, setPending };
}
