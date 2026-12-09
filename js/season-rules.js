const zeroRank = {
  name: "Zero",
  icon: "zero_rank.png",
  theme: {},
};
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
    theme: { glow: "#f1f9ff", base: "#b2baf0", ink: "#333d78", accent: "#817bd8", fill: "#9edaf5" },
    pattern: { sprite: "starship_icon.png", spacing: 132, opacity: .14, speed: 11 },
  },
  {
    name: "Omega",
    icon: "omega_love.png",
    labelFill: "#FF4B99",
    theme: { glow: "#fff7fb", base: "#eab6e2", ink: "#622c64", accent: "#d27eb5", fill: "#ffb9d1" },
    pattern: { sprite: "omega_icon.png", spacing: 126, opacity: .16, speed: 12 },
  },
];
const lockedRank = {
  icon: "cloud_closed.png",
  theme: { glow: "#f0edfa", base: "#cbc2e1", ink: "#47385c", accent: "#9685ad" },
};

const divisions = ["I", "II", "III"];
const advancedRank = 3;
const omegaRank = 6;
const rewardTextLimit = 300;
const seasonNameLimit = 50;
const textSegmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const seasonDataVersion = 1;
const maxSeasonXP = 1_000_000_000;
const defaultRankSpans = [1000, 1000, 1000, 2000, 2500, 2500];
const defaultDivisionOffsets = [
  [333, 667],
  [333, 667],
  [250, 760],
  [500, 1515],
  [625, 1915],
  [833, 1667],
];
const minimumRankSpan = divisions.length;
const defaultLimits = [
  { gainMin: 0, gainMax: 85, lossMin: 0, lossMax: 0 },
  { gainMin: 0, gainMax: 75, lossMin: 10, lossMax: 40 },
  { gainMin: 0, gainMax: 55, lossMin: 35, lossMax: 55 },
  { gainMin: 0, gainMax: 50, lossMin: 110, lossMax: 110 },
  { gainMin: 0, gainMax: 45, lossMin: 150, lossMax: 150 },
  { gainMin: 0, gainMax: 40, lossMin: 300, lossMax: 300 },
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
    pattern: { ...defaultRanks[omegaRank].pattern, sprite: "rawr_icon.png", size: .29 },
  },
  deepBlue: { ...omegaAppearance("omega_deep _blue.png", "#00fffa", "#a5c9fa", "#364f9a", "#1d2b5b", "#1d2b5b"),
    buttonFill: "#83c8f1"
   },
  marine: omegaAppearance("omega_golden_blue.png", "#0bb2ff", "#dbfff8", "#61b5bf", "#1b465e", "#1b465e"),
  rose: omegaAppearance("omega_golden_pink.png", "#FE109E", "#fff0d7", "#d788b7", "#693452", "#d27eb5"),
  love: defaultRanks[omegaRank],
  energy: omegaAppearance("omega_energy.png", "#01FF47", "#f5ffd9", "#91cb99", "#294e48", "#294e48"),
};

function readSeasonData() {
  let raw = null;
  try {
    raw = localStorage.getItem("data");
    const saved = raw ? JSON.parse(raw) : null;
    return { raw, saved, data: saved?.version === seasonDataVersion ? saved : null };
  } catch {
    return { raw, saved: null, data: null };
  }
}

async function replaceSeasonData(expected, next, sprites = []) {
  const value = next === null ? null : JSON.stringify(next);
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
  const usePresetDivisions = spans.every((span, rank) => span === defaultRankSpans[rank]);
  const thresholds = [];
  let minimum = 0;
  let invalidRank = null;
  for (const [rank, span] of spans.entries()) {
    const validSpan = minimum !== null && Number.isSafeInteger(span) &&
      span >= minimumRankSpan && minimum + span <= maxSeasonXP;
    if (invalidRank === null && !validSpan) invalidRank = rank;
    const middle = divisions.slice(1).map((_, index) => {
      if (!validSpan) return null;
      const offset = usePresetDivisions
        ? defaultDivisionOffsets[rank][index]
        : Math.round(span * (index + 1) / divisions.length);
      return minimum + offset;
    });
    thresholds.push([minimum, ...middle]);
    minimum = validSpan ? minimum + span : null;
  }
  thresholds.push([minimum]);
  return { thresholds, invalidRank };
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

function paintRankAppearance(target, appearance, name = appearance.name) {
  const icon = target.querySelector(".roadMapIcon");
  const label = target.querySelector(".roadmap-rank-name");
  const src = spriteSource(appearance.icon) ?? spriteSource("placeholder_rank.png");
  if (icon.getAttribute("src") !== src) icon.src = src;
  if (label.textContent !== name) label.textContent = name;
  target.dataset.rankLabelStyle = appearance.labelStyle ?? "classic";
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
  ]) {
    target.style.setProperty(property, appearance[key] ?? "");
  }
  const background = spriteSource(appearance.backgroundSprite);
  target.style.setProperty("--roadmap-background", background ? `url("${background}") center / cover` : (appearance.background ?? ""));
  fitHeading(label);
}
