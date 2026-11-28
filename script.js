const DATE_RE = /^\d{2}\/\d{2}\/\d{4}$/;
const DRAW_RE = /^\d+$/;
const DATE_DRAW_INLINE_RE = /^(\d{2}\/\d{2}\/\d{4})\s+(\d+)$/;
const COMBO_RE = /^(\d{10})\|(\d{2})$/;

let cleanDrawsList = [];
let drawMap = new Map();

function pad2(n) {
  return String(n).padStart(2, "0");
}

function pad5(n) {
  return String(n).padStart(5, "0");
}

function validateAndStore(byDraw, issues, dStr, kStr, cStr) {
  const match = cStr.match(COMBO_RE);
  if (!match) {
    issues.push(`Thiếu hoặc sai định dạng bộ số tại kỳ ${kStr} (${dStr}).`);
    return false;
  }

  const drawNo = Number.parseInt(kStr, 10);
  const mainRaw = match[1];
  const spRaw = match[2];
  const mainNums = [];
  for (let j = 0; j < 10; j += 2) {
    mainNums.push(Number.parseInt(mainRaw.slice(j, j + 2), 10));
  }
  const spNum = Number.parseInt(spRaw, 10);

  const unique = new Set(mainNums);
  const strictlyAsc = mainNums.every((v, idx) => idx === 0 || mainNums[idx - 1] < v);
  const mainOk = unique.size === 5 && mainNums.every((n) => n >= 1 && n <= 35) && strictlyAsc;
  const spOk = spNum >= 1 && spNum <= 12;

  if (mainOk && spOk) {
    if (byDraw.has(drawNo)) {
      issues.push(`Trùng kỳ ${pad5(drawNo)} (giữ bản đầu tiên).`);
    } else {
      byDraw.set(drawNo, {
        date: dStr,
        draw: drawNo,
        main: mainNums,
        special: spNum,
      });
    }
  } else {
    issues.push(`Số ngoài miền hợp lệ tại kỳ ${pad5(drawNo)}: ${cStr}`);
  }
  return true;
}

function parseDraws(rawText) {
  const byDraw = new Map();
  const issues = [];
  const lines = rawText
    .split(/\r?\n/)
    .map((ln) => ln.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);

  let i = 0;
  while (i < lines.length) {
    const inlineMatch = lines[i].match(DATE_DRAW_INLINE_RE);

    if (inlineMatch && i + 1 < lines.length) {
      const dStr = inlineMatch[1];
      const kStr = inlineMatch[2];
      const cStr = lines[i + 1];
      const consumedCombo = validateAndStore(byDraw, issues, dStr, kStr, cStr);
      i += consumedCombo ? 2 : 1;
    } else if (i + 2 < lines.length && DATE_RE.test(lines[i]) && DRAW_RE.test(lines[i + 1])) {
      const [dStr, kStr, cStr] = [lines[i], lines[i + 1], lines[i + 2]];
      const consumedCombo = validateAndStore(byDraw, issues, dStr, kStr, cStr);
      i += consumedCombo ? 3 : (DATE_RE.test(cStr) || DATE_DRAW_INLINE_RE.test(cStr) ? 2 : 1);
    } else {
      if (!["Ngày", "Kỳ", "Bộ số"].includes(lines[i])) {
        issues.push(`Bỏ qua dòng lệch chuẩn: ${lines[i]}`);
      }
      i += 1;
    }
  }

  const draws = Array.from(byDraw.values()).sort((a, b) => a.draw - b.draw);
  return { draws, issues };
}

function computeStats(draws) {
  const n = draws.length;
  const mainFreq = Array(36).fill(0);
  const spFreq = Array(13).fill(0);
  const lastMain = Array(36).fill(-1);
  const lastSp = Array(13).fill(-1);

  draws.forEach((row, idx) => {
    row.main.forEach((num) => {
      mainFreq[num] += 1;
      lastMain[num] = idx;
    });
    spFreq[row.special] += 1;
    lastSp[row.special] = idx;
  });

  const endIdx = n - 1;
  const mainStats = [];
  for (let num = 1; num <= 35; num += 1) {
    mainStats.push({
      num,
      freq: mainFreq[num],
      gan: n === 0 ? 0 : lastMain[num] >= 0 ? endIdx - lastMain[num] : n,
    });
  }

  const spStats = [];
  for (let num = 1; num <= 12; num += 1) {
    spStats.push({
      num,
      freq: spFreq[num],
      gan: n === 0 ? 0 : lastSp[num] >= 0 ? endIdx - lastSp[num] : n,
    });
  }

  const present = new Set(draws.map((d) => d.draw));
  const maxDraw = draws.length ? draws[draws.length - 1].draw : 0;
  const missing = [];
  for (let k = 1; k <= maxDraw; k += 1) {
    if (!present.has(k)) missing.push(k);
  }

  return { mainStats, spStats, missing, maxDraw };
}

function makeRng(seed) {
  let state = (seed >>> 0) || 1035;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pickWeighted(items, weights, rng) {
  const sumW = weights.reduce((a, b) => a + b, 0);
  let r = rng() * sumW;
  for (let i = 0; i < items.length; i += 1) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function buildSuggestions(stats, count, seed) {
  const rng = makeRng(seed);
  const mainItems = stats.mainStats.map((r) => r.num);
  const mainWeights = stats.mainStats.map((r) => 1 + r.freq * 0.1 + r.gan * 0.25);
  const spItems = stats.spStats.map((r) => r.num);
  const spWeights = stats.spStats.map((r) => 1 + r.freq * 0.1 + r.gan * 0.25);

  const output = [];
  const seen = new Set();
  let tries = 0;

  while (output.length < count && tries < count * 100) {
    tries += 1;
    const chosen = new Set();
    while (chosen.size < 5) {
      chosen.add(pickWeighted(mainItems, mainWeights, rng));
    }
    const mainSorted = Array.from(chosen).sort((a, b) => a - b);
    const special = pickWeighted(spItems, spWeights, rng);
    const key = `${mainSorted.join(",")}|${special}`;
    if (!seen.has(key)) {
      seen.add(key);
      const odd = mainSorted.filter((x) => x % 2 === 1).length;
      const totalSum = mainSorted.reduce((a, b) => a + b, 0);
      output.push({ main: mainSorted, special, odd, even: 5 - odd, totalSum });
    }
  }
  return output;
}

function fillTable(tbodyEl, rows, mode) {
  tbodyEl.innerHTML = "";
  rows.slice(0, 10).forEach((r) => {
    const tr = document.createElement("tr");
    if (mode === "gan") {
      tr.innerHTML = `<td><strong>${pad2(r.num)}</strong></td><td>${r.gan}</td><td>${r.freq}</td>`;
    } else {
      tr.innerHTML = `<td><strong>${pad2(r.num)}</strong></td><td>${r.freq}</td><td>${r.gan}</td>`;
    }
    tbodyEl.appendChild(tr);
  });
}

function lookupDraw() {
  const rawCode = document.getElementById("lookupDraw").value.trim();
  const box = document.getElementById("lookupResult");
  const num = Number.parseInt(rawCode, 10);
  if (!Number.isFinite(num) || num <= 0) {
    box.textContent = "Hãy nhập mã kỳ hợp lệ (ví dụ: 01034 hoặc 1034).";
    return;
  }
  const found = drawMap.get(num);
  if (!found) {
    box.textContent = `Không tìm thấy kỳ ${pad5(num)} trong dữ liệu hiện tại.`;
    return;
  }
  box.textContent =
    `Kỳ ${pad5(found.draw)} (${found.date}) — 5 số chính: ${found.main.map(pad2).join(" - ")} | Số đặc biệt: ${pad2(found.special)}`;
}

function runAnalysis() {
  const rawText = document.getElementById("rawDraws").value;
  const targetDraw = Number.parseInt(document.getElementById("targetDraw").value, 10) || 1036;
  const count = Math.min(20, Math.max(1, Number.parseInt(document.getElementById("numSuggestions").value, 10) || 5));

  const { draws, issues } = parseDraws(rawText);
  cleanDrawsList = draws;
  drawMap = new Map(draws.map((d) => [d.draw, d]));

  const stats = computeStats(draws);
  const firstCode = draws.length ? pad5(draws[0].draw) : "—";
  const lastCode = draws.length ? pad5(draws[draws.length - 1].draw) : "—";

  document.getElementById("summaryLine").textContent =
    `Đã nạp ${draws.length} kỳ hợp lệ (từ ${firstCode} đến ${lastCode}) · Thiếu ${stats.missing.length} kỳ trong dải 1..${stats.maxDraw || 0}.`;

  const cardWrap = document.getElementById("suggestionCards");
  cardWrap.innerHTML = "";
  const suggestions = buildSuggestions(stats, count, targetDraw + draws.length);
  suggestions.forEach((s, idx) => {
    const div = document.createElement("div");
    div.className = "card-set";
    const balls = s.main.map((n) => `<span class="ball">${pad2(n)}</span>`).join("") +
      `<span class="ball sp">${pad2(s.special)}</span>`;
    div.innerHTML = `
      <div class="balls">${balls}</div>
      <div class="meta">Gợi ý #${idx + 1} (Kỳ ${targetDraw}) · Tổng: ${s.totalSum} · Lẻ/Chẵn: ${s.odd}/${s.even}</div>
    `;
    cardWrap.appendChild(div);
  });

  fillTable(
    document.querySelector("#tblMainFreq tbody"),
    [...stats.mainStats].sort((a, b) => b.freq - a.freq || a.num - b.num),
    "freq"
  );
  fillTable(
    document.querySelector("#tblMainGan tbody"),
    [...stats.mainStats].sort((a, b) => b.gan - a.gan || a.num - b.num),
    "gan"
  );
  fillTable(
    document.querySelector("#tblSpFreq tbody"),
    [...stats.spStats].sort((a, b) => b.freq - a.freq || a.num - b.num),
    "freq"
  );
  fillTable(
    document.querySelector("#tblSpGan tbody"),
    [...stats.spStats].sort((a, b) => b.gan - a.gan || a.num - b.num),
    "gan"
  );

  const auditEl = document.getElementById("auditList");
  auditEl.innerHTML = "";
  if (stats.missing.length > 0) {
    const li = document.createElement("li");
    li.textContent = `Thiếu ${stats.missing.length} kỳ trong dải 1..${stats.maxDraw}: ${stats.missing.slice(0, 30).map(pad5).join(", ")}${stats.missing.length > 30 ? "..." : ""}`;
    auditEl.appendChild(li);
  }
  if (issues.length === 0 && stats.missing.length === 0) {
    const li = document.createElement("li");
    li.textContent = "Dữ liệu liên tục, không có kỳ thiếu hoặc dòng lệch chuẩn.";
    auditEl.appendChild(li);
  } else {
    issues.slice(0, 30).forEach((msg) => {
      const li = document.createElement("li");
      li.textContent = msg;
      auditEl.appendChild(li);
    });
  }
}

document.getElementById("btnRun").addEventListener("click", runAnalysis);
document.getElementById("btnLookup").addEventListener("click", lookupDraw);
document.getElementById("btnClear").addEventListener("click", () => {
  document.getElementById("rawDraws").value = "";
  runAnalysis();
});

runAnalysis();
