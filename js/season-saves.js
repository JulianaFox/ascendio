const seasonSaveFormat = "ascendio-season";
const maxSaveBytes = 128 * 1024 * 1024;
const maxEncodedSpriteLength = 4 * Math.ceil(5 * 1024 * 1024 / 3);
const saveDialog = document.querySelector(".season-save-dialog");
const savePanel = saveDialog.querySelector(".season-save-panel");
const exportForm = saveDialog.querySelector(".season-export-form");
const importForm = saveDialog.querySelector(".season-import-form");
const saveStatus = saveDialog.querySelector(".season-save-status");
let saveBusy = false;

function validateSeasonSave(saved) {
  const { config, newSeason, notes, journal } = saved ?? {};
  const invalid = () => { throw new Error("This file does not contain a valid Ascendio season."); };
  const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
  if (saved?.version !== seasonDataVersion ||
      typeof config?.name !== "string" || !config.name.trim() || config.name !== limitCharacters(config.name, seasonNameLimit) ||
      !integer(config.days, 1, 3650) || !Array.isArray(config.thresholds) ||
      config.thresholds.length !== defaultRanks.length) invalid();

  let previousXP = -1;
  for (const [rank, steps] of config.thresholds.entries()) {
    if (!Array.isArray(steps) || steps.length !== (rank === omegaRank ? 1 : divisions.length)) invalid();
    for (const xp of steps) {
      if (!integer(xp, previousXP + 1, maxSeasonXP)) invalid();
      previousXP = xp;
    }
  }
  if (config.thresholds[0][0] !== 0 || !Array.isArray(config.limits) ||
      config.limits.length !== defaultRanks.length || !config.limits.every((limits) =>
        integer(limits?.gainMin, 0, maxSeasonXP) && integer(limits.gainMax, limits.gainMin, maxSeasonXP) &&
        integer(limits.lossMin, 0, maxSeasonXP) && integer(limits.lossMax, limits.lossMin, maxSeasonXP))) invalid();

  const validText = (text) => typeof text === "string" && text === limitCharacters(text, rewardTextLimit);
  if (!Array.isArray(config.rewards) || config.rewards.length !== omegaRank ||
      !config.rewards.every((steps) => Array.isArray(steps) && steps.length === divisions.length && steps.every(validText)) ||
      !validText(config.promotions?.advanced) || !validText(config.promotions.omega)) invalid();

  const color = (value) => typeof value === "string" && /^#[a-f\d]{6}$/i.test(value);
  const upload = (value, store) => typeof value === "string" &&
    value.startsWith(`upload:${store}:`) && /^[a-f\d]{32}$/.test(value.split(":").at(-1)) &&
    value.split(":").length === 3;
  const validIcon = (icon, rank) => rank === omegaRank
    ? Object.values(omegaThemes).some((appearance) => appearance.icon === icon)
    : upload(icon, "rankSprites") ||
      (typeof icon === "string" && /^(?!omega)[a-z\d][a-z\d_. -]*\.(png|svg)$/i.test(icon));
  const validPattern = (pattern) => pattern == null ||
    ((builtInPatterns.some(([file]) => file === pattern.sprite) || upload(pattern.sprite, "patternSprites")) &&
      integer(pattern.spacing, 1, 512) && Number.isFinite(pattern.opacity) && pattern.opacity >= 0 && pattern.opacity <= 1 &&
      Number.isFinite(pattern.speed) && pattern.speed >= 0 &&
      (pattern.size === undefined || (Number.isFinite(pattern.size) && pattern.size > 0 && pattern.size <= 1)));
  if (!Array.isArray(config.ranks) || config.ranks.length !== defaultRanks.length ||
      !config.ranks.every((rank, index) =>
        typeof rank?.name === "string" && rank.name.trim() && rank.name.length <= 28 && validIcon(rank.icon, index) &&
        rank.theme && ["base", "glow", "ink", "accent", "fill"].every((key) => color(rank.theme[key])) &&
        ["labelFill", "labelShadow", "labelOutline", "roadmapTitleShadow", "roadmapTitleOutline",
          "buttonTop", "buttonFill", "buttonEdge", "buttonInk"]
          .every((key) => rank[key] === undefined || rank[key] === "" || color(rank[key])) &&
        (rank.roadmapTitleOutlineEnabled === undefined || typeof rank.roadmapTitleOutlineEnabled === "boolean") &&
        (rank.labelStyle === undefined || ["classic", "experimental", "custom"].includes(rank.labelStyle)) &&
        (!rank.backgroundSprite || upload(rank.backgroundSprite, "rankSprites")) &&
        (!rank.background || (rank.icon === omegaThemes.legacy.icon && rank.background === omegaThemes.legacy.background)) &&
        validPattern(rank.pattern))) invalid();

  if (!integer(newSeason?.points, 0, Number.MAX_SAFE_INTEGER) ||
      !integer(newSeason.maxPoints, newSeason.points, Number.MAX_SAFE_INTEGER) ||
      !integer(newSeason.expired, 1, 8_640_000_000_000) || !Array.isArray(newSeason.collectedPresents) ||
      !newSeason.collectedPresents.every((key) => typeof key === "string") ||
      (newSeason.result !== undefined &&
        (!integer(newSeason.result?.points, 0, newSeason.maxPoints) || typeof newSeason.result.date !== "string")) ||
      !Array.isArray(notes) || !notes.every((note) => typeof note === "string") ||
      !Array.isArray(journal) || !journal.every((entry) =>
        typeof entry?.title === "string" && typeof entry.rating === "string" &&
        (entry.description === undefined || typeof entry.description === "string"))) invalid();
  return saved;
}

async function readSeasonFile(file) {
  if (!file || file.size > maxSaveBytes) throw new Error("Choose a season JSON file up to 128 MB.");
  let parsed;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error("The file could not be read as JSON.");
  }
  const packaged = parsed?.format === seasonSaveFormat;
  if (packaged && (parsed.version !== 1 || !Array.isArray(parsed.sprites))) {
    throw new Error("This season file uses an unsupported save format.");
  }
  const saved = validateSeasonSave(packaged ? parsed.data : parsed);
  const missing = seasonSpriteReferences(saved.config.ranks);
  const sprites = [];
  for (const item of packaged ? parsed.sprites : []) {
    if (!missing.delete(item?.reference) || typeof item.name !== "string" ||
        !["image/png", "image/jpeg"].includes(item.type) ||
        typeof item.base64 !== "string" || item.base64.length > maxEncodedSpriteLength) {
      throw new Error("The file contains an invalid season image.");
    }
    const [, store, id] = item.reference.split(":");
    try {
      const bytes = Uint8Array.from(atob(item.base64), (character) => character.charCodeAt(0));
      const blob = await decodeSprite(new File([bytes], item.name, { type: item.type }));
      sprites.push({ store, record: { id, name: item.name, blob } });
    } catch {
      throw new Error("A season image could not be read.");
    }
  }
  if (missing.size) throw new Error("This file is missing one or more season images.");
  return { saved, sprites };
}

async function packageSeasonSave(saved) {
  const sprites = await Promise.all(Array.from(seasonSpriteReferences(saved.config.ranks), async (reference) => {
    const [, store, id] = reference.split(":");
    const record = await spriteTransaction(store, "readonly", (entries) => entries.get(id));
    if (!record) throw new Error("A season image is missing from browser storage.");
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(record.blob);
    });
    return { reference, name: record.name, type: record.blob.type, base64 };
  }));
  return { format: seasonSaveFormat, version: 1, data: saved, sprites };
}

function saveFilename(name) {
  const base = name.trim().replace(/\.json$/i, "").replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").replace(/[. ]+$/, "");
  return `${base || "season"}.json`;
}

function openSeasonSaveDialog(canExport) {
  saveDialog.querySelector("h2").textContent = canExport ? "Save season" : "Load a season";
  exportForm.classList.toggle("hidden", !canExport);
  saveDialog.querySelector(".season-replace-hint").classList.toggle("hidden", !savedSeason.raw);
  exportForm.elements.filename.value = data?.config.name ?? "";
  importForm.reset();
  saveStatus.textContent = "";
  saveDialog.showModal();
}

homeSaveSeason.addEventListener("click", () => openSeasonSaveDialog(true));
document.querySelector(".setup-save-trigger").addEventListener("click", () => openSeasonSaveDialog(false));
saveDialog.addEventListener("cancel", (event) => {
  if (saveBusy) event.preventDefault();
});

let saveBackdropPointer = null;
saveDialog.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  saveBackdropPointer = event.target === saveDialog ? event.pointerId : null;
});
saveDialog.addEventListener("pointerup", (event) => {
  if (event.pointerId !== saveBackdropPointer) return;
  saveBackdropPointer = null;
  if (saveBusy) return;
  const { left, top, right, bottom } = savePanel.getBoundingClientRect();
  if (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom) {
    saveDialog.close();
  }
});
saveDialog.addEventListener("pointercancel", (event) => {
  if (event.pointerId === saveBackdropPointer) saveBackdropPointer = null;
});

async function runSaveAction(message, action) {
  if (saveBusy) return;
  saveBusy = true;
  const buttons = saveDialog.querySelectorAll("button");
  buttons.forEach((button) => { button.disabled = true; });
  saveStatus.textContent = message;
  try {
    await action();
  } catch (error) {
    saveStatus.textContent = error.message || "The season file could not be processed.";
  } finally {
    saveBusy = false;
    buttons.forEach((button) => { button.disabled = false; });
  }
}

exportForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!data?.newSeason?.result) return;
  const name = saveFilename(exportForm.elements.filename.value);
  runSaveAction("Preparing your file…", async () => {
    const archive = await packageSeasonSave(structuredClone(data));
    const href = URL.createObjectURL(new Blob([JSON.stringify(archive)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = href;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    saveStatus.textContent = "Season file ready.";
  });
});

importForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const file = importForm.elements.season_file.files[0];
  const expected = savedSeason.raw;
  runSaveAction("Reading your season…", async () => {
    const { saved, sprites } = await readSeasonFile(file);
    await replaceSeasonData(expected, saved, sprites);
    location.reload();
  });
});
