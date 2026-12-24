const plannerStore = (() => {
  const plannerKeys = ["tasks", "goals", "habits", "reminders", "events"];
  const stores = [...plannerKeys,"notebooks"];
  const empty = () => ({ tasks: [], goals: [], habits: [], reminders: [], events: [], notebooks: [] });
  let connection;
  function open() {
    return connection ??= new Promise((resolve, reject) => {
      const request = indexedDB.open("productivity-mastery-planner", 5);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (db.objectStoreNames.contains("settings")) db.deleteObjectStore("settings");
        for (const name of stores) {
          if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: "id" });
        }
      };
      request.onblocked = () => reject(Error("Close older Ascendio tabs and reload to upgrade the planner."));
      request.onsuccess = () => {
        request.result.onversionchange = () => request.result.close();
        resolve(request.result);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async function transaction(change, keys = stores) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(keys, change ? "readwrite" : "readonly");
      const state = empty();
      let remaining = keys.length;
      tx.onabort = () => reject(tx.error || Error("Planner update cancelled."));
      tx.oncomplete = () => {
        for (const key of keys) state[key].sort((a,b) => indexedDB.cmp(a.id,b.id));
        resolve(state);
      };
      for (const name of keys) {
        const read = tx.objectStore(name).getAll();
        read.onsuccess = () => {
          state[name] = read.result;
          if (--remaining || !change) return;
          try {
            const before = Object.fromEntries(keys.map(key =>
              [key, new Map(state[key].map(item => [item.id, JSON.stringify(item)]))]));
            change(state);
            for (const key of keys) {
              const store = tx.objectStore(key);
              for (const item of state[key]) {
                if (before[key].get(item.id) !== JSON.stringify(item)) store.put(item);
                before[key].delete(item.id);
              }
              for (const id of before[key].keys()) store.delete(id);
            }
          } catch (error) {
            tx.abort();
            reject(error);
          }
        };
      }
    });
  }

  let pending = Promise.resolve();
  function lock(action) {
    const run = () => navigator.locks ? navigator.locks.request("ascendio-planner", action) : action();
    const result = pending.then(run, run);
    pending = result.catch(() => {});
    return result;
  }

  function validate(snapshot) {
    const invalid = () => { throw Error("Invalid planner records or links."); };
    const ids = new Set();
    const acts = new Map(), chapters = new Map();
    function unique(item) {
      if (!item || typeof item.id !== "string" || !item.id || ids.has(item.id)) invalid();
      ids.add(item.id);
    }
    function record(item, chapter = false) {
      unique(item);
      if (!["title","description","group","reward"].every(k => typeof item[k] === "string") ||
          !item.title.trim() || ![item.gain,item.loss].every(n => Number.isSafeInteger(n) && n >= 0) ||
          !(item.deadline === null || Number.isSafeInteger(item.deadline) && Math.abs(item.deadline) <= 8640000000000000) ||
          !["active","failed","completed","overdue",...(chapter ? ["pending","review"] : [])].includes(item.status) ||
          (item.status === "completed" && !Number.isSafeInteger(item.completedAt))) invalid();
    }
    if (snapshot && !("habits" in Object(snapshot))) snapshot.habits = [];
    if (snapshot && !("reminders" in Object(snapshot))) snapshot.reminders = [];
    if (!snapshot || !plannerKeys.every(k => Array.isArray(snapshot[k])) || snapshot.events.length ||
        (snapshot.notebooks !== undefined && !Array.isArray(snapshot.notebooks))) invalid();
    for (const goal of snapshot.goals) {
      record(goal);
      if (!Array.isArray(goal.acts)) invalid();
      for (const act of goal.acts) {
        unique(act);
        if ((act.archived !== undefined && (!Number.isSafeInteger(act.archived) || act.archived < 0)) || typeof act.title !== "string" || !Array.isArray(act.chapters)) invalid();
        acts.set(act.id, goal.id);
        for (const chapter of act.chapters) {
          record(chapter, true);
          if (chapter.archived !== undefined && (!Number.isSafeInteger(chapter.archived) || chapter.archived < 0)) invalid();
          chapters.set(chapter.id, act.id);
        }
      }
      if (acts.get(goal.currentActId) !== goal.id) invalid();
      for (const act of goal.acts) {
        const open = act.chapters.filter(c => c.status !== "completed");
        if (open.length && (act.id !== goal.currentActId || goal.status === "completed" ||
            open[0].status === "pending" || open.slice(1).some(c => c.status !== "pending"))) invalid();
      }
    }
    for (const task of snapshot.tasks) {
      record(task);
      if (task.goalId === null ? task.actId !== null || task.chapterId !== null :
          !task.goalId || acts.get(task.actId) !== task.goalId ||
          (task.chapterId !== null && chapters.get(task.chapterId) !== task.actId)) invalid();
    }
    for (const habit of snapshot.habits) {
      unique(habit);
      const timestamp = n => Number.isSafeInteger(n) && n >= 0 && n <= 8640000000000000;
      if (typeof habit.title !== "string" || !habit.title.trim() || typeof habit.active !== "boolean" ||
          typeof habit.time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(habit.time) ||
          ![habit.gain,habit.loss].every(n => Number.isSafeInteger(n) && n >= 0) ||
          !timestamp(habit.since) || !timestamp(habit.answered) ||
          (habit.missed && (!timestamp(habit.missed.due) || typeof habit.missed.id !== "string"))) invalid();
    }
    for (const reminder of snapshot.reminders) {
      unique(reminder);
      if (typeof reminder.title !== "string" || !reminder.title.trim() || typeof reminder.done !== "boolean" ||
          !Number.isSafeInteger(reminder.due) || reminder.due <= 0 || reminder.due > 8640000000000000) invalid();
    }
    for (const book of snapshot.notebooks ?? []) {
      unique(book);
      if ((book.accent !== undefined && (typeof book.accent !== "string" || !/^#[a-f0-9]{6}$/i.test(book.accent))) ||
          (book.sequence !== undefined && (!Number.isSafeInteger(book.sequence) || book.sequence < 1)) ||
          typeof book.title !== "string" || !Number.isSafeInteger(book.updated) ||
          !Number.isSafeInteger(book.revision) || book.revision < 1 ||
          !Array.isArray(book.pages) || !book.pages.length) invalid();
      for (const page of book.pages) {
        unique(page);
        if (typeof page.title !== "string" || typeof page.body !== "string") invalid();
      }
    }
    return snapshot;
  }

  async function replace(expected, saved, sprites = [], incoming, mode = "keep") {
    await lock(async () => {
      const old = await transaction();
      const next = saved ? structuredClone(incoming) : empty();
      if (next && !next.notebooks) next.notebooks = mode === "merge" ? [] : old.notebooks;
      if (saved && mode === "merge") {
        // Keep local projects intact, including their task links.
        const localGoals = new Set(old.goals.map(g => g.id));
        const localTasks = new Set(old.tasks.map(t => t.id));
        next.goals = old.goals.concat(next.goals.filter(g => !localGoals.has(g.id)));
        next.tasks = old.tasks.concat(next.tasks.filter(t => !localTasks.has(t.id) && !localGoals.has(t.goalId)));

        const localHabits = new Set(old.habits.map(h => h.id));
        next.habits = old.habits.concat(next.habits.filter(h => !localHabits.has(h.id)));
        const localReminders = new Set(old.reminders.map(r => r.id));
        next.reminders = old.reminders.concat(next.reminders.filter(r => !localReminders.has(r.id)));
        const localBooks = new Set(old.notebooks.map(book => book.id));
        next.notebooks = old.notebooks.concat(next.notebooks.filter(book => !localBooks.has(book.id)));
        validate(next);
      }
      const update = !saved || (incoming && mode !== "keep");
      if (update) await transaction(state => Object.assign(state, next));
      try {
        await replaceSeasonData(expected, saved, sprites);
      } catch (error) {
        if (update) await transaction(state => Object.assign(state, old));
        throw error;
      }
    });
  }
  const plannerTransaction = change => transaction(change,plannerKeys);
  const notebooks = change => lock(() => transaction(change,["notebooks"]).then(s => s.notebooks));
  return { transaction, plannerTransaction, notebooks, lock, validate, replace, empty };
})();
