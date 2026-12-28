const game = document.querySelector("#game");
const player = document.querySelector("#player");
const message = document.querySelector("#message");
const timeDisplay = document.querySelector("#time");
const scoreDisplay = document.querySelector("#score");
const startButton = document.querySelector("#startButton");
const leftButton = document.querySelector("#leftButton");
const rightButton = document.querySelector("#rightButton");

const GAME_LENGTH = 30;
const PLAYER_WIDTH = 42;
let playerX = 0.5; // Player position as a fraction of the game area's width.
let secondsLeft = GAME_LENGTH;
let score = 0;
let blocks = [];
let running = false;
let lastFrame = 0;
let spawnElapsed = 0;
let animationId = null;
let timerId = null;
const keys = new Set();

function setPlayerPosition() {
  const maxX = game.clientWidth - PLAYER_WIDTH;
  const x = Math.max(0, Math.min(maxX, playerX * game.clientWidth));
  player.style.left = `${x}px`;
}

function clearBlocks() {
  for (const block of blocks) block.element.remove();
  blocks = [];
}

function updateDisplays() {
  timeDisplay.textContent = secondsLeft;
  scoreDisplay.textContent = score;
}

function endGame(won) {
  running = false;
  cancelAnimationFrame(animationId);
  clearInterval(timerId);
  message.textContent = won
    ? `You win! You dodged ${score} blocks.`
    : `Game over! You dodged ${score} blocks.`;
  message.classList.remove("hidden");
  startButton.textContent = "Play Again";
}



function startGame() {
  cancelAnimationFrame(animationId);
  clearInterval(timerId);
  clearBlocks();

  secondsLeft = GAME_LENGTH;
  score = 0;
  spawnElapsed = 0;
  playerX = 0.5;
  running = true;
  updateDisplays();
  setPlayerPosition();

  message.classList.add("hidden");
  startButton.textContent = "Restart Game";

  lastFrame = performance.now();
  animationId = requestAnimationFrame(gameLoop);

  timerId = setInterval(() => {
    if (!running) return;
    secondsLeft -= 1;
    updateDisplays();

    if (secondsLeft <= 0) endGame(true);
  }, 1000);
}

function spawnBlock() {
  const element = document.createElement("div");
  element.className = "block";
  const maxX = Math.max(0, game.clientWidth - 28);
  const x = Math.random() * maxX;
  game.append(element);

  blocks.push({
    element,
    x,
    y: -28,
    speed: 150 + Math.random() * 100 + (GAME_LENGTH - secondsLeft) * 5
  });
}

function overlaps(block) {
  const playerLeft = playerX * game.clientWidth;
  const playerRight = playerLeft + PLAYER_WIDTH;
  const playerTop = game.clientHeight - 18 - 30;
  const playerBottom = playerTop + 30;

  return block.x < playerRight &&
    block.x + 28 > playerLeft &&
    block.y < playerBottom &&
    block.y + 28 > playerTop;
}

function gameLoop(now) {
  if (!running) return;

   const delta = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;

  // Keyboard movement, scaled by elapsed time.
  const direction = (keys.has("ArrowRight") || keys.has("d") ? 1 : 0) -
                    (keys.has("ArrowLeft") || keys.has("a") ? 1 : 0);
  playerX += direction * delta * 0.85;
  playerX = Math.max(0.03, Math.min(0.97, playerX));
  setPlayerPosition();

  spawnElapsed += delta;
  const spawnInterval = Math.max(0.32, 0.8 - (GAME_LENGTH - secondsLeft) * 0.012);
  if (spawnElapsed >= spawnInterval) {
    spawnElapsed = 0;
    spawnBlock();
  }

  for (let i = blocks.length - 1; i >= 0; i--) {
    const block = blocks[i];
    block.y += block.speed * delta;
    block.element.style.transform = `translate(${block.x}px, ${block.y}px)`;

    if (overlaps(block)) {
      endGame(false);
      return;
    }

    if (block.y > game.clientHeight) {
      block.element.remove();
      blocks.splice(i, 1);
      score += 1;
      scoreDisplay.textContent = score;
    }
  }

   animationId = requestAnimationFrame(gameLoop);
}

function moveByButton(direction) {
  if (!running) return;
  playerX += direction * 0.08;
  playerX = Math.max(0.03, Math.min(0.97, playerX));
  setPlayerPosition();
}

startButton.addEventListener("click", startGame);

leftButton.addEventListener("pointerdown", () => moveByButton(-1));
rightButton.addEventListener("pointerdown", () => moveByButton(1));

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowleft", "arrowright", "a", "d"].includes(key)) {
    event.preventDefault();
    keys.add(key === "arrowleft" ? "ArrowLeft" :
             key === "arrowright" ? "ArrowRight" : key);
  }
});

window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key === "arrowleft" ? "ArrowLeft" :
              key === "arrowright" ? "ArrowRight" : key);
});

window.addEventListener("blur", () => keys.clear());
window.addEventListener("resize", setPlayerPosition);

setPlayerPosition();
updateDisplays();