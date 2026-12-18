// ===== 1. SETTINGS =====
const ENTRIES_KEY = "moneywise_entries";
const GOAL_KEY = "moneywise_goal";
const BUDGET_KEY = "moneywise_budget";
const MILESTONES = [25, 50, 75, 100];
const MAX_AMOUNT = 1000000;
const CHART_COLORS = ["#4e79a7", "#f28e2b", "#e15759", "#76b7b2", "#59a14f", "#edc948", "#b07aa1", "#9c755f"];

const CATEGORIES = {
  in: ["Pocket money", "Gift", "Other income"],
  out: ["Food & snacks", "Travel", "Books", "Entertainment", "Other"]
};

// ===== 2. STATE =====
let entries = [];
let goal = null;
let budget = null;
let editingId = null;
let chart = null;
let newestId = null;
let previousEarned = null;

// ===== 3. STORAGE =====
function loadEntries() {
  try {
    const text = localStorage.getItem(ENTRIES_KEY);
    if (text === null) return [];
    const data = JSON.parse(text);
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}

function saveEntries() {
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
}

function loadGoal() {
  try {
    const text = localStorage.getItem(GOAL_KEY);
    if (text === null) return null;
    return JSON.parse(text);
  } catch (error) {
    return null;
  }
}

function saveGoal() {
  localStorage.setItem(GOAL_KEY, JSON.stringify(goal));
}

function loadBudget() {
  try {
    const text = localStorage.getItem(BUDGET_KEY);
    if (text === null) return null;
    const value = JSON.parse(text);
    return typeof value === "number" && value > 0 ? value : null;
  } catch (error) {
    return null;
  }
}

function saveBudget() {
  localStorage.setItem(BUDGET_KEY, JSON.stringify(budget));
}

// ===== 4. HELPERS =====
function el(id) {
  return document.getElementById(id);
}

function dateToStr(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function todayStr() {
  return dateToStr(new Date());
}

function parseDate(text) {
  const parts = text.split("-").map(Number);
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const parts = text.split("-").map(Number);
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.getFullYear() === parts[0] && date.getMonth() === parts[1] - 1 && date.getDate() === parts[2];
}

function daysBetween(fromText, toText) {
  return Math.round((parseDate(toText) - parseDate(fromText)) / 86400000);
}

function shiftDate(text, days) {
  const date = parseDate(text);
  date.setDate(date.getDate() + days);
  return dateToStr(date);
}

function generateId() {
  return Date.now();
}

function formatRupees(amount) {
  const n = Number(amount);
  const sign = n < 0 ? "-" : "";
  return sign + "₹" + Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function formatDate(text) {
  if (!isRealDate(text)) return text;
  const parts = text.split("-");
  return parts[2] + "/" + parts[1] + "/" + parts[0];
}

function toIso(text) {
  const t = text.trim();
  if (t === "") return "";
  const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return t;
  return m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
}

function readDate(id) {
  return toIso(el(id).value);
}

function writeDate(id, iso) {
  el(id).value = iso ? formatDate(iso) : "";
}

function maskDateInput(event) {
  // Splits the typed text into day, month and year. A typed "/" moves to the
  // next part, and a part that is full moves on by itself.
  const limits = [2, 2, 4];
  const parts = [""];
  for (const ch of event.target.value) {
    let i = parts.length - 1;
    if (ch === "/") {
      if (parts[i] !== "" && i < 2) parts.push("");
    } else if (ch >= "0" && ch <= "9") {
      if (parts[i].length === limits[i]) {
        if (i === 2) continue;
        parts.push("");
        i++;
      }
      parts[i] += ch;
    }
  }
  event.target.value = parts.join("/");
}

function autocorrectDate(text) {
  const m = text.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (!m) return { value: text, note: "" };
  let day = Number(m[1]);
  let month = Number(m[2]);
  let year = Number(m[3]);
  const notes = [];

  if (m[3].length === 2) {
    year += 2000;
    notes.push("Year read as " + year + ".");
  }
  if (month > 12 && month <= 31 && day >= 1 && day <= 12) {
    const swap = day;
    day = month;
    month = swap;
    notes.push("There is no month " + day + ", so day and month were swapped.");
  }
  if (month < 1 || month > 12 || day < 1 || year < 1900) {
    return { value: text, note: "" };
  }
  const lastDay = new Date(year, month, 0).getDate();
  if (day > lastDay) {
    notes.push("That month only has " + lastDay + " days, so the day was set to " + lastDay + ".");
    day = lastDay;
  }
  const value = String(day).padStart(2, "0") + "/" + String(month).padStart(2, "0") + "/" + year;
  return { value: value, note: notes.join(" ") };
}

function showDateNote(field, message) {
  let note = field.querySelector(".date-note");
  if (!note) {
    if (message === "") return;
    note = document.createElement("span");
    note.className = "date-note";
    note.setAttribute("role", "status");
    field.appendChild(note);
  }
  clearTimeout(note.hideTimer);
  if (message === "") {
    note.classList.remove("show");
    return;
  }
  note.textContent = message;
  note.classList.add("show");
  note.hideTimer = setTimeout(function () { note.classList.remove("show"); }, 6000);
}

function setupDateFields() {
  document.querySelectorAll(".date-field").forEach(function (field) {
    const text = field.querySelector('input[type="text"]');
    const picker = field.querySelector('input[type="date"]');
    const button = field.querySelector("button");
    if (field.dataset.max === "today") picker.max = todayStr();
    if (field.dataset.min === "today") picker.min = todayStr();

    text.addEventListener("input", maskDateInput);
    text.addEventListener("change", function () {
      const fixed = autocorrectDate(text.value);
      text.value = fixed.value;
      showDateNote(field, fixed.note);
    });
    button.addEventListener("click", function () {
      const iso = toIso(text.value);
      picker.value = isRealDate(iso) ? iso : "";
      if (typeof picker.showPicker === "function") {
        try { picker.showPicker(); } catch (error) { /* picker not available */ }
      }
    });
    picker.addEventListener("change", function () {
      text.value = formatDate(picker.value);
      text.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });
}

function filterDateProblem(id) {
  const text = el(id).value.trim();
  if (text === "") return "";
  if (!/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(text)) {
    return "Type filter dates as dd/mm/yyyy, for example 16/12/2026.";
  }
  const iso = toIso(text);
  if (!isRealDate(iso)) return text + " is not a real date.";
  if (iso > todayStr()) return "Filter dates cannot be in the future.";
  return "";
}

function readFilterDate(id) {
  return filterDateProblem(id) === "" ? readDate(id) : "";
}

function filterTyping(event) {
  const text = event.target.value;
  if (text === "" || /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(text)) renderHistory();
}

function plural(n, word) {
  return n === 1 ? `${n} ${word}` : `${n} ${word}s`;
}

function showErrors(id, list) {
  el(id).textContent = list.join(" ");
}

// ===== 5. DROPDOWNS =====
function addOption(select, value, label) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = label;
  select.appendChild(option);
}

function fillCategoryOptions() {
  const chosenType = document.querySelector('input[name="type"]:checked').value;
  const select = el("entry-category");
  select.innerHTML = "";
  for (const name of CATEGORIES[chosenType]) {
    addOption(select, name, name);
  }
}

function fillFilterOptions() {
  const select = el("filter-category");
  select.innerHTML = "";
  addOption(select, "", "All categories");
  for (const name of CATEGORIES.in.concat(CATEGORIES.out)) {
    addOption(select, name, name);
  }
}

// ===== 6. VALIDATION =====
function validateEntry(data) {
  const errors = [];

  if (!data.date) {
    errors.push("Please choose a date.");
  } else if (!isRealDate(data.date)) {
    errors.push("That date is not valid.");
  } else if (data.date > todayStr()) {
    errors.push("The date cannot be in the future.");
  } else if (data.date < "2000-01-01") {
    errors.push("The date is too far in the past.");
  }

  if (data.type !== "in" && data.type !== "out") {
    errors.push("Choose money in or money out.");
  } else if (!data.category || !CATEGORIES[data.type].includes(data.category)) {
    errors.push("Please choose a category.");
  }

  if (data.amountText === "") {
    errors.push("Please enter an amount.");
  } else {
    const amount = Number(data.amountText);
    if (isNaN(amount) || amount <= 0) {
      errors.push("Amount must be a number greater than 0.");
    } else if (amount > MAX_AMOUNT) {
      errors.push("Amount is too large (maximum " + formatRupees(MAX_AMOUNT) + ").");
    }
  }

  if (data.note.length > 80) {
    errors.push("Note must be 80 characters or fewer.");
  }
  return errors;
}

function validateGoal(targetText, deadline) {
  const errors = [];
  const target = Number(targetText);
  if (targetText === "") {
    errors.push("Please enter a target amount.");
  } else if (isNaN(target) || target <= 0) {
    errors.push("Target must be a number greater than 0.");
  } else if (target > MAX_AMOUNT) {
    errors.push("Target is too large.");
  }
  if (!deadline) {
    errors.push("Please choose a target date.");
  } else if (!isRealDate(deadline)) {
    errors.push("That date is not valid.");
  } else if (deadline < todayStr()) {
    errors.push("The target date cannot be in the past.");
  }
  return errors;
}

function validateBudget(text) {
  const errors = [];
  const value = Number(text);
  if (text === "") {
    errors.push("Please enter a budget amount.");
  } else if (isNaN(value) || value <= 0) {
    errors.push("Budget must be a number greater than 0.");
  } else if (value > MAX_AMOUNT) {
    errors.push("Budget is too large.");
  }
  return errors;
}

// ===== 7. CALCULATIONS =====
function sumByType(list, type) {
  let total = 0;
  for (const entry of list) {
    if (entry.type === type) total += Number(entry.amount);
  }
  return Math.round(total * 100) / 100;
}

function getBalance(list) {
  return Math.round((sumByType(list, "in") - sumByType(list, "out")) * 100) / 100;
}

function spendByCategory(list) {
  const result = {};
  for (const entry of list) {
    if (entry.type === "out") {
      result[entry.category] = (result[entry.category] || 0) + Number(entry.amount);
    }
  }
  return result;
}

function topCategory(list) {
  const spend = spendByCategory(list);
  const total = sumByType(list, "out");
  let bestName = null;
  let bestAmount = 0;
  for (const name in spend) {
    if (spend[name] > bestAmount) {
      bestAmount = spend[name];
      bestName = name;
    }
  }
  if (bestName === null || total === 0) return null;
  return { name: bestName, percent: Math.round((bestAmount / total) * 100) };
}

function spentSince(list, fromDate) {
  let total = 0;
  const today = todayStr();
  for (const entry of list) {
    if (entry.type === "out" && entry.date >= fromDate && entry.date <= today) {
      total += Number(entry.amount);
    }
  }
  return Math.round(total * 100) / 100;
}

function goalProgress() {
  if (!goal) return 0;
  const percent = (getBalance(entries) / goal.target) * 100;
  return Math.max(0, Math.min(100, percent));
}

function monthSpent(list) {
  const prefix = todayStr().slice(0, 7);
  let total = 0;
  for (const entry of list) {
    if (entry.type === "out" && entry.date.startsWith(prefix)) {
      total += Number(entry.amount);
    }
  }
  return Math.round(total * 100) / 100;
}

function getNoSpendStreak(list) {
  let latest = null;
  for (const entry of list) {
    if (entry.type === "out" && (latest === null || entry.date > latest)) {
      latest = entry.date;
    }
  }
  if (latest === null) return null;
  return daysBetween(latest, todayStr());
}

// ===== 8. ALERTS =====
function buildAlerts() {
  const alerts = [];
  const today = todayStr();

  if (!goal) {
    alerts.push({ kind: "info", text: "Set a savings goal to see how much to save each day." });
  } else {
    const needed = Math.round((goal.target - getBalance(entries)) * 100) / 100;
    const days = daysBetween(today, goal.deadline);
    if (needed <= 0) {
      alerts.push({ kind: "good", text: "Goal reached! You have saved enough for your " + formatRupees(goal.target) + " goal." });
    } else if (days < 0) {
      alerts.push({ kind: "warn", text: "Your goal date has passed. You still need " + formatRupees(needed) + "." });
    } else if (days === 0) {
      alerts.push({ kind: "warn", text: "Today is your goal date. You still need " + formatRupees(needed) + "." });
    } else {
      const perDay = Math.ceil(needed / days);
      alerts.push({ kind: "info", text: "Save " + formatRupees(perDay) + " a day to reach your goal in " + plural(days, "day") + "." });
    }
  }

  const top = topCategory(entries);
  if (top) {
    alerts.push({ kind: "info", text: top.name + " is " + top.percent + "% of your spending." });
  }

  if (budget) {
    const spent = monthSpent(entries);
    const percent = Math.round((spent / budget) * 100);
    const left = Math.round((budget - spent) * 100) / 100;
    if (spent > budget) {
      alerts.push({ kind: "warn", text: "You are over your monthly budget by " + formatRupees(-left) + "." });
    } else if (percent >= 80) {
      alerts.push({ kind: "warn", text: "You have used " + percent + "% of your " + formatRupees(budget) + " monthly budget. " + formatRupees(left) + " left." });
    } else {
      alerts.push({ kind: "info", text: "Monthly budget: " + formatRupees(spent) + " spent, " + formatRupees(left) + " left (" + percent + "% used)." });
    }
  } else {
    alerts.push({ kind: "info", text: "Set a monthly budget to track your spending limit." });
  }

  if (entries.length === 0) {
    alerts.push({ kind: "info", text: "Add your first entry to start tracking." });
  } else {
    const weekSpent = spentSince(entries, shiftDate(today, -6));
    alerts.push({ kind: "info", text: "In the last 7 days you spent " + formatRupees(weekSpent) + "." });

    let latest = entries[0].date;
    for (const entry of entries) {
      if (entry.date > latest) latest = entry.date;
    }
    const quietDays = daysBetween(latest, today);
    if (quietDays >= 3) {
      alerts.push({ kind: "warn", text: "You have not added an entry for " + plural(quietDays, "day") + ". Remember to log your money!" });
    }
  }
  return alerts;
}

// ===== 9. RENDER =====
function setBar(percent) {
  el("goal-progress").style.width = percent + "%";
  el("goal-bar").setAttribute("aria-valuenow", Math.round(percent));
}

function renderDashboard() {
  el("total-in").textContent = formatRupees(sumByType(entries, "in"));
  el("total-out").textContent = formatRupees(sumByType(entries, "out"));
  const balance = getBalance(entries);
  el("balance").textContent = formatRupees(balance);

  if (goal) {
    const percent = goalProgress();
    setBar(percent);
    el("progress-label").textContent =
      Math.round(percent) + "% of " + formatRupees(goal.target) + " by " + formatDate(goal.deadline) +
      " (saved " + formatRupees(Math.max(balance, 0)) + ")";
  } else {
    setBar(0);
    el("progress-label").textContent = "No goal set yet";
  }

  const streak = getNoSpendStreak(entries);
  el("streak").textContent = streak === null ? "-" : plural(streak, "day");
}

function renderBadges() {
  const box = el("badges");
  box.innerHTML = "";
  if (!goal) {
    box.textContent = "Set a goal to earn savings badges.";
    previousEarned = null;
    return;
  }
  const percent = goalProgress();
  let earnedCount = 0;
  MILESTONES.forEach(function (milestone, index) {
    const earned = percent >= milestone;
    if (earned) earnedCount++;
    const span = document.createElement("span");
    span.className = "badge " + (earned ? "earned" : "locked");
    if (earned && previousEarned !== null && index >= previousEarned) {
      span.classList.add("pop");
    }
    span.textContent = (earned ? "✓ " : "") + milestone + "% saved";
    box.appendChild(span);
  });
  previousEarned = earnedCount;
}

function renderChart() {
  if (typeof Chart === "undefined") return;
  const spend = spendByCategory(entries);
  const labels = Object.keys(spend);
  const values = labels.map(function (name) { return spend[name]; });
  const colors = labels.map(function (name, i) { return CHART_COLORS[i % CHART_COLORS.length]; });

  if (chart === null) {
    chart = new Chart(el("category-chart"), {
      type: "doughnut",
      data: { labels: labels, datasets: [{ data: values, backgroundColor: colors }] },
      options: { plugins: { title: { display: true, text: "Spending by category" } } }
    });
  } else {
    chart.data.labels = labels;
    chart.data.datasets[0].data = values;
    chart.data.datasets[0].backgroundColor = colors;
    chart.update();
  }
}

function renderAlerts() {
  const box = el("alerts");
  box.innerHTML = "";
  for (const alert of buildAlerts()) {
    const div = document.createElement("div");
    div.className = "alert " + alert.kind;
    div.textContent = alert.text;
    box.appendChild(div);
  }
}

function getFilteredEntries() {
  const category = el("filter-category").value;
  const from = readFilterDate("filter-from");
  const to = readFilterDate("filter-to");
  const list = entries.filter(function (entry) {
    if (category && entry.category !== category) return false;
    if (from && entry.date < from) return false;
    if (to && entry.date > to) return false;
    return true;
  });
  list.sort(function (a, b) {
    return b.date.localeCompare(a.date) || b.id - a.id;
  });
  return list;
}

function makeCard(entry) {
  const card = document.createElement("div");
  card.className = "entry-card " + entry.type;
  if (entry.id === newestId) card.classList.add("new");

  const top = document.createElement("div");
  const amount = document.createElement("strong");
  amount.className = "amount";
  amount.textContent = (entry.type === "in" ? "+" : "-") + formatRupees(entry.amount);
  top.appendChild(amount);
  top.appendChild(document.createTextNode(" " + entry.category));
  card.appendChild(top);

  const meta = document.createElement("div");
  meta.className = "meta";
  meta.textContent = formatDate(entry.date) + (entry.note ? " · " + entry.note : "");
  card.appendChild(meta);

  const editButton = document.createElement("button");
  editButton.type = "button";
  editButton.textContent = "Edit";
  editButton.dataset.action = "edit";
  editButton.dataset.id = entry.id;
  card.appendChild(editButton);

  const deleteButton = document.createElement("button");
  deleteButton.type = "button";
  deleteButton.textContent = "Delete";
  deleteButton.dataset.action = "delete";
  deleteButton.dataset.id = entry.id;
  card.appendChild(deleteButton);

  return card;
}

function renderHistory() {
  const box = el("history-list");
  box.innerHTML = "";
  const from = readFilterDate("filter-from");
  const to = readFilterDate("filter-to");

  const fromProblem = filterDateProblem("filter-from");
  const toProblem = filterDateProblem("filter-to");
  el("filter-from").classList.toggle("invalid", fromProblem !== "");
  el("filter-to").classList.toggle("invalid", toProblem !== "");

  let message = fromProblem || toProblem;
  if (!message && from && to && from > to) {
    message = "The 'From' date is after the 'To' date.";
  }
  const isProblem = message !== "";
  const list = message ? [] : getFilteredEntries();

  if (list.length === 0) {
    const p = document.createElement("p");
    if (isProblem) p.className = "error";
    if (!message) {
      message = entries.length === 0 ? "No records yet. Add your first entry above." : "No records match your filters.";
    }
    p.textContent = message;
    box.appendChild(p);
    newestId = null;
    return;
  }
  for (const entry of list) {
    box.appendChild(makeCard(entry));
  }
  newestId = null;
}

function render() {
  renderDashboard();
  renderBadges();
  renderChart();
  renderAlerts();
  renderHistory();
}

// ===== 10. ENTRY FORM ACTIONS =====
function resetEntryForm() {
  editingId = null;
  el("entry-form").reset();
  writeDate("entry-date", todayStr());
  fillCategoryOptions();
  el("entry-submit").textContent = "Add Entry";
  el("entry-cancel").hidden = true;
  el("form-title").textContent = "Add an Entry";
  showErrors("entry-error", []);
}

function startEdit(id) {
  const entry = entries.find(function (e) { return e.id === id; });
  if (!entry) return;
  editingId = id;
  document.querySelector('input[name="type"][value="' + entry.type + '"]').checked = true;
  fillCategoryOptions();
  el("entry-category").value = entry.category;
  writeDate("entry-date", entry.date);
  el("entry-amount").value = entry.amount;
  el("entry-note").value = entry.note || "";
  el("entry-submit").textContent = "Update Entry";
  el("entry-cancel").hidden = false;
  el("form-title").textContent = "Edit Entry";
  showErrors("entry-error", []);
  el("entry-section").scrollIntoView({ behavior: "smooth" });
}

function deleteEntry(id) {
  if (!confirm("Delete this entry?")) return;
  entries = entries.filter(function (e) { return e.id !== id; });
  if (editingId === id) resetEntryForm();
  saveEntries();
  render();
}

// ===== 11. EVENT HANDLERS =====
function handleEntrySubmit(event) {
  event.preventDefault();
  const data = {
    date: readDate("entry-date"),
    type: document.querySelector('input[name="type"]:checked').value,
    category: el("entry-category").value,
    amountText: el("entry-amount").value.trim(),
    note: el("entry-note").value.trim()
  };

  const errors = validateEntry(data);
  if (errors.length > 0) {
    showErrors("entry-error", errors);
    return;
  }

  const amount = Math.round(Number(data.amountText) * 100) / 100;
  if (editingId === null) {
    const newEntry = { id: generateId(), date: data.date, type: data.type, category: data.category, amount: amount, note: data.note };
    entries.push(newEntry);
    newestId = newEntry.id;
  } else {
    newestId = editingId;
    const entry = entries.find(function (e) { return e.id === editingId; });
    if (entry) {
      entry.date = data.date;
      entry.type = data.type;
      entry.category = data.category;
      entry.amount = amount;
      entry.note = data.note;
    }
  }
  saveEntries();
  resetEntryForm();
  render();
}

function handleGoalSubmit(event) {
  event.preventDefault();
  const targetText = el("goal-target").value.trim();
  const deadline = readDate("goal-deadline");
  const errors = validateGoal(targetText, deadline);
  if (errors.length > 0) {
    showErrors("goal-error", errors);
    return;
  }
  showErrors("goal-error", []);
  goal = { target: Math.round(Number(targetText) * 100) / 100, deadline: deadline };
  saveGoal();
  render();
}

function handleBudgetSubmit(event) {
  event.preventDefault();
  const text = el("budget-amount").value.trim();
  const errors = validateBudget(text);
  if (errors.length > 0) {
    showErrors("budget-error", errors);
    return;
  }
  showErrors("budget-error", []);
  budget = Math.round(Number(text) * 100) / 100;
  saveBudget();
  render();
}

function handleHistoryClick(event) {
  const button = event.target.closest("button");
  if (!button) return;
  const id = Number(button.dataset.id);
  if (button.dataset.action === "edit") startEdit(id);
  if (button.dataset.action === "delete") deleteEntry(id);
}

function clearFilters() {
  el("filter-category").value = "";
  el("filter-from").value = "";
  el("filter-to").value = "";
  renderHistory();
}

// ===== 12. START-UP =====
function init() {
  entries = loadEntries();
  goal = loadGoal();
  budget = loadBudget();

  setupDateFields();
  if (goal) {
    el("goal-target").value = goal.target;
    writeDate("goal-deadline", goal.deadline);
  }

  if (budget) {
    el("budget-amount").value = budget;
  }

  fillCategoryOptions();
  fillFilterOptions();
  resetEntryForm();

  document.querySelectorAll('input[name="type"]').forEach(function (radio) {
    radio.addEventListener("change", fillCategoryOptions);
  });
  el("entry-form").addEventListener("submit", handleEntrySubmit);
  el("entry-cancel").addEventListener("click", resetEntryForm);
  el("goal-form").addEventListener("submit", handleGoalSubmit);
  el("budget-form").addEventListener("submit", handleBudgetSubmit);
  el("history-list").addEventListener("click", handleHistoryClick);
  el("filter-category").addEventListener("change", renderHistory);
  el("filter-from").addEventListener("change", renderHistory);
  el("filter-to").addEventListener("change", renderHistory);
  el("filter-from").addEventListener("input", filterTyping);
  el("filter-to").addEventListener("input", filterTyping);
  el("filter-clear").addEventListener("click", clearFilters);

  render();
}

init();
