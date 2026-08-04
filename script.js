const participantInput = document.getElementById("participantInput");
const participantCount = document.getElementById("participantCount");
const drawButton = document.getElementById("drawButton");
const drawButtonText = document.getElementById("drawButtonText");
const drawMessage = document.getElementById("drawMessage");
const roulette = document.getElementById("roulette");
const rouletteName = document.getElementById("rouletteName");
const rouletteLoading = document.getElementById("rouletteLoading");
const drawProcessModal = document.getElementById("drawProcessModal");
const drawProcessRoulette = document.getElementById("drawProcessRoulette");
const drawProcessLoading = document.getElementById("drawProcessLoading");
const drawProcessName = document.getElementById("drawProcessName");
const drawProcessCount = document.getElementById("drawProcessCount");
const exampleButton = document.getElementById("exampleButton");
const clearButton = document.getElementById("clearButton");
const removeWinner = document.getElementById("removeWinner");
const winnerHistory = document.getElementById("winnerHistory");
const clearHistoryButton = document.getElementById("clearHistoryButton");
const winnerModal = document.getElementById("winnerModal");
const winnerName = document.getElementById("winnerName");
const closeModalButton = document.getElementById("closeModalButton");
const drawAgainButton = document.getElementById("drawAgainButton");
const confettiCanvas = document.getElementById("confettiCanvas");
const confettiContext = confettiCanvas.getContext("2d");

const STORAGE_KEYS = {
  participants: "sorteio-pais-participantes",
  history: "sorteio-pais-historico",
  removeWinner: "sorteio-pais-remover-ganhador"
};

const exampleNames = [
  "Carlos Silva",
  "João Oliveira",
  "Marcos Santos",
  "Roberto Almeida",
  "Paulo Henrique",
  "André Souza",
  "Ricardo Lima",
  "Fernando Costa"
];

let history = [];
let isDrawing = false;
let confettiPieces = [];
let confettiFrame = null;

function normalizeName(name) {
  return name.trim().replace(/\s+/g, " ");
}

function getParticipants() {
  const names = participantInput.value
    .split("\n")
    .map(normalizeName)
    .filter(Boolean);

  return [...new Set(names)];
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.participants, participantInput.value);
  localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  localStorage.setItem(STORAGE_KEYS.removeWinner, String(removeWinner.checked));
}

function loadState() {
  participantInput.value =
    localStorage.getItem(STORAGE_KEYS.participants) || "";

  try {
    history = JSON.parse(localStorage.getItem(STORAGE_KEYS.history)) || [];
  } catch {
    history = [];
  }

  const savedRemoveWinner = localStorage.getItem(STORAGE_KEYS.removeWinner);

  if (savedRemoveWinner !== null) {
    removeWinner.checked = savedRemoveWinner === "true";
  }

  updateInterface();
  renderHistory();
}

function updateInterface() {
  const participants = getParticipants();
  const total = participants.length;

  participantCount.textContent = total;
  drawButton.disabled = total < 2 || isDrawing;

  if (isDrawing) {
    drawMessage.textContent = "O sorteio está acontecendo...";
    return;
  }

  if (total === 0) {
    rouletteName.textContent = "Aguardando participantes";
    drawMessage.textContent =
      "Adicione pelo menos dois participantes para começar.";
  } else if (total === 1) {
    rouletteName.textContent = participants[0];
    drawMessage.textContent = "Adicione mais uma pessoa para realizar o sorteio.";
  } else {
    rouletteName.textContent = `${total} participantes prontos`;
    drawMessage.textContent =
      "Tudo pronto. Clique no botão e acompanhe a contagem regressiva.";
  }

  saveState();
}

function renderHistory() {
  winnerHistory.innerHTML = "";

  if (history.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "empty-history";
    emptyItem.textContent = "Nenhum sorteio realizado ainda.";
    winnerHistory.appendChild(emptyItem);
    return;
  }

  history.forEach((entry, index) => {
    const item = document.createElement("li");
    const icon = document.createElement("i");
    const text = document.createElement("span");
    const number = String(history.length - index).padStart(2, "0");

    icon.className = "fa-solid fa-trophy history-icon";
    icon.setAttribute("aria-hidden", "true");
    text.textContent = `${number} — ${entry.name}`;

    item.append(icon, text);
    winnerHistory.appendChild(item);
  });
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function setLoadingState(active) {
  drawProcessLoading.classList.toggle("is-visible", active);
  drawProcessRoulette.classList.toggle("has-loading", active);
}

async function displayRollingName(name, delay) {
  drawProcessName.classList.remove("name-enter");
  drawProcessName.classList.add("name-exit");

  await wait(Math.min(55, delay * 0.28));

  drawProcessName.textContent = name;
  drawProcessName.classList.remove("name-exit");

  // Reinicia a animação mesmo quando dois nomes iguais aparecem em sequência.
  void drawProcessName.offsetWidth;
  drawProcessName.classList.add("name-enter");

  await wait(Math.max(25, delay - Math.min(55, delay * 0.28)));
}

function createRollingSequence(participants, winner) {
  const sequence = [];
  let previousName = "";

  // Fase rápida.
  for (let index = 0; index < 34; index += 1) {
    let name = randomItem(participants);

    while (participants.length > 1 && name === previousName) {
      name = randomItem(participants);
    }

    sequence.push({ name, delay: 58 + index * 1.7 });
    previousName = name;
  }

  // Fase de desaceleração.
  const slowDelays = [105, 120, 140, 165, 195, 235, 285, 345, 420];

  slowDelays.forEach((delay, index) => {
    let name = index === slowDelays.length - 1
      ? winner
      : randomItem(participants);

    while (
      index !== slowDelays.length - 1 &&
      participants.length > 1 &&
      name === previousName
    ) {
      name = randomItem(participants);
    }

    sequence.push({ name, delay });
    previousName = name;
  });

  return sequence;
}

async function animateNames(participants, winner) {
  const sequence = createRollingSequence(participants, winner);

  setLoadingState(true);
  drawProcessRoulette.classList.add("is-spinning");

  for (const step of sequence) {
    await displayRollingName(step.name, step.delay);
  }

  setLoadingState(false);
  drawProcessRoulette.classList.remove("is-spinning");
  drawProcessRoulette.classList.add("is-winner");

  drawProcessName.textContent = winner;
  drawProcessName.classList.remove("name-exit", "name-enter");
  void drawProcessName.offsetWidth;
  drawProcessName.classList.add("winner-reveal");

  await wait(1150);
}

function openDrawProcessModal(totalParticipants) {
  drawProcessCount.textContent =
    `${totalParticipants} ${totalParticipants === 1 ? "participante carregado" : "participantes carregados"}`;

  drawProcessName.textContent = "Preparando sorteio...";
  drawProcessName.classList.remove("name-exit", "name-enter", "winner-reveal");
  drawProcessRoulette.classList.remove("is-winner", "is-spinning");
  setLoadingState(true);

  drawProcessModal.classList.add("is-open");
  drawProcessModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeDrawProcessModal() {
  drawProcessModal.classList.remove("is-open");
  drawProcessModal.setAttribute("aria-hidden", "true");

  drawProcessRoulette.classList.remove("is-winner", "is-spinning", "has-loading");
  drawProcessName.classList.remove("name-exit", "name-enter", "winner-reveal");
  drawProcessLoading.classList.remove("is-visible");
}

function removeWinnerFromList(selectedWinner) {
  const remainingParticipants = getParticipants().filter(
    (participant) => participant !== selectedWinner
  );

  participantInput.value = remainingParticipants.join("\n");
}

async function performDraw() {
  const participants = getParticipants();

  if (participants.length < 2 || isDrawing) {
    showToast("Adicione pelo menos dois participantes.");
    return;
  }

  isDrawing = true;
  drawButtonText.textContent = "Sorteando...";
  updateInterface();

  try {
    const selectedWinner = randomItem(participants);

    openDrawProcessModal(participants.length);
    await wait(450);
    await animateNames(participants, selectedWinner);

    history.unshift({
      name: selectedWinner,
      date: new Date().toISOString()
    });

    if (removeWinner.checked) {
      removeWinnerFromList(selectedWinner);
    }

    saveState();
    renderHistory();

    closeDrawProcessModal();
    await wait(320);
    showWinner(selectedWinner);
  } catch (error) {
    console.error("Erro ao realizar o sorteio:", error);
    closeDrawProcessModal();
    showToast("Não foi possível concluir o sorteio.");
  } finally {
    isDrawing = false;
    drawButtonText.textContent = "Realizar sorteio";
    setLoadingState(false);
    updateInterface();
  }
}

function showWinner(name) {
  winnerName.textContent = name;
  winnerModal.classList.add("is-open");
  winnerModal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  closeModalButton.focus();
  launchConfetti();
}

function closeWinnerModal() {
  closeDrawProcessModal();
  winnerModal.classList.remove("is-open");
  roulette.classList.remove("is-winner");
  rouletteName.classList.remove("winner-reveal");
  winnerModal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  stopConfetti();
  drawButton.focus();
}

function showToast(message) {
  const existingToast = document.querySelector(".toast");

  if (existingToast) {
    existingToast.remove();
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add("is-visible");
  });

  setTimeout(() => {
    toast.classList.remove("is-visible");

    setTimeout(() => toast.remove(), 300);
  }, 2600);
}

function resizeConfettiCanvas() {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  confettiCanvas.width = window.innerWidth * pixelRatio;
  confettiCanvas.height = window.innerHeight * pixelRatio;
  confettiCanvas.style.width = `${window.innerWidth}px`;
  confettiCanvas.style.height = `${window.innerHeight}px`;
  confettiContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function createConfettiPiece() {
  const colors = [
    "#ffd98d",
    "#e8b557",
    "#d77b2f",
    "#ffffff",
    "#40c785",
    "#4f8ac9"
  ];

  return {
    x: Math.random() * window.innerWidth,
    y: -20 - Math.random() * window.innerHeight * 0.5,
    width: 6 + Math.random() * 8,
    height: 9 + Math.random() * 12,
    color: randomItem(colors),
    speed: 2.4 + Math.random() * 4,
    swing: Math.random() * Math.PI * 2,
    swingSpeed: 0.03 + Math.random() * 0.08,
    rotation: Math.random() * Math.PI,
    rotationSpeed: (Math.random() - 0.5) * 0.2,
    opacity: 0.75 + Math.random() * 0.25
  };
}

function launchConfetti() {
  stopConfetti();
  resizeConfettiCanvas();
  confettiPieces = Array.from({ length: 180 }, createConfettiPiece);

  const startTime = performance.now();

  function animateConfetti(now) {
    confettiContext.clearRect(
      0,
      0,
      window.innerWidth,
      window.innerHeight
    );

    confettiPieces.forEach((piece) => {
      piece.y += piece.speed;
      piece.swing += piece.swingSpeed;
      piece.rotation += piece.rotationSpeed;

      const xOffset = Math.sin(piece.swing) * 25;

      confettiContext.save();
      confettiContext.globalAlpha = piece.opacity;
      confettiContext.translate(piece.x + xOffset, piece.y);
      confettiContext.rotate(piece.rotation);
      confettiContext.fillStyle = piece.color;
      confettiContext.fillRect(
        -piece.width / 2,
        -piece.height / 2,
        piece.width,
        piece.height
      );
      confettiContext.restore();

      if (piece.y > window.innerHeight + 30) {
        Object.assign(piece, createConfettiPiece(), {
          y: -30,
          x: Math.random() * window.innerWidth
        });
      }
    });

    if (now - startTime < 8500 && winnerModal.classList.contains("is-open")) {
      confettiFrame = requestAnimationFrame(animateConfetti);
    } else {
      stopConfetti();
    }
  }

  confettiFrame = requestAnimationFrame(animateConfetti);
}

function stopConfetti() {
  if (confettiFrame) {
    cancelAnimationFrame(confettiFrame);
    confettiFrame = null;
  }

  confettiContext.clearRect(
    0,
    0,
    confettiCanvas.width,
    confettiCanvas.height
  );
}

participantInput.addEventListener("input", updateInterface);
removeWinner.addEventListener("change", saveState);
drawButton.addEventListener("click", performDraw);

exampleButton.addEventListener("click", () => {
  participantInput.value = exampleNames.join("\n");
  updateInterface();
  participantInput.focus();
});

clearButton.addEventListener("click", () => {
  participantInput.value = "";
  updateInterface();
  participantInput.focus();
});

clearHistoryButton.addEventListener("click", () => {
  history = [];
  saveState();
  renderHistory();
  showToast("Histórico apagado.");
});

closeModalButton.addEventListener("click", closeWinnerModal);
drawAgainButton.addEventListener("click", () => {
  closeWinnerModal();

  setTimeout(() => {
    const participants = getParticipants();

    if (participants.length >= 2) {
      performDraw();
    } else {
      showToast("Adicione mais participantes para sortear novamente.");
    }
  }, 250);
});

winnerModal.addEventListener("click", (event) => {
  if (event.target.classList.contains("modal-backdrop")) {
    closeWinnerModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && winnerModal.classList.contains("is-open")) {
    closeWinnerModal();
  }

  if (
    event.key === "Enter" &&
    event.ctrlKey &&
    !drawButton.disabled &&
    !winnerModal.classList.contains("is-open") &&
    !drawProcessModal.classList.contains("is-open")
  ) {
    performDraw();
  }
});

window.addEventListener("resize", resizeConfettiCanvas);

loadState();
