const INITIAL_BALANCE = 545000;
const ACTIONS = {
  balance: { label: "Check account balance", scope: "accounts:read" },
  statement: { label: "View recent transactions", scope: "transactions:read" },
  transfer: { label: "Transfer $2,500 to savings", scope: "transfers:write", amount: 2500 },
  booking: { label: "Book travel to London", scope: "flights:book" },
  bills: { label: "Review upcoming bills", scope: "bills:read" },
  budget: { label: "Review monthly budget", scope: "budget:read" },
  savings: { label: "Review savings goals", scope: "savings:read" },
  investments: { label: "Review investment portfolio", scope: "investments:read" },
  alerts: { label: "Review account alerts", scope: "alerts:read" }
};
const AGENT_CATALOG = [
  { name: "TravelBot", scope: "Flight booking", initial: "T", color: "travel", actions: ["booking"] },
  { name: "FinanceBot", scope: "Balances, statements, transfers", initial: "F", color: "finance", actions: ["balance", "statement", "transfer"] },
  { name: "BillBot", scope: "Upcoming bills", initial: "B", color: "blue-agent", actions: ["bills"] },
  { name: "BudgetBot", scope: "Monthly budgets", initial: "B", color: "purple-agent", actions: ["budget"] },
  { name: "SavingsBot", scope: "Savings goals", initial: "S", color: "finance", actions: ["savings"] },
  { name: "InvestBot", scope: "Investment portfolio", initial: "I", color: "amber-agent", actions: ["investments"] },
  { name: "AlertBot", scope: "Account alerts", initial: "A", color: "rose-agent", actions: ["alerts"] }
];
const savedBalance = localStorage.getItem("bankai_balance");
const state = {
  balance: savedBalance === null ? INITIAL_BALANCE : Number(savedBalance),
  agents: JSON.parse(localStorage.getItem("bankai_agents") || "null") || [
    { name: "TravelBot", revoked: false },
    { name: "FinanceBot", revoked: false }
  ],
  linkedAccounts: JSON.parse(localStorage.getItem("bankai_linked_accounts") || "null") || [],
  activity: JSON.parse(localStorage.getItem("bankai_activity") || "null") || [
    { action: "Statement reviewed", agent: "FinanceBot", status: "Approved", amount: "$0.00", time: "Example activity" },
    { action: "Flight search", agent: "TravelBot", status: "Approved", amount: "$0.00", time: "Example activity" }
  ]
};

let pendingRequest = null;
let toastTimer = null;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const money = (amount) => amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
const getAgent = (name) => AGENT_CATALOG.find((agent) => agent.name === name);
const enrollment = (name) => state.agents.find((agent) => agent.name === name);
const activeAgents = () => AGENT_CATALOG.filter((agent) => enrollment(agent.name) && !enrollment(agent.name).revoked);

function saveState() {
  localStorage.setItem("bankai_balance", String(state.balance));
  localStorage.setItem("bankai_agents", JSON.stringify(state.agents));
  localStorage.setItem("bankai_activity", JSON.stringify(state.activity));
  localStorage.setItem("bankai_linked_accounts", JSON.stringify(state.linkedAccounts));
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function switchView(view) {
  $$(".view").forEach (section => section.classList.remove("active"));
  $(`#${view}-view`).classList.add("active");
  $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  const titles = { overview: "Good morning, Daniel", banks: "Linked banks", agents: "AI agent access", wallet: "Digital wallet", activity: "Account activity" };
  $("#page-title").textContent = titles[view];
  $("#mobile-menu").setAttribute("aria-expanded", "false");
  $(".sidebar").classList.remove("open");
  if (view === "wallet") renderWalletActivity();
}

function renderBalance() {
  const totalCents = Math.round(state.balance * 100) + state.linkedAccounts.reduce((sum, account) => sum + account.balanceCents, 0);
  $("#total-balance").textContent = money(totalCents / 100);
  const accountAmount = $("#primary-amount");
  accountAmount.textContent = accountAmount.classList.contains("revealed") ? money(state.balance) : "••••••";
  renderLinkedAccounts();
}

function renderLinkedAccounts() {
  const overview = $("#overview-linked-accounts");
  const list = $("#linked-account-list");
  overview.replaceChildren();
  list.replaceChildren();
  if (state.linkedAccounts.length === 0) {
    const empty = document.createElement("p");
    empty.className = "section-description";
    empty.textContent = "No demo bank accounts added yet.";
    list.append(empty);
    return;
  }

  const showBalances = $("#primary-amount").classList.contains("revealed");
  state.linkedAccounts.forEach((account, index) => {
    for (const container of [overview, list]) {
      const row = document.createElement("div");
      row.className = "account-row linked-account-row";
      const icon = document.createElement("div");
      icon.className = "account-icon bank-initial";
      icon.textContent = account.bankName.charAt(0).toUpperCase();
      const info = document.createElement("div");
      info.className = "account-info";
      const name = document.createElement("strong");
      name.textContent = account.accountName;
      const bank = document.createElement("span");
      bank.textContent = `${account.bankName} · Demo`;
      info.append(name, bank);
      const balance = document.createElement("strong");
      balance.className = "account-amount";
      balance.textContent = showBalances ? money(account.balanceCents / 100) : "••••••";
      row.append(icon, info, balance);
      if (container === list) {
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "revoke-button";
        remove.textContent = "Remove";
        remove.setAttribute("aria-label", `Remove ${account.accountName} at ${account.bankName}`);
        remove.addEventListener("click", () => {
          state.linkedAccounts.splice(index, 1);
          saveState();
          renderBalance();
          showToast("Demo account removed.");
        });
        row.append(remove);
      }
      container.append(row);
    }
  });
}

function renderActions() {
  const agent = getAgent($("#demo-agent").value);
  const actions = agent && enrollment(agent.name) && !enrollment(agent.name).revoked ? agent.actions : [];
  $("#demo-action").innerHTML = actions.map((key) => `<option value="${key}">${ACTIONS[key].label}</option>`).join("");
  $("#demo-action").disabled = actions.length === 0;
  $("#request-action").disabled = actions.length === 0;
}

function renderAgents() {
  const active = activeAgents();
  $("#agent-count").textContent = active.length;
  $("#overview-agents").innerHTML = active.length ? active.map((agent) => `
    <div class="agent-row">
      <div class="agent-logo ${agent.color}">${agent.initial}</div>
      <div class="agent-info"><strong>${agent.name}</strong><span>${agent.scope}</span></div>
      <span class="status-pill"><i></i> Active</span>
    </div>`).join("") : '<p class="section-description">No active agents. Enroll or restore an agent to get started.</p>';

  $("#agent-list").innerHTML = AGENT_CATALOG.filter((agent) => enrollment(agent.name)).map((agent) => `
    <div class="agent-management-row">
      <div class="agent-logo ${agent.color}">${agent.initial}</div>
      <div class="agent-info"><strong>${agent.name}</strong><span>${enrollment(agent.name).revoked ? "Access revoked" : "Enrolled · demo"}</span></div>
      <span class="agent-scopes">${agent.scope}</span>
      <button class="revoke-button ${enrollment(agent.name).revoked ? "revoked" : ""}" data-revoke="${agent.name}">${enrollment(agent.name).revoked ? "Restore" : "Revoke"}</button>
    </div>`).join("") || '<p class="section-description">No agents enrolled.</p>';

  $("#agent-catalog").innerHTML = AGENT_CATALOG.slice(2).map((agent) => {
    const enrolled = enrollment(agent.name);
    return `<div class="catalog-card">
      <div class="agent-logo ${agent.color}">${agent.initial}</div>
      <div class="agent-info"><strong>${agent.name}</strong><span>${agent.scope}</span></div>
      <button class="catalog-button" data-enroll="${agent.name}" ${enrolled ? "disabled" : ""}>${enrolled ? (enrolled.revoked ? "Revoked" : "Enrolled") : "Enroll"}</button>
    </div>`;
  }).join("");

  const selected = $("#demo-agent").value;
  $("#demo-agent").innerHTML = active.map((agent) => `<option value="${agent.name}">${agent.name}</option>`).join("");
  if (active.some((agent) => agent.name === selected)) $("#demo-agent").value = selected;
  $("#demo-agent").disabled = active.length === 0;
  renderActions();
}

function renderActivity() {
  $("#activity-table").innerHTML = state.activity.map((entry) => `
    <tr>
      <td><strong>${entry.action}</strong></td>
      <td>${entry.agent}</td>
      <td><span class="table-status ${entry.status === "Denied" ? "denied" : ""}">${entry.status}</span></td>
      <td>${entry.amount}</td>
      <td>${entry.time}</td>
    </tr>`).join("");
  renderWalletActivity();
}

function renderWalletActivity() {
  $("#wallet-activity-list").innerHTML = state.activity.slice(0, 3).map((entry) => `
    <div class="wallet-activity-row"><div class="agent-info"><strong>${entry.action}</strong><span>${entry.agent} · ${entry.time}</span></div><span class="table-status ${entry.status === "Denied" ? "denied" : ""}">${entry.status}</span></div>`).join("") || '<p class="section-description">No approval decisions yet.</p>';
}

function openApproval(agentName, actionKey) {
  const agent = getAgent(agentName);
  const action = ACTIONS[actionKey];
  if (!agent || !enrollment(agentName) || enrollment(agentName).revoked) {
    showToast(`${agentName} is not active. Enroll or restore it first.`);
    return;
  }
  if (!action || !agent.actions.includes(actionKey)) {
    showToast("This action is outside the agent's demo permissions.");
    return;
  }
  if (action.amount && state.balance < action.amount) {
    showToast("Insufficient demo balance for this transfer.");
    return;
  }
  pendingRequest = { agentName, actionKey };
  $("#approval-agent-name").textContent = agentName;
  $("#approval-logo").textContent = agent.initial;
  $("#approval-logo").className = `agent-logo ${agent.color}`;
  $("#approval-title").textContent = action.label;
  $("#approval-scope").textContent = action.scope;
  $("#pipeline").innerHTML = "<span><i>1</i> Review agent</span><b>→</b><span><i>2</i> Review scope</span><b>→</b><span><i>3</i> Simulate pass</span>";
  $("#approval-overlay").classList.add("open");
  $("#approval-overlay").setAttribute("aria-hidden", "false");
  $("#approve-request").focus();
}

function closeApproval() {
  $("#approval-overlay").classList.remove("open");
  $("#approval-overlay").setAttribute("aria-hidden", "true");
  pendingRequest = null;
}

function finishRequest(approved) {
  if (!pendingRequest) return;
  const { agentName, actionKey } = pendingRequest;
  const action = ACTIONS[actionKey];
  if (approved && action.amount) state.balance -= action.amount;
  state.activity.unshift({
    action: action.label,
    agent: agentName,
    status: approved ? "Approved" : "Denied",
    amount: approved && action.amount ? `-${money(action.amount)}` : "$0.00",
    time: new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
  });
  state.activity = state.activity.slice(0, 12);
  saveState();
  renderBalance();
  renderActivity();
  closeApproval();
  showToast(approved ? "Demo action approved. No real token was issued." : "Demo request denied.");
}

$$(".nav-item").forEach((item) => item.addEventListener("click", () => switchView(item.dataset.view)));
$$("[data-view-link]").forEach((button) => button.addEventListener("click", () => switchView(button.dataset.viewLink)));
$("#mobile-menu").addEventListener("click", () => {
  const open = $(".sidebar").classList.toggle("open");
  $("#mobile-menu").setAttribute("aria-expanded", String(open));
});

$$("[data-action]").forEach((button) => {
  button.addEventListener("click", () => {
    const quickActions = { transfer: ["FinanceBot", "transfer"], statement: ["FinanceBot", "statement"], book: ["TravelBot", "booking"] };
    openApproval(...quickActions[button.dataset.action]);
  });
});

$("#agent-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-revoke]");
  if (!button) return;
  const agent = enrollment(button.dataset.revoke);
  agent.revoked = !agent.revoked;
  saveState();
  renderAgents();
  showToast(`${agent.name} demo access ${agent.revoked ? "revoked" : "restored"}.`);
});

$("#agent-catalog").addEventListener("click", (event) => {
  const button = event.target.closest("[data-enroll]");
  if (!button || enrollment(button.dataset.enroll)) return;
  const agent = getAgent(button.dataset.enroll);
  if (!agent) return;
  state.agents.push({ name: agent.name, revoked: false });
  saveState();
  renderAgents();
  $("#demo-agent").value = agent.name;
  renderActions();
  showToast(`${agent.name} enrolled in the demo.`);
});

$("#toggle-balance").addEventListener("click", (event) => {
  const revealed = $("#primary-amount").classList.toggle("revealed");
  renderBalance();
  event.target.textContent = revealed ? "Hide balance" : "Show balance";
});
$("#bank-form").addEventListener("input", (event) => {
  event.target.setCustomValidity("");
});
$("#bank-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const bankInput = $("#bank-name");
  const accountInput = $("#bank-account-name");
  const balanceInput = $("#bank-balance");
  for (const input of [bankInput, accountInput]) {
    if (!input.value.trim()) {
      input.setCustomValidity("Please enter a name.");
      input.reportValidity();
      return;
    }
  }
  const amount = balanceInput.value;
  if (!/^\d+(?:\.\d{1,2})?$/.test(amount)) {
    balanceInput.setCustomValidity("Enter a non-negative amount with at most two decimal places.");
    balanceInput.reportValidity();
    return;
  }
  const [dollars, cents = ""] = amount.split(".");
  const balanceCents = Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
  state.linkedAccounts.push({ bankName: bankInput.value.trim(), accountName: accountInput.value.trim(), balanceCents });
  saveState();
  event.currentTarget.reset();
  renderBalance();
  showToast("Demo bank account added to your total.");
});
$("#wallet-button").addEventListener("click", () => switchView("wallet"));
$("#demo-agent").addEventListener("change", renderActions);
$("#request-action").addEventListener("click", () => openApproval($("#demo-agent").value, $("#demo-action").value));
$("#approve-request").addEventListener("click", () => finishRequest(true));
$("#deny-request").addEventListener("click", () => finishRequest(false));
$("#modal-close").addEventListener("click", closeApproval);
$("#approval-overlay").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) closeApproval();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && pendingRequest) closeApproval();
});

renderBalance();
renderAgents();
renderActivity();
