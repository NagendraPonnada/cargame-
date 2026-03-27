const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Responsive sizing
function resize() {
  const maxW = Math.min(window.innerWidth, 420);
  const maxH = Math.min(window.innerHeight - 90, 700);
  canvas.width  = maxW;
  canvas.height = maxH;
}
resize();
window.addEventListener("resize", () => { resize(); });

const FPS = 60;
const ROAD_LEFT  = () => canvas.width  * 0.18;
const ROAD_RIGHT = () => canvas.width  * 0.82;
const LANE_W     = () => (ROAD_RIGHT() - ROAD_LEFT()) / 3;
const laneCenter = (l) => ROAD_LEFT() + l * LANE_W() + LANE_W() / 2;

// Game state
let state = "menu"; // menu | play | gameover
let score = 0;
let stripeOffset = 0;
let spawnTimer = 0;
let enemies = [];
let player;
let animId;

// ---- Player ----
function createPlayer() {
  return {
    lane: 1,
    x: laneCenter(1),
    targetX: laneCenter(1),
    y: canvas.height - canvas.height * 0.14,
    w: canvas.width * 0.1,
    h: canvas.height * 0.1,
    color: "#1E90FF",
  };
}

// ---- Enemy ----
function createEnemy(speed) {
  const colors = ["#E02020","#20C050","#FF8C00","#00CCCC","#CC00CC","#FF69B4"];
  const lane = Math.floor(Math.random() * 3);
  return {
    lane,
    x: laneCenter(lane),
    y: -80,
    speed,
    color: colors[Math.floor(Math.random() * colors.length)],
    scored: false,
  };
}

// ---- Draw helpers ----
function drawRoad() {
  // Grass
  ctx.fillStyle = "#228B22";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Road
  ctx.fillStyle = "#1e1e1e";
  ctx.fillRect(ROAD_LEFT(), 0, ROAD_RIGHT() - ROAD_LEFT(), canvas.height);

  // Dashed lane dividers
  for (let l = 1; l < 3; l++) {
    const x = ROAD_LEFT() + l * LANE_W();
    ctx.fillStyle = "#FFD700";
    let y = (stripeOffset % 60) - 60;
    while (y < canvas.height) {
      ctx.fillRect(x - 2, y, 4, 35);
      y += 60;
    }
  }

  // Road edges
  ctx.fillStyle = "#e0e0e0";
  ctx.fillRect(ROAD_LEFT() - 5, 0, 5, canvas.height);
  ctx.fillRect(ROAD_RIGHT(), 0, 5, canvas.height);
}

function drawCar(x, y, w, h, color, isPlayer) {
  const r = w * 0.18;
  // Body
  roundRect(x - w/2, y - h/2, w, h, r, color);
  // Windshield
  const wc = isPlayer ? "#B0E0FF" : "#ccc";
  roundRect(x - w*0.33, y - h*0.38, w*0.66, h*0.22, 3, wc);
  // Rear window
  roundRect(x - w*0.33, y + h*0.14, w*0.66, h*0.16, 3, wc);
  // Wheels
  ctx.fillStyle = "#111";
  const ww = w * 0.22, wh = h * 0.2;
  ctx.fillRect(x - w/2 - ww*0.4, y - h*0.32, ww, wh);
  ctx.fillRect(x + w/2 - ww*0.6, y - h*0.32, ww, wh);
  ctx.fillRect(x - w/2 - ww*0.4, y + h*0.14, ww, wh);
  ctx.fillRect(x + w/2 - ww*0.6, y + h*0.14, ww, wh);
  // Lights
  if (isPlayer) {
    circle(x - w*0.28, y - h/2, 4, "#FFD700");
    circle(x + w*0.28, y - h/2, 4, "#FFD700");
    circle(x - w*0.28, y + h/2, 4, "#FF2020");
    circle(x + w*0.28, y + h/2, 4, "#FF2020");
  }
}

function roundRect(x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();
}

function circle(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function textCenter(txt, size, color, y, bold) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? "bold " : ""}${size}px Arial`;
  ctx.textAlign = "center";
  ctx.fillText(txt, canvas.width / 2, y);
}

// ---- Collision ----
function collides(a, b) {
  const aw = a.w * 0.85, ah = a.h * 0.85;
  const bw = b.w * 0.85, bh = b.h * 0.85;
  return !(a.x + aw/2 < b.x - bw/2 ||
           a.x - aw/2 > b.x + bw/2 ||
           a.y + ah/2 < b.y - bh/2 ||
           a.y - ah/2 > b.y + bh/2);
}

// ---- Screens ----
function drawMenu() {
  ctx.fillStyle = "#1a1a2e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  textCenter("🚗 CAR DODGE", 36, "#FFD700", canvas.height * 0.32, true);
  textCenter("Avoid the traffic!", 18, "#fff", canvas.height * 0.44);
  textCenter("Use buttons below to steer", 15, "#aaa", canvas.height * 0.52);
  textCenter("Tap START to Play", 20, "#20C050", canvas.height * 0.64, true);
}

function drawGameOver() {
  ctx.fillStyle = "rgba(0,0,0,0.75)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  textCenter("GAME OVER", 38, "#E02020", canvas.height * 0.38, true);
  textCenter(`Score: ${score}`, 26, "#FFD700", canvas.height * 0.50, true);
  textCenter("Tap START to Play Again", 18, "#20C050", canvas.height * 0.62);
}

function drawHUD() {
  ctx.fillStyle = "#fff";
  ctx.font = "bold 18px Arial";
  ctx.textAlign = "left";
  ctx.fillText(`Score: ${score}`, 10, 28);
  const spd = (4 + score * 0.005).toFixed(1);
  ctx.fillStyle = "#aaa";
  ctx.font = "14px Arial";
  ctx.fillText(`Speed: ${spd}`, 10, 50);
}

// ---- Game loop ----
function getSpeed() { return 4 + score * 0.005; }
function getSpawnInterval() { return Math.max(40, 90 - Math.floor(score / 10)); }

function update() {
  const speed = getSpeed();
  stripeOffset += speed;

  // Smooth player slide
  player.x += (player.targetX - player.x) * 0.18;
  player.w = canvas.width * 0.1;
  player.h = canvas.height * 0.1;
  player.y = canvas.height - canvas.height * 0.14;

  // Spawn
  spawnTimer++;
  if (spawnTimer >= getSpawnInterval()) {
    spawnTimer = 0;
    const occupied = new Set(enemies.filter(e => e.y < 120).map(e => e.lane));
    const available = [0,1,2].filter(l => !occupied.has(l));
    if (available.length) {
      const e = createEnemy(speed);
      e.lane = available[Math.floor(Math.random() * available.length)];
      e.x = laneCenter(e.lane);
      enemies.push(e);
    }
  }

  // Update enemies
  enemies.forEach(e => {
    e.y += e.speed;
    e.w = canvas.width * 0.1;
    e.h = canvas.height * 0.1;
    if (!e.scored && e.y > player.y + player.h) {
      e.scored = true;
      score++;
    }
  });
  enemies = enemies.filter(e => e.y < canvas.height + 100);

  // Collision check
  for (const e of enemies) {
    if (collides(player, e)) {
      state = "gameover";
      return;
    }
  }
}

function draw() {
  drawRoad();
  enemies.forEach(e => drawCar(e.x, e.y, e.w, e.h, e.color, false));
  drawCar(player.x, player.y, player.w, player.h, player.color, true);
  drawHUD();
}

function loop() {
  if (state === "menu") {
    drawMenu();
  } else if (state === "play") {
    update();
    draw();
  } else if (state === "gameover") {
    draw();
    drawGameOver();
  }
  animId = requestAnimationFrame(loop);
}

// ---- Controls ----
let leftHeld = false, rightHeld = false;
let moveCooldown = 0;

function moveLeft() {
  if (player && player.lane > 0 && moveCooldown === 0) {
    player.lane--;
    player.targetX = laneCenter(player.lane);
    moveCooldown = 18;
  }
}
function moveRight() {
  if (player && player.lane < 2 && moveCooldown === 0) {
    player.lane++;
    player.targetX = laneCenter(player.lane);
    moveCooldown = 18;
  }
}

setInterval(() => { if (moveCooldown > 0) moveCooldown--; }, 1000/FPS);

// Touch buttons
document.getElementById("btnLeft").addEventListener("touchstart",  e => { e.preventDefault(); moveLeft();  }, { passive: false });
document.getElementById("btnRight").addEventListener("touchstart", e => { e.preventDefault(); moveRight(); }, { passive: false });
document.getElementById("btnLeft").addEventListener("mousedown",  moveLeft);
document.getElementById("btnRight").addEventListener("mousedown", moveRight);

// Keyboard
document.addEventListener("keydown", e => {
  if (e.key === "ArrowLeft")  moveLeft();
  if (e.key === "ArrowRight") moveRight();
  if (e.key === "Enter") startOrRestart();
});

// Swipe support
let touchStartX = 0;
canvas.addEventListener("touchstart", e => { touchStartX = e.touches[0].clientX; }, { passive: true });
canvas.addEventListener("touchend", e => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 30) {
    dx < 0 ? moveLeft() : moveRight();
  } else {
    startOrRestart();
  }
}, { passive: true });
canvas.addEventListener("click", startOrRestart);

function startOrRestart() {
  if (state === "menu" || state === "gameover") {
    score = 0;
    enemies = [];
    spawnTimer = 0;
    stripeOffset = 0;
    player = createPlayer();
    state = "play";
  }
}

// Start
loop();
