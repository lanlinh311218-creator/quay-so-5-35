let generatedTickets = [];

function pad2(n) {
  return String(n).padStart(2, "0");
}

function drawSingleTicket() {
  const pool = Array.from({ length: 35 }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const main = pool.slice(0, 5).sort((a, b) => a - b);
  const special = Math.floor(Math.random() * 12) + 1;
  const sum = main.reduce((acc, n) => acc + n, 0);
  const even = main.filter((n) => n % 2 === 0).length;

  return { main, special, sum, even, odd: 5 - even };
}

function renderTickets() {
  const listEl = document.getElementById("generatedList");
  listEl.innerHTML = "";

  generatedTickets.forEach((t, idx) => {
    const row = document.createElement("div");
    row.className = "ticket-row";

    const label = document.createElement("strong");
    label.textContent = `Vé #${idx + 1}:`;
    row.appendChild(label);

    t.main.forEach((num) => {
      const ball = document.createElement("span");
      ball.className = "ball";
      ball.textContent = pad2(num);
      row.appendChild(ball);
    });

    const sep = document.createElement("span");
    sep.textContent = "+";
    row.appendChild(sep);

    const spBall = document.createElement("span");
    spBall.className = "ball special";
    spBall.textContent = pad2(t.special);
    row.appendChild(spBall);

    const meta = document.createElement("span");
    meta.className = "meta";
    meta.textContent = `Tổng: ${t.sum} | ${t.even}C-${t.odd}L`;
    row.appendChild(meta);

    listEl.appendChild(row);
  });
}

document.getElementById("btnGenerate").addEventListener("click", () => {
  const count = Math.min(20, Math.max(1, Number(document.getElementById("ticketCount").value) || 5));
  generatedTickets = Array.from({ length: count }, drawSingleTicket);
  renderTickets();
  document.getElementById("checkResults").innerHTML = "";
});

document.getElementById("btnCheck").addEventListener("click", () => {
  const outEl = document.getElementById("checkResults");
  outEl.innerHTML = "";

  if (!generatedTickets.length) {
    outEl.innerHTML = `<div class="check-item">Hãy quay bộ số trước khi dò.</div>`;
    return;
  }

  const rawMain = document.getElementById("winningMain").value
    .split(/[\s,;-]+/)
    .map((x) => Number(x.trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 35);

  const uniqueMain = [...new Set(rawMain)];
  const winSpecial = Number(document.getElementById("winningSpecial").value);

  if (uniqueMain.length !== 5 || !Number.isInteger(winSpecial) || winSpecial < 1 || winSpecial > 12) {
    outEl.innerHTML = `<div class="check-item">Nhập đủ 5 số chính (01–35) và 1 số đặc biệt (01–12).</div>`;
    return;
  }

  generatedTickets.forEach((t, idx) => {
    const matchedMain = t.main.filter((n) => uniqueMain.includes(n));
    const matchedSpecial = t.special === winSpecial;

    const item = document.createElement("div");
    item.className = "check-item";
    item.textContent =
      `Vé #${idx + 1}: Trùng ${matchedMain.length} số chính` +
      (matchedMain.length ? ` (${matchedMain.map(pad2).join(", ")})` : "") +
      ` | Đặc biệt: ${matchedSpecial ? "TRÚNG (" + pad2(t.special) + ")" : "Không"}`;
    outEl.appendChild(item);
  });
});

// Tạo sẵn 5 vé mẫu khi mở trang
document.getElementById("btnGenerate").click();
