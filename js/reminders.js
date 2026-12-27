function createReminderPanel({el,button,field,dialog,commit,uid,localDate}) {
  const home = document.querySelector(".reminder-trigger");
  const personal = document.querySelector("#personal-reminders");
  const manager = el("dialog",null,"planner-modal reminder-manager");
  manager.setAttribute("aria-label","Reminders");
  const panel = el("form");
  panel.onsubmit = event => event.preventDefault();
  const title = el("h2","Reminders");
  const icon = el("img",null,"goal-icon");
  icon.src = "img/reminders_icon.svg";
  icon.alt = "";
  title.prepend(icon);
  const close = button("×",() => manager.close(),"dismiss");
  close.ariaLabel = "Close reminders";
  const fields = el("div",null,"fields");
  const filters = el("div",null,"plan-controls");
  const date = field(filters,"Date","date");
  const from = field(filters,"From","time");
  const to = field(filters,"To","time");
  const status = el("select");
  status.ariaLabel = "Reminder status";
  for (const [label,symbol] of Object.entries({Active:"🔵",Due:"⏰",Done:"✅",All:"∀"})) {
    status.add(new Option(label + " " + symbol,label));
  }
  const actions = el("div",null,"plan-row");
  actions.append(status,button("Clear filters",reset),button("+ New reminder",() => edit(),"primary"));
  const list = el("div",null,"plan-list");
  fields.append(actions,filters,list);
  panel.append(title,close,fields);
  manager.append(panel);
  document.body.append(manager);
  closeOnBackdrop(manager);

  let items = [];
  const announced = new Map();
  const due = item => !item.done && item.due <= Date.now();
  function reset() {
    date.value = from.value = to.value = "";
    status.value = "All";
    draw();
  }
  function open() {
    reset();
    status.value = items.some(item => !item.done) ? "Active" : "All";
    draw();
    if (!manager.open) manager.showModal();
    fields.scrollTop = 0;
  }
  home.onclick = open;
  filters.oninput = status.onchange = draw;
  function matches(item) {
    if (status.value === "Due" && !due(item)) return false;
    if (status.value === "Active" && item.done || status.value === "Done" && !item.done) return false;
    const [day,time] = localDate(item.due).split("T");
    if (date.value && day !== date.value) return false;
    if (from.value && to.value && from.value > to.value) return time >= from.value || time <= to.value;
    return (!from.value || time >= from.value) && (!to.value || time <= to.value);
  }
  function target(s,item) {
    const saved = s.reminders.find(r => r.id === item.id);
    if (!saved || saved.due !== item.due || saved.title !== item.title || saved.done !== item.done) {
      throw Error("Reminder changed. Reopen it and try again.");
    }
    return saved;
  }
  function edit(item) {
    const body = dialog(item ? "Edit reminder" : "New reminder","Save",() => {
      if (!name.value.trim()) return name.focus();
      const due = new Date(when.value).getTime();
      if (!Number.isFinite(due)) return when.focus();
      commit(s => {
        const reminder = item ? target(s,item) : {id:uid()};
        Object.assign(reminder,{title:name.value.trim(),due,done:false});
        if (!item) s.reminders.push(reminder);
      },() => {
        if (manager.open) { reset(); status.value = "Active"; draw(); }
      });
    });
    const name = field(body,"","text",item?.title);
    const label = el("span","Title ");
    label.append(el("span","*","required"));
    name.before(label);
    name.required = true;
    const when = field(body,"Remind me on","datetime-local",localDate(item?.due || Date.now()+3600000));
    when.required = true;
    when.min = localDate(Date.now());
    name.focus();
  }
  function card(item) {
    const row = el("article",null,"plan-card reminder-card" + (due(item) ? " due" : ""));
    const stamp = new Date(item.due).toLocaleString([], {dateStyle:"medium",timeStyle:"short"});
    row.append(el("strong",item.title),el("small",(item.done ? "Done · " : due(item) ? "Due · " : "") + stamp));
    const controls = el("div",null,"plan-row");
    if (!item.done) controls.append(button("✓ Done",() => commit(s => {
      target(s,item).done = true;
    }),"primary"));
    controls.append(button(item.done ? "Reschedule" : "Edit",() => edit(item)),
      button("Delete",() => {
        const body = dialog("Delete reminder?","Delete",() => commit(s => {
          const reminder = target(s,item);
          s.reminders.splice(s.reminders.indexOf(reminder),1);
        }));
        body.append(el("p",item.title));
      },"danger"));
    row.append(controls);
    return row;
  }
  function draw() {
    updateFilterHints(date,from,to);
    list.replaceChildren(...items.filter(matches).map(card));
    if (!list.childElementCount) list.append(el("p","No matching reminders.","hub-empty"));
  }
  function notify() {
    if (document.hidden || document.querySelector("dialog[open]:not(.reminder-manager):not(.personal-dialog)")) return;
    const fresh = items.filter(item => due(item) && announced.get(item.id) !== item.due);
    if (!fresh.length) return;
    for (const item of fresh) announced.set(item.id,item.due);
    open();
    status.value = "Due";
    draw();
  }
  document.addEventListener("close",notify,true);
  let lastView;
  function update(reminders) {
    items = [...reminders].sort((a,b) => a.due-b.due);
    const active = items.filter(item => !item.done);
    const count = active.filter(due).length;
    const view = JSON.stringify([items,count]);
    if (view !== lastView) {
      lastView = view;
      renderList(active);
    }
    notify();
    return count;
  }
  function renderList(active) {
    home.classList.toggle("hidden",!active.length);
    home.querySelector("b").textContent = active.length;
    home.classList.toggle("due",active.some(due));
    const nav = el("div",null,"plan-row");
    nav.append(button("+ New reminder",() => edit(),"primary"),button("View all (" + items.length + ")",open));
    personal.replaceChildren(nav,...active.map(card));
    if (!active.length) personal.append(el("p","No active reminders.","hub-empty"));
    if (manager.open) draw();
  }
  function timers() {
    const now = Date.now();
    return items.filter(item => !item.done && item.due > now).map(item => item.due);
  }
  return {update,timers};
}
