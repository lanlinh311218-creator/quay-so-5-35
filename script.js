let currentTicket = null;

function pad2(n) {
  return String(n).padStart(2, "0");
}

function random535() {
  const nums = [];
  while (nums.length < 5) {
    const n = Math.floor(Math.random() * 35) + 1;
    if (!nums.includes(n)) nums.push(n);
  }
  nums.sort((a, b) => a - b);
  const special = Math.floor(Math.random() * 12) + 1;
  return { nums, special };
}

function renderTicket(ticket) {
  const ballsHtml = ticket.nums
    .map((n) => `<span class="ball">${pad2(n)}</span>`)
    .join("");
  const spHtml = `<span class="ball special">${pad2(ticket.special)}</span>`;
  document.getElementById("drawResult").innerHTML = `${ballsHtml} + ${spHtml}`;
}

document.getElementById("btnDraw").addEventListener("click", () => {
  currentTicket = random535();
  renderTicket(currentTicket);
  document.getElementById("checkResult").textContent = "";
});

document.getElementById("btnCheck").addEventListener("click", () => {
  if (!currentTicket) {
    document.getElementById("checkResult").textContent = "Hãy bấm Quay số trước.";
    return;
  }

  const winNums = document
    .getElementById("winMain")
    .value.split(/[\s,]+/)
    .map(Number)
    .filter((n) => n >= 1 && n <= 35);

  const uniqueWin = [...new Set(winNums)];
  const winSp = Number(document.getElementById("winSpecial").value);

  if (uniqueWin.length !== 5 || winSp < 1 || winSp > 12) {
    document.getElementById("checkResult").textContent =
      "Nhập đủ 5 số chính (1-35) và 1 số đặc biệt (1-12).";
    return;
  }

  const hitMain = currentTicket.nums.filter((n) => uniqueWin.includes(n));
  const hitSp = currentTicket.special === winSp;

  document.getElementById("checkResult").textContent =
    `Trùng ${hitMain.length} số chính (${hitMain.map(pad2).join(", ") || "không có"}) | ` +
    `Đặc biệt: ${hitSp ? "Trùng" : "Không trùng"}`;
});

currentTicket = random535();
renderTicket(currentTicket);
