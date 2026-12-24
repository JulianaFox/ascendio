{
  const header = document.querySelector(".headerRoadmap");
  header.insertAdjacentHTML("beforeend", `
    <div class="roadmap-debug-tools">
      <form class="roadmap-debug" aria-label="Debug XP">
        <label for="roadmap-debug-xp">Debug XP</label>
        <div class="roadmap-debug-controls">
          <button class="raised-button" type="submit" value="-1" aria-label="Subtract XP">−</button>
          <input id="roadmap-debug-xp" type="number" inputmode="numeric" min="1" max="${Number.MAX_SAFE_INTEGER}" step="1" value="100" required>
          <button class="raised-button" type="submit" value="1" aria-label="Add XP">+</button>
        </div>
      </form>
      <form class="roadmap-debug-time" aria-label="Debug season timer">
        <label for="roadmap-debug-seconds">Debug · Seconds left</label>
        <div class="roadmap-debug-controls">
          <input id="roadmap-debug-seconds" type="number" inputmode="numeric" min="0" step="1" value="300" required>
          <button class="raised-button" type="submit">Set</button>
        </div>
      </form>
    </div>
  `);
  const form = header.querySelector(".roadmap-debug");
  const input = form.querySelector("#roadmap-debug-xp");
  input.addEventListener("input", () => {
    input.setCustomValidity("");
    clampXPInput(input);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const season = data?.newSeason;
    if (!season?.expired || season.result || showingRewards || Date.now() >= season.expired * 1000) return;
    const amount = input.valueAsNumber;
    const direction = Number(event.submitter?.value);
    if (!Number.isSafeInteger(amount) || amount < 1 || ![-1, 1].includes(direction)) return;
    const next = season.points + amount * direction;
    if (!Number.isSafeInteger(next)) {
      input.setCustomValidity("The resulting XP is too large.");
      input.reportValidity();
      return;
    }
    setSeasonXP(season, next);
    saveData();
    updateMindspaceLimits();
    openRoadmap();
  });

  const timerForm = header.querySelector(".roadmap-debug-time");
  const seconds = timerForm.querySelector("input");
  seconds.addEventListener("input", () => seconds.setCustomValidity(""));
  timerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const season = data?.newSeason;
    if (!season?.expired || season.result || resetting) return;
    const remaining = seconds.valueAsNumber;
    const deadline = Math.floor(Date.now() / 1000) + remaining;
    if (!Number.isSafeInteger(remaining) || remaining < 0 || !Number.isFinite(new Date(deadline * 1000).getTime())) {
      seconds.setCustomValidity("Enter a supported whole number of seconds.");
      seconds.reportValidity();
      return;
    }
    const previous = season.expired;
    season.expired = deadline;
    try {
      saveData();
    } catch {
      season.expired = previous;
      seconds.setCustomValidity("Could not save the season timer.");
      seconds.reportValidity();
    }
  });
}
