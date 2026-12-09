const setupPage = document.querySelector(".season-setup");
const setupForm = setupPage.querySelector("form");
const setupEditor = setupPage.querySelector(".setup-rank-fields");
const setupStatus = setupPage.querySelector(".setup-status");
const setupPreview = setupPage.querySelector(".setup-preview-stage");
const setupPreviewXP = setupPreview.querySelector(".setup-preview-xp");
const [setupPreviousRank, setupNextRank] = setupPreview.querySelectorAll(".leagueView");
const setupPattern = createRoadmapPattern(setupPreview.querySelector("canvas"));
const setupStart = setupPage.querySelector(".setup-start");
const setupBackButtons = setupPage.querySelectorAll(".setup-home");
const setupRankSelect = setupForm.elements.rank;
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
];

function newCustomAppearance(rank) {
  const { theme, pattern } = defaultRanks[rank];
  return {
    name: "",
    icon: "placeholder_rank.png",
    backgroundSprite: "",
    base: theme.base,
    glow: theme.glow,
    sprite: pattern.sprite,
    labelFill: "#ffdd00",
    labelShadow: "#000000",
    roadmapTitleShadow: theme.accent,
    roadmapTitleOutline: theme.ink,
    roadmapTitleOutlineEnabled: true,
    buttonTop: "#fffdfd",
    buttonFill: theme.base,
    buttonEdge: theme.ink,
    buttonInk: theme.ink,
  };
}

function showSeasonSetup() {
  if (!setupDraft) {
    setupDraft = {
      rankSpans: [...defaultRankSpans],
      limits: structuredClone(defaultLimits),
      styles: defaultRanks.slice(0, omegaRank).map((_, rank) => ({
        mode: "default",
        labelStyle: "classic",
        custom: newCustomAppearance(rank),
      })),
      omegaTheme: "love",
      rewards: defaultRanks.slice(0, omegaRank).map(() => ["", "", ""]),
      promotions: { advanced: "", omega: "" },
    };
    updateRankOptions();
  }
  if (savedSeason.raw && !data) {
    setupPage.querySelector(".setup-intro").textContent =
      "Create a new season. Your previous season progress and rewards will be replaced when you start.";
  }
  document.querySelectorAll(".PAGE").forEach((page) => page.classList.add("hidden"));
  setRoadmapPattern(null);
  setupBackButtons.forEach((button) => button.classList.toggle("hidden", !data?.newSeason?.result));
  setupPage.classList.remove("hidden");
  renderSetupRank();
  window.scrollTo(0, 0);
  setupSeasonName.focus({ preventScroll: true });
}

function selectedRank() {
  return Number(setupRankSelect.value);
}

function setupAppearance(rank) {
  if (rank === omegaRank) return omegaThemes[setupDraft.omegaTheme];
  const preset = defaultRanks[rank];
  const { mode, custom, labelStyle } = setupDraft.styles[rank];
  if (mode === "default") return { ...preset, labelStyle };
  return {
    ...preset,
    name: custom.name.trim() || "Star",
    icon: custom.icon,
    backgroundSprite: custom.backgroundSprite,
    theme: { ...preset.theme, base: custom.base, glow: custom.glow },
    pattern: custom.sprite ? { ...preset.pattern, sprite: custom.sprite } : null,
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
    [field === "icon" ? "placeholder_rank.png" : "", emptyLabel],
    ...builtIns,
    ...Array.from(records, ([id, record]) => [`upload:${store}:${id}`, record.name]),
  ];
  if (choice && !options.some(([reference]) => reference === choice)) options.push([choice, "Missing image"]);
  const select = setupSelect(field, options, choice);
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

  group.append(setupField("Rank design", setupSelect("appearanceMode", [
    ["default", "Default"], ["custom", "Custom"],
  ], setupDraft.styles[rank].mode)));
  const design = document.createElement("div");
  design.className = "setup-design-fields";
  group.append(design);
  renderSetupDesign(rank, design);
}

function renderSetupDesign(rank, group) {
  group.replaceChildren();
  const rankStyle = setupDraft.styles[rank];
  if (rankStyle.mode === "default") {
    group.append(setupField("Text style", setupSelect("labelStyle", [
      ["classic", "Classic · color fill"], ["experimental", "Experimental · colored shadow"],
    ], rankStyle.labelStyle)));
    return;
  }

  const custom = rankStyle.custom;
  const name = setupInput("rankName", "text", custom.name);
  name.placeholder = "Star";
  name.maxLength = 28;
  group.append(setupField("Rank name", name));
  setupSpritePicker(group, "Emblem", "icon", custom.icon, "rankSprites", builtInEmblems, "Placeholder");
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
    rankStyle.custom = newCustomAppearance(rank);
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
  const group = setupGroup("XP Per Journal Entry");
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
  setupPreview.classList.toggle("roadmap-omega", rank === omegaRank);
  paintRankAppearance(setupPreview, appearance);
  setupPattern(appearance.pattern ?? null);
  const { thresholds } = rankProgression(setupDraft.rankSpans);
  const minimum = thresholds[rank][0];
  const end = thresholds[rank + 1]?.[0];
  const bounds = setupForm.elements.rankBounds;
  const minLabel = `Min: ${minimum?.toLocaleString("en") ?? "—"}`;
  const rangeLabel = `${minLabel} — Max: ${end?.toLocaleString("en") ?? "—"}`;
  const label = rank === omegaRank ? minLabel : rangeLabel;
  if (bounds.value !== label) bounds.value = label;
  if (minimum === null) setupPreviewXP.textContent = "";
  else if (rank === omegaRank) setupPreviewXP.textContent = `${minimum.toLocaleString("en")}+ XP`;
  else setupPreviewXP.textContent = end === null ? "" : `${minimum.toLocaleString("en")} – ${end.toLocaleString("en")} XP`;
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
    if (button === setupNextRank) setupRankSelect.scrollIntoView({ block: "center" });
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
      points: 0, maxPoints: 0, collectedPresents: [],
      expired: Math.floor(Date.now() / 1000) + days * 86400,
    },
    notes: Array.isArray(previous?.notes) ? previous.notes : [],
    journal: Array.isArray(previous?.journal) ? previous.journal : [],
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
