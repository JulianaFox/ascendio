const setupPage = document.querySelector(".season-setup");
const setupForm = setupPage.querySelector("form");
const setupEditor = setupPage.querySelector(".setup-rank-fields");
const setupStatus = setupPage.querySelector(".setup-status");
const setupPreview = setupPage.querySelector(".setup-preview-stage");
const setupPreviewProgress = setupPreview.querySelector(".setup-preview-progress");
const setupPreviewTrack = mountRankTrack(setupPreviewProgress.querySelector(".roadmap-scale"), "Example rank progress");
setupPreviewTrack.bar.setAttribute("aria-valuenow", "50");
const setupPreviewOmega = setupPreview.querySelector(".setup-preview-omega");
const [setupPreviousRank, setupNextRank] = setupPreview.querySelectorAll(".leagueView");
const setupPattern = createRoadmapPattern(setupPreview.querySelector("canvas"));
const setupStart = setupPage.querySelector(".setup-start");
const setupBackButtons = setupPage.querySelectorAll(".setup-home");
const setupRankSelect = setupForm.elements.rank;
const rankDesigns = {
  enchanted: { title: "Enchanted", ranks: defaultRanks, omega: "love" },
  valor: { title: "Valor", ranks: valorRanks, omega: "deepBlue" },
  custom: { title: "Custom", omega: "legacy" },
};
const designOptions = Object.entries(rankDesigns).map(([key, design]) => [key, design.title]);
const setupThemeSelect = setupForm.elements.designTheme;
setupThemeSelect.replaceChildren(...designOptions.map(([key, title]) => new Option(title, key)));
const customRankNames = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth"];
const setupSeasonName = setupForm.elements.season_name;
const uploadStatus = document.createElement("p");
uploadStatus.className = "setup-upload-status";
uploadStatus.setAttribute("role", "status");
const setupOmegaGroups = [
  ["Classic", [["legacy", "Legacy"], ["deepBlue", "Deep Blue"], ["marine", "Marine"], ["rose", "Rose"]]],
  ["Experimental", [["love", "Love"], ["energy", "Energy"]]],
];

let setupDraft;
let pendingUploads = 0;
let startingSeason = false;
const lastUploads = new Map();

const customInterfaceColors = [
  ["buttonTop", "Button gradient top"],
  ["buttonFill", "Button gradient bottom"],
  ["buttonEdge", "Interface outline"],
  ["buttonInk", "Arrow and text color"],
  ["progressFillStart", "Progress gradient start"],
  ["progressFillEnd", "Progress gradient end"],
];

function customAppearance(rank) {
  const preset = rankDesigns[setupThemeSelect.value].ranks?.[rank];
  const theme = preset?.theme ?? { glow: "#f5f6f8", base: "#a4aab3", ink: "#303844", accent: "#596575", fill: "#dee6ef" };
  const defaultName = preset?.name ?? customRankNames[rank];
  return {
    defaultName,
    name: defaultName,
    theme,
    icon: preset ? "star_rank.png" : "",
    backgroundSprite: "",
    base: theme.base,
    glow: theme.glow,
    pattern: preset?.pattern ?? defaultRanks[rank].pattern,
    sprite: preset?.pattern.sprite ?? "tools_icon.svg",
    labelFill: preset ? "#ffdd00" : "#ffffff",
    labelShadow: "#000000",
    roadmapTitleShadow: theme.accent,
    roadmapTitleOutline: theme.ink,
    roadmapTitleOutlineEnabled: true,
    buttonTop: "#fffdfd",
    buttonFill: preset?.buttonFill ?? theme.base,
    buttonEdge: theme.ink,
    buttonInk: theme.ink,
    progressFillStart: theme.fill,
    progressFillEnd: theme.accent,
    ...setupDraft.styles[rank].custom,
  };
}

function suggestSeasonName(now = new Date()) {
  const seasonIndex = Math.floor((now.getMonth() + 1) / 3) % 4;
  const season = ["Winter", "Spring", "Summer", "Fall"][seasonIndex];
  const suggestions = [
    "Deep Focus",
    String(now.getFullYear()),
    season,
    `${season} Reset`,
    "Small Steps",
    "Steady Progress",
    "Fresh Start",
    "Momentum",
    "New Chapter",
    "Cozy Focus",
    "Chapter I",
    "Level Up"
  ];
  return suggestions[Math.floor(Math.random() * suggestions.length)];
}

function showSeasonSetup() {
  if (!setupDraft) {
    showAppVersion();
    setupDraft = {
      rankSpans: [...defaultRankSpans],
      limits: structuredClone(defaultLimits),
      styles: defaultRanks.slice(0, omegaRank).map(() => ({
        mode: setupThemeSelect.value,
        labelStyle: "classic",
        custom: {},
      })),
      omegaTheme: rankDesigns[setupThemeSelect.value].omega,
      rewards: defaultRanks.slice(0, omegaRank).map(() => ["", "", ""]),
      promotions: { advanced: "", omega: "" },
    };
    updateRankOptions();
  }
  if (savedSeason.raw && !data) {
    setupPage.querySelector(".setup-intro").textContent =
      "Your saved season could not be opened. Load a profile backup or start a new season to replace the saved progress.";
  }
  document.querySelectorAll(".PAGE").forEach((page) => page.classList.add("hidden"));
  setRoadmapPattern(null);
  setupBackButtons.forEach((button) => button.classList.toggle("hidden", !data?.newSeason?.result));
  setupPage.classList.remove("hidden");
  setupSeasonName.placeholder = `e.g. ${suggestSeasonName()}`;
  renderSetupRank();
  window.scrollTo(0, 0);
  setupSeasonName.focus({ preventScroll: true });
}

async function showAppVersion() {
  if (location.protocol === "file:") return;
  try {
    const response = await fetch("VERSION.md", { cache: "no-cache" });
    if (!response.ok) return;
    const version = (await response.text()).match(/^\s*(?:#+\s+)?(?:Ascendio\s+)?Version:\s*(\d+\.\d+\.\d+(?:[-+][\w.+-]+)?)(?=\s|$)/i)?.[1];
    if (version) setupPage.querySelector(".setup-version").textContent = `Version ${version}`;
  } catch {
    // The version in the page is available offline.
  }
}

function selectedRank() {
  return Number(setupRankSelect.value);
}

function setupAppearance(rank) {
  if (rank === omegaRank) return omegaThemes[setupDraft.omegaTheme];
  const { mode, labelStyle } = setupDraft.styles[rank];
  if (mode !== "custom") return { ...rankDesigns[mode].ranks[rank], labelStyle };
  const custom = customAppearance(rank);
  return {
    name: custom.name.trim() || custom.defaultName,
    icon: custom.icon || "custom_rank.png",
    backgroundSprite: custom.backgroundSprite,
    theme: { ...custom.theme, base: custom.base, glow: custom.glow },
    pattern: customRankPattern(custom.sprite, custom.pattern),
    labelStyle: "custom",
    labelFill: custom.labelFill,
    labelShadow: custom.labelShadow,
    labelOutline: custom.labelShadow,
    roadmapTitleShadow: custom.roadmapTitleShadow,
    roadmapTitleOutline: custom.roadmapTitleOutline,
    roadmapTitleOutlineEnabled: custom.roadmapTitleOutlineEnabled,
    buttonTop: custom.buttonTop,
    buttonFill: custom.buttonFill,
    buttonEdge: custom.buttonEdge,
    buttonInk: custom.buttonInk,
    progressFillStart: custom.progressFillStart,
    progressFillEnd: custom.progressFillEnd,
  };
}

function updateRankOptions() {
  const rank = selectedRank();
  setupRankSelect.replaceChildren(...defaultRanks.map((_, index) => {
    const name = setupAppearance(index).name;
    return new Option(index === omegaRank ? name : `${index + 1} · ${name}`, index);
  }));
  setupRankSelect.value = rank;
}

function updateSetupRankName(rank) {
  const name = setupAppearance(rank).name;
  setupRankSelect.options[rank].textContent = rank === omegaRank ? name : `${rank + 1} · ${name}`;
  for (const label of setupEditor.querySelectorAll("[data-reward-division]")) {
    label.textContent = `${name} ${label.dataset.rewardDivision} reward`;
  }
}

function setupField(label, control) {
  const field = document.createElement("label");
  field.textContent = label;
  field.append(control);
  return field;
}

function setupGroup(title, parent = setupEditor) {
  const group = document.createElement("fieldset");
  group.className = "setup-group";
  const legend = document.createElement("legend");
  legend.textContent = title;
  group.append(legend);
  parent.append(group);
  return group;
}

function setupSelect(name, options, value) {
  const select = document.createElement("select");
  select.name = name;
  select.append(...options.map(([key, label]) => new Option(label, key)));
  select.value = value;
  return select;
}

function setupInput(name, type, value) {
  const input = document.createElement("input");
  input.name = name;
  input.type = type;
  input.value = value;
  return input;
}

function setupNumber(name, value) {
  const input = setupInput(name, "number", value ?? "");
  input.min = 0;
  input.max = maxSeasonXP;
  input.step = 1;
  return input;
}

function setupReset(action, label, reset) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "setup-reset";
  button.dataset.action = action;
  button.textContent = label;
  button.addEventListener("click", () => {
    reset();
    renderSetupRank();
    setupEditor.querySelector(`[data-action="${action}"]`)?.focus();
  });
  return button;
}

function setupSpritePicker(group, title, field, choice, store, builtIns, emptyLabel) {
  const records = spriteLibrary.get(store);
  const options = [
    ...(emptyLabel ? [["", emptyLabel]] : []),
    ...builtIns,
    ...Array.from(records, ([id, record]) => [`upload:${store}:${id}`, record.name]),
  ];
  if (choice && !options.some(([reference]) => reference === choice)) options.push([choice, "Missing image"]);
  const select = setupSelect(field, options, choice);
  if (field === "icon" && emptyLabel) select.options[0].disabled = true;
  select.dataset.spriteStore = store;
  const file = setupInput(`upload-${field}`, "file", "");
  file.accept = ".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml";
  file.addEventListener("change", () => uploadSetupSprite(field, store, file));
  const row = document.createElement("div");
  row.className = "setup-sprite";
  const label = setupField("", select);
  const caption = document.createElement("span");
  caption.className = "setup-label-icon";
  caption.textContent = title;
  if (field === "icon") {
    caption.classList.add("setup-label-emblem");
    const emblem = document.createElement("img");
    emblem.src = "img/emblem_icon.png";
    emblem.alt = "";
    caption.prepend(emblem);
  } else {
    caption.classList.add(field === "sprite" ? "setup-label-pattern" : "setup-label-background");
  }
  label.prepend(caption);
  row.append(label, setupField(`Upload ${title.toLowerCase()}`, file));
  group.append(row);
}

async function uploadSetupSprite(field, store, control) {
  const file = control.files[0];
  if (!file) return;
  if (startingSeason) {
    control.value = "";
    return;
  }
  const rank = selectedRank();
  const appearance = setupDraft.styles[rank].custom;
  const slot = `${rank}:${field}`;
  lastUploads.set(slot, file);
  pendingUploads++;
  setupStart.disabled = true;
  uploadStatus.textContent = "Saving image…";
  try {
    const reference = await saveSprite(store, file, savedSeason.raw);
    const selectFile = lastUploads.get(slot) === file && setupDraft.styles[rank].custom === appearance;
    if (selectFile) appearance[field] = reference;
    for (const select of setupEditor.querySelectorAll(`[data-sprite-store="${store}"]`)) {
      if (!Array.from(select.options).some((option) => option.value === reference)) {
        select.add(new Option(file.name, reference));
      }
      if (selectFile && selectedRank() === rank && select.name === field) {
        select.value = reference;
      }
    }
    if (selectedRank() === rank && !setupPage.classList.contains("hidden")) renderSetupPreview();
    uploadStatus.textContent = "Image saved to your library.";
  } catch (error) {
    uploadStatus.textContent = error.message || "Could not save the image. Try again.";
  } finally {
    pendingUploads--;
    if (lastUploads.get(slot) === file) lastUploads.delete(slot);
    setupStart.disabled = pendingUploads > 0;
    if (control.files[0] === file) control.value = "";
  }
}

function renderSetupAppearance(rank) {
  const group = setupGroup("Appearance");
  if (rank === omegaRank) {
    const select = setupSelect("omegaTheme", [], "");
    for (const [title, themes] of setupOmegaGroups) {
      const options = document.createElement("optgroup");
      options.label = title;
      options.append(...themes.map(([value, name]) => new Option(`Omega ${name}`, value)));
      select.append(options);
    }
    select.value = setupDraft.omegaTheme;
    group.append(setupField("Omega theme", select));
    return;
  }

  group.append(setupField("Rank design", setupSelect("appearanceMode", designOptions, setupDraft.styles[rank].mode)));
  const design = document.createElement("div");
  design.className = "setup-design-fields";
  group.append(design);
  renderSetupDesign(rank, design);
}

function renderSetupDesign(rank, group) {
  group.replaceChildren();
  const rankStyle = setupDraft.styles[rank];
  if (rankStyle.mode !== "custom") {
    group.append(setupField("Text style", setupSelect("labelStyle", [
      ["classic", "Classic · color fill"], ["experimental", "Experimental · colored shadow"],
    ], rankStyle.labelStyle)));
    return;
  }

  const custom = customAppearance(rank);
  const name = setupInput("rankName", "text", custom.name);
  name.placeholder = custom.defaultName;
  name.maxLength = 28;
  group.append(setupField("Rank name", name));
  setupSpritePicker(group, "Emblem", "icon", custom.icon, "rankSprites", builtInEmblems, custom.icon ? null : "Choose an emblem");
  setupSpritePicker(group, "Pattern symbol", "sprite", custom.sprite, "patternSprites", builtInPatterns, "No pattern");
  setupSpritePicker(group, "Background image", "backgroundSprite", custom.backgroundSprite, "rankSprites", [], "Use background colors");
  group.append(uploadStatus);
  const colorField = (key, label) => setupField(label, setupInput(key, "color", custom[key]));
  const background = setupGroup("Background Gradient", group);
  background.classList.add("setup-fields");
  background.append(colorField("glow", "Background center"), colorField("base", "Background edge"));

  const text = setupGroup("Text", group);
  text.classList.add("setup-fields");
  text.append(
    colorField("labelFill", "Text color"),
    colorField("labelShadow", "Shadow color"),
  );

  const roadmapText = setupGroup("Roadmap Text", group);
  roadmapText.classList.add("setup-fields");
  const outlineColor = setupInput("roadmapTitleOutline", "color", custom.roadmapTitleOutline);
  outlineColor.disabled = !custom.roadmapTitleOutlineEnabled;
  const outlineEnabled = setupInput("roadmapTitleOutlineEnabled", "checkbox", "on");
  outlineEnabled.checked = custom.roadmapTitleOutlineEnabled;
  const outlineToggle = setupField("Show outline", outlineEnabled);
  outlineToggle.className = "setup-outline-toggle";
  outlineToggle.prepend(outlineEnabled);
  const outlineFields = document.createElement("div");
  outlineFields.className = "setup-outline-fields";
  outlineFields.append(setupField("Roadmap title outline", outlineColor), outlineToggle);
  roadmapText.append(colorField("roadmapTitleShadow", "Roadmap title shadow"), outlineFields);

  const interfaceColors = setupGroup("UX/UI", group);
  interfaceColors.classList.add("setup-fields", "setup-interface-fields");
  interfaceColors.append(...customInterfaceColors.map(([key, label]) => colorField(key, label)));
  group.append(setupReset("appearance", "Reset custom design", () => {
    rankStyle.custom = {};
    updateSetupRankName(rank);
  }));
}

function renderSetupThresholds(rank) {
  const group = setupGroup("Rank XP Range");
  group.classList.add("setup-rank-range");
  if (rank !== omegaRank) {
    const span = setupNumber("rankSpan", setupDraft.rankSpans[rank]);
    span.min = minimumRankSpan;
    group.append(setupField("XP for this rank", span));
  }
  const bounds = document.createElement("output");
  bounds.name = "rankBounds";
  bounds.className = "setup-xp-bounds";
  if (rank === omegaRank) bounds.setAttribute("aria-label", "Minimum XP for Omega");
  group.append(bounds);
  if (rank !== omegaRank) group.append(setupReset("thresholds", "Reset this rank’s XP range", () => {
    setupDraft.rankSpans[rank] = defaultRankSpans[rank];
  }));
}

function renderSetupLimits(rank) {
  const group = setupGroup("XP Per Mindspace Entry");
  const fields = document.createElement("div");
  fields.className = "setup-fields";
  const limits = setupDraft.limits[rank];
  for (const [key, label] of [["gainMin", "Gain min"], ["gainMax", "Gain max"], ["lossMin", "Loss min"], ["lossMax", "Loss max"]]) {
    const caption = document.createElement("span");
    caption.className = key.startsWith("gain") ? "setup-gain" : "setup-loss";
    caption.textContent = label;
    const field = setupField("", setupNumber(key, limits[key]));
    field.prepend(caption);
    fields.append(field);
  }
  group.append(fields);
  group.append(setupReset("limits", "Reset this rank’s XP limits", () => {
    setupDraft.limits[rank] = { ...defaultLimits[rank] };
  }));
}

function renderSetupRewards(rank) {
  const group = setupGroup("Rewards");
  const hint = document.createElement("p");
  hint.id = "setup-reward-limit";
  hint.className = "setup-field-hint";
  hint.textContent = `Up to ${rewardTextLimit} characters per reward.`;
  group.append(hint);
  function rewardField(label, name, value, division) {
    const field = document.createElement("textarea");
    field.name = name;
    field.rows = 2;
    field.value = value;
    field.placeholder = "Optional reward";
    field.setAttribute("aria-describedby", hint.id);
    const wrapper = setupField("", field);
    const caption = document.createElement("span");
    caption.className = "setup-reward-caption";
    const text = document.createElement("span");
    text.textContent = label;
    if (division) text.dataset.rewardDivision = division;
    const gift = document.createElement("img");
    gift.src = division ? "img/present.png" : "img/promotion_present.png";
    gift.classList.toggle("setup-promotion-icon", !division);
    gift.classList.toggle("setup-advanced-promotion-icon", !division && rank === advancedRank);
    gift.alt = "";
    caption.append(text, gift);
    wrapper.prepend(caption);
    return wrapper;
  }
  if (rank === advancedRank || rank === omegaRank) {
    const key = rank === advancedRank ? "advanced" : "omega";
    group.append(rewardField(key === "advanced" ? "Advanced Ranks promotion reward" : "Omega promotion reward",
      "promotion", setupDraft.promotions[key]));
  }
  const name = setupAppearance(rank).name;
  setupDraft.rewards[rank]?.forEach((text, division) => {
    if (!hasRankRewardSlot(rank, division)) return;
    const step = divisions[division];
    group.append(rewardField(`${name} ${step} reward`, `reward-${division}`, text, step));
  });
}

function renderSetupPreview() {
  const rank = selectedRank();
  const appearance = setupAppearance(rank);
  const isOmega = rank === omegaRank;
  setupPreview.classList.toggle("roadmap-omega", isOmega);
  paintRankAppearance(setupPreview, appearance);
  setupPattern(appearance.pattern ?? null);
  const { thresholds } = rankProgression(setupDraft.rankSpans);
  const minimum = thresholds[rank][0];
  const end = thresholds[rank + 1]?.[0];
  const bounds = setupForm.elements.rankBounds;
  const minLabel = `Min: ${minimum?.toLocaleString("en") ?? "—"}`;
  const rangeLabel = `${minLabel} — Max: ${end?.toLocaleString("en") ?? "—"}`;
  const label = isOmega ? minLabel : rangeLabel;
  if (bounds.value !== label) bounds.value = label;
  setupPreviewProgress.classList.toggle("hidden", isOmega);
  setupPreviewOmega.classList.toggle("hidden", !isOmega);
  if (isOmega) {
    setupPreviewOmega.textContent = minimum === null ? "—" : `${minimum.toLocaleString("en")}+ XP`;
  } else {
    renderRankTrackLabels(setupPreviewTrack, [...thresholds[rank], end]);
  }
}

function renderSetupRank() {
  const rank = selectedRank();
  setupPreviousRank.disabled = rank === 0;
  setupNextRank.disabled = rank === omegaRank;
  setupEditor.replaceChildren();
  renderSetupAppearance(rank);
  renderSetupThresholds(rank);
  renderSetupLimits(rank);
  renderSetupRewards(rank);
  renderSetupPreview();
}

for (const [button, step] of [[setupPreviousRank, -1], [setupNextRank, 1]]) {
  button.addEventListener("click", (event) => {
    setupRankSelect.value = selectedRank() + step;
    renderSetupRank();
    if (!button.disabled) return;
    if (event.detail === 0) {
      const otherArrow = button === setupPreviousRank ? setupNextRank : setupPreviousRank;
      otherArrow.focus({ preventScroll: true });
    }
  });
}

function constrainSeasonName() {
  const name = limitCharacters(setupSeasonName.value, seasonNameLimit);
  if (name !== setupSeasonName.value) setupSeasonName.value = name;
}

setupSeasonName.addEventListener("compositionend", constrainSeasonName);
setupForm.addEventListener("input", ({ target, isComposing }) => {
  if (target instanceof HTMLSelectElement || target.type === "file") return;
  if (target === setupSeasonName) {
    if (!isComposing) constrainSeasonName();
    setupStatus.textContent = "";
    return;
  }
  const rank = selectedRank();
  const style = setupDraft.styles[rank];
  const { name, value } = target;
  if (name === "rankName") {
    style.custom.name = value;
    updateSetupRankName(rank);
  } else if (name === "roadmapTitleOutlineEnabled") {
    style.custom.roadmapTitleOutlineEnabled = target.checked;
    setupForm.elements.roadmapTitleOutline.disabled = !target.checked;
  } else if (target.type === "color") {
    style.custom[name] = value;
  } else if (name === "rankSpan") {
    setupDraft.rankSpans[rank] = target.valueAsNumber;
  } else if (Object.hasOwn(defaultLimits[rank], name)) {
    setupDraft.limits[rank][name] = Number.isNaN(target.valueAsNumber) ? null : target.valueAsNumber;
  } else if (name.startsWith("reward-") || name === "promotion") {
    const text = limitCharacters(value, rewardTextLimit);
    if (text !== value) target.value = text;
    if (name === "promotion") setupDraft.promotions[rank === advancedRank ? "advanced" : "omega"] = target.value;
    else setupDraft.rewards[rank][Number(name.at(-1))] = target.value;
  }
  setupStatus.textContent = "";
  renderSetupPreview();
});

setupForm.addEventListener("change", ({ target }) => {
  if (!(target instanceof HTMLSelectElement)) return;
  if (target === setupThemeSelect) {
    for (const style of setupDraft.styles) style.mode = target.value;
    setupDraft.omegaTheme = rankDesigns[target.value].omega;
    updateRankOptions();
    renderSetupRank();
    return;
  }
  if (target === setupRankSelect) {
    renderSetupRank();
    return;
  }
  const rank = selectedRank();
  const { name, value } = target;
  const style = setupDraft.styles[rank];
  if (name === "appearanceMode") {
    style.mode = value;
    renderSetupDesign(rank, setupEditor.querySelector(".setup-design-fields"));
    updateSetupRankName(rank);
  } else if (name === "labelStyle") {
    style.labelStyle = value;
  } else if (name === "omegaTheme") {
    setupDraft.omegaTheme = value;
  } else if (target.dataset.spriteStore) {
    lastUploads.delete(`${rank}:${name}`);
    style.custom[name] = value;
  }
  renderSetupPreview();
});

function showSetupError(message, rank, field) {
  if (rank !== null) {
    setupRankSelect.value = rank;
    renderSetupRank();
  }
  setupStatus.textContent = message;
  const control = setupForm.elements[field];
  control?.focus();
  control?.setCustomValidity(message);
  control?.reportValidity();
  control?.setCustomValidity("");
}

setupForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (setupStart.disabled) return;
  if (setupThemeSelect.value === "custom") {
    const missing = setupDraft.styles.findIndex((style) => style.mode === "custom" && !style.custom.icon);
    if (missing !== -1) {
      setupRankSelect.value = missing;
      renderSetupRank();
      alert("Choose or upload an emblem for each rank before starting a Custom season. You can also choose Enchanted or Valor under Rank design.");
      setupForm.elements.icon.focus();
      return;
    }
  }
  const name = setupSeasonName.value.trim();
  const duration = setupForm.elements.days;
  const days = duration.valueAsNumber;
  if (!name) return showSetupError("Enter a season name.", null, "season_name");
  if (name !== limitCharacters(name, seasonNameLimit)) {
    return showSetupError(`Use up to ${seasonNameLimit} characters for the season name.`, null, "season_name");
  }
  if (!duration.validity.valid) {
    return showSetupError(`Enter a whole number from ${duration.min} to ${duration.max} days.`, null, "days");
  }
  const { thresholds, invalidRank } = rankProgression(setupDraft.rankSpans);
  if (invalidRank !== null) {
    const span = setupDraft.rankSpans[invalidRank];
    const message = Number.isSafeInteger(span) && span >= minimumRankSpan
      ? "The total XP across ranks must be at most 1,000,000,000."
      : `Enter at least ${minimumRankSpan} whole XP for each rank.`;
    return showSetupError(message, invalidRank, "rankSpan");
  }
  const limits = setupDraft.limits;
  for (const [rank, values] of limits.entries()) {
    const invalidLimit = Object.keys(values).find((key) =>
      !Number.isSafeInteger(values[key]) || values[key] < 0 || values[key] > maxSeasonXP);
    if (invalidLimit) return showSetupError("Enter a whole XP amount from 0 to 1,000,000,000.", rank, invalidLimit);
    if (values.gainMin > values.gainMax) return showSetupError("Gain max must be at least gain min.", rank, "gainMax");
    if (values.lossMin > values.lossMax) return showSetupError("Loss max must be at least loss min.", rank, "lossMax");
  }
  const previous = savedSeason.saved;
  const fresh = {
    version: seasonDataVersion,
    config: {
      name, days, thresholds, limits,
      ranks: defaultRanks.map((_, rank) => setupAppearance(rank)),
      rewards: setupDraft.rewards.map((steps) => steps.map(limitRewardText)),
      promotions: {
        advanced: limitRewardText(setupDraft.promotions.advanced),
        omega: limitRewardText(setupDraft.promotions.omega),
      },
    },
    newSeason: {
      points: 0, maxPoints: 0, collectedPresents: [], startedAt: Date.now(),
      expired: Math.floor(Date.now() / 1000) + days * 86400,
    },
    notes: Array.isArray(previous?.notes) ? previous.notes : [],
    journal: Array.isArray(previous?.journal) ? previous.journal : [],
    ...seasonViewPreferences(previous, readLegacySeasonViews()),
  };
  startingSeason = true;
  setupStart.disabled = true;
  setupBackButtons.forEach((button) => { button.disabled = true; });
  try {
    await replaceSeasonData(savedSeason.raw, fresh);
    location.reload();
  } catch (error) {
    startingSeason = false;
    setupStart.disabled = false;
    setupBackButtons.forEach((button) => { button.disabled = false; });
    setupStatus.textContent = error.message || "The season could not be saved. Check your browser storage and try again.";
  }
});

setupBackButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setupPattern(null);
    setupPage.classList.add("hidden");
    document.querySelector(".home-menu").classList.remove("hidden");
    homeNextSeason.focus();
  });
});
