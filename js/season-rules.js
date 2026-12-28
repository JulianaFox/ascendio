const zeroRank = {
  name: "Zero",
  icon: "zero_rank.png",
  theme: {},
};
const starlightLabelEdge = "#0075bb";
const starlightAppearance = {
  labelShadow: starlightLabelEdge,
  labelOutline: starlightLabelEdge,
  theme: { glow: "#123b83", base: "#020617", ink: "#0d225b", accent: "#2562df", fill: "#69ebff" },
  buttonFill: "#93caff",
  pattern: { sprite: "starborn_sparks.svg", spacing: 192, size: .84, opacity: .63, speed: 7 },
};

function customRankPattern(sprite, base) {
  if (!sprite) return null;
  const stars = starlightAppearance.pattern;
  if (sprite === stars.sprite) return { ...stars };
  if (base.sprite === stars.sprite || (base.size === stars.size && base.spacing === stars.spacing &&
      base.opacity === stars.opacity && base.speed === stars.speed)) {
    return { sprite, spacing: 132, opacity: .14, speed: 11 };
  }
  return { ...base, sprite };
}

const defaultRanks = [
  {
    name: "Sprout",
    icon: "sprout_rank.png",
    labelFill: "#FBA8E5",
    theme: { glow: "#fbfff3", base: "#cbe8bd", ink: "#285540", accent: "#69b686", fill: "#afe6a4" },
    pattern: { sprite: "sprout_icon.png", spacing: 118, opacity: .16, speed: 12 },
  },
  {
    name: "Blossom",
    icon: "blossom_rank.png",
    labelFill: "#FBA8E5",
    theme: { glow: "#fff8f6", base: "#f8cee9", ink: "#743659", accent: "#e888b0", fill: "#ffc7bb" },
    pattern: { sprite: "blossom_icon.png", spacing: 118, opacity: .16, speed: 12 },
  },
  {
    name: "Adventuress",
    icon: "adventuress_rank.png",
    labelFill: "#FBA8E5",
    theme: { glow: "#fff8ed", base: "#ffd6b9", ink: "#733d46", accent: "#e88978", fill: "#ffd88a" },
    pattern: { sprite: "wing_icon.png", spacing: 118, opacity: .16, speed: 12 },
  },
  {
    name: "Foxie",
    icon: "foxie_rank.png",
    labelFill: "#EF8A3A",
    theme: { glow: "#fff6eb", base: "#f7b7a8", ink: "#763253", accent: "#e47e8d", fill: "#ffd597" },
    pattern: { sprite: "heart_icon.png", spacing: 118, opacity: .16, speed: 14 },
  },
  {
    name: "Enthusiast",
    icon: "enthusiast_rank.png",
    labelFill: "#F901A0",
    theme: { glow: "#fff9ee", base: "#dec8f5", ink: "#523464", accent: "#ad76d9", fill: "#f9bcbd" },
    pattern: { sprite: "fire_icon.png", spacing: 128, opacity: .15, speed: 13 },
  },
  {
    name: "Cosmo",
    icon: "cosmo_rank.png",
    labelFill: "#00EAFF",
    ...starlightAppearance,
  },
  {
    name: "Omega",
    icon: "omega_love.png",
    labelFill: "#FF4B99",
    theme: { glow: "#fff7fb", base: "#eab6e2", ink: "#622c64", accent: "#d27eb5", fill: "#ffb9d1" },
    pattern: { sprite: "omega_icon.png", spacing: 126, opacity: .16, speed: 12 },
  },
];
const valorRanks = [
  {
    name: "Scout",
    icon: "scout_rank.png",
    labelFill: "#00CCFF",
    theme: { glow: "#f3fff4", base: "#8ec7af", ink: "#143e40", accent: "#278e82", fill: "#c4f08a" },
    pattern: { sprite: "map_icon.svg", spacing: 118, opacity: .12, speed: 12 },
  },
  {
    name: "Squire",
    icon: "squire_rank.png",
    labelFill: "#00CCFF",
    theme: { glow: "#f5fcff", base: "#90b1d2", ink: "#203653", accent: "#457bad", fill: "#a3ebff" },
    pattern: { sprite: "squire_icon.svg", spacing: 118, opacity: .12, speed: 12 },
  },
  {
    name: "Vanguard",
    icon: "vanguard_icon.png",
    labelFill: "#00CCFF",
    theme: { glow: "#fff8e4", base: "#db9770", ink: "#552d27", accent: "#be5334", fill: "#ffdb71" },
    pattern: { sprite: "wing_icon.png", spacing: 120, opacity: .16, speed: 13 },
  },
  {
    name: "Fenrir",
    icon: "fenrir_icon.png",
    labelFill: "#FFFFFF",
    theme: { glow: "#dcfaff", base: "#5773a2", ink: "#122844", accent: "#355abd", fill: "#66ecff" },
    pattern: { sprite: "trophy_icon.svg", spacing: 124, opacity: .14, speed: 14 },
  },
  {
    name: "Ascendant",
    icon: "ascendant_rank.png",
    labelFill: "#FFFF00",
    theme: { glow: "#fffbe0", base: "#d7a449", ink: "#432a14", accent: "#c46918", fill: "#fff481" },
    pattern: { sprite: "crown_icon.svg", spacing: 132, opacity: .13, speed: 11 },
  },
  {
    name: "Starborn",
    icon: "starborn_icon.png",
    labelFill: "#00E4FF",
    ...starlightAppearance,
  },
].map((rank) => ({ labelOutline: "#000000", ...rank }));
const lockedRank = {
  icon: "cloud_closed.png",
  theme: { glow: "#f0edfa", base: "#cbc2e1", ink: "#47385c", accent: "#9685ad" },
};

const divisions = ["I", "II", "III"];
const rankMarkerPositions = [...divisions.keys(), divisions.length].map((index) => index * 100 / divisions.length);
const advancedRank = 3;
const omegaRank = 6;
const rewardTextLimit = 300;
const seasonNameLimit = 50;
const textSegmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const seasonDataVersion = 1;
const maxSeasonXP = 1_000_000_000;
const defaultRankSpans = [1500, 1500, 1500, 1500, 3000, 3750];
const minimumRankSpan = divisions.length;
const defaultLimits = [
  { gainMin: 0, gainMax: 85, lossMin: 0, lossMax: 0 },
  { gainMin: 0, gainMax: 80, lossMin: 5, lossMax: 15 },
  { gainMin: 0, gainMax: 75, lossMin: 5, lossMax: 25 },
  { gainMin: 0, gainMax: 70, lossMin: 5, lossMax: 35 },
  { gainMin: 0, gainMax: 65, lossMin: 5, lossMax: 45 },
  { gainMin: 0, gainMax: 60, lossMin: 5, lossMax: 55 },
  { gainMin: 0, gainMax: 3, lossMin: 0, lossMax: 0 },
];

function omegaAppearance(icon, labelFill, glow, base, ink, accent) {
  return {
    ...defaultRanks[omegaRank],
    icon,
    labelFill,
    theme: { glow, base, ink, accent, fill: labelFill },
  };
}

const omegaThemes = {
  legacy: {
    ...omegaAppearance("omega_legacy.png", "#FF9B0C", "#00a3ff", "#9e5c00", "#142947", "#20c4ff"),
    background: "radial-gradient(76.87% 75.51% at 50% 50%, #00a3ff 0%, #002e47 53.46686840057373%, #000 100%)",
    buttonTop: "#ffffff",
    buttonFill: "#ffffff",
    buttonEdge: "#00a3ff",
    buttonInk: "#00a3ff",
    scoreInk: "#effaff",
    pattern: { ...defaultRanks[omegaRank].pattern, sprite: "rawr_icon.png", size: .29 },
  },
  deepBlue: { ...omegaAppearance("omega_deep _blue.png", "#00fffa", "#a5c9fa", "#364f9a", "#1d2b5b", "#1d2b5b"),
    buttonFill: "#83c8f1",
    scoreInk: "#0d1d56",
  },
  marine: omegaAppearance("omega_golden_blue.png", "#0bb2ff", "#dbfff8", "#61b5bf", "#1b465e", "#1b465e"),
  rose: omegaAppearance("omega_golden_pink.png", "#FE109E", "#fff0d7", "#d788b7", "#693452", "#d27eb5"),
  love: defaultRanks[omegaRank],
  energy: omegaAppearance("omega_energy.png", "#01FF47", "#f5ffd9", "#91cb99", "#294e48", "#294e48"),
};

const seasonViewChoices = {
  mindspace: ["entries", "tasks", "goals"],
  personal: ["notes", "reminders", "habits", "journal"],
};

function seasonViewPreferences(saved, fallback = {}) {
  const views = {};
  for (const [scope, choices] of Object.entries(seasonViewChoices)) {
    const view = saved?.[scope];
    views[scope] = [view, fallback[scope]].find((choice) => choices.includes(choice)) ?? choices[0];
  }
  return views;
}

function readLegacySeasonViews() {
  const views = {};
  try {
    for (const scope of Object.keys(seasonViewChoices)) {
      views[scope] = localStorage.getItem(`ascendio.${scope}View`);
    }
  } catch {
    // Season data can use its defaults without the legacy keys.
  }
  return views;
}

function clearLegacySeasonViews() {
  try {
    for (const scope of Object.keys(seasonViewChoices)) localStorage.removeItem(`ascendio.${scope}View`);
  } catch {
    // A saved preference takes priority even if an old key cannot be removed.
  }
}

function migrateSeasonViews(saved, raw) {
  const views = seasonViewPreferences(saved, readLegacySeasonViews());
  const changed = Object.keys(views).some((scope) => saved[scope] !== views[scope]);
  Object.assign(saved, views);
  if (changed) {
    try {
      if (localStorage.getItem("data") !== raw) return raw;
      const updated = JSON.stringify(saved);
      localStorage.setItem("data", updated);
      raw = updated;
    } catch {
      return raw;
    }
  }
  clearLegacySeasonViews();
  return raw;
}

function validateSeasonSave(saved) {
  const { config, newSeason, notes, journal } = saved ?? {};
  const invalid = () => { throw new Error("This file does not contain valid Ascendio profile data."); };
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
          "buttonTop", "buttonFill", "buttonEdge", "buttonInk", "progressFillStart", "progressFillEnd"]
          .every((key) => rank[key] === undefined || rank[key] === "" || color(rank[key])) &&
        (rank.roadmapTitleOutlineEnabled === undefined || typeof rank.roadmapTitleOutlineEnabled === "boolean") &&
        (rank.labelStyle === undefined || ["classic", "experimental", "custom"].includes(rank.labelStyle)) &&
        (!rank.backgroundSprite || upload(rank.backgroundSprite, "rankSprites")) &&
        (!rank.background || (rank.icon === omegaThemes.legacy.icon && rank.background === omegaThemes.legacy.background)) &&
        validPattern(rank.pattern))) invalid();

  if (!integer(newSeason?.points, 0, Number.MAX_SAFE_INTEGER) ||
      (newSeason.startedAt !== undefined && !integer(newSeason.startedAt, 1, 8640000000000000)) ||
      !integer(newSeason.maxPoints, newSeason.points, Number.MAX_SAFE_INTEGER) ||
      !integer(newSeason.expired, 1, 8_640_000_000_000) || !Array.isArray(newSeason.collectedPresents) ||
      !newSeason.collectedPresents.every((key) => typeof key === "string") ||
      (newSeason.result !== undefined &&
        (!integer(newSeason.result?.points, 0, newSeason.maxPoints) || typeof newSeason.result.date !== "string")) ||
      !Array.isArray(notes) || !notes.every((note) => typeof note === "string" || (typeof note?.text === "string" && typeof note.checked === "boolean")) ||
      !Array.isArray(journal) || !journal.every((entry) =>
        typeof entry?.title === "string" && typeof entry.rating === "string" && (entry.reward === undefined || typeof entry.reward === "string") &&
        (entry.description === undefined || typeof entry.description === "string"))) invalid();
  return saved;
}

function readSeasonData() {
  let raw = null;
  try {
    raw = localStorage.getItem("data");
    const saved = raw ? JSON.parse(raw) : null;
    const data = saved?.version === seasonDataVersion ? validateSeasonSave(saved) : null;
    if (data) raw = migrateSeasonViews(data, raw);
    return { raw, saved, data };
  } catch {
    return { raw, saved: null, data: null };
  }
}

async function replaceSeasonData(expected, next, sprites = []) {
  const value = next === null ? null : JSON.stringify({ ...next, ...seasonViewPreferences(next) });
  let committed = false;
  function write(raw) {
    if (raw === null) localStorage.removeItem("data");
    else localStorage.setItem("data", raw);
  }

  try {
    await syncSeasonSprites(seasonSpriteReferences(next?.config.ranks), () => {
      if (localStorage.getItem("data") !== expected) {
        throw new Error("Your save changed in another tab. Open that tab to continue.");
      }
      write(value);
      committed = true;
    }, sprites);
  } catch (error) {
    if (committed && localStorage.getItem("data") === value) write(expected);
    throw error;
  }
  clearLegacySeasonViews();
}

function hasRankRewardSlot(rank, division) {
  return rank !== omegaRank && (rank !== advancedRank || division !== 0);
}

function seasonRewards(config) {
  const promotions = {
    [advancedRank]: { id: "advanced", icon: "graduated.svg", description: "Advanced Ranks unlocked." },
    [omegaRank]: { id: "omega", description: "You reached Omega, the final rank of the season." },
  };
  return config.thresholds.flatMap((steps, rank) => {
    const promotion = promotions[rank];
    const rewards = promotion ? [{
      id: `promotion-${promotion.id}`,
      xp: steps[0],
      rank,
      division: 0,
      promotion,
      text: config.promotions[promotion.id],
    }] : [];
    config.rewards[rank]?.forEach((text, division) => {
      if (text && hasRankRewardSlot(rank, division)) {
        rewards.push({ id: `rank-${rank + 1}-${divisions[division]}`, xp: steps[division], rank, division, text });
      }
    });
    return rewards;
  });
}

function limitRewardText(value) {
  return limitCharacters(value.trim(), rewardTextLimit);
}

function limitCharacters(value, limit) {
  let count = 0;
  for (const { index } of textSegmenter.segment(value)) {
    if (count++ === limit) return value.slice(0, index);
  }
  return value;
}

function rankProgression(spans) {
  const thresholds = [];
  let minimum = 0;
  let invalidRank = null;
  for (const [rank, span] of spans.entries()) {
    const validSpan = minimum !== null && Number.isSafeInteger(span) &&
      span >= minimumRankSpan && minimum + span <= maxSeasonXP;
    if (invalidRank === null && !validSpan) invalidRank = rank;
    const middle = divisions.slice(1).map((_, index) => {
      if (!validSpan) return null;
      return minimum + Math.round(span * (index + 1) / divisions.length);
    });
    thresholds.push([minimum, ...middle]);
    minimum = validSpan ? minimum + span : null;
  }
  thresholds.push([minimum]);
  return { thresholds, invalidRank };
}

function formatXP(xp) {
  return `${xp.toLocaleString("en")} XP`;
}

function mountRankTrack(scale, label) {
  scale.append(document.querySelector("#rank-track-template").content.cloneNode(true));
  const bar = scale.querySelector(".progressBar");
  bar.setAttribute("aria-label", label);
  const labels = Array.from(scale.querySelectorAll(".marker"), (marker, index) => {
    marker.style.setProperty("--position", `${rankMarkerPositions[index]}%`);
    return marker.querySelector(".marker-xp");
  });
  return { bar, labels };
}

function renderRankTrackLabels(track, milestones) {
  track.labels.forEach((label, index) => {
    const xp = milestones[index];
    const text = xp == null ? "—" : formatXP(xp);
    if (label.textContent !== text) label.textContent = text;
  });
}

function fitText(text, fits, minimum = 12) {
  text.style.removeProperty("font-size");
  if (fits()) return true;
  let upper = parseFloat(getComputedStyle(text).fontSize);
  let lower = Math.min(minimum, upper);
  text.style.fontSize = `${lower}px`;
  if (!fits()) return false;

  while (upper - lower > .25) {
    const size = (lower + upper) / 2;
    text.style.fontSize = `${size}px`;
    if (fits()) lower = size;
    else upper = size;
  }
  text.style.fontSize = `${lower}px`;
  return true;
}

function fitHeading(label) {
  if (!label.clientWidth) return;
  label.classList.remove("fitted-heading-wrap");
  const isRankName = label.classList.contains("roadmap-rank-name");
  const fitsWidth = () => label.scrollWidth <= label.clientWidth;
  if (isRankName) {
    label.style.removeProperty("font-size");
    if (fitsWidth()) return;
  } else if (fitText(label, fitsWidth)) {
    return;
  }

  label.classList.add("fitted-heading-wrap");
  fitText(label, () => label.scrollHeight <= 2 * parseFloat(getComputedStyle(label).lineHeight) + 1, isRankName ? 18 : 9);
}

function setShadowText(label, text) {
  if (label.textContent !== text) label.textContent = text;
  if (label.dataset.shadowText !== text) label.dataset.shadowText = text;
}

function paintRankAppearance(target, appearance, name = appearance.name) {
  const icon = target.querySelector(".roadMapIcon");
  const label = target.querySelector(".roadmap-rank-name");
  const src = spriteSource(appearance.icon) ?? spriteSource("star_rank.png");
  if (icon.getAttribute("src") !== src) icon.src = src;
  setShadowText(label, name);
  target.dataset.rankLabelStyle = appearance.labelStyle ?? "classic";
  const starlight = target.dataset.rankLabelStyle !== "custom" && !appearance.backgroundSprite &&
    [defaultRanks[5].icon, valorRanks[5].icon].includes(appearance.icon);
  target.toggleAttribute("data-starlight", starlight);
  label.classList.toggle("starlight-depth", starlight && target.dataset.rankLabelStyle === "classic");
  const outlineEnabled = appearance.roadmapTitleOutlineEnabled ?? !Object.hasOwn(appearance, "backgroundSprite");
  target.toggleAttribute("data-roadmap-outline-hidden", !outlineEnabled);

  for (const key of ["glow", "base", "ink", "accent", "fill"]) {
    const property = `--roadmap-${key}`;
    if (appearance.theme[key]) target.style.setProperty(property, appearance.theme[key]);
    else target.style.removeProperty(property);
  }
  target.style.setProperty("--roadmap-name-fill", appearance.labelFill ?? "");
  target.style.setProperty("--roadmap-name-shadow", appearance.labelShadow ?? "");
  target.style.setProperty("--roadmap-name-outline", appearance.labelOutline ?? "");
  target.style.setProperty("--roadmap-title-shadow", appearance.roadmapTitleShadow ?? "");
  target.style.setProperty("--roadmap-title-outline", appearance.roadmapTitleOutline ?? "");
  for (const [key, property] of [
    ["buttonTop", "--roadmap-button-top"],
    ["buttonFill", "--roadmap-button-face"],
    ["buttonEdge", "--roadmap-button-edge"],
    ["buttonInk", "--roadmap-button-ink"],
    ["progressFillStart", "--roadmap-progress-fill-start"],
    ["progressFillEnd", "--roadmap-progress-fill-end"],
  ]) {
    target.style.setProperty(property, appearance[key] ?? "");
  }
  const background = spriteSource(appearance.backgroundSprite);
  target.style.setProperty("--roadmap-background", background ? `url("${background}") center / cover` : (appearance.background ?? ""));
  fitHeading(label);
}
