# Ascendio ✨

Ascendio is a **rank-based productivity game for personal growth**. Give yourself a season, pick a few goals, and see how far you can climb toward Omega. 🌌 You choose the rewards, too. A cup of hot cocoa for finishing your first chapter? ☕

**New in [1.1.1](VERSION.md)** 💜

- **Keyboard shortcuts.** In Mindspace and Personal, press ← or → to switch sections. Focus the section name and press Enter or Space to open the menu. Browse with ↑ and ↓, press Enter or Space to choose, or Esc to cancel.
- **Mobile fixes.** Date and time filters fit small screens, empty iOS filters show examples, and season confirmations wait for you to tap before opening the keyboard.
- **Starry skies.** Starborn now comes right before Omega in Valor. Starborn and Cosmo share a midnight-blue sky with drifting four-pointed stars.
- **Design tweaks.** Omega Deep Blue has darker XP text, Vanguard gets more room on large screens, and reward artwork and section icons preload when you open an active season.

**New in 1.1.0** 💜 Plan tasks and goals in Mindspace, check in on daily habits, keep a journal, and choose a whole new look for your ranks.

## 🚀 Try it

[Play Ascendio in your browser](https://julianafox.github.io/ascendio/) or download the project and open [index.html](index.html). No account or build step needed. Ascendio runs on plain HTML, CSS, JavaScript, and Canvas.

## 🎮 How a season works

1. **Set your challenge. ⏳** Name your season and choose how long it lasts. Start with the default 25 days or pick anything from 1 to 366 days.
2. **Make progress. 🌱** Complete tasks, check in on habits, or open **Mindspace → Entries** to log a good habit or setback. Each rank has its own limits on how much XP you can gain or lose.
3. **Follow your Roadmap. 🗺️** Climb through divisions I, II, and III of each rank and collect the rewards you picked along the way. Once you unlock Advanced Ranks, you can’t fall below rank four for the rest of the season.
4. **See where you landed. 🌟** When the countdown ends, XP pauses. You can still use your planner, look back through **History**, and begin a new season when you’re ready. Your planner, notes, and history carry over.

With the default settings, **Advanced Ranks unlock at 4,500 XP** and **Omega at 12,750 XP**. You can change the XP ranges, limits, and rewards in the Rank Editor before you start.

## 🎨 Make it yours

Pick a **Design theme** in the Rank Editor and watch your Roadmap preview come to life.

- 🌸 **Enchanted** — Sprout → Blossom → Adventuress → Foxie → Enthusiast → Cosmo → **Omega Love**
- 🛡️ **Valor** — Scout → Squire → Vanguard → Fenrir → Ascendant → Starborn → **Omega Deep Blue**
- 🛠️ **Custom** starts with six ranks named First through Sixth and **Omega Legacy**. Choose or upload an emblem for each of the six ranks, or give any of them a built-in design.

Love Enchanted but want Fenrir as your fourth rank? Pick rank four and choose **Appearance → Rank design → Valor**. You can mix themes, change Omega separately, or customize individual names, colors, emblems, backgrounds, and animated patterns.

## 📚 Inside Mindspace

Use **Tasks** for everyday to-dos. Give a task a deadline, set its XP, and pick a little reward for finishing it. For bigger plans, open **Goals** and break a project into acts, chapters, and tasks.

Open **Personal** for a space of your own.

- 📝 **Notes** — Jot down ideas and check things off your list.
- 🔔 **Reminders** — Pick a date and time for something you don’t want to forget.
- 🌱 **Habits** — Choose a daily check-in time and set XP for each habit.
- 📓 **Journal** — Write in notebooks with live Markdown formatting. Import a `.md` file as a new page or download the current page.

**Keyboard tip** ✨ Use `←` and `→` to browse ranks on the Roadmap. Press `Esc` to go back one level in Mindspace or return home from the Roadmap. In a notebook, use the exit button to leave.

## 💾 Keep your progress

Ascendio saves your profile locally in your browser. The live demo and a downloaded copy have separate saves. Before switching devices or clearing browser data, go to **Manage → Save & Load profile data → Download JSON**.

Your backup includes your season, history, notes, planner, notebooks, and the custom images used by your ranks. Keep it somewhere private. Anyone with the file can read your entries.

To restore a backup, choose **Load profile data** during setup or open the same menu in **Manage**. Loading replaces your season, history, and notes. For tasks, goals, habits, reminders, and notebooks, you can keep your local data, replace it, or merge both copies. Local records win on conflicts.

## 💞 A little backstory

I started Ascendio as a personal project in 2024. In 2026, I came back to give the ranks a softer look and make each season easier to shape around your own goals. 🌱

## License

Copyright © 2026 Juliana. The original Ascendio software is available under the [Apache License 2.0](LICENSE). You may use the code commercially under its terms.

- **Name and logos.** The [branding policy](branding/LICENSE) reserves the Ascendio name and visual identity. Use your own product name and branding for a fork unless I (Juliana) provide written permission.
- **Rank artwork.** The original artwork in [ranks/](ranks/LICENSE.md) is licensed under CC BY-NC 4.0. For a commercial release, replace these assets or contact me to discuss permession for their use.
- **Fonts.** The bundled fonts have their own licenses below.

## Fonts

Ascendio bundles [Noto Sans](fonts/NotoSans-OFL.txt) (regular and italic) and [Lilita One](fonts/LilitaOne-OFL.txt) under the SIL Open Font License 1.1.

- Noto Sans © 2022 The Noto Project Authors.
- Lilita One © 2011 Juan Montoreano (juan@remolacha.biz). The bundled font identifies “Lilita One” as a Reserved Font Name. The upstream license also reserves “Lilita”.
