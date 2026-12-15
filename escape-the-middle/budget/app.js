// AI Budget Platform - core logic
const STORAGE_KEY = "ai-budget-platform-v1";

const fields = [
  "period", "income", "cash", "due", "question",
  "housing", "food", "transport", "health", "debt",
  "personal", "entertainment", "extras", "gifts", "pause-category",
  "emergency", "annual", "short-goal", "set-aside", "why-goal",
  "income-change", "urgent", "trusted", "subscription", "bill-date",
  "matched", "cost-more", "value", "reduce", "next-review"
];

// ---------- Navigation ----------
document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
    updatePrompts();
    updateFreeCashIdeas();
  });
});

// ---------- Persistence ----------
function loadData() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    fields.forEach(id => {
      const el = document.getElementById(id);
      if (el && data[id] !== undefined) el.value = data[id];
    });
  } catch (e) {}
  recalculate();
  updatePrompts();
  updateFreeCashIdeas();
}

function saveData() {
  const data = {};
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value;
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  recalculate();
  updatePrompts();
  updateFreeCashIdeas();
}

fields.forEach(id => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("input", saveData);
    el.addEventListener("change", saveData);
  }
});

// ---------- Calculations ----------
function num(id) {
  const v = parseFloat(document.getElementById(id)?.value);
  return isNaN(v) ? 0 : v;
}

function recalculate() {
  const essentials = num("housing") + num("food") + num("transport") + num("health") + num("debt");
  document.getElementById("essentials-total").textContent = "$" + essentials.toFixed(2);

  const flexible = num("personal") + num("entertainment") + num("extras") + num("gifts");
  document.getElementById("flexible-total").textContent = "$" + flexible.toFixed(2);

  const income = num("income");
  const cash = num("cash");
  const remaining = income - essentials - flexible - num("set-aside");

  const summary = document.getElementById("snapshot-summary");
  if (income > 0 || essentials > 0) {
    summary.innerHTML = `
      <strong>Quick picture</strong><br>
      Income: $${income.toFixed(2)} &nbsp;|&nbsp;
      Essentials: $${essentials.toFixed(2)} &nbsp;|&nbsp;
      Flexible: $${flexible.toFixed(2)} &nbsp;|&nbsp;
      Set-aside: $${num("set-aside").toFixed(2)}<br>
      <span style="color:${remaining >= 0 ? '#065f46' : '#dc2626'}">
        Estimated remaining after plan: $${remaining.toFixed(2)}
      </span>
    `;
  } else {
    summary.innerHTML = "";
  }
}

// ---------- Free cash ideas (rule-based) ----------
function updateFreeCashIdeas() {
  const list = document.getElementById("free-cash-list");
  if (!list) return;
  const ideas = [];
  const income = num("income");
  const essentials = num("housing") + num("food") + num("transport") + num("health") + num("debt");
  const flexible = num("personal") + num("entertainment") + num("extras") + num("gifts");
  const setAside = num("set-aside");

  if (income > 0) {
    const saveRate = ((setAside / income) * 100).toFixed(1);
    ideas.push(`You are currently setting aside ~${saveRate}% of income. Aiming for 15–20%+ accelerates wealth.`);
  }
  if (flexible > income * 0.25 && income > 0) {
    ideas.push(`Flexible spending is relatively high. Review the “pause category” and consider a 10–20% temporary cut.`);
  }
  if (num("entertainment") > 150) {
    ideas.push(`Eating out / entertainment has room. Even $50–100 redirected monthly compounds powerfully.`);
  }
  if (setAside === 0 && income > essentials) {
    ideas.push(`Start a tiny automatic transfer ($25–50) the day income arrives — momentum matters more than size at first.`);
  }
  if (ideas.length === 0) {
    ideas.push("Fill income + essentials + flexible numbers to unlock personalized free-cash suggestions.");
  }
  list.innerHTML = ideas.map(i => `<li>${i}</li>`).join("");
}

// ---------- AI Prompts ----------
function buildContext() {
  return `
Planning period: ${document.getElementById("period")?.value || "not set"}
Expected take-home income: $${num("income").toFixed(2)}
Cash available: $${num("cash").toFixed(2)}
Housing & utilities: $${num("housing").toFixed(2)}
Food & household: $${num("food").toFixed(2)}
Transport/work: $${num("transport").toFixed(2)}
Health/care: $${num("health").toFixed(2)}
Min debt payments: $${num("debt").toFixed(2)}
Personal allowance: $${num("personal").toFixed(2)}
Entertainment limit: $${num("entertainment").toFixed(2)}
Extras: $${num("extras").toFixed(2)}
Gifts/events: $${num("gifts").toFixed(2)}
Amount set aside this period: $${num("set-aside").toFixed(2)}
Emergency buffer note: ${document.getElementById("emergency")?.value || "—"}
Short-term goal: ${document.getElementById("short-goal")?.value || "—"}
Pause category: ${document.getElementById("pause-category")?.value || "—"}
`.trim();
}

function updatePrompts() {
  const ctx = buildContext();

  document.getElementById("prompt-snapshot").textContent = `You are a calm, non-judgmental financial thinking partner. Use only the numbers I provide. Do not invent data.

My current snapshot:
${ctx}

Tasks:
1. Summarize my situation in 3–4 clear sentences.
2. Calculate essential % of income and flexible % of income.
3. Flag any obvious imbalances without shaming.
4. Suggest the single highest-leverage next action for the next 7 days.
Keep tone practical and supportive.`;

  document.getElementById("prompt-wealth").textContent = `You are helping me build wealth starting from a realistic budget. Use only my numbers.

Current plan data:
${ctx}

Generate 5 concrete, realistic wealth-building moves I can start this month:
- At least one that frees cash from existing spending
- At least one AI-leveraged side-income idea matched to a typical skill set
- At least one automatic investing / saving action
- Keep ideas under $200 startup cost where possible
- Rank them by expected effort vs. 90-day impact
Be specific and actionable. No generic advice.`;

  document.getElementById("prompt-friction").textContent = `Help me prepare for financial friction. My current data:

${ctx}

Create a short “if-then” playbook for:
1. Income drop of 20–30%
2. Unexpected $500–$1500 expense
3. A subscription or bill that jumped
Include which flexible categories I should pause first and who/what to contact. Keep it practical and calm.`;

  document.getElementById("prompt-review").textContent = `I am doing a non-judgmental budget review. Data so far:

${ctx}

Help me answer:
- What likely matched the plan?
- What probably cost more and why (common reasons)?
- One expense that usually brings real value
- 2–3 specific items to reduce, renegotiate, or research next period
Then suggest a realistic next review date and one metric to track.`;
}

function copyPrompt(type) {
  const map = {
    snapshot: "prompt-snapshot",
    wealth: "prompt-wealth",
    friction: "prompt-friction",
    review: "prompt-review"
  };
  const text = document.getElementById(map[type]).textContent;
  navigator.clipboard.writeText(text).then(() => {
    alert("Prompt copied! Paste into your preferred AI (ChatGPT, Claude, Gemini, or LiteLLM proxy).");
  });
}

// ---------- Export / Clear ----------
function exportData() {
  const data = {};
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) data[id] = el.value;
  });
  data.exportedAt = new Date().toISOString();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `budget-plan-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function clearData() {
  if (confirm("Clear all saved budget data from this browser?")) {
    localStorage.removeItem(STORAGE_KEY);
    fields.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    recalculate();
    updatePrompts();
    updateFreeCashIdeas();
  }
}

// Init
loadData();
