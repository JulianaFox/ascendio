const seasonSaveFormat = "ascendio-season";
const maxSaveBytes = 128 * 1024 * 1024;
const maxEncodedSpriteLength = 4 * Math.ceil(5 * 1024 * 1024 / 3);
const saveDialog = document.querySelector(".season-save-dialog");
const savePanel = saveDialog.querySelector(".season-save-panel");
const exportForm = saveDialog.querySelector(".season-export-form");
const importForm = saveDialog.querySelector(".season-import-form");
const saveStatus = saveDialog.querySelector(".season-save-status");
let saveBusy = false;

async function readSeasonFile(file) {
  if (!file || file.size > maxSaveBytes) throw new Error("Choose a profile data JSON file up to 128 MB.");
  let parsed;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error("The file could not be read as JSON.");
  }
  const packaged = parsed?.format === seasonSaveFormat;
  if (packaged && (![1, 2].includes(parsed.version) || !Array.isArray(parsed.sprites))) {
    throw new Error("This profile data file uses an unsupported save format.");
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
  return { saved, sprites, snapshot: packaged && parsed.version === 2 ? plannerStore.validate(parsed.planner) : null };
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
  return { format: seasonSaveFormat, version: 2, data: saved, sprites, planner: await plannerStore.transaction() };
}

function saveFilename(name) {
  const base = name.trim().replace(/\.json$/i, "").replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").replace(/[. ]+$/, "");
  return `${base || "season"}.json`;
}

function openSeasonSaveDialog(canExport) {
  saveDialog.querySelector("h2").textContent = canExport ? "Save & Load profile data" : "Load profile data";
  exportForm.classList.toggle("hidden", !canExport);
  saveDialog.querySelector(".season-replace-hint").classList.toggle("hidden", !savedSeason.raw);
  exportForm.elements.filename.value = data?.config.name ?? "";
  importForm.reset();
  importChoice.classList.add("hidden");
  saveStatus.textContent = "";
  showActionDialog(saveDialog, saveDialog.querySelector(".history-close"));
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
    saveStatus.textContent = error.message || "The profile data file could not be processed.";
  } finally {
    saveBusy = false;
    buttons.forEach((button) => { button.disabled = false; });
  }
}

exportForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!data?.newSeason) return;
  const name = saveFilename(exportForm.elements.filename.value);
  runSaveAction("Preparing your file…", async () => {
    await planner.flush();
    const archive = await plannerStore.lock(() => packageSeasonSave(structuredClone(data)));
    plannerStore.validate(archive.planner);
    const href = URL.createObjectURL(new Blob([JSON.stringify(archive)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = href;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    saveStatus.textContent = "Profile data JSON ready.";
  });
});

const importChoice = importForm.querySelector(".planner-import");
importForm.elements.season_file.onchange = () => {
  importChoice.classList.add("hidden");
  importForm.elements.planner.value = "";
};
importForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const file = importForm.elements.season_file.files[0];
  const expected = savedSeason.raw;
  runSaveAction("Reading profile data…", async () => {
    const { saved, sprites, snapshot } = await readSeasonFile(file);
    const mode = importForm.elements.planner.value;
    if (snapshot && !mode) {
      importChoice.classList.remove("hidden");
      saveStatus.textContent = "Choose what to do with tasks, goals, habits, reminders and notebooks, then load again.";
      return;
    }
    await plannerStore.replace(expected, saved, sprites, snapshot, snapshot ? mode : "keep");
    location.reload();
  });
});
