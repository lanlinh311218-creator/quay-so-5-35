let generatedTickets = [];
let latestDrumResult = null;
let isAnimatingDrum = false;

function pad2(n) {
  return String(n).padStart(2, "0");
}

/**
 * Sinh số nguyên ngẫu nhiên đồng nhất trong [min, max] bằng rejection sampling
 * với crypto.getRandomValues (tránh thiên lệch modulo).
 */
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

/**
 * Xáo trộn mảng bằng thuật toán Fisher-Yates chuẩn.
 */
function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = secureRandomInt(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Quay 1 kỳ chuẩn Lotto 5/35:
 * - Lồng 1: rút 5 số không lặp từ 1..35
 * - Lồng 2: rút 1 số đặc biệt từ 1..12
 */
function drawOfficial535() {
  const pool35 = Array.from({ length: 35 }, (_, i) => i + 1);
  const main = shuffleArray(pool35).slice(0, 5).sort((a, b) => a - b);
  const special = secureRandomInt(1, 12);
  return { main, special };
}

/**
 * Sinh tổ hợp con kích thước k từ mảng đã sắp xếp (dùng cho Bao số).
 */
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
  return {
    label: labelPrefix,
    main,
    special,
    sum,
    even,
    odd: 5 - even,
  };
}

function createBallElement(num, { isSpecial = false, isRolling = false, isHit = false } = {}) {
  const el = document.createElement("span");
  el.className = "ball";
  if (isSpecial) el.classList.add("special");
  if (isRolling) el.classList.add("rolling");
  if (isHit) el.classList.add("hit");
  el.textContent = isRolling ? pad2(secureRandomInt(1, isSpecial ? 12 : 35)) : pad2(num);
  return el;
}

function renderDrumStatic(result, hitMain = [], hitSpecial = false) {
  const mainEl = document.getElementById("drumMain");
  const spEl = document.getElementById("drumSpecial");
  mainEl.innerHTML = "";
  spEl.innerHTML = "";

  result.main.forEach((n) => {
    mainEl.appendChild(createBallElement(n, { isHit: hitMain.includes(n) }));
  });
  spEl.appendChild(createBallElement(result.special, { isSpecial: true, isHit: hitSpecial }));
}

function runLiveDrumAnimation() {
  if (isAnimatingDrum) return;
  isAnimatingDrum = true;

  const finalResult = drawOfficial535();
  latestDrumResult = finalResult;

  const mainEl = document.getElementById("drumMain");
  const spEl = document.getElementById("drumSpecial");
  let tick = 0;

  const interval = setInterval(() => {
    tick++;
    mainEl.innerHTML = "";
    spEl.innerHTML = "";

    const revealedMainCount = Math.min(5, Math.floor(tick / 4));
    for (let i = 0; i < 5; i++) {
      if (i < revealedMainCount) {
        mainEl.appendChild(createBallElement(finalResult.main[i]));
      } else {
        mainEl.appendChild(createBallElement(1, { isRolling: true }));
      }
    }

    if (tick >= 22) {
      spEl.appendChild(createBallElement(finalResult.special, { isSpecial: true }));
      clearInterval(interval);
      isAnimatingDrum = false;
    } else {
      spEl.appendChild(createBallElement(1, { isSpecial: true, isRolling: true }));
    }
  }, 70);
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

    t.main.forEach((n) => row.appendChild(createBallElement(n)));

    const plus = document.createElement("span");
    plus.textContent = "+";
    row.appendChild(plus);

    row.appendChild(createBallElement(t.special, { isSpecial: true }));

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
    renderDrumStatic(latestDrumResult);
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
    renderDrumStatic(latestDrumResult, winMain, winSpecial);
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

// Khởi tạo lồng quay và 5 vé mẫu
latestDrumResult = drawOfficial535();
renderDrumStatic(latestDrumResult);
document.getElementById("btnGenerate").click();
