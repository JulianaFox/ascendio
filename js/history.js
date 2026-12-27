function mountHistory(trigger, dialog, getEntries) {
  const pageSize = 50;
  const list = dialog.querySelector(".history-list");
  const empty = dialog.querySelector(".history-empty");
  const pagination = dialog.querySelector(".history-pagination");
  const pageSelect = pagination.querySelector("select");
  const pageTotal = pagination.querySelector(".history-page-total");
  const previous = pagination.querySelector(".history-previous");
  const next = pagination.querySelector(".history-next");
  const scrollControls = dialog.querySelector(".history-scroll-controls");
  const scrollUp = scrollControls.querySelector(".history-scroll-up");
  const scrollDown = scrollControls.querySelector(".history-scroll-down");
  let entries = [];
  let page = 1;
  let pageCount = 1;

  function updateScrollControls() {
    const maxScroll = list.scrollHeight - list.clientHeight;
    const canScroll = maxScroll > 1;
    scrollControls.classList.toggle("hidden", !canScroll);
    list.tabIndex = canScroll ? 0 : -1;
    scrollUp.setAttribute("aria-disabled", String(list.scrollTop <= 1));
    scrollDown.setAttribute("aria-disabled", String(list.scrollTop >= maxScroll - 1));
  }

  function renderPage(number) {
    page = number;
    const start = (page - 1) * pageSize;
    list.replaceChildren(...entries.slice(start, start + pageSize).map(renderHistoryEntry));
    pageSelect.value = String(page);
    previous.setAttribute("aria-disabled", String(page === 1));
    next.setAttribute("aria-disabled", String(page === pageCount));
    list.scrollTop = list.scrollHeight;
    updateScrollControls();
  }

  trigger.addEventListener("click", () => {
    entries = getEntries();
    pageCount = Math.max(1, Math.ceil(entries.length / pageSize));
    empty.classList.toggle("hidden", entries.length > 0);
    list.classList.toggle("hidden", entries.length === 0);
    pagination.classList.toggle("hidden", pageCount === 1);
    pageSelect.replaceChildren(...Array.from({ length: pageCount }, (_, index) => {
      const number = index + 1;
      return new Option(`Page (${number})`, String(number));
    }));
    pageTotal.textContent = `of ${pageCount}`;
    showActionDialog(dialog, dialog.querySelector(".history-close"));
    renderPage(pageCount);
  });

  pageSelect.addEventListener("change", () => renderPage(Number(pageSelect.value)));
  for (const [button, step] of [[previous, -1], [next, 1]]) {
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-disabled") !== "true") renderPage(page + step);
    });
  }
  for (const [button, toEnd] of [[scrollUp, false], [scrollDown, true]]) {
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-disabled") === "true") return;
      list.scrollTo({ top: toEnd ? list.scrollHeight : 0, behavior: "instant" });
      updateScrollControls();
    });
  }
  list.addEventListener("scroll", updateScrollControls, { passive: true });
  new ResizeObserver(updateScrollControls).observe(list);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

function habitHistoryTitle(title,answer) {
  const icon = {Done:"✅",Failed:"❌",Overdue:"⏰"}[answer];
  return title + " [Habit: " + answer + " " + icon + "]";
}

function historyTitle(entry) {
  if (!entry.eventId) return entry.title;
  const habit = entry.title.match(/^(.*) \[Habit · (Done|Failed|Overdue)\]$/u);
  if (habit) return habitHistoryTitle(habit[1],habit[2]);
  return entry.title.replace(/^(.*) \[\1: (Finished 🌟|Failed ❌|Overdue ⏰)\]$/u,"$1 [Goal: $2]");
}

function renderHistoryEntry(entry) {
  const item = document.createElement("li");
  const text = document.createElement("div");
  const title = document.createElement("strong");
  const rating = document.createElement("span");
  item.className = "history-entry";
  title.textContent = historyTitle(entry);
  text.append(title);
  if (entry.description) {
    const description = document.createElement("p");
    description.textContent = entry.description;
    description.className = "history-description";
    text.append(description);
  }
  if (entry.reward) {
    const gift = document.createElement("button");
    gift.className = "history-gift";
    gift.textContent = "Reward";
    gift.onclick = () => planner.gift(entry.reward);
    text.append(gift);
  }
  rating.className = "history-rating";
  rating.textContent = entry.rating;
  if (entry.rating?.startsWith("-")) rating.classList.add("loss");
  item.append(text, rating);
  return item;
}
