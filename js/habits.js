const habitDay = 86400000;

function habitWindow(habit, now) {
  const [hour, minute] = habit.time.split(":").map(Number);
  const today = new Date(now);
  const at = offset => new Date(today.getFullYear(),today.getMonth(),today.getDate()+offset,hour,minute).getTime();
  const offset = at(0) <= now ? 0 : -1;
  const due = at(offset);
  const previous = at(offset-1);
  const eligible = time => time >= habit.since && time > habit.answered;
  return {
    next:at(offset+1),
    pending:eligible(due) && now < due + habitDay ? due : null,
    expired:[due,previous].find(time => eligible(time) && now >= time + habitDay && now < time + 2*habitDay)
  };
}

function createHabitPanel({el,button,field,dialog,commit,uid,live,boundedXP,limits,sync}) {
  const root = document.querySelector("#personal-habits");
  const review = el("dialog",null,"habit-review planner-modal");
  review.setAttribute("aria-label","Daily habits");
  const close = button("×",() => review.close(),"dismiss");
  close.ariaLabel = "Close habits";
  const rows = el("div",null,"fields");
  const status = el("p");
  status.role = "status";
  const confirm = button("Confirm",submit,"primary");
  const panel = el("form");
  const heading = el("h2","Daily habits");
  const icon = el("img",null,"goal-icon");
  icon.src = "img/habits_icon.svg";
  icon.alt = "";
  heading.prepend(icon);
  panel.append(heading,close,rows,status,confirm);
  closeOnBackdrop(review);
  review.append(panel);
  document.body.append(review);
  const answers = new Map();
  const notified = new Set();
  let current = [];
  const key = (habit,due) => habit.id + ":" + due;
  const stamp = due => new Date(due).toLocaleString([], {dateStyle:"medium",timeStyle:"short"});

  function result(s,h,due,answer,now) {
    const id = uid();
    const time = answer === "Overdue" ? due + habitDay : now;
    const delta = live(time) ? (answer === "Done" ? h.gain : -h.loss) : 0;
    const entry = {eventId:id,title:habitHistoryTitle(h.title,answer),description:stamp(due),createdAt:time};
    s.events.push({id,entry,task:true,delta,habitReward:answer === "Done"});
    h.answered = due;
    if (answer === "Overdue") h.missed = {id,due};
  }

  function sweep(s,now) {
    for (const h of s.habits) {
      if (h.missed && now >= h.missed.due + 2*habitDay) delete h.missed;
      if (!h.active) continue;
      const {expired} = habitWindow(h,now);
      if (expired != null) result(s,h,expired,"Overdue",now);
    }
  }
  function timers(habits) {
    const times = [];
    for (const h of habits) {
      if (h.missed) times.push(h.missed.due + 2*habitDay);
      if (!h.active) continue;
      const {pending,next} = habitWindow(h,Date.now());
      times.push(next);
      if (pending) times.push(pending + habitDay);
    }
    return times;
  }
  function amounts(h) {
    if (!live()) return "XP paused";
    const {gain,loss} = boundedXP(h);
    return "+" + gain + " XP · −" + loss + " XP";
  }
  function edit(habit) {
    const body = dialog(habit ? "Edit habit" : "New habit","Save",() => {
      if (!title.value.trim()) return title.focus();
      commit(s => {
        const h = habit ? s.habits.find(x => x.id === habit.id) : {id:uid(),active:true,answered:0};
        if (!h || (habit && (h.time !== habit.time || h.title !== habit.title || h.gain !== habit.gain || h.loss !== habit.loss))) {
          throw Error("This habit changed. Reopen the editor.");
        }
        if (h.time !== time.value) h.since = Date.now();
        Object.assign(h,{title:title.value.trim(),time:time.value,gain:Number(gain.value),loss:Number(loss.value)});
        if (!habit) s.habits.push(h);
      });
    });
    const title = field(body,"","text",habit?.title);
    const label = el("span","Title ");
    label.append(el("span","*","required"));
    title.before(label);
    title.required = true;
    title.focus();
    const time = field(body,"Ask daily at","time",habit?.time || "08:00");
    time.required = true;
    const pair = el("div",null,"pair");
    body.append(pair);
    const values = habit && boundedXP(habit);
    const {gainMin,gainMax,lossMin,lossMax} = limits();
    function points(name,value,min,max) {
      const range = min === max ? min : min + "–" + max;
      const input = field(pair,name + (live() ? " · " + range : ""),"number",value || "");
      input.placeholder = "Off";
      input.min = live() ? min : 0;
      input.max = live() ? max : Number.MAX_SAFE_INTEGER;
      input.onblur = () => clampXPInput(input);
      return input;
    }
    const gain = points("XP Gain",values?.gain,gainMin,gainMax);
    const loss = points("XP Loss",values?.loss,lossMin,lossMax);
    body.append(el("small","Check in within 24 hours. Changing the time starts a new schedule."));
  }
  function show() {
    status.textContent = "";
    for (const row of current) notified.add(row.key);
    draw();
    if (!review.open) review.showModal();
  }
  function draw() {
    rows.replaceChildren();
    for (const {h,due,missed,key:id} of current) {
      const row = el("div",null,"habit-row" + (missed ? " missed" : ""));
      const info = el("div");
      info.append(el("strong",h.title),el("small",stamp(due)));
      row.append(info);
      if (missed) {
        const rating = data.journal.find(entry => entry.eventId === h.missed.id)?.rating;
        info.append(el("b","Overdue" + (rating ? " · " + rating + " XP" : "")));
      } else {
        const points = el("b");
        points.setAttribute("aria-live","polite");
        info.append(points);
        function preview() {
          const choice = answers.get(id);
          const {gain,loss} = boundedXP(h);
          points.hidden = !choice;
          points.className = choice === "Done" ? "gain" : "loss";
          points.textContent = !live() ? "XP paused" : (choice === "Done" ? "+" + gain : "−" + loss) + " XP";
        }
        preview();
        for (const [answer,symbol] of [["Done","✓"],["Failed",""]]) {
          const choose = button(symbol,() => {
            if (answers.get(id) === answer) answers.delete(id);
            else answers.set(id,answer);
            preview();
            for (const b of row.querySelectorAll("button")) b.ariaPressed = String(answers.get(id) === b.value);
          },answer.toLowerCase());
          choose.value = answer;
          choose.ariaLabel = answer + " · " + h.title;
          choose.ariaPressed = String(answers.get(id) === answer);
          row.append(choose);
        }
      }
      rows.append(row);
    }
    if (!current.length) rows.append(el("p","No check-ins due."));
  }
  async function submit() {
    if (confirm.disabled) return;
    confirm.disabled = true;
    try {
      await sync(s => {
        const now = Date.now();
        for (const h of s.habits) {
          if (!h.active) continue;
          const {pending} = habitWindow(h,now);
          const answer = answers.get(key(h,pending));
          if (pending && answer) result(s,h,pending,answer,now);
        }
      });
      answers.clear();
      review.close();
      if (live()) showPendingRewards(data.newSeason);
    } catch (error) { status.textContent = error.message; }
    finally { confirm.disabled = false; }
  }
  let lastView;
  function update(habits) {
    const now = Date.now();
    current = [];
    for (const h of habits) {
      if (h.missed) current.push({h,due:h.missed.due,missed:true,key:key(h,h.missed.due)});
      if (!h.active) continue;
      const {pending} = habitWindow(h,now);
      if (pending) current.push({h,due:pending,key:key(h,pending)});
    }
    current.sort((a,b) => a.due-b.due);
    const pending = current.filter(row => !row.missed);
    const ids = new Set(pending.map(row => row.key));
    for (const id of answers.keys()) if (!ids.has(id)) answers.delete(id);
    for (const id of notified) if (!ids.has(id)) notified.delete(id);
    const count = pending.length;
    const view = JSON.stringify([habits,current.map(r => r.key),live(),limits()]);
    if (view !== lastView) {
      lastView = view;
      renderList(habits,count);
      if (review.open) draw();
    }
    if (review.open) {
      for (const row of pending) notified.add(row.key);
    } else if (!document.hidden && pending.some(row => !notified.has(row.key))) show();
    return count;
  }
  function renderList(habits,count) {
    const actions = el("div",null,"plan-row");
    actions.append(button("+ New habit",() => edit(),"primary"),button("Check in (" + count + ")",show));
    root.replaceChildren(actions);
    if (!habits.length) root.append(el("p","Create a habit to check in every day.","hub-empty"));
    for (const h of [...habits].sort((a,b) => a.time.localeCompare(b.time))) {
      const item = el("article",null,"plan-card");
      const controls = el("div",null,"plan-row");
      controls.append(button(h.active ? "Pause" : "Resume",() => commit(s => {
        const target = s.habits.find(x => x.id === h.id);
        target.active = !target.active;
        if (target.active) target.since = Date.now();
      })),button("Edit",() => edit(h)),button("Delete",() => {
        const body = dialog("Delete habit?","Delete",() => commit(s => {
          s.habits = s.habits.filter(x => x.id !== h.id);
        }));
        body.append(el("p",h.title + " will be deleted. History will stay."));
      },"danger"));
      item.append(el("strong",h.title),el("small",h.time + " · " + (h.active ? amounts(h) : "Paused")),controls);
      root.append(item);
    }
  }
  return {sweep,timers,update};
}
