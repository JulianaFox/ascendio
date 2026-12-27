const savedSeason = readSeasonData();
const data = savedSeason.data;
const config = data?.config;
const rankDivisions = config?.thresholds;
const rankThresholds = rankDivisions?.map(([xp]) => xp);
function roadmapAppearances(ranks) {
  const isPreset = (rank, icon) => rank.icon === icon && rank.labelStyle !== "custom" && !rank.backgroundSprite;
  const result = ranks.map((rank, index) => {
    if (index === omegaRank && rank.icon === omegaThemes.legacy.icon) return omegaThemes.legacy;
    if (rank.labelStyle === "custom" && rank.pattern) {
      return { ...rank, pattern: customRankPattern(rank.pattern.sprite, rank.pattern) };
    }
    if (isPreset(rank, "starborn_icon.png") || isPreset(rank, "cosmo_rank.png")) {
      return { ...rank, ...starlightAppearance };
    }
    return rank;
  });
  if (isPreset(result[4], "starborn_icon.png") && isPreset(result[5], "ascendant_rank.png")) {
    [result[4], result[5]] = [result[5], result[4]];
  }
  return result;
}
const roadmapRanks = config && roadmapAppearances(config.ranks);
const roadmapRewards = config ? seasonRewards(config) : [];
let resetting = false;
const mindspaceLink = document.querySelector(".mindspace-link");
const mindspaceForm = document.querySelector(".mindspace-form");
const mindspaceTitle = document.querySelector("#mindspace-title");
const mindspaceDescription = document.querySelector("#mindspace-description");
const mindspaceXP = document.querySelector("#mindspace-xp");
const mindspaceXPLabel = document.querySelector("#mindspace-xp-label");
const mindspaceXPRange = document.querySelector("#mindspace-xp-range");
const mindspaceToast = document.querySelector(".mindspace-toast");
const personalTrigger = document.querySelector(".personal-trigger");
const personalDialog = document.querySelector(".personal-dialog");
const mindspaceSwitcher = mountViewSwitcher("mindspace", "Mindspace", document.querySelectorAll(".mindspace-view"),
  data?.mindspace, (view) => saveSeasonView("mindspace", view));
const personalSwitcher = mountViewSwitcher("personal", "Personal", personalDialog.querySelectorAll(".personal-view"),
  data?.personal, (view) => saveSeasonView("personal", view));
const notesForm = document.querySelector(".notes-form");
const noteInput = document.querySelector("#note-text");
const notesEmpty = document.querySelector(".notes-empty");
const notesList = document.querySelector(".notes-list");
let toastTimeout;
const roadMap = document.querySelector(".folder.roadMap");
const PAGES = document.querySelectorAll(".PAGE");
const backBtn = document.querySelectorAll(".backBtn");
const roadmapPage = document.querySelector(".leagueMenu");
const homeSeasonName = document.querySelector(".home-season [data-season-name]");
const roadmapSeasonName = roadmapPage.querySelector("[data-season-name]");
const homeNextSeason = document.querySelector(".home-next-season");
const homeSaveSeason = document.querySelector(".home-save-trigger");
const roadmapProgress = document.querySelector(".roadmap-progress");
const roadmapScale = roadmapProgress.querySelector(".roadmap-scale");
const roadmapTrack = mountRankTrack(roadmapScale, "XP in this rank");
const resultsBoard = document.querySelector(".resultsBoard");
const currentRankButton = document.querySelector(".roadmap-current-rank");
const currentRankIcon = currentRankButton.querySelector("img");
const currentRankLabel = currentRankButton.querySelector("span");
const presentsArea = document.querySelector(".presentsArea");
const roadmapReward = document.querySelector(".roadmap-reward");
const rewardIcon = roadmapReward.querySelector(".roadmap-reward-icon");
const rewardTitle = roadmapReward.querySelector("#roadmap-reward-title");
const rewardText = roadmapReward.querySelector("#roadmap-reward-text");
const rewardXP = roadmapReward.querySelector(".roadmap-reward-xp");
const promotionReward = roadmapReward.querySelector(".roadmap-promotion-reward");
const promotionDescription = promotionReward.querySelector(".roadmap-promotion-description");
const rewardContinue = roadmapReward.querySelector("button");
roadmapReward.addEventListener("cancel", (event) => {
  if (roadmapReward.hasAttribute("data-promotion")) event.preventDefault();
});
const resetTrigger = document.querySelector("#reset-progress");
const resetDialog = document.querySelector(".reset-dialog");
const resetConfirm = resetDialog.querySelector(".reset-confirm");
const resetStatus = resetDialog.querySelector(".reset-status");
const leagueView = roadmapPage.querySelectorAll(".leagueView");
const mindspaceSeasonMessage = document.querySelector(".mindspace-season-message");
const mindspaceStartHint = document.querySelector(".mindspace-start-hint");
const roadmapSeasonEnds = document.querySelector(".seasonEnds");
const homeTimerLabel = document.querySelector("#home-timer-label");
const homeTimerStatus = document.querySelector(".home-timer-status");
const homeCountdown = document.querySelector(".home-countdown");
const homeCountdownValues = homeCountdown.querySelectorAll("b");
let previewRank = null;
let showingRewards = false;

mindspaceLink.onclick = function () {
  if (data.newSeason?.expired) updateMindspaceLimits();
  PAGES[0].classList.add("hidden");
  PAGES[1].classList.remove("hidden");
};

roadMap.onclick = function () {
  PAGES[0].classList.add("hidden");
  roadmapPage.classList.remove("hidden");
  openRoadmap();
};

backBtn.forEach((btn) => {
  btn.addEventListener("click", () => {
    mindspaceSwitcher.close();
    setRoadmapPattern(null);
    previewRank = null;
    PAGES.forEach((page, i) => {
      if (i != 0) {
        page.classList.add("hidden");
      } else {
        page.classList.remove("hidden");
      }
    });
    fitHeading(homeSeasonName);
  });
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || event.defaultPrevented || event.isComposing ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const back = document.querySelector(".PAGE:not(.hidden) .backBtn");
  if (!back) return;
  if (event.repeat) {
    event.preventDefault();
    return;
  }
  if (document.querySelector(":popover-open")) return;
  const dialog = event.target.closest?.("dialog[open]");
  if (dialog) {
    event.preventDefault();
    if (dialog.getAttribute("closedby") === "none") return;
    if (dialog.requestClose) dialog.requestClose();
    else if (dialog.dispatchEvent(new Event("cancel", { cancelable: true }))) dialog.close();
    return;
  }
  if (document.querySelector("dialog[open]")) return;

  event.preventDefault();
  const goalBack = document.querySelector("#mindspace-goals:not(.hidden) [data-goal-back]");
  if (back.classList.contains("mindspace-back") && goalBack) {
    goalBack.click();
    mindspaceSwitcher.toggle.focus({ preventScroll: true });
    return;
  }
  back.click();
  (back.classList.contains("roadmap-back") ? roadMap : mindspaceLink).focus({ preventScroll: true });
});

mountHistory(document.querySelector(".history-trigger"), document.querySelector(".history-dialog"), () => data?.journal ?? []);

const manage = document.querySelector("#manage");
const confirmation = document.querySelector("#confirmation");
const endSeason = document.querySelector("#end-season");
let ending = false;
manage.addEventListener("click", () => manage.hidePopover());
function positionManage() {
  const anchor = document.querySelector(".manage-trigger").getBoundingClientRect();
  manage.style.top = anchor.bottom + 15 + "px";
  const right = Math.max(10, innerWidth - anchor.right);
  manage.style.right = right + "px";
  manage.style.setProperty("--anchor", innerWidth - right - anchor.left - anchor.width / 2 - 3 + "px");
}
manage.addEventListener("beforetoggle", positionManage);
window.addEventListener("resize", positionManage);
function showActionDialog(dialog, desktopTarget) {
  const touch = matchMedia("(pointer: coarse)").matches;
  const heading = dialog.querySelector("h2");
  heading.tabIndex = -1;
  heading.autofocus = touch;
  desktopTarget.autofocus = !touch;
  dialog.showModal();
}

function confirmSeasonAction(early) {
  ending = early;
  resetStatus.textContent = "";
  document.querySelector("#reset-title").textContent = early ? "End season early?" : "Reset your progress?";
  document.querySelector("#reset-description").textContent = early
    ? "Finish now with your current XP. Your planner, notes and history will stay."
    : "Permanently delete your season, tasks, goals, habits, reminders, notebooks, notes, history and uploaded images.";
  const phrase = early ? "CONFIRM" : "RESET PROGRESS";
  document.querySelector("#confirmation-label").textContent = "Type " + phrase + " to continue";
  confirmation.value = "";
  resetConfirm.textContent = "Confirm";
  resetConfirm.disabled = true;
  confirmation.oninput = () => resetConfirm.disabled = confirmation.value !== phrase;
  showActionDialog(resetDialog, confirmation);
}
resetTrigger.onclick = () => confirmSeasonAction(false);
endSeason.onclick = () => confirmSeasonAction(true);
resetDialog.addEventListener("click", (event) => {
  if (event.target === resetDialog) resetDialog.close();
});
resetConfirm.addEventListener("click", async () => {
  if (resetting) return;
  resetConfirm.disabled = true;
  resetting = true;
  try {
    if (ending) await finishSeason(true);
    else await plannerStore.replace(savedSeason.raw, null);
    location.reload();
  } catch (error) {
    resetting = false;
    resetConfirm.disabled = false;
    resetStatus.textContent = error.message || "Could not reset the season and delete your images. Try again.";
  }
});
window.addEventListener("storage", (event) => {
  if (event.storageArea !== localStorage || (event.key !== "data" && event.key !== null)) return;
  const raw = localStorage.getItem("data");
  if (raw === savedSeason.raw || syncExternalSeasonViews(raw)) return;
  if (!setupPage.classList.contains("hidden")) {
    setupStatus.textContent = "Your save changed in another tab.";
    return;
  }
  resetting = true;
  location.reload();
});

homeNextSeason.addEventListener("click", showSeasonSetup);

mindspaceForm.addEventListener("change", (event) => {
  if (event.target.name === "mindspace-mode") updateMindspaceLimits();
});
mindspaceForm.addEventListener("input", (event) =>
  event.target.setCustomValidity(""),
);
mindspaceXP.addEventListener("blur", () => clampXPInput(mindspaceXP));
mindspaceForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const season = data.newSeason;
  if (!season?.expired || season.result || Date.now() >= season.expired * 1000) return;
  const sign = updateMindspaceLimits();
  const title = mindspaceTitle.value.trim();
  const description = mindspaceDescription.value.trim();
  if (!title) {
    mindspaceTitle.setCustomValidity("Please fill out this field.");
    mindspaceTitle.reportValidity();
    return;
  }
  if (!mindspaceXP.reportValidity()) return;

  const xp = mindspaceXP.valueAsNumber;
  const rating = recordXP({ title, description }, sign === "+" ? xp : -xp);
  mindspaceTitle.value = "";
  mindspaceDescription.value = "";
  mindspaceXP.value = "";
  updateMindspaceLimits();
  mindspaceToast.classList.toggle("loss", sign === "-" ? true : false);
  mindspaceToast.textContent = `Entry saved ${rating} XP`;
  mindspaceToast.classList.add("visible");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(
    () => mindspaceToast.classList.remove("visible"),
    2700,
  );
  showPendingRewards(season);
});

function recordXP(entry, delta) {
  const season = data.newSeason;
  const points = season.points, peak = season.maxPoints;
  if (delta) setSeasonXP(season, points + delta);
  const rating = (delta < 0 ? "-" : "+") + Math.abs(season.points - points);
  data.journal.push({ ...entry, rating });
  try {
    saveData();
  } catch (error) {
    data.journal.pop();
    season.points = points;
    season.maxPoints = peak;
    throw error;
  }
  return rating;
}

async function finishSeason(early) {
  await planner.flush();
  const season = data.newSeason;
  const originalDeadline = season.expired;
  if (early) season.expired = Math.floor(Date.now() / 1000);
  season.result = { points: season.points, date: new Date(season.expired * 1000).toLocaleDateString("en-GB") };
  try {
    saveData();
  } catch (error) {
    delete season.result;
    season.expired = originalDeadline;
    throw error;
  }
}

function clampXPInput(input) {
  if (input.validity.rangeUnderflow) {
    input.value = input.min;
  } else if (input.validity.rangeOverflow) {
    input.value = input.max;
  }
}

function updateMindspaceLimits() {
  const sign = mindspaceForm.elements["mindspace-mode"].value;
  const points = Math.max(0, data.newSeason.points);
  const rank = getRank(points);
  const { gainMin, gainMax, lossMin, lossMax } = config.limits[rank];
  const gain = sign === "+";
  const min = gain ? gainMin : lossMin;
  const max = gain ? gainMax : lossMax;
  mindspaceXP.min = min;
  mindspaceXP.max = max;
  if (document.activeElement !== mindspaceXP) clampXPInput(mindspaceXP);
  mindspaceXPLabel.textContent = gain ? "XP to gain" : "XP to lose";
  mindspaceXPLabel.innerHTML += `<span class="required">*</span>`;
  mindspaceXPRange.textContent = `Min ${min} XP · Max ${max} XP`;
  mindspaceTitle.placeholder = gain ? "Went to the gym" : "Stayed up too late";
  mindspaceForm.dataset.mode = gain ? "gain" : "loss";
  return sign;
}

personalTrigger.addEventListener("click", () => {
  renderNotes();
  const desktop = matchMedia("(hover: hover) and (pointer: fine)").matches;
  personalDialog.showModal();
  positionPersonalDialog();
  (desktop ? personalSwitcher.toggle : personalDialog).focus({ preventScroll: true });
});
window.addEventListener("resize", positionPersonalDialog);
window.addEventListener("scroll", positionPersonalDialog, { passive: true });
new ResizeObserver(positionPersonalDialog).observe(personalTrigger.closest(".mindspace-header"));

function positionPersonalDialog() {
  if (!personalDialog.open) return;
  const { bottom, right, width } = personalTrigger.getBoundingClientRect();
  personalDialog.style.setProperty("--personal-top", `${Math.max(14, bottom + 14)}px`);
  personalDialog.style.setProperty("--personal-anchor-right", `${right}px`);
  personalDialog.style.setProperty("--personal-anchor-half", `${width / 2}px`);
}

personalDialog.addEventListener("close", personalSwitcher.close);
personalDialog.addEventListener("click", (event) => {
  if (event.target === personalDialog) personalDialog.close();
});
noteInput.addEventListener("input", () => noteInput.setCustomValidity(""));
notesForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = noteInput.value.trim();
  if (!text) {
    noteInput.setCustomValidity("Please write a note.");
    noteInput.reportValidity();
    return;
  }
  data.notes.push({text,checked:false});
  saveData();
  noteInput.value = "";
  renderNotes();
  noteInput.focus();
});

function renderNotes() {
  const items = data.notes.map((value, index) => {
    const note = typeof value === "string" ? {text:value,checked:false} : value;
    const item = document.createElement("li");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = note.checked;
    check.ariaLabel = "Mark note as done";
    const label = document.createElement("textarea");
    label.rows = 1;
    label.ariaLabel = "Note";
    label.value = note.text;
    const done = document.createElement("del");
    done.textContent = note.text;
    function persist() {
      data.notes[index] = note;
      saveData();
    }
    check.onchange = () => {
      note.checked = check.checked;
      done.textContent = note.text;
      if (note.checked) label.replaceWith(done);
      else done.replaceWith(label);
      persist();
    };
    label.oninput = () => {
      if (note.checked || !label.value.trim()) return;
      note.text = label.value;
      persist();
    };
    label.onblur = () => label.value = note.text;
    label.onkeydown = event => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        label.blur();
      }
    };
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "note-delete";
    remove.ariaLabel = "Delete note";
    remove.addEventListener("click", () => {
      data.notes.splice(index, 1);
      saveData();
      renderNotes();
      noteInput.focus();
    });
    item.append(check, note.checked ? done : label, remove);
    return item;
  });
  notesList.replaceChildren(...items);
  notesList.classList.toggle("hidden", items.length === 0);
  notesEmpty.classList.toggle("hidden", items.length > 0);
}

function formatSeasonEnd(expired) {
  const date = new Date(expired * 1000);
  const day = date.getDate();
  const suffix = day >= 11 && day <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[day % 10] ?? "th");
  return `${day}${suffix} ${date.toLocaleDateString("en-GB", { month: "long" })} ${date.getFullYear()}`;
}

function seasonStarted() {
  const season = data.newSeason;
  if (season?.result) {
    homeNextSeason.classList.remove("hidden");
    endSeason.disabled = true;
    mindspaceSeasonMessage.textContent = "Season finished";
    mindspaceStartHint.textContent = "Start a new season to use Entries.";
    const endDate = formatSeasonEnd(season.expired);
    homeTimerLabel.textContent = "Season ended";
    homeTimerStatus.textContent = endDate;
    roadmapSeasonEnds.textContent = endDate;
    return;
  }
  if (season?.expired) {
    const previousXP = season.points;
    const previousPeak = season.maxPoints;
    setSeasonXP(season, previousXP);
    if (season.points !== previousXP || season.maxPoints !== previousPeak) saveData();
    updateMindspaceLimits();
    document.querySelectorAll(".finish_season").forEach((el) => el.remove());
    document
      .querySelectorAll(".start_season")
      .forEach((el) => el.classList.remove("hidden"));
    homeTimerLabel.textContent = "Season ends in";
    homeTimerStatus.classList.add("hidden");
    homeCountdown.classList.remove("hidden");
    const unitSizes = [86400, 3600, 60, 1];
    const unitLabels = ["d.", "h.", "m.", "s."];
    function updateTime() {
      if (resetting || data.newSeason !== season) return;
      const secondsLeft = Math.max(
        0,
        season.expired - Math.floor(Date.now() / 1000),
      );
      let remaining = secondsLeft;
      const roadmapUnits = [];
      unitSizes.forEach((size, index) => {
        const value = Math.floor(remaining / size);
        remaining %= size;
        homeCountdownValues[index].textContent = String(value).padStart(2, "0");
        if (value && roadmapUnits.length < 2) {
          roadmapUnits.push(`${value} ${unitLabels[index]}`);
        }
      });

      if (secondsLeft === 0) {
        resetting = true;
        finishSeason(false).then(() => location.reload()).catch(error => {
          resetting = false;
          homeTimerStatus.textContent = error.message;
          homeTimerStatus.classList.remove("hidden");
        });
        return;
      }

      roadmapSeasonEnds.textContent = `Ends in ${roadmapUnits.join(" ") || "0s."}`;
    }
    updateTime();
    setInterval(() => {
      updateTime();
    }, 1000);
  }
}
function syncExternalSeasonViews(raw) {
  if (!data || !raw || !savedSeason.raw) return false;
  try {
    const previous = JSON.parse(savedSeason.raw);
    const latest = JSON.parse(raw);
    const views = seasonViewPreferences(latest);
    for (const scope of Object.keys(views)) {
      delete previous[scope];
      delete latest[scope];
    }
    if (JSON.stringify(previous) !== JSON.stringify(latest)) return false;
    Object.assign(data, views);
    savedSeason.raw = raw;
    mindspaceSwitcher.restore(views.mindspace);
    personalSwitcher.restore(views.personal);
    return true;
  } catch {
    return false;
  }
}

function saveSeasonView(scope, view) {
  if (!data) return;
  try {
    saveData({ [scope]: view });
  } catch {
    // The switcher stays usable for this visit if storage is unavailable.
  }
}

function saveData(viewChange) {
  const current = localStorage.getItem("data");
  if (current !== savedSeason.raw && !syncExternalSeasonViews(current)) throw Error("Season changed in another tab.");
  const raw = JSON.stringify(viewChange ? { ...data, ...viewChange } : data);
  localStorage.setItem("data", raw);
  if (viewChange) Object.assign(data, viewChange);
  savedSeason.raw = raw;
}
function getRank(points) {
  return rankThresholds.findLastIndex((threshold) => points >= threshold);
}

function hasUnlockedAdvancedRanks(season) {
  return Math.max(season.points, season.maxPoints) >= rankThresholds[advancedRank];
}

function setSeasonXP(season, points) {
  const floor = hasUnlockedAdvancedRanks(season) ? rankThresholds[advancedRank] : 0;
  season.points = Math.max(floor, Math.min(points, Number.MAX_SAFE_INTEGER));
  season.maxPoints = Math.max(season.points, season.maxPoints ?? 0);
}

function getLastVisibleRank(season) {
  return hasUnlockedAdvancedRanks(season) ? omegaRank : advancedRank;
}

function openRoadmap() {
  const season = data.newSeason;
  renderRoadmap();
  if (season) showPendingRewards(season);
}

function renderRoadmap() {
  const season = data.newSeason;
  const active = Boolean(season?.expired && !season.result);
  const points = season?.result?.points ?? season?.points ?? 0;
  const earnedRank = season ? getRank(points) : null;
  const lastVisibleRank = season ? getLastVisibleRank(season) : null;
  const viewedRank = season ? Math.min(previewRank ?? earnedRank, lastVisibleRank) : null;
  const advancedLocked = viewedRank === advancedRank && !hasUnlockedAdvancedRanks(season);
  const omegaLocked = viewedRank === omegaRank && earnedRank < omegaRank;
  const rankLocked = advancedLocked || omegaLocked;
  const omegaRevealed = viewedRank === omegaRank &&
    Math.max(points, season.maxPoints ?? 0) >= rankThresholds[omegaRank];
  roadmapPage.classList.toggle("roadmap-omega", omegaRevealed);
  const omegaCurrent = viewedRank === omegaRank && !omegaLocked;
  roadmapPage.toggleAttribute("data-omega-current", omegaCurrent);
  const rank = roadmapRanks[viewedRank] ?? zeroRank;
  const appearance = advancedLocked || (omegaLocked && !omegaRevealed) ? lockedRank : rank;
  roadmapProgress.toggleAttribute("data-rank-locked", rankLocked);
  const omegaTheme = omegaCurrent && Object.values(omegaThemes).find(theme => theme.icon === rank.icon);
  roadmapPage.style.setProperty("--roadmap-score-ink", omegaTheme?.scoreInk ?? "");
  const rankName = advancedLocked ? "Advanced ranks" : rank.name;
  paintRankAppearance(roadmapPage, appearance, rankName);
  setRoadmapPattern(appearance.pattern ?? null);

  roadmapPage.toggleAttribute("data-season-active", active);
  fitHeading(roadmapSeasonName);
  leagueView[0].classList.toggle("hidden", !season);
  leagueView[1].classList.toggle("hidden", !season);
  leagueView[0].disabled = viewedRank === 0;
  leagueView[1].disabled = viewedRank === lastVisibleRank;

  const hasTrack = Boolean(season) && viewedRank < omegaRank && !advancedLocked;
  roadmapProgress.classList.toggle("hidden", !season);
  roadmapScale.classList.toggle("hidden", !hasTrack);
  currentRankButton.classList.toggle("hidden", omegaCurrent);
  if (!season) return;

  const division = rankDivisions[earnedRank].findLastIndex((xp) => points >= xp);
  const label = formatRankLabel(earnedRank, division);
  const icon = spriteSource(roadmapRanks[earnedRank].icon) ?? spriteSource("star_rank.png");
  if (currentRankIcon.getAttribute("src") !== icon) currentRankIcon.src = icon;
  currentRankLabel.textContent = label;
  currentRankButton.setAttribute("aria-label", `Go to current rank: ${label}`);
  resultsBoard.textContent = rankLocked
    ? `Unlock at ${formatXP(rankThresholds[viewedRank])}`
    : formatXP(points);
  if (hasTrack) {
    renderRankProgress(viewedRank, points, season);
  }
}

function renderRankProgress(rank, points, season) {
  const start = rankThresholds[rank];
  const end = rankThresholds[rank + 1];
  const milestones = [...rankDivisions[rank], end];
  renderRankTrackLabels(roadmapTrack, milestones);
  const toPercent = (xp) => {
    const value = Math.max(start, Math.min(xp, end));
    const index = milestones.findIndex((milestone, i) => i > 0 && value <= milestone);
    const fraction = (value - milestones[index - 1]) / (milestones[index] - milestones[index - 1]);
    return rankMarkerPositions[index - 1] +
      fraction * (rankMarkerPositions[index] - rankMarkerPositions[index - 1]);
  };
  const peak = Math.max(points, season.maxPoints ?? points);
  const { bar: progressBar } = roadmapTrack;
  progressBar.style.setProperty("--current", `${toPercent(points)}%`);
  progressBar.style.setProperty("--peak", `${toPercent(peak)}%`);
  progressBar.setAttribute("aria-valuemin", start);
  progressBar.setAttribute("aria-valuemax", end);
  progressBar.setAttribute("aria-valuenow", Math.max(start, Math.min(end, points)));

  const rewards = roadmapRewards.filter((reward) =>
    reward.text && (reward.promotion ? reward.rank - 1 : reward.rank) === rank,
  );
  presentsArea.replaceChildren(...rewards.map((reward) => renderRewardMarker(reward, season, toPercent(reward.xp))));
}

function renderRewardMarker(reward, season, position) {
  const collected = hasCollectedReward(season, reward);
  const marker = document.createElement(collected ? "button" : "span");
  const icon = document.createElement("img");
  const label = formatRewardMilestone(reward);
  const sprite = reward.promotion ? "promotion_present" : "present";
  icon.src = `img/${sprite}${collected ? "_ticked" : ""}.png`;
  icon.alt = collected ? "" : `${label} reward (locked)`;
  marker.className = "roadmap-gift";
  marker.classList.toggle("roadmap-gift-promotion", Boolean(reward.promotion));
  marker.title = collected ? `View reward · ${label}` : icon.alt;
  marker.style.setProperty("--position", `${position}%`);
  marker.append(icon);
  if (collected) {
    marker.type = "button";
    marker.setAttribute("aria-label", marker.title);
    marker.setAttribute("aria-haspopup", "dialog");
    marker.addEventListener("click", () => {
      if (!roadmapReward.open && !showingRewards) showRoadmapReward(reward, true);
    });
  }
  return marker;
}

currentRankButton.addEventListener("click", () => {
  previewRank = null;
  renderRoadmap();
  if (currentRankButton.classList.contains("hidden")) resultsBoard.focus({ preventScroll: true });
});

leagueView.forEach((button, index) => {
  button.addEventListener("click", () => {
    const season = data.newSeason;
    if (!season) return;
    const earnedRank = getRank(season.result?.points ?? season.points);
    const next = (previewRank ?? earnedRank) + (index === 0 ? -1 : 1);
    if (next < 0 || next > getLastVisibleRank(season)) return;
    previewRank = next === earnedRank ? null : next;
    renderRoadmap();
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.target instanceof HTMLElement &&
    (event.target.isContentEditable || event.target.matches("input, textarea, select"))) return;

  const previous = event.key === "ArrowLeft";
  if (!PAGES[1].classList.contains("hidden")) {
    if (document.querySelector("dialog[open]:not(.personal-dialog)")) return;
    const switcher = personalDialog.open ? personalSwitcher : mindspaceSwitcher;
    event.preventDefault();
    (previous ? switcher.previous : switcher.next).click();
    switcher.toggle.focus({ preventScroll: true });
    return;
  }
  if (roadmapPage.classList.contains("hidden") || roadmapReward.open || !data.newSeason) return;
  event.preventDefault();
  leagueView[previous ? 0 : 1].click();
});

async function showPendingRewards(season) {
  if (showingRewards || roadmapReward.open) return;
  showingRewards = true;
  try {
    for (const reward of roadmapRewards) {
      const peak = Math.max(season.points, season.maxPoints ?? 0);
      if (peak < reward.xp || hasCollectedReward(season, reward)) continue;
      (season.collectedPresents ??= []).push(reward.id);
      saveData();
      if (!roadmapPage.classList.contains("hidden")) renderRoadmap();
      await showRoadmapReward(reward);
    }
  } finally {
    showingRewards = false;
  }
}

function hasCollectedReward(season, reward) {
  return season.collectedPresents.includes(reward.id);
}

function formatRankLabel(rank, division) {
  const name = roadmapRanks[rank].name;
  return rank === omegaRank ? name : `${name} ${divisions[division]}`;
}

function formatRewardMilestone({ xp, rank, division }) {
  return `${formatXP(xp)} · ${formatRankLabel(rank, division)}`;
}

function fitRewardScene() {
  if (!roadmapReward.open) return;
  roadmapReward.removeAttribute("data-compact");
  roadmapReward.removeAttribute("data-flow-text");
  rewardText.style.removeProperty("font-size");
  promotionDescription.style.removeProperty("font-size");

  const text = promotionReward.classList.contains("hidden") ? rewardText : promotionDescription;
  const fits = () => roadmapReward.scrollHeight <= roadmapReward.clientHeight &&
    roadmapReward.scrollWidth <= roadmapReward.clientWidth;
  if (fitText(text, fits)) return;

  roadmapReward.setAttribute("data-compact", "");
  if (fitText(text, fits, 10)) return;

  roadmapReward.setAttribute("data-flow-text", "");
  fitText(text, fits, 8);
}

function refitVisibleText() {
  for (const label of document.querySelectorAll(".roadmap-rank-name, [data-season-name]")) fitHeading(label);
  fitRewardScene();
}

window.addEventListener("resize", refitVisibleText);
matchMedia("(orientation: portrait)").addEventListener("change", () => {
  requestAnimationFrame(() => {
    if (window.scrollX && (window.visualViewport?.scale ?? 1) === 1) {
      window.scrollTo({ left: 0, top: window.scrollY, behavior: "instant" });
    }
  });
});
document.fonts.addEventListener("loadingdone", refitVisibleText);

function showRoadmapReward(reward, review = false) {
  const promotion = review ? null : reward.promotion;
  roadmapReward.toggleAttribute("data-promotion", Boolean(promotion));
  roadmapReward.toggleAttribute("data-omega-promotion", Boolean(promotion) && reward.rank === omegaRank);
  if (promotion) roadmapReward.setAttribute("closedby", "none");
  else roadmapReward.removeAttribute("closedby");
  rewardXP.hidden = !!reward.planner;
  rewardXP.textContent = reward.planner ? "" : formatRewardMilestone(reward);
  const icon = promotion
    ? promotion.icon ?? roadmapRanks[reward.rank].icon
    : reward.promotion ? "promotion_present_ticked.png" : "present_power.png";
  rewardIcon.src = spriteSource(icon) ?? spriteSource("star_rank.png");
  setShadowText(rewardTitle, promotion ? "PROMOTION!" : review ? "Reward" : "Reward unlocked!");
  rewardText.textContent = promotion?.description ?? reward.text;
  promotionDescription.textContent = promotion ? reward.text : "";
  promotionReward.classList.toggle("hidden", !promotionDescription.textContent);
  rewardContinue.textContent = review ? "Close" : promotion ? "Continue the season" : "Continue";
  return new Promise((resolve) => {
    roadmapReward.addEventListener("close", resolve, { once: true });
    showActionDialog(roadmapReward, rewardContinue);
    fitRewardScene();
    roadmapReward.scrollTop = 0;
  });
}

async function initializeSeason() {
  let spritesUnavailable = false;
  try {
    await loadSpriteLibrary();
  } catch {
    spritesUnavailable = true;
  }
  if (!data) {
    showSeasonSetup();
    if (spritesUnavailable) setupStatus.textContent = "Image storage is unavailable. Built-in designs are still available.";
    return;
  }
  if (!data.newSeason?.result && data.newSeason?.expired * 1000 > Date.now()) {
    preloadSeasonRanks(roadmapRanks);
    for (const key of [...Object.values(seasonViewChoices).flat(), "paragraph"]) preloadMindspaceIcon(key);
  }
  setShadowText(homeSeasonName, config.name);
  roadmapSeasonName.textContent = config.name;
  await planner.start();
  PAGES[0].classList.remove("hidden");
  fitHeading(homeSeasonName);
  seasonStarted();
}

initializeSeason();
