let generatedTickets = [];
let latestDrumResult = null;
let isAnimatingDrum = false;
let bounceTimer = null;

function pad2(n) {
  return String(n).padStart(2, "0");
}

function secureRandomInt(min, max) {
  const range = max - min + 1;
  const maxUint32 = 0xffffffff;
  const limit = maxUint32 - (maxUint32 % range);
  const buf = new Uint32Array(1);
  let value;
  do {
    crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return min + (value % range);
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = secureRandomInt(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function drawOfficial535() {
  const pool35 = Array.from({ length: 35 }, (_, i) => i + 1);
  const main = shuffleArray(pool35).slice(0, 5).sort((a, b) => a - b);
  const special = secureRandomInt(1, 12);
  return { main, special };
}

function getCombinations(arr, k) {
  const results = [];
  function backtrack(start, current) {
    if (current.length === k) {
      results.push([...current]);
      return;
    }
    for (let i = start; i <= arr.length - (k - current.length); i++) {
      current.push(arr[i]);
      backtrack(i + 1, current);
      current.pop();
    }
  }
  backtrack(0, []);
  return results;
}

function parseNumberList(raw, min, max) {
  const nums = raw
    .split(/[\s,;-]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n >= min && n <= max);
  return [...new Set(nums)].sort((a, b) => a - b);
}

function buildTicketObject(main, special, labelPrefix = "Vé") {
  const sum = main.reduce((acc, n) => acc + n, 0);
  const even = main.filter((n) => n % 2 === 0).length;
  return { label: labelPrefix, main, special, sum, even, odd: 5 - even };
}

/**
 * Tạo các quả bóng mini nằm bên trong lồng cầu.
 */
function populateGlobeBalls(rotorId, count, maxNumber, isSpecial = false) {
  const rotor = document.getElementById(rotorId);
  rotor.innerHTML = "";
  const radius = isSpecial ? 68 : 78;
  const center = isSpecial ? 85 : 95;

  for (let i = 1; i <= count; i++) {
    const ball = document.createElement("div");
    ball.className = `mini-ball ${isSpecial ? "special" : ""}`;
    ball.textContent = pad2(((i - 1) % maxNumber) + 1);

    const angle = (i / count) * Math.PI * 2;
    const dist = radius * (0.35 + (i % 4) * 0.16);
    const x = center + Math.cos(angle) * dist - 13;
    const y = center + Math.sin(angle) * dist - 13;

    ball.style.left = `${x}px`;
    ball.style.top = `${y}px`;
    rotor.appendChild(ball);
  }
}

/**
 * Hiệu ứng đảo bóng hỗn loạn bên trong lồng khi quay.
 */
function scatterBallsInGlobe(rotorId, isSpecial = false) {
  const rotor = document.getElementById(rotorId);
  const balls = rotor.querySelectorAll(".mini-ball");
  const maxOffset = isSpecial ? 42 : 52;

  balls.forEach((b) => {
    const dx = secureRandomInt(-maxOffset, maxOffset);
    const dy = secureRandomInt(-maxOffset, maxOffset);
    const rot = secureRandomInt(-180, 180);
    b.style.transform = `translate(${dx}px, ${dy}px) rotate(${rot}deg)`;
  });
}

function createResultBall(num, { isSpecial = false, dropIn = false, isHit = false } = {}) {
  const el = document.createElement("span");
  el.className = "ball";
  if (isSpecial) el.classList.add("special");
  if (dropIn) el.classList.add("drop-in");
  if (isHit) el.classList.add("hit");
  el.textContent = pad2(num);
  return el;
}

function renderTrayStatic(result, hitMain = [], hitSpecial = false) {
  const trayMain = document.getElementById("trayMain");
  const traySp = document.getElementById("traySpecial");
  trayMain.innerHTML = "";
  traySp.innerHTML = "";

  result.main.forEach((n) => {
    trayMain.appendChild(createResultBall(n, { isHit: hitMain.includes(n) }));
  });
  traySp.appendChild(createResultBall(result.special, { isSpecial: true, isHit: hitSpecial }));
}

function runLiveDrumAnimation() {
  if (isAnimatingDrum) return;
  isAnimatingDrum = true;

  const btnDraw = document.getElementById("btnLiveDraw");
  btnDraw.disabled = true;

  const globeMain = document.getElementById("globeMain");
  const globeSpecial = document.getElementById("globeSpecial");
  const trayMain = document.getElementById("trayMain");
  const traySp = document.getElementById("traySpecial");

  // Đặt lại khay bóng trống
  trayMain.innerHTML = Array(5).fill(`<span class="ball slot">--</span>`).join("");
  traySp.innerHTML = `<span class="ball special slot">--</span>`;

  // Bật chuyển động xoay lồng cầu
  globeMain.classList.add("spinning");
  globeSpecial.classList.add("spinning");

  const finalResult = drawOfficial535();
  latestDrumResult = finalResult;

  bounceTimer = setInterval(() => {
    scatterBallsInGlobe("rotorMain", false);
    scatterBallsInGlobe("rotorSpecial", true);
  }, 110);

  // Lần lượt rơi từng quả bóng chính sau mỗi 650ms
  finalResult.main.forEach((num, idx) => {
    setTimeout(() => {
      const slots = trayMain.querySelectorAll(".ball");
      const newBall = createResultBall(num, { dropIn: true });
      trayMain.replaceChild(newBall, slots[idx]);

      if (idx === 4) {
        globeMain.classList.remove("spinning");
      }
    }, 750 + idx * 600);
  });

  // Rơi quả bóng đặc biệt cuối cùng
  setTimeout(() => {
    const spSlot = traySp.querySelector(".ball");
    const spBall = createResultBall(finalResult.special, { isSpecial: true, dropIn: true });
    traySp.replaceChild(spBall, spSlot);

    globeSpecial.classList.remove("spinning");
    clearInterval(bounceTimer);
    document.querySelectorAll(".mini-ball").forEach((b) => (b.style.transform = ""));

    isAnimatingDrum = false;
    btnDraw.disabled = false;
  }, 750 + 5 * 600);
}

function renderTickets() {
  const listEl = document.getElementById("generatedList");
  listEl.innerHTML = "";

  generatedTickets.forEach((t, idx) => {
    const row = document.createElement("div");
    row.className = "ticket-row";

    const title = document.createElement("strong");
    title.textContent = `${t.label} #${idx + 1}:`;
    row.appendChild(title);

    t.main.forEach((n) => row.appendChild(createResultBall(n)));

    const plus = document.createElement("span");
    plus.textContent = "+";
    row.appendChild(plus);

    row.appendChild(createResultBall(t.special, { isSpecial: true }));

    const meta = document.createElement("span");
    meta.className = "meta";
    meta.textContent = `Tổng: ${t.sum} | ${t.even}C-${t.odd}L`;
    row.appendChild(meta);

    listEl.appendChild(row);
  });
}

document.getElementById("btnLiveDraw").addEventListener("click", runLiveDrumAnimation);

document.getElementById("btnUseAsResult").addEventListener("click", () => {
  if (!latestDrumResult) {
    latestDrumResult = drawOfficial535();
    renderTrayStatic(latestDrumResult);
  }
  document.getElementById("winningMain").value = latestDrumResult.main.map(pad2).join(", ");
  document.getElementById("winningSpecial").value = latestDrumResult.special;
});

document.getElementById("btnGenerate").addEventListener("click", () => {
  const baoMain = parseNumberList(document.getElementById("baoMainInput").value, 1, 35);
  const baoSpecial = parseNumberList(document.getElementById("baoSpecialInput").value, 1, 12);
  const count = Math.min(20, Math.max(1, Number(document.getElementById("ticketCount").value) || 5));

  const tickets = [];

  if (baoMain.length >= 5) {
    if (baoMain.length > 10) {
      alert("Chỉ nhập tối đa 10 số chính cho Bao số.");
      return;
    }
    const combos5 = getCombinations(baoMain, 5);
    const specials = baoSpecial.length ? baoSpecial : [secureRandomInt(1, 12)];

    for (const c5 of combos5) {
      for (const sp of specials) {
        tickets.push(buildTicketObject(c5, sp, `Bao ${baoMain.length}`));
      }
    }
  } else {
    for (let i = 0; i < count; i++) {
      const drawn = drawOfficial535();
      const sp = baoSpecial.length
        ? baoSpecial[secureRandomInt(0, baoSpecial.length - 1)]
        : drawn.special;
      tickets.push(buildTicketObject(drawn.main, sp, "Vé"));
    }
  }

  generatedTickets = tickets;
  renderTickets();
  document.getElementById("checkResults").innerHTML = "";
});

document.getElementById("btnCheck").addEventListener("click", () => {
  const outEl = document.getElementById("checkResults");
  outEl.innerHTML = "";

  if (!generatedTickets.length) {
    outEl.innerHTML = `<div class="check-item">Hãy tạo hoặc quay bộ số trước khi dò.</div>`;
    return;
  }

  const winMain = parseNumberList(document.getElementById("winningMain").value, 1, 35);
  const winSpecial = Number(document.getElementById("winningSpecial").value);

  if (winMain.length !== 5 || !Number.isInteger(winSpecial) || winSpecial < 1 || winSpecial > 12) {
    outEl.innerHTML = `<div class="check-item">Vui lòng nhập đủ 5 số chính phân biệt (01–35) và 1 số đặc biệt (01–12).</div>`;
    return;
  }

  if (latestDrumResult) {
    renderTrayStatic(latestDrumResult, winMain, winSpecial);
  }

  generatedTickets.forEach((t, idx) => {
    const matchedMain = t.main.filter((n) => winMain.includes(n));
    const matchedSpecial = t.special === winSpecial;
    const hasMatch = matchedMain.length > 0 || matchedSpecial;

    const item = document.createElement("div");
    item.className = `check-item ${hasMatch ? "win" : ""}`;
    item.textContent =
      `${t.label} #${idx + 1}: Trùng ${matchedMain.length} số chính` +
      (matchedMain.length ? ` [${matchedMain.map(pad2).join(", ")}]` : "") +
      ` | Đặc biệt: ${matchedSpecial ? `TRÚNG (${pad2(t.special)})` : "Không"}`;
    outEl.appendChild(item);
  });
});

// Khởi tạo bóng trong 2 lồng cầu & 5 vé mẫu
populateGlobeBalls("rotorMain", 22, 35, false);
populateGlobeBalls("rotorSpecial", 12, 12, true);
latestDrumResult = drawOfficial535();
renderTrayStatic(latestDrumResult);
document.getElementById("btnGenerate").click();
