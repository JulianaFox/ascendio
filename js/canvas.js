const canvas = document.querySelector("canvas");
ctx = canvas.getContext("2d");

const icon = new Image();
icon.src = "/img/omega-icon.png";
const iconHeight = 40;
const iconWidth = 40;
const speed = 0.4;
const tolerance = 80;

let icons = [];
let animID;
let animActive = false;
const numIcons = rand(20, 45);
const maxIcons = 100;

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function set_icon(league) {
  switch (String(league)) {
    case "3":
      icon.src = "/img/omega-icon.png";
      break;
    case "4":
      icon.src = "/img/fire-icon.png";
      break;
    case "5":
      icon.src = "/img/trophy-icon.png";
      break;
    case "6":
      icon.src = "/img/wrar-icon.png";
      break;
  }
}

function overlapping(x, y) {
  for (const element of icons) {
    const distX = Math.abs(element.x - x);
    const distY = Math.abs(element.y - y);
    if (distX < iconWidth + tolerance && distY < iconHeight + tolerance) {
      return true;
    }
  }
  return false;
}

function createIcons(level = 0) {
  let currX;
  let currY;
  let attempts = 0;
  for (let i = 0; i < numIcons; i++) {
    while (attempts < 1000) {
      currX = rand(iconWidth, window.innerWidth - iconWidth);
      currY = rand(iconHeight + level, window.innerHeight - iconHeight + level);
      if (!overlapping(currX, currY)) {
        icons.push({ x: currX, y: currY });
        break;
      }
      attempts++;
    }
  }
}

function drawIcons() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  icons.forEach((iconObj) => {
    ctx.drawImage(icon, iconObj.x, iconObj.y, iconWidth, iconHeight);
    iconObj.y -= speed;
  });

  icons = icons.filter((iconObj) => iconObj.y + iconHeight > 0);

  if (icons.length < maxIcons) {
    const newY = canvas.height + iconHeight;
    createIcons(newY);
  }
}

function updateCanvas() {
  drawIcons();
  animID = requestAnimationFrame(updateCanvas);
}

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

window.addEventListener("resize", () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  createIcons();
});

function init_canvas() {
  createIcons();
  if (!animActive) {
    animActive = true;
    updateCanvas();
  }
}

function stop_canvas() {
  if (animActive) {
    cancelAnimationFrame(animID);
    animActive = false;
  }
}
