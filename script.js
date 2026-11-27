const ballsEl = document.querySelectorAll(".ball");
const spinBtn = document.getElementById("spinBtn");
const clearBtn = document.getElementById("clearBtn");
const historyList = document.getElementById("historyList");

let isSpinning = false;

function formatNum(n) {
  return String(n).padStart(2, "0");
}

function randomInt(maxExclusive) {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0] % maxExclusive;
}

function pickFiveNumbers() {
  const pool = Array.from({ length: 35 }, (_, i) => i + 1);
  const picked = [];

  for (let i = 0; i < 5; i++) {
    const idx = randomInt(pool.length);
    picked.push(pool[idx]);
    pool.splice(idx, 1);
  }

  return picked.sort((a, b) => a - b);
}

function addHistory(numbers) {
  const li = document.createElement("li");
  const timeStr = new Date().toLocaleTimeString("vi-VN");
  li.innerHTML = `<strong>${numbers.map(formatNum).join(" - ")}</strong><span>${timeStr}</span>`;
  historyList.prepend(li);
}

spinBtn.addEventListener("click", () => {
  if (isSpinning) return;
  isSpinning = true;
  spinBtn.disabled = true;

  ballsEl.forEach((b) => b.classList.add("rolling"));

  const rollInterval = setInterval(() => {
    ballsEl.forEach((b) => {
      b.textContent = formatNum(randomInt(35) + 1);
    });
  }, 70);

  setTimeout(() => {
    clearInterval(rollInterval);
    const finalNumbers = pickFiveNumbers();

    ballsEl.forEach((b, index) => {
      b.classList.remove("rolling");
      b.textContent = formatNum(finalNumbers[index]);
    });

    addHistory(finalNumbers);
    isSpinning = false;
    spinBtn.disabled = false;
  }, 1300);
});

clearBtn.addEventListener("click", () => {
  historyList.innerHTML = "";
});
