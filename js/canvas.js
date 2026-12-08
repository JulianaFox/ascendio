const reduceRoadmapMotion = matchMedia("(prefers-reduced-motion: reduce)");
const roadmapTiles = new WeakMap();

function loadRoadmapTile(pattern) {
  if (roadmapTiles.has(pattern)) return roadmapTiles.get(pattern);

  const tile = new Promise((resolve) => {
    const sprite = new Image();
    sprite.onload = () => {
      const { spacing, opacity } = pattern;
      const surface = document.createElement("canvas");
      const context = surface.getContext("2d");
      const scale = spacing * (pattern.size ?? .44) / Math.max(sprite.naturalWidth, sprite.naturalHeight);
      const width = sprite.naturalWidth * scale;
      const height = sprite.naturalHeight * scale;
      surface.width = spacing;
      surface.height = Math.round(spacing * 1.5);
      context.globalAlpha = opacity;

      for (let row = 0; row < 2; row++) {
        const x = spacing * (.25 + row * .5);
        const y = surface.height * (.25 + row * .5);
        context.save();
        context.translate(x, y);
        context.rotate(-.24);
        context.drawImage(sprite, -width / 2, -height / 2, width, height);
        context.restore();
      }

      resolve(surface);
    };
    sprite.onerror = () => resolve(null);
    const source = spriteSource(pattern.sprite);
    if (source) sprite.src = source;
    else resolve(null);
  });
  roadmapTiles.set(pattern, tile);
  return tile;
}

function createRoadmapPattern(roadmapCanvas) {
  const roadmapContext = roadmapCanvas.getContext("2d");
  let activeRoadmapPattern = null;
  let roadmapFrame = 0;
  let roadmapPatternVersion = 0;

  function setPattern(pattern) {
    if (!roadmapContext || activeRoadmapPattern === pattern) return;
    if (pattern && activeRoadmapPattern &&
        ["sprite", "spacing", "opacity", "speed", "size"].every((key) => pattern[key] === activeRoadmapPattern[key])) return;
    activeRoadmapPattern = pattern;
    cancelAnimationFrame(roadmapFrame);
    roadmapCanvas.classList.add("hidden");
    roadmapPatternVersion++;
    if (pattern) drawRoadmapPattern(pattern, roadmapPatternVersion);
  }

  async function drawRoadmapPattern(pattern, version) {
    const tile = await loadRoadmapTile(pattern);
    if (!tile || version !== roadmapPatternVersion) return;
    const repeat = roadmapContext.createPattern(tile, "repeat");
    roadmapCanvas.classList.remove("hidden");
    const started = performance.now();

    function draw(now) {
      const { clientWidth: width, clientHeight: height } = roadmapCanvas;
      if (!width || !height || version !== roadmapPatternVersion) return;

      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const pixelsWide = Math.round(width * scale);
      const pixelsHigh = Math.round(height * scale);
      if (roadmapCanvas.width !== pixelsWide) roadmapCanvas.width = pixelsWide;
      if (roadmapCanvas.height !== pixelsHigh) roadmapCanvas.height = pixelsHigh;

      const elapsed = reduceRoadmapMotion.matches ? 0 : (now - started) / 1000;
      const x = (elapsed * pattern.speed * .6) % tile.width;
      const y = (elapsed * pattern.speed) % tile.height;
      roadmapContext.setTransform(scale, 0, 0, scale, 0, 0);
      roadmapContext.clearRect(0, 0, width, height);
      roadmapContext.translate(-x, -y);
      roadmapContext.fillStyle = repeat;
      roadmapContext.fillRect(x, y, width, height);
      if (!reduceRoadmapMotion.matches) roadmapFrame = requestAnimationFrame(draw);
    }

    draw(started);
  }

  function refreshRoadmapPattern() {
    if (!activeRoadmapPattern) return;
    cancelAnimationFrame(roadmapFrame);
    roadmapPatternVersion++;
    drawRoadmapPattern(activeRoadmapPattern, roadmapPatternVersion);
  }

  reduceRoadmapMotion.addEventListener("change", refreshRoadmapPattern);
  window.addEventListener("resize", () => {
    if (reduceRoadmapMotion.matches) refreshRoadmapPattern();
  });

  return setPattern;
}

const setRoadmapPattern = createRoadmapPattern(document.querySelector(".leagueMenu .roadmap-pattern"));
