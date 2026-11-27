const ballsEl = document.querySelectorAll(".ball");
const spinBtn = document.getElementById("spinBtn");
const clearBtn = document.getElementById("clearBtn");
const historyList = document.getElementById("historyList");

let isSpinning = false;

// 105 kỳ Lotto 5/35 (5 số chính từ 01 đến 35)
const PAST_DRAWS = [
  [13, 15, 16, 24, 29], [5, 7, 21, 25, 32], [2, 5, 17, 24, 27], [15, 16, 23, 28, 34], [2, 15, 17, 18, 34],
  [2, 10, 15, 25, 31], [15, 22, 26, 27, 31], [9, 16, 20, 28, 33], [5, 25, 30, 31, 33], [1, 7, 23, 24, 28],
  [4, 11, 14, 18, 26], [2, 6, 8, 10, 21], [7, 9, 16, 27, 31], [10, 21, 24, 30, 32], [19, 28, 31, 32, 34],
  [8, 10, 14, 17, 30], [7, 19, 22, 23, 28], [1, 13, 25, 28, 29], [8, 9, 12, 27, 30], [6, 10, 13, 19, 22],
  [10, 11, 15, 23, 34], [4, 10, 11, 20, 34], [4, 6, 11, 16, 29], [10, 16, 19, 20, 26], [5, 15, 18, 20, 33],
  [2, 16, 20, 28, 35], [8, 20, 22, 25, 26], [4, 23, 27, 28, 35], [2, 5, 7, 9, 22], [4, 8, 10, 17, 33],
  [7, 19, 24, 25, 27], [9, 10, 12, 15, 31], [4, 8, 12, 21, 26], [1, 5, 18, 26, 33], [6, 15, 22, 27, 31],
  [4, 16, 26, 27, 29], [4, 11, 17, 26, 35], [2, 13, 16, 18, 22], [9, 18, 23, 25, 27], [6, 10, 23, 25, 33],
  [18, 20, 25, 27, 31], [1, 16, 24, 29, 33], [1, 2, 10, 27, 30], [6, 8, 15, 25, 29], [6, 10, 15, 20, 24],
  [2, 7, 8, 13, 14], [12, 25, 26, 33, 35], [4, 11, 21, 22, 33], [4, 19, 25, 33, 35], [2, 8, 10, 13, 30],
  [1, 3, 20, 24, 35], [1, 6, 7, 8, 29], [5, 14, 26, 30, 35], [8, 20, 26, 29, 33], [2, 21, 22, 27, 30],
  [3, 8, 21, 30, 34], [5, 13, 22, 26, 35], [7, 13, 17, 28, 34], [12, 15, 24, 26, 33], [2, 17, 20, 24, 32],
  [10, 16, 22, 30, 34], [7, 8, 11, 12, 35], [3, 9, 16, 26, 29], [12, 13, 20, 22, 32], [2, 4, 13, 22, 26],
  [1, 4, 14, 20, 30], [1, 5, 10, 12, 14], [2, 7, 12, 22, 27], [4, 7, 23, 29, 32], [9, 20, 22, 33, 35],
  [3, 17, 19, 31, 35], [10, 13, 15, 20, 27], [7, 17, 18, 22, 35], [14, 20, 29, 30, 34], [2, 9, 11, 25, 30],
  [4, 5, 6, 16, 17], [11, 14, 17, 26, 28], [5, 19, 23, 28, 31], [6, 15, 21, 30, 34], [3, 5, 8, 14, 17],
  [6, 10, 16, 18, 29],
  [3, 5, 8, 14, 17], [6, 10, 16, 18, 29], [6, 17, 20, 28, 34], [5, 9, 10, 28, 33], [3, 8, 12, 22, 24],
  [1, 5, 6, 10, 27], [5, 7, 10, 20, 25], [9, 10, 18, 28, 35],
  [2, 10, 11, 19, 22], [1, 2, 10, 32, 33], [13, 16, 22, 25, 33], [3, 5, 9, 18, 32], [1, 7, 21, 24, 26],
  [7, 11, 14, 18, 26], [4, 8, 19, 33, 35], [14, 19, 20, 21, 29],
  [1, 12, 18, 20, 29], [5, 7, 8, 18, 25], [8, 16, 23, 25, 26], [1, 6, 20, 22, 25], [7, 14, 17, 22, 25],
  [4, 7, 10, 14, 17], [1, 6, 21, 23, 35], [15, 22, 27, 28, 29]
];

function formatNum(n) {
  return String(n).padStart(2, "0");
}

function randomInt(maxExclusive) {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return array[0] % maxExclusive;
}

function buildFrequencyMap(draws) {
  const freq = {};
  for (let n = 1; n <= 35; n++) freq[n] = 0;

  draws.forEach((draw) => {
    draw.forEach((num) => {
      if (num >= 1 && num <= 35) {
        freq[num] += 1;
      }
    });
  });

  return freq;
}

const freqMap = buildFrequencyMap(PAST_DRAWS);

function pickWeightedFiveNumbers() {
  const candidates = Array.from({ length: 35 }, (_, i) => i + 1);
  const picked = [];

  for (let i = 0; i < 5; i++) {
    const weights = candidates.map((num) => 1 + (freqMap[num] || 0) * 2);
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);

    let r = randomInt(totalWeight);
    let chosenIndex = 0;

    for (let idx = 0; idx < candidates.length; idx++) {
      r -= weights[idx];
      if (r < 0) {
        chosenIndex = idx;
        break;
      }
    }

    picked.push(candidates[chosenIndex]);
    candidates.splice(chosenIndex, 1);
  }

  return picked.sort((a, b) => a - b);
}

function maxMatchWithHistory(numbers) {
  const setA = new Set(numbers);
  let maxMatch = 0;

  PAST_DRAWS.forEach((draw) => {
    let match = 0;
    draw.forEach((n) => {
      if (setA.has(n)) match += 1;
    });
    if (match > maxMatch) maxMatch = match;
  });

  return maxMatch;
}

function addHistory(numbers) {
  const li = document.createElement("li");
  const timeStr = new Date().toLocaleTimeString("vi-VN");
  const matchCount = maxMatchWithHistory(numbers);
  li.innerHTML = `
    <strong>${numbers.map(formatNum).join(" - ")}</strong>
    <span>Trùng tối đa ${matchCount}/5 kỳ cũ · ${timeStr}</span>
  `;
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
    const finalNumbers = pickWeightedFiveNumbers();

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
