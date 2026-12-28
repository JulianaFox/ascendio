function updateFilterHints(...inputs) {
  if (!CSS.supports("-webkit-touch-callout", "none")) return;
  const now = new Date();
  for (const input of inputs) {
    const label = input.parentElement;
    if (input.value) delete label.dataset.hint;
    else label.dataset.hint = input.type === "date" ? now.toLocaleDateString() :
      now.toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
  }
}

function closeOnBackdrop(dialog) {
  function outside(event) {
    const box = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom);
  }
  let pointer;
  dialog.addEventListener("pointerdown",e => pointer = e.button === 0 && outside(e) ? e.pointerId : null);
  dialog.addEventListener("pointerup",e => {
    if (pointer === e.pointerId && outside(e)) dialog.close();
    pointer = null;
  });
}

const planner = (() => {
  const $ = selector => document.querySelector(selector);
  const modal = $(".planner-modal");
  const tasksRoot = $("#mindspace-tasks"), goalsRoot = $("#mindspace-goals");
  const apple = /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform);
  const modifier = apple ? "⌘ + " : "Ctrl + ";
  const mobile = navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (apple && navigator.maxTouchPoints > 1) || matchMedia("(pointer: coarse) and (hover: none)").matches;
  const symbols = {all:"∀",active:"🔵",completed:"✅",failed:"❌",overdue:"🕒",any:"🕒",morning:"🌅",afternoon:"☀️",evening:"🌇",night:"🌙"};
  const decorated = label => [label,symbols[label.toLowerCase()]].filter(Boolean).join(" ");
  const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,"0")).join("");
  const byId = (items, id) => items.find(item => item.id === id);
  const current = goal => byId(goal.acts, goal.currentActId);
  const live = (time = Date.now()) => !data.newSeason.result && time < data.newSeason.expired * 1000 &&
    time >= (data.newSeason.startedAt || (data.newSeason.expired - config.days * 86400) * 1000);
  const limits = () => config.limits[getRank(data.newSeason.points)];
  function boundedXP(item) {
    if (!live()) return item;
    const {gainMin,gainMax,lossMin,lossMax} = limits();
    return {
      gain:item.gain ? Math.min(gainMax,Math.max(gainMin,item.gain)) : 0,
      loss:item.loss ? Math.min(lossMax,Math.max(lossMin,item.loss)) : 0
    };
  }
  const roman = number => {
    let label = "";
    for (const [n,s] of [[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]]) {
      while (number >= n) { label += s; number -= n; }
    }
    return label;
  };
  const chapterName = (act,c) => "Chapter " + roman(act.chapters.indexOf(c)+1) + " · " + c.title;
  const actName = (goal,act) => "Act " + roman(goal.acts.indexOf(act)+1) + (act.title ? " · " + act.title : "");
  const localDate = ms => ms ? new Date(ms - new Date(ms).getTimezoneOffset()*60000).toISOString().slice(0,16) : "";
  let state = plannerStore.empty(), goalId, actId, chapterId, timer, channel, busy = false;
  const filters = new Map();

  let editorSnapshot;
  function editorState(s) {
    return JSON.stringify({tasks:s.tasks,goals:s.goals});
  }
  function parent(s, task) {
    const goal = byId(s.goals,task.goalId);
    const act = goal && byId(goal.acts,task.actId);
    const chapter = act && byId(act.chapters,task.chapterId);
    return { goal, act, chapter };
  }
  function unlocked(s,t) {
    const {goal,act,chapter} = parent(s,t);
    return !goal || (current(goal) === act && goal.status !== "completed" && (!chapter || chapter.status === "active"));
  }
  function outcome(s, item, status, goal, act, time = Date.now()) {
    const done = status === "completed";
    const task = "goalId" in item;
    const suffix = done ? "" : status === "failed" ? "Failed ❌" : "Overdue ⏰";
    let context = suffix;
    if (task && goal) context = goal.title + ": " + item.title + (suffix ? " · " + suffix : "");
    if (!task && goal) context = goal.title + ": " + roman(act.chapters.indexOf(item)+1) + " chapter " + (suffix || "finished✅");
    if (item.acts) context = "Goal: " + (suffix || "Finished 🌟");
    item.status = status;
    if (done) item.completedAt = time;
    const entry = {
      title:item.title + (context ? " [" + context + "]" : ""),
      description:item.description, eventId:uid(), createdAt:time,
      reward:done ? item.reward : "", act:act?.title || ""
    };
    s.events.push({id:entry.eventId, entry, task, delta:live(time) ? (done ? item.gain : -item.loss) : 0});
  }
  const library = createJournal({el,button,field,dialog,uid,roman});
  const habits = createHabitPanel({el,button,field,dialog,commit,uid,live,boundedXP,limits,sync:change => sync(change,true)});
  const reminders = createReminderPanel({el,button,field,dialog,commit,uid,localDate});
  function sweep(s, now) {
    habits.sweep(s,now);
    const due = [];
    function check(item,goal,act) {
      if (item.status === "active" && item.deadline && item.deadline <= now) due.push({item,goal,act});
    }
    for (const g of s.goals) {
      const a = current(g);
      check(g,null,a);
      for (const c of a.chapters) check(c,g,a);
    }
    for (const t of s.tasks) {
      const {goal,act} = parent(s,t);
      if (unlocked(s,t)) check(t,goal,act);
    }
    for (const {item,goal,act} of due.sort((a,b) => a.item.deadline-b.item.deadline)) {
      outcome(s,item,"overdue",goal,act,item.deadline);
    }
  }

  async function sync(change,checkIn=false) {
    const expected = JSON.stringify(state);
    const editing = change && modal.open && !checkIn;
    return plannerStore.lock(async () => {
      if (localStorage.getItem("data") !== savedSeason.raw) throw Error("Season changed. Reload to continue.");
      let stale = false;
      state = await plannerStore.plannerTransaction(s => {
        if (!available && live()) {
          for (const task of s.tasks) {
            if (task.status !== "completed") Object.assign(task,boundedXP(task));
          }
        }
        sweep(s,Date.now());
        if (change) {
          stale = !checkIn && (editing ? editorState(s) !== editorSnapshot : JSON.stringify(s) !== expected);
          if (!stale) change(s);
        }
      });
      if (state.events.length) {
        const seen = new Set(data.journal.map(e => e.eventId));
        state.events.sort((a,b) => a.entry.createdAt - b.entry.createdAt ||
          Number(!!a.habitReward) - Number(!!b.habitReward));
        for (const event of state.events) {
          if (seen.has(event.id)) continue;
          let delta = event.delta;
          if (delta && event.task) {
            const {gainMin,gainMax,lossMin,lossMax} = limits();
            delta = delta > 0 ? Math.min(gainMax,Math.max(gainMin,delta)) : -Math.min(lossMax,Math.max(lossMin,-delta));
          }
          recordXP(event.entry,delta);
        }
        state = await plannerStore.plannerTransaction(s => s.events = []);
        updateMindspaceLimits();
      }
      if (expected !== JSON.stringify(state) || change) render();
      if (change || stale) channel?.postMessage("update");
      const habitCount = habits.update(state.habits);
      const reminderCount = reminders.update(state.reminders);
      personalSwitcher.setPending("habits",habitCount);
      personalSwitcher.setPending("reminders",reminderCount);
      const total = habitCount + reminderCount;
      const badge = personalTrigger.querySelector(".personal-count");
      badge.hidden = !total;
      badge.textContent = total;
      schedule();
      if (stale) throw Error("The planner changed. Reopen the editor.");
    });
  }
  function schedule() {
    clearTimeout(timer);
    const times = habits.timers(state.habits).concat(reminders.timers());
    for (const g of state.goals) {
      for (const item of [g,...current(g).chapters]) if (item.status === "active" && item.deadline) times.push(item.deadline);
    }
    for (const t of state.tasks) {
      if (t.status === "active" && t.deadline && unlocked(state,t)) times.push(t.deadline);
    }
    if (times.length) timer = setTimeout(refresh, Math.min(2147483647,Math.max(10,times.reduce((a,b) => Math.min(a,b))-Date.now())));
  }
  function errorMessage(error) {
    const p = modal.open ? modal.querySelector("[role=status]") : null;
    if (p) p.textContent = error.message;
    else {
      mindspaceToast.textContent = error.message;
      mindspaceToast.classList.add("visible","loss");
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => mindspaceToast.classList.remove("visible"),4000);
    }
  }
  async function commit(change, after) {
    if (busy) return;
    busy = true;
    try {
      await sync(change);
      modal.close();
      after?.();
    } catch (error) { errorMessage(error); }
    finally { busy = false; }
  }
  const refresh = () => sync().catch(errorMessage);
  let available = false;
  async function start() {
    try {
      await sync();
      available = true;
      library.start();
      render();
      if ("BroadcastChannel" in window) {
        channel = new BroadcastChannel("ascendio-planner");
        channel.onmessage = refresh;
      }
      window.addEventListener("focus",refresh);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
      $("#mindspace-switcher").addEventListener("click",refresh);
      $(".mindspace-link").addEventListener("click",refresh);
    } catch (error) {
      $("#personal-journal").textContent = $("#personal-reminders").textContent = $("#personal-habits").textContent = tasksRoot.textContent = goalsRoot.textContent = "Planner unavailable. " + error.message;
    }
  }

  function el(tag,text,cls) {
    const element = document.createElement(tag);
    if (text != null) element.textContent = text;
    if (cls) element.className = cls;
    return element;
  }
  function button(text,click,cls) {
    const b = el("button",text,cls);
    b.type = "button";
    b.onclick = click;
    return b;
  }
  function field(container,label,type,value) {
    const wrap = el("label",label);
    const input = el(type === "textarea" ? type : "input");
    if (type !== "textarea") input.type = type;
    if (type === "checkbox") { input.checked = !!value; wrap.className = "check"; }
    else input.value = value ?? "";
    wrap.append(input);
    container.append(wrap);
    return input;
  }
  function dialog(title,submit,action) {
    editorSnapshot = editorState(state);
    const form = el("form");
    const h = el("h2",title);
    h.id = "planner-title";
    const close = button("×",() => modal.close(),"dismiss");
    close.ariaLabel = "Close";
    const body = el("div",null,"fields");
    const status = el("p");
    status.role = "status";
    const save = el("button",submit,"primary");
    save.type = "submit";
    form.append(h,close,body,status,save);
    modal.replaceChildren(form);
    form.onsubmit = e => { e.preventDefault(); action ? action() : modal.close(); };
    if (!modal.open) modal.showModal();
    body.scrollTop = 0;
    return body;
  }
  closeOnBackdrop(modal);
  function gift(text,after) {
    showRoadmapReward({text, planner:true}, !after).then(after);
  }
  function rewardIcon() {
    const icon = el("img",null,"reward-icon");
    icon.src = "img/present.png";
    icon.alt = "";
    return icon;
  }
  function rewardField(body,text,value) {
    const input = field(body,"","textarea",value);
    const label = el("span",text);
    label.prepend(rewardIcon());
    input.before(label);
    return input;
  }
  function editor(kind,item,goal,act,chapter) {
    const retry = ["failed","overdue"].includes(item?.status);
    const task = kind === "task";
    const body = dialog((retry ? "Retry " : item ? "Edit " : "Create a ") + kind, mobile ? "Save" : "Save · " + modifier + "S", () => {
      if (!title.value.trim()) return title.focus();
      const values = {
        title:title.value.trim(),description:description.value.trim(),group:group?.value.trim() || "",
        gain:Number(gain.value),loss:Number(loss.value),reward:reward.value.trim(),
        deadline:enabled.checked ? new Date(date.value).getTime() : null
      };
      commit(s => {
        const g = goal && byId(s.goals,goal.id);
        const a = g && byId(g.acts,act.id);
        const list = task ? s.tasks : kind === "goal" ? s.goals : a.chapters;
        if (item) {
          const target = byId(list,item.id);
          Object.assign(target,values);
          if (retry) target.status = "active";
          return;
        }
        const entry = {...values,id:uid(),createdAt:Date.now(),status:"active"};
        if (task) Object.assign(entry,{goalId:g?.id ?? null,actId:a?.id ?? null,chapterId:chapter?.id ?? null});
        else if (kind === "goal") {
          entry.currentActId = uid();
          entry.acts = [{id:entry.currentActId,title:first.value.trim(),chapters:[]}];
        } else if (list.some(c => c.status !== "completed")) entry.status = "pending";
        list.push(entry);
      });
    });
    const title = field(body,"","text",item?.title);
    const label = el("span","Title ");
    label.append(el("span","*","required"));
    title.before(label);
    title.required = true;
    title.focus();
    const description = field(body,"Description","textarea",item?.description);
    const first = kind === "goal" && !item && field(body,"Act I name","text");
    const group = kind === "goal" ? null : field(body,"Group","text",item?.group);
    group?.setAttribute("list","planner-groups");
    const enabled = field(body,"Deadline","checkbox",item?.deadline);
    const date = field(body,"Due","datetime-local",localDate(item?.deadline));
    date.required = true;
    enabled.onchange = () => date.parentElement.hidden = date.disabled = !enabled.checked;
    enabled.onchange();
    if (item?.status !== "pending" && (!chapter || !["pending","review"].includes(chapter.status))) date.min = localDate(Date.now()+60000);
    const reward = rewardField(body,"Reward",item?.reward);
    const row = el("div",null,"pair");
    body.append(row);
    const {gainMin,gainMax,lossMin,lossMax} = limits();
    function xp(label,key,min,max) {
      const limit = task && live();
      const previous = item?.[key];
      const value = previous && limit ? Math.min(max,Math.max(min,previous)) : previous;
      const range = min === max ? min : min + "–" + max;
      const input = field(row,label + (limit ? " · " + range : ""),"number",value || "");
      input.onblur = () => clampXPInput(input);
      input.min = limit ? min : 0;
      input.max = limit ? max : Number.MAX_SAFE_INTEGER;
      input.placeholder = "Off";
      return input;
    }
    const gain = xp("XP Gain","gain",gainMin,gainMax);
    const loss = xp("XP Loss","loss",lossMin,lossMax);
    if (!live()) body.append(el("small",task ? "XP paused. Gain and loss follow your rank limits next season." : "XP paused until the next season."));
  }

  function review(goal,act,chapter) {
    const rows = [];
    const body = dialog("Start " + chapterName(act,chapter),"Start chapter",() => commit(s => {
      const c = byId(current(byId(s.goals,goal.id)).chapters,chapter.id);
      for (const {item,check,date} of rows) {
        const target = item === chapter ? c : byId(s.tasks,item.id);
        target.deadline = check.checked ? new Date(date.value).getTime() : null;
      }
      c.status = "active";
      chapterId = c.id;
    }));
    const all = field(body,"Keep all deadlines","checkbox",true);
    for (const item of [chapter,...state.tasks.filter(t => t.chapterId === chapter.id)]) {
      if (!item.deadline) continue;
      const check = field(body,item.title,"checkbox",true);
      const date = field(body,"Due","datetime-local",localDate(item.deadline));
      date.required = true;
      date.min = localDate(Date.now()+60000);
      check.onchange = () => {
        date.disabled = !check.checked;
        all.checked = rows.every(row => row.check.checked);
      };
      rows.push({item,check,date});
    }
    all.parentElement.hidden = !rows.length;
    all.onchange = () => rows.forEach(row => row.date.disabled = !(row.check.checked = all.checked));
    body.prepend(el("p",rows.length ? "Uncheck to remove a deadline. Update past dates before starting." : "Ready to start this chapter?"));
  }

  function finish(item,kind,success=true) {
    let next;
    commit(s => {
      const target = kind === "task" ? byId(s.tasks,item.id) : kind === "goal" ? byId(s.goals,item.id) : null;
      const goal = kind === "task" ? byId(s.goals,target.goalId) : target || byId(s.goals,goalId);
      const act = goal && current(goal);
      const record = target || byId(act.chapters,item.id);
      if (record.status !== "active") throw Error("This item is no longer active.");
      outcome(s,record,success ? "completed" : "failed",goal,act);
      if (kind === "chapter" && success) {
        next = act.chapters.find(c => c.status === "pending");
        if (next) next.status = "review";
        chapterId = null;
      }
    }, () => {
      const follow = () => {
        if (next) {
          const g = byId(state.goals,goalId);
          review(g,current(g),byId(current(g).chapters,next.id));
        } else if (live()) showPendingRewards(data.newSeason);
      };
      if (success && item.reward) gift(item.reward,follow);
      else follow();
    });
  }
  function remove(item,kind) {
    const body = dialog("Delete " + kind + "?","Delete",() => commit(s => {
      if (kind === "goal") {
        s.goals = s.goals.filter(g => g.id !== item.id);
        s.tasks = s.tasks.filter(t => t.goalId !== item.id);
      } else if (kind === "chapter") {
        const a = current(byId(s.goals,goalId));
        a.chapters = a.chapters.filter(c => c.id !== item.id);
        s.tasks = s.tasks.filter(t => t.chapterId !== item.id);
        const next = a.chapters.find(c => c.status !== "completed");
        if (next?.status === "pending") next.status = "review";
        chapterId = null;
      } else s.tasks = s.tasks.filter(t => t.id !== item.id);
    }));
    body.append(el("p",item.title + (kind === "task" ? "" : " and all its contents") + " will be deleted. XP and History will stay."));
  }
  function resume(goal,act) {
    const body = dialog("Continue goal","Continue",() => {
      if (restart.checked && !confirm("Delete this act’s chapters and their tasks? General tasks will stay.")) return;
      commit(s => {
        const g = byId(s.goals,goal.id);
        let a = byId(g.acts,act.id);
        if (create.checked) {
          a = {id:uid(),title:name.value.trim(),chapters:[]};
          g.acts.push(a);
        } else if (restart.checked) {
          a.chapters = [];
          s.tasks = s.tasks.filter(t => t.actId !== a.id || !t.chapterId);
        }
        Object.assign(g,{status:"active",currentActId:a.id,completedAt:null,reward:reward.value.trim(),
          deadline:enabled.checked ? new Date(date.value).getTime() : null,gain:Number(gain.value),loss:Number(loss.value)});
        actId = a.id;
        chapterId = null;
      });
    });
    const keep = field(body,"Continue " + actName(goal,act),"radio");
    const restart = field(body,"Restart this act","radio");
    const create = field(body,"Create a new act","radio");
    keep.name = restart.name = create.name = "mode";
    keep.checked = true;
    const name = field(body,"New act name","text");
    name.parentElement.hidden = true;
    keep.onchange = restart.onchange = create.onchange = () => name.parentElement.hidden = !create.checked;
    const enabled = field(body,"Deadline","checkbox",false);
    const date = field(body,"Due","datetime-local");
    date.required = true;
    enabled.onchange = () => date.parentElement.hidden = date.disabled = !enabled.checked;
    enabled.onchange();
    date.min = localDate(Date.now()+60000);
    const reward = rewardField(body,"New reward");
    const gain = field(body,"XP Gain","number");
    const loss = field(body,"XP Loss","number");
    gain.min = loss.min = 0;
    gain.max = loss.max = Number.MAX_SAFE_INTEGER;
  }

  function card(item,kind,goal,act,chapter,readOnly=false) {
    const box = el("article",null,"plan-card " + item.status);
    const heading = el("div",null,"plan-row");
    const isGoal = kind === "goal", isTask = kind === "task";
    const name = kind === "chapter" ? chapterName(act,item) : item.title;
    const open = () => {
      if (isGoal) { goalId = item.id; actId = item.currentActId; chapterId = null; }
      else chapterId = item.id;
      render();
    };
    const selected = isGoal ? item.id === goalId : kind === "chapter" && item.id === chapterId;
    const title = isTask || selected ? el("h3") : button("",open,"plan-link");
    if (isTask) {
      title.textContent = name;
    } else {
      title.classList.add("plan-title");
      title.append(el("span",selected ? name : name + " ›"));
    }
    if (isGoal || selected) {
      const icon = el("img",null,"goal-icon");
      icon.src = mindspaceIcon(isGoal ? "goals" : "paragraph");
      icon.alt = "";
      title.prepend(icon);
    }
    if (selected) {
      box.classList.add("selected-" + kind);
      box.append(el("strong","Selected " + kind,"selected-label"));
    }
    heading.append(title,el("small",decorated(item.status),"badge"));
    box.append(heading);
    if (item.description) box.append(el("p",item.description));
    const meta = el("div",null,"plan-row meta");
    if (isTask && goal && !unlocked(state,item) && item.status === "active") meta.append(el("span","Paused"));
    if (isTask && goal) meta.append(el("span",goal.title + (chapter ? " · " + chapter.title : "")));
    if (!isGoal && item.group) meta.append(el("span","#" + item.group));
    meta.append(el("span",item.deadline ? new Date(item.deadline).toLocaleString([], {dateStyle:"medium",timeStyle:"short"}) : "No deadline"));
    const xp = isTask && item.status === "active" ? boundedXP(item) : item;
    if (xp.gain) meta.append(el("b","+" + xp.gain + " XP","gain"));
    if (xp.loss) meta.append(el("b","−" + xp.loss + " XP","loss"));
    if (item.reward) meta.append(rewardIcon());
    if (!live() && (item.gain || item.loss)) meta.append(el("span","XP paused"));
    box.append(meta);
    let ready = true;
    if (!isTask) {
      const a = isGoal ? current(item) : act;
      const items = state.tasks.filter(t => isGoal ? t.actId === a.id : t.chapterId === item.id);
      const archived = isGoal ? a.chapters.reduce((n,c) => n+(c.archived||0),a.archived||0) : item.archived||0;
      const total = items.length + archived;
      const done = items.filter(t => t.status === "completed").length + archived;
      ready = total === done && (!isGoal || a.chapters.every(c => c.status === "completed"));
      const progress = el("progress");
      progress.max = total || 1;
      progress.value = total ? done : Number(item.status === "completed");
      progress.ariaLabel = name + " progress";
      const meter = el("div",null,"plan-meter");
      const percent = Math.round(100 * progress.position);
      meter.append(progress,el("span",percent + "%","plan-percent"));
      const context = isGoal && !(selected && chapterId) ? actName(item,a) + " · " : "";
      box.append(el("small",context + done + "/" + total + " tasks"),meter);
      if (selected && isGoal && chapterId) return box;
    }
    const actions = el("div",null,"plan-row");
    box.append(actions);
    if (readOnly) return box;
    if (item.status === "review") actions.append(button("Review deadlines",() => review(goal,act,item),"primary"));
    if (item.status === "pending") {
      const pos = act.chapters.indexOf(item);
      for (const step of [-1,1]) {
        if (act.chapters[pos+step]?.status !== "pending") continue;
        actions.append(button(step < 0 ? "Move up" : "Move down",() => commit(s => {
          const list = current(byId(s.goals,goal.id)).chapters;
          list.splice(pos+step,0,...list.splice(pos,1));
        })));
      }
    }
    if (item.status === "active" && (!isTask || unlocked(state,item))) {
      const complete = button(isTask ? "✓ Complete" : "Finish " + kind,() => finish(item,kind),"primary");
      complete.disabled = !ready;
      if (!ready) complete.title = "Finish all tasks and chapters first";
      actions.append(complete,button("Fail",() => finish(item,kind,false)));
    }
    if (item.status !== "completed") {
      actions.append(button(["overdue","failed"].includes(item.status) ? "Retry" : "Edit",() => editor(kind,item,goal,act,chapter)));
    } else if (isGoal) actions.append(button("Continue goal",() => resume(item,goalId === item.id ? byId(item.acts,actId) || current(item) : current(item)),"primary"));
    actions.append(button("Delete",() => remove(item,kind),"danger"));
    return box;
  }

  function list(root,items,key,goals=false) {
    const f = filters.get(key) || {q:"",group:"",status:"",time:"",date:"",none:false,include:false};
    filters.set(key,f);
    const controls = el("div",null,"plan-controls");
    const results = el("div",null,"plan-list");
    root.append(controls,results);
    const search = field(controls,"Title","text",f.q);
    search.placeholder = "Search…";
    const group = goals ? null : field(controls,"Group","text",f.group);
    group?.setAttribute("list","planner-groups");
    if (group) group.placeholder = "# Group";
    function select(label,options,value) {
      const wrap = el("label",label);
      const input = el("select");
      for (const option of options) input.add(new Option(decorated(option),option === options[0] ? "" : option.toLowerCase()));
      input.value = value;
      wrap.append(input);
      controls.append(wrap);
      return input;
    }
    const status = select("Status",["All","Active","Completed","Overdue","Failed"],f.status);
    const time = select("Time",["Any","Morning","Afternoon","Evening","Night"],f.time);
    const date = field(controls,"Date","date",f.date);
    const none = field(controls,"No deadline","checkbox",f.none);
    const include = key === "tasks" && field(controls,"Include goal tasks","checkbox",f.include);
    const draw = () => {
      updateFilterHints(date);
      Object.assign(f,{q:search.value,group:group?.value || "",date:date.value,status:status.value,time:time.value,none:none.checked,include:include.checked});
      results.replaceChildren();
      for (const item of [...items].sort((a,b) => b.createdAt - a.createdAt)) {
        if (!f.include && key === "tasks" && item.goalId) continue;
        if (f.status && item.status !== f.status || f.none && item.deadline ||
            f.date && localDate(item.deadline).slice(0,10) !== f.date ||
            !item.title.toLowerCase().includes(f.q.trim().toLowerCase()) ||
            !item.group.toLowerCase().includes(f.group.trim().toLowerCase())) continue;
        const hour = new Date(item.deadline).getHours();
        const period = hour < 5 || hour >= 23 ? "night" : hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
        if (f.time && (!item.deadline || f.time !== period)) continue;
        const {goal,act,chapter} = parent(state,item);
        results.append(goals ? card(item,"goal",item,current(item)) :
          card(item,"task",goal,act,chapter,goal && (current(goal)!==act || goal.status==="completed" || chapter?.status==="completed")));
      }
      if (!results.children.length) results.append(el("p","No matches","hub-empty"));
    };
    controls.oninput = event => {
      if (event.target === none && none.checked) date.value = time.value = "";
      if ([date,time].includes(event.target)) none.checked = false;
      draw();
    };
    draw();
  }

  function createButton(root,kind,click,empty=false) {
    if (!live()) root.append(el("small","XP paused until the next season. Rewards still count.","pause-note"));
    const row = el("div",null,"plan-row create" + (empty ? " empty" : ""));
    const add = button("Create a new " + kind,click,"new-item");
    add.append(el("span"));
    if (!mobile) add.append(el("kbd",modifier + "Enter"));
    row.append(add);
    root.append(row);
  }
  function sectionTitle(text,chapters = false) {
    const title = el("h3",text,"plan-section");
    const icon = el("img");
    icon.src = mindspaceIcon(chapters ? "paragraph" : "tasks");
    if (chapters) icon.className = "chapter-icon";
    icon.alt = "";
    title.prepend(icon);
    return title;
  }

  function project(g) {
    const a = byId(g.acts,actId) || current(g);
    const c = byId(a.chapters,chapterId);
    const editable = a === current(g) && g.status !== "completed";
    const back = el("div",null,"plan-row");
    back.append(button("‹ Goals",() => { goalId = null; render(); }));
    if (c) back.append(button("‹ Chapters",() => { chapterId = null; render(); }));
    back.lastElementChild.dataset.goalBack = "";
    goalsRoot.append(back,card(g,"goal",g,current(g)));
    if (c) {
      goalsRoot.append(card(c,"chapter",g,a,c,!editable));
    } else {
      const nav = el("div",null,"plan-row");
      const select = el("select");
      select.ariaLabel = "Act";
      for (const act of g.acts) select.add(new Option(actName(g,act),act.id,false,a === act));
      select.onchange = () => { actId = select.value; chapterId = null; render(); };
      nav.append(select,button("Rename act",() => {
        const body = dialog("Rename act","Save",() => commit(s => {
          byId(byId(s.goals,g.id).acts,a.id).title = name.value.trim();
        }));
        const name = field(body,"Act name","text",a.title);
      }));
      goalsRoot.append(nav);
      if (a !== current(g)) goalsRoot.append(el("p",actName(g,a) + " · Archived"));
      const head = el("div",null,"plan-row");
      head.append(sectionTitle("Chapters",true));
      if (editable) head.append(button("+ New chapter",() => editor("chapter",null,g,a)));
      goalsRoot.append(head);
      for (const ch of a.chapters) goalsRoot.append(card(ch,"chapter",g,a,ch,!editable));
    }
    goalsRoot.append(sectionTitle(c ? "Chapter tasks" : "General tasks"));
    if (editable && c?.status !== "completed") createButton(goalsRoot,"task",() => editor("task",null,g,a,c));
    const items = state.tasks.filter(t => t.actId === a.id && t.chapterId === (c?.id ?? null));
    if (items.length) list(goalsRoot,items,c?.id || a.id);
  }
  function render() {
    tasksRoot.replaceChildren();
    goalsRoot.replaceChildren();
    const groups = el("datalist");
    groups.id = "planner-groups";
    for (const group of new Set(state.tasks.map(t => t.group).filter(Boolean))) groups.append(new Option(group,group));
    tasksRoot.append(groups);
    createButton(tasksRoot,"task",() => editor("task"),!state.tasks.length);
    if (state.tasks.length) list(tasksRoot,state.tasks,"tasks");
    const goal = byId(state.goals,goalId);
    if (goal) project(goal);
    else {
      createButton(goalsRoot,"goal",() => editor("goal"),!state.goals.length);
      if (state.goals.length) list(goalsRoot,state.goals,"goals",true);
    }
  }
  document.addEventListener("keydown",event => {
    const key = event.key?.toLowerCase();
    const mod = event.ctrlKey || event.metaKey;
    if (!mod || event.defaultPrevented || event.altKey || event.shiftKey || event.repeat || event.isComposing) return;
    if ($(".habit-review[open]")) return;
    if (modal.open && (key === "s" || event.code === "KeyS")) {
      event.preventDefault();
      if (modal.querySelector(".primary").textContent.startsWith("Save")) {
        modal.querySelectorAll("input[type=number]").forEach(clampXPInput);
        modal.querySelector("form").requestSubmit();
      }
      return;
    }
    if (key !== "enter" || $("dialog[open]")) return;
    const add = $(".mindspace-page:not(.hidden) .mindspace-view:not(.hidden) .new-item");
    if (add) { event.preventDefault(); add.click(); }
  });
  return {start,flush:() => available ? sync() : Promise.resolve(),gift};
})();
