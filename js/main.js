const savedSeason = readSeasonData();
const data = savedSeason.data;
const config = data?.config;
const rankDivisions = config?.thresholds;
const rankThresholds = rankDivisions?.map(([xp]) => xp);
const roadmapRanks = config?.ranks.map((rank, index) =>
  index === omegaRank && rank.icon === omegaThemes.legacy.icon ? omegaThemes.legacy : rank,
);
const roadmapRewards = config ? seasonRewards(config) : [];
let resetting = false;
const journalLink = document.querySelector(".journal-link");
const journalForm = document.querySelector(".journal-form");
const journalTitle = document.querySelector("#journal-title");
const journalDescription = document.querySelector("#journal-description");
const journalXP = document.querySelector("#journal-xp");
const journalXPLabel = document.querySelector("#journal-xp-label");
const journalXPRange = document.querySelector("#journal-xp-range");
const journalToast = document.querySelector(".journal-toast");
const notesTrigger = document.querySelector(".notes-trigger");
const notesDialog = document.querySelector(".notes-dialog");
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
const progressBar = document.querySelector(".progressBar");
const resultsBoard = document.querySelector(".resultsBoard");
const currentRankButton = document.querySelector(".roadmap-current-rank");
const currentRankIcon = currentRankButton.querySelector("img");
const currentRankLabel = currentRankButton.querySelector("span");
const presentsArea = document.querySelector(".presentsArea");
const rankMarkerPositions = [0, 100 / 3, 200 / 3, 100];
const rankMarkers = document.querySelectorAll(".markersArea .marker");
rankMarkers.forEach((marker, index) => {
  marker.style.setProperty("--position", `${rankMarkerPositions[index]}%`);
});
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
const historyTrigger = document.querySelector(".history-trigger");
const historyDialog = document.querySelector(".history-dialog");
const historyEmpty = historyDialog.querySelector(".history-empty");
const historyList = historyDialog.querySelector(".history-list");
const resetTrigger = document.querySelector(".reset-trigger");
const resetDialog = document.querySelector(".reset-dialog");
const resetConfirm = resetDialog.querySelector(".reset-confirm");
const resetStatus = resetDialog.querySelector(".reset-status");
const leagueView = roadmapPage.querySelectorAll(".leagueView");
const journalSeasonMessage = document.querySelector(".journal-season-message");
const journalStartHint = document.querySelector(".journal-start-hint");
const roadmapSeasonEnds = document.querySelector(".seasonEnds");
const homeTimerLabel = document.querySelector("#home-timer-label");
const homeTimerStatus = document.querySelector(".home-timer-status");
const homeCountdown = document.querySelector(".home-countdown");
const homeCountdownValues = homeCountdown.querySelectorAll("b");
let previewRank = null;
let showingRewards = false;

journalLink.onclick = function () {
  if (data.newSeason?.expired) updateJournalLimits();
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
historyTrigger.addEventListener("click", () => {
  const entries = data.journal;
  const items = document.createDocumentFragment();
  for (const entry of entries) {
    const item = document.createElement("li");
    const text = document.createElement("div");
    const title = document.createElement("strong");
    const rating = document.createElement("span");
    item.className = "history-entry";
    title.textContent = entry.title;
    text.append(title);
    if (entry.description) {
      const description = document.createElement("p");
      description.textContent = entry.description;
      description.className = "history-description";
      text.append(description);
    }
    rating.className = "history-rating";
    rating.textContent = entry.rating;
    if (entry.rating?.startsWith("-")) rating.classList.add("loss");
    item.append(text, rating);
    items.append(item);
  }
  historyList.replaceChildren(items);
  historyEmpty.classList.toggle("hidden", entries.length > 0);
  historyList.classList.toggle("hidden", entries.length === 0);
  historyDialog.showModal();
  historyList.scrollTop = 0;
});

historyDialog.addEventListener("click", (event) => {
  if (event.target === historyDialog) historyDialog.close();
});

resetTrigger.addEventListener("click", () => {
  resetStatus.textContent = "";
  resetDialog.showModal();
});
resetDialog.addEventListener("click", (event) => {
  if (event.target === resetDialog) resetDialog.close();
});
resetConfirm.addEventListener("click", async () => {
  if (resetting) return;
  resetConfirm.disabled = true;
  resetting = true;
  try {
    await replaceSeasonData(savedSeason.raw, null);
    location.reload();
  } catch (error) {
    resetting = false;
    resetConfirm.disabled = false;
    resetStatus.textContent = error.message || "Could not reset the season and delete your images. Try again.";
  }
});
window.addEventListener("storage", (event) => {
  if (event.storageArea !== localStorage || (event.key !== "data" && event.key !== null)) return;
  if (!setupPage.classList.contains("hidden")) {
    setupStatus.textContent = "Your save changed in another tab.";
    return;
  }
  resetting = true;
  location.reload();
});

homeNextSeason.addEventListener("click", showSeasonSetup);

journalForm.addEventListener("change", (event) => {
  if (event.target.name === "journal-mode") updateJournalLimits();
});
journalForm.addEventListener("input", (event) =>
  event.target.setCustomValidity(""),
);
journalXP.addEventListener("input", () => clampXPInput(journalXP));
journalForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const season = data.newSeason;
  if (!season?.expired || season.result || Date.now() >= season.expired * 1000) return;
  const sign = updateJournalLimits();
  const title = journalTitle.value.trim();
  const description = journalDescription.value.trim();
  if (!title) {
    journalTitle.setCustomValidity("Please fill out this field.");
    journalTitle.reportValidity();
    return;
  }
  if (!journalXP.reportValidity()) return;

  const xp = journalXP.valueAsNumber;
  const previousXP = season.points;
  setSeasonXP(season, previousXP + (sign === "+" ? xp : -xp));
  const rating = `${sign}${Math.abs(season.points - previousXP)}`;
  data.journal.push({ title, description, rating });
  saveData();
  journalTitle.value = "";
  journalDescription.value = "";
  journalXP.value = "";
  updateJournalLimits();
  journalToast.classList.toggle("loss", sign === "-" ? true : false);
  journalToast.textContent = `Entry saved ${rating} XP`;
  journalToast.classList.add("visible");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(
    () => journalToast.classList.remove("visible"),
    2700,
  );
  showPendingRewards(season);
});

function clampXPInput(input) {
  if (input.validity.rangeUnderflow) {
    input.value = input.min;
  } else if (input.validity.rangeOverflow) {
    input.value = input.max;
  }
}

function updateJournalLimits() {
  const sign = journalForm.elements["journal-mode"].value;
  const points = Math.max(0, data.newSeason.points);
  const rank = getRank(points);
  const { gainMin, gainMax, lossMin, lossMax } = config.limits[rank];
  const gain = sign === "+";
  const min = gain ? gainMin : lossMin;
  const max = gain ? gainMax : lossMax;
  journalXP.min = min;
  journalXP.max = max;
  clampXPInput(journalXP);
  journalXPLabel.textContent = gain ? "XP to gain" : "XP to lose";
  journalXPLabel.innerHTML += `<span class="required">*</span>`;
  journalXPRange.textContent = `Min ${min} XP · Max ${max} XP`;
  journalTitle.placeholder = gain ? "Went to the gym" : "Stayed up too late";
  journalForm.dataset.mode = gain ? "gain" : "loss";
  return sign;
}

notesTrigger.addEventListener("click", () => {
  renderNotes();
  notesDialog.showModal();
  positionNotesDialog();
});
window.addEventListener("resize", positionNotesDialog);
window.addEventListener("scroll", positionNotesDialog, { passive: true });
new ResizeObserver(positionNotesDialog).observe(notesTrigger.closest(".journal-header"));

function positionNotesDialog() {
  if (!notesDialog.open) return;
  const { bottom, right, width } = notesTrigger.getBoundingClientRect();
  notesDialog.style.setProperty("--notes-top", `${Math.max(14, bottom + 14)}px`);
  notesDialog.style.setProperty("--notes-anchor-right", `${right}px`);
  notesDialog.style.setProperty("--notes-anchor-half", `${width / 2}px`);
}

notesDialog.addEventListener("click", (event) => {
  if (event.target === notesDialog) notesDialog.close();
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
  data.notes.push(text);
  saveData();
  noteInput.value = "";
  renderNotes();
  noteInput.focus();
});

function renderNotes() {
  const items = data.notes.map((text, index) => {
    const item = document.createElement("li");
    const label = document.createElement("span");
    const remove = document.createElement("button");
    label.textContent = text;
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove note: ${text}`);
    remove.addEventListener("click", () => {
      data.notes.splice(index, 1);
      saveData();
      renderNotes();
      noteInput.focus();
    });
    item.append(label, remove);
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
    homeSaveSeason.classList.remove("hidden");
    journalSeasonMessage.textContent = "Season finished";
    journalStartHint.textContent = "You can still add tasks in Notes.";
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
    updateJournalLimits();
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
        season.result = {
          points: season.points,
          date: new Date(season.expired * 1000).toLocaleDateString("en-GB"),
        };
        saveData();
        location.reload();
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
function saveData() {
  if (resetting) return;
  const raw = JSON.stringify(data);
  localStorage.setItem("data", raw);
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
  roadmapPage.style.setProperty("--roadmap-score-ink", rank === omegaThemes.legacy ? "#effaff" : "");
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
  const icon = spriteSource(roadmapRanks[earnedRank].icon) ?? spriteSource("placeholder_rank.png");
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
  rankMarkers.forEach((marker, index) => {
    marker.querySelector(".marker-xp").textContent = formatXP(milestones[index]);
  });
  const toPercent = (xp) => {
    const value = Math.max(start, Math.min(xp, end));
    const index = milestones.findIndex((milestone, i) => i > 0 && value <= milestone);
    const fraction = (value - milestones[index - 1]) / (milestones[index] - milestones[index - 1]);
    return rankMarkerPositions[index - 1] +
      fraction * (rankMarkerPositions[index] - rankMarkerPositions[index - 1]);
  };
  const peak = Math.max(points, season.maxPoints ?? points);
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
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (roadmapPage.classList.contains("hidden") || roadmapReward.open || !data.newSeason) return;
  if (event.target instanceof HTMLElement &&
    (event.target.isContentEditable || event.target.matches("input, textarea, select"))) return;

  event.preventDefault();
  leagueView[event.key === "ArrowLeft" ? 0 : 1].click();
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

function formatXP(xp) {
  return `${xp.toLocaleString("en")} XP`;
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
document.fonts.addEventListener("loadingdone", refitVisibleText);

function showRoadmapReward(reward, review = false) {
  const promotion = review ? null : reward.promotion;
  roadmapReward.toggleAttribute("data-promotion", Boolean(promotion));
  roadmapReward.toggleAttribute("data-omega-promotion", Boolean(promotion) && reward.rank === omegaRank);
  if (promotion) roadmapReward.setAttribute("closedby", "none");
  else roadmapReward.removeAttribute("closedby");
  rewardXP.textContent = formatRewardMilestone(reward);
  const icon = promotion
    ? promotion.icon ?? roadmapRanks[reward.rank].icon
    : reward.promotion ? "promotion_present_ticked.png" : "present_power.png";
  rewardIcon.src = spriteSource(icon) ?? spriteSource("placeholder_rank.png");
  rewardTitle.textContent = promotion ? "PROMOTION!" : review ? "Reward" : "Reward unlocked!";
  rewardText.textContent = promotion?.description ?? reward.text;
  promotionDescription.textContent = promotion ? reward.text : "";
  promotionReward.classList.toggle("hidden", !promotionDescription.textContent);
  rewardContinue.textContent = review ? "Close" : promotion ? "Continue the season" : "Continue";
  return new Promise((resolve) => {
    roadmapReward.addEventListener("close", resolve, { once: true });
    roadmapReward.showModal();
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
  document.querySelectorAll("[data-season-name]").forEach((label) => {
    label.textContent = config.name;
  });
  PAGES[0].classList.remove("hidden");
  fitHeading(homeSeasonName);
  seasonStarted();
}

initializeSeason();
