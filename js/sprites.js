const spriteStores = ["rankSprites", "patternSprites"];
const spriteLibrary = new Map(spriteStores.map((store) => [store, new Map()]));
const builtInPatterns = [
  ["blossom_icon.png", "Blossom"], ["fire_icon.png", "Fire"],
  ["heart_icon.png", "Heart"], ["rawr_icon.png", "Rawr"],
  ["sprout_icon.png", "Sprout"], ["starship_icon.png", "Starship"],
  ["wing_icon.png", "Wing"], ["omega_icon.png", "Omega"],
  ["map_icon.svg", "Map"], ["squire_icon.svg", "Squire"],
  ["trophy_icon.svg", "Trophy"], ["crown_icon.svg", "Crown"],
  ["tools_icon.svg", "Tools"], ["starborn_sparks.svg", "Starlight"],
];
const builtInEmblems = [
  ["star_rank.png", "Star"], ["zero_rank.png", "Zero"],
  ["sprout_rank.png", "Sprout"], ["blossom_rank.png", "Blossom"],
  ["adventuress_rank.png", "Adventuress"], ["foxie_rank.png", "Foxie"],
  ["enthusiast_rank.png", "Enthusiast"], ["cosmo_rank.png", "Cosmo"],
  ["scout_rank.png", "Scout"], ["squire_rank.png", "Squire"],
  ["vanguard_icon.png", "Vanguard"], ["fenrir_icon.png", "Fenrir"],
  ["ascendant_rank.png", "Ascendant"], ["starborn_icon.png", "Starborn"],
];
const rankArtworkFiles = new Set([
  ...builtInEmblems.map(([file]) => file),
  "custom_rank.png", "cloud_closed.png",
  "omega_legacy.png", "omega_deep _blue.png", "omega_golden_blue.png",
  "omega_golden_pink.png", "omega_love.png", "omega_energy.png",
]);

let spriteDatabase;

function openSpriteDatabase() {
  spriteDatabase ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("productivity-mastery-sprites", 1);
    request.onupgradeneeded = () => {
      for (const store of spriteStores) request.result.createObjectStore(store, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Close the other app tabs and try again."));
  }).catch((error) => {
    spriteDatabase = null;
    throw error;
  });
  return spriteDatabase;
}

async function spriteTransaction(store, mode, run) {
  const database = await openSpriteDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(store, mode);
    const request = run(transaction.objectStore(store));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(request.error || transaction.error);
  });
}

function rememberSprite(store, { id, name, blob }) {
  const library = spriteLibrary.get(store);
  if (!library.has(id)) library.set(id, { name, url: URL.createObjectURL(blob) });
}

async function loadSpriteLibrary() {
  await Promise.all(spriteStores.map(async (store) => {
    const records = await spriteTransaction(store, "readonly", (sprites) => sprites.getAll());
    records.forEach((record) => rememberSprite(store, record));
  }));
}

function seasonSpriteReferences(ranks = []) {
  return new Set(ranks.flatMap((rank) => [rank.icon, rank.backgroundSprite, rank.pattern?.sprite])
    .filter((reference) => reference?.startsWith("upload:")));
}

async function syncSeasonSprites(keep, commit, additions = []) {
  let database;
  try {
    database = await openSpriteDatabase();
  } catch (error) {
    if (keep.size || spriteStores.some((store) => spriteLibrary.get(store).size) ||
        !["SecurityError", "InvalidStateError", "NotAllowedError"].includes(error.name)) throw error;
    commit();
    return;
  }

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(spriteStores, "readwrite");
    let storesRemaining = spriteStores.length;
    let commitError;
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(commitError ?? transaction.error);
    for (const name of spriteStores) {
      const store = transaction.objectStore(name);
      const request = store.getAllKeys();
      request.onsuccess = () => {
        for (const id of request.result) {
          if (!keep.has(`upload:${name}:${id}`)) store.delete(id);
        }
        for (const { store: destination, record } of additions) {
          if (destination === name) store.put(record);
        }
        if (--storesRemaining === 0) {
          try {
            commit();
          } catch (error) {
            commitError = error;
            transaction.abort();
          }
        }
      };
    }
  });
}

function spriteSource(reference) {
  if (!reference) return null;
  if (reference === "placeholder_rank.png") reference = "star_rank.png";
  if (!reference.startsWith("upload:")) {
    const directory = rankArtworkFiles.has(reference) ? "ranks" : "img";
    return `${directory}/${encodeURIComponent(reference)}`;
  }
  const [, store, id] = reference.split(":");
  return spriteLibrary.get(store)?.get(id)?.url ?? null;
}

const preloadedRankImages = new Map();
const mindspaceIcons = new Map();

function mindspaceIcon(key) {
  return mindspaceIcons.get(key)?.src ?? `img/${key}_icon.svg`;
}

async function preloadMindspaceIcon(key) {
  const source = mindspaceIcon(key);
  const image = new Image();
  try {
    // Share one resource between CSS masks and ordinary images, even without HTTP caching.
    if (location.protocol === "file:") {
      image.src = source;
    } else {
      const response = await fetch(source);
      if (!response.ok) return;
      image.src = URL.createObjectURL(await response.blob());
    }
    await image.decode();
    mindspaceIcons.set(key, image);
    document.documentElement.style.setProperty(`--${key}-icon`, `url("${image.src}")`);
  } catch {
    if (image.src.startsWith("blob:")) URL.revokeObjectURL(image.src);
  }
}

function preloadSeasonRanks(ranks) {
  const references = ranks.flatMap((rank) => [rank.icon, rank.backgroundSprite, rank.pattern?.sprite]);
  references.push("cloud_closed.png", "star_rank.png", "present_power.png", "graduated.svg");
  for (const reference of references) {
    const source = spriteSource(reference);
    if (!source || preloadedRankImages.has(source)) continue;
    const image = new Image();
    preloadedRankImages.set(source, image);
    image.src = source;
    image.decode().catch(() => preloadedRankImages.delete(source));
  }
}

async function saveSprite(store, file, expectedSeason) {
  const blob = await decodeSprite(file);
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const id = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const record = { id, name: file.name, blob };
  const database = await openSpriteDatabase();
  await new Promise((resolve, reject) => {
    const transaction = database.transaction(store, "readwrite");
    const sprites = transaction.objectStore(store);
    const request = sprites.getKey(id);
    let saveError;
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(saveError ?? transaction.error);
    request.onsuccess = () => {
      try {
        if (localStorage.getItem("data") !== expectedSeason) {
          throw new Error("Your save changed in another tab. Open that tab to continue.");
        }
        sprites.add(record);
      } catch (error) {
        saveError = error;
        transaction.abort();
      }
    };
  });
  rememberSprite(store, record);
  return `upload:${store}:${id}`;
}

async function decodeSprite(file) {
  const maxBytes = 5 * 1024 * 1024;
  if (!file.size || file.size > maxBytes) throw new Error("Choose a PNG, JPG or SVG file up to 5 MB.");

  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => header[index] === byte);
  const jpeg = header[0] === 255 && header[1] === 216 && header[2] === 255;
  const svg = !png && !jpeg && (file.type === "image/svg+xml" || /\.svg$/i.test(file.name));
  if (!png && !jpeg && !svg) throw new Error("Choose a PNG, JPG or SVG image.");

  if (svg) {
    const parsed = new DOMParser().parseFromString(await file.text(), "image/svg+xml");
    if (parsed.documentElement.localName !== "svg" ||
        parsed.documentElement.namespaceURI !== "http://www.w3.org/2000/svg") {
      throw new Error("This SVG could not be read.");
    }
  }

  const imageFile = file.slice(0, file.size, png ? "image/png" : jpeg ? "image/jpeg" : "image/svg+xml");
  const source = URL.createObjectURL(imageFile);
  try {
    const image = new Image();
    image.src = source;
    await image.decode().catch(() => { throw new Error("This image could not be opened."); });
    const size = Math.max(image.naturalWidth, image.naturalHeight);
    if (!image.naturalWidth || !image.naturalHeight || size > 8192 ||
        image.naturalWidth * image.naturalHeight > 20_000_000) {
      throw new Error("This image has unsupported dimensions. Try a smaller image.");
    }
    if (!svg) return imageFile;
    const scale = Math.min(2, 1600 / size);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    const raster = await new Promise((resolve) => canvas.toBlob(resolve));
    if (!raster || raster.size > maxBytes) throw new Error("This SVG could not be saved as a PNG up to 5 MB.");
    return raster;
  } finally {
    URL.revokeObjectURL(source);
  }
}
