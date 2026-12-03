const USERS_KEY = "clara_users_v1";
const SESSION_KEY = "clara_session_v1";

const DEFAULT_USERS = [];

const DEFAULT_PIGGY = {
    bankSelect: "Mercado Pago",
    customBank: "",
    amount: 0,
    cdiPercent: 120,
    cdiBaseAnnual: 10.65
};

const CATEGORY_COLORS = {
    Moradia: "#266953",
    Alimentação: "#E2B275",
    Compras: "#8E82C6",
    Transporte: "#6CA2B0",
    Lazer: "#DC8B85",
    Saúde: "#9DB88F",
    Receita: "#266953"
};

let currentUser = null;
let periods = [];
let activePeriodId = null;
let piggyData = { ...DEFAULT_PIGGY };
let txType = "expense";
let chartInstance = null;
let feedbackTimer = null;

// Elementos de Auth e Layout
const loginScreen = document.getElementById("login-screen");
const appScreen = document.getElementById("app-screen");
const loginForm = document.getElementById("login-form");
const loginUserInput = document.getElementById("login-user");
const loginPasswordInput = document.getElementById("login-password");
const loginError = document.getElementById("login-error");

const openRegisterBtn = document.getElementById("open-register-btn");
const cancelRegisterBtn = document.getElementById("cancel-register-btn");
const registerForm = document.getElementById("register-form");
const registerMsg = document.getElementById("register-msg");

const userAvatar = document.getElementById("user-avatar");
const userBadge = document.getElementById("user-badge");
const logoutBtn = document.getElementById("logout-btn");

// Navegação lateral
const navItems = document.querySelectorAll(".nav-item");
const viewOverview = document.getElementById("view-overview");
const viewPiggy = document.getElementById("view-piggy");

// Períodos e Visão Geral
const savePeriodBtn = document.getElementById("save-period-btn");
const statusFeedback = document.getElementById("status-feedback");
const periodSelect = document.getElementById("period-select");
const newPeriodBtn = document.getElementById("new-period-btn");
const deletePeriodBtn = document.getElementById("delete-period-btn");
const exportExcelBtn = document.getElementById("export-excel-btn");

const periodModal = document.getElementById("period-modal");
const closePeriodModalBtn = document.getElementById("close-period-modal-btn");
const periodForm = document.getElementById("period-form");
const periodNameInput = document.getElementById("period-name-input");
const periodBudgetInput = document.getElementById("period-budget-input");

const balanceValue = document.getElementById("balance-value");
const incomeValue = document.getElementById("income-value");
const incomeCount = document.getElementById("income-count");
const expenseValue = document.getElementById("expense-value");
const expenseCount = document.getElementById("expense-count");
const remainingValue = document.getElementById("remaining-value");
const budgetCaption = document.getElementById("budget-caption");

const budgetPercent = document.getElementById("budget-percent");
const budgetSpent = document.getElementById("budget-spent");
const budgetTotal = document.getElementById("budget-total");
const progressFill = document.getElementById("progress-fill");
const budgetMessage = document.getElementById("budget-message");
const budgetInput = document.getElementById("budget-input");
const saveBudgetBtn = document.getElementById("save-budget-btn");

const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const transactionsTbody = document.getElementById("transactions-tbody");

// Cofrinho
const piggyBankSelect = document.getElementById("piggy-bank-select");
const piggyCustomBankField = document.getElementById("piggy-custom-bank-field");
const piggyCustomBankInput = document.getElementById("piggy-custom-bank");
const piggyAmountInput = document.getElementById("piggy-amount");
const piggyCdiPctInput = document.getElementById("piggy-cdi-pct");
const piggyCdiBaseInput = document.getElementById("piggy-cdi-base");
const piggyPrincipal = document.getElementById("piggy-principal");
const piggyBankLabel = document.getElementById("piggy-bank-label");
const piggy12mGain = document.getElementById("piggy-12m-gain");
const piggy12mTotal = document.getElementById("piggy-12m-total");
const piggy24mGain = document.getElementById("piggy-24m-gain");
const piggy24mTotal = document.getElementById("piggy-24m-total");
const piggySummary = document.getElementById("piggy-summary");
const resetPiggyBtn = document.getElementById("reset-piggy-btn");

// Modal Transação
const txModal = document.getElementById("tx-modal");
const openTxModalBtn = document.getElementById("open-tx-modal-btn");
const closeTxModalBtn = document.getElementById("close-tx-modal-btn");
const txForm = document.getElementById("tx-form");
const typeExpenseBtn = document.getElementById("type-expense-btn");
const typeIncomeBtn = document.getElementById("type-income-btn");
const txDesc = document.getElementById("tx-desc");
const txAmount = document.getElementById("tx-amount");
const txCategoryField = document.getElementById("tx-category-field");
const txCategory = document.getElementById("tx-category");
const txDate = document.getElementById("tx-date");

function showFeedback(msg) {
    clearTimeout(feedbackTimer);
    statusFeedback.textContent = msg;
    statusFeedback.hidden = false;
    feedbackTimer = setTimeout(() => {
        statusFeedback.hidden = true;
    }, 3500);
}

function formatBRL(val) {
    return val.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function getUsers() {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
}

function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function periodsStorageKey(username) {
    return `clara_${username}_periods_v1`;
}

function piggyStorageKey(username) {
    return `clara_${username}_piggy_v1`;
}

function createEmptyPeriod(name, budget = 0) {
    return {
        id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name,
        budget: Number(budget) || 0,
        transactions: []
    };
}

function getActivePeriod() {
    return periods.find((p) => p.id === activePeriodId) || periods[0];
}

function persistPeriods() {
    if (!currentUser) return;
    localStorage.setItem(periodsStorageKey(currentUser.username), JSON.stringify(periods));
}

function persistPiggy() {
    if (!currentUser) return;
    localStorage.setItem(piggyStorageKey(currentUser.username), JSON.stringify(piggyData));
}

function renderPeriodSelect() {
    periodSelect.innerHTML = periods
        .map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`)
        .join("");
    periodSelect.value = activePeriodId;
}

function loadUserData(username) {
    const key = periodsStorageKey(username);
    const raw = localStorage.getItem(key);

    if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
            periods = parsed;
            activePeriodId = periods[periods.length - 1].id;
        } else {
            const initialPeriod = createEmptyPeriod("Dezembro 2026", 0);
            periods = [initialPeriod];
            activePeriodId = initialPeriod.id;
            persistPeriods();
        }
    } else {
        const initialPeriod = createEmptyPeriod("Dezembro 2026", 0);
        periods = [initialPeriod];
        activePeriodId = initialPeriod.id;
        persistPeriods();
    }

    const savedPiggy = localStorage.getItem(piggyStorageKey(username));
    piggyData = savedPiggy ? { ...DEFAULT_PIGGY, ...JSON.parse(savedPiggy) } : { ...DEFAULT_PIGGY };

    renderPeriodSelect();
    syncBudgetInput();
    syncPiggyInputs();
}

function syncBudgetInput() {
    const current = getActivePeriod();
    budgetInput.value = current ? current.budget : 0;
}

function syncPiggyInputs() {
    piggyBankSelect.value = piggyData.bankSelect || "Mercado Pago";
    piggyCustomBankField.hidden = piggyBankSelect.value !== "Outro";
    piggyCustomBankInput.value = piggyData.customBank || "";
    piggyAmountInput.value = piggyData.amount > 0 ? piggyData.amount : "";
    piggyCdiPctInput.value = piggyData.cdiPercent;
    piggyCdiBaseInput.value = piggyData.cdiBaseAnnual;
    renderPiggySimulation();
}

function renderPiggySimulation() {
    const amount = Math.max(0, Number(piggyData.amount) || 0);
    const cdiPct = Math.max(0, Number(piggyData.cdiPercent) || 0);
    const cdiBase = Math.max(0, Number(piggyData.cdiBaseAnnual) || 0);

    const bankName =
        piggyData.bankSelect === "Outro"
            ? (piggyData.customBank || "Banco personalizado").trim()
            : piggyData.bankSelect;

    const annualRate = (cdiBase / 100) * (cdiPct / 100);
    const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;

    const total12 = amount * Math.pow(1 + monthlyRate, 12);
    const gain12 = total12 - amount;

    const total24 = amount * Math.pow(1 + monthlyRate, 24);
    const gain24 = total24 - amount;

    piggyPrincipal.textContent = formatBRL(amount);
    piggyBankLabel.textContent = `${bankName} · ${cdiPct}% do CDI`;

    piggy12mGain.textContent = `+ ${formatBRL(gain12)}`;
    piggy12mTotal.textContent = `Total acumulado: ${formatBRL(total12)}`;

    piggy24mGain.textContent = `+ ${formatBRL(gain24)}`;
    piggy24mTotal.textContent = `Total acumulado: ${formatBRL(total24)}`;

    const effectiveAnnualPct = (annualRate * 100).toFixed(2).replace(".", ",");
    piggySummary.textContent = `Taxa efetiva estimada de ${effectiveAnnualPct}% ao ano (CDI base de ${cdiBase}% a.a.). Simulação bruta com juros compostos, sujeita à variação do CDI e impostos.`;
}

// Alternar abas da Sidebar
function switchView(viewName) {
    navItems.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.view === viewName);
    });
    viewOverview.hidden = viewName !== "overview";
    viewPiggy.hidden = viewName !== "piggy";
}

navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
        switchView(btn.dataset.view);
    });
});

// Eventos do Cofrinho
piggyBankSelect.addEventListener("change", () => {
    const selectedOption = piggyBankSelect.options[piggyBankSelect.selectedIndex];
    const suggestedCdi = selectedOption.dataset.cdi;
    piggyData.bankSelect = piggyBankSelect.value;

    if (piggyData.bankSelect === "Outro") {
        piggyCustomBankField.hidden = false;
    } else {
        piggyCustomBankField.hidden = true;
        if (suggestedCdi) {
            piggyData.cdiPercent = Number(suggestedCdi);
            piggyCdiPctInput.value = piggyData.cdiPercent;
        }
    }

    persistPiggy();
    renderPiggySimulation();
});

[piggyCustomBankInput, piggyAmountInput, piggyCdiPctInput, piggyCdiBaseInput].forEach((input) => {
    input.addEventListener("input", () => {
        piggyData.customBank = piggyCustomBankInput.value;
        piggyData.amount = Math.max(0, Number(piggyAmountInput.value) || 0);
        piggyData.cdiPercent = Math.max(0, Number(piggyCdiPctInput.value) || 0);
        piggyData.cdiBaseAnnual = Math.max(0, Number(piggyCdiBaseInput.value) || 0);
        persistPiggy();
        renderPiggySimulation();
    });
});

resetPiggyBtn.addEventListener("click", () => {
    piggyData.amount = 0;
    piggyAmountInput.value = "";
    persistPiggy();
    renderPiggySimulation();
});

// Sessão & Login
function showApp(user) {
    currentUser = user;
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    loginScreen.hidden = true;
    appScreen.hidden = false;
    userBadge.textContent = user.name;
    userAvatar.textContent = (user.name || "U").charAt(0).toUpperCase();
    loadUserData(user.username);
    switchView("overview");
    renderDashboard();
}

function showLogin() {
    currentUser = null;
    localStorage.removeItem(SESSION_KEY);
    appScreen.hidden = true;
    loginScreen.hidden = false;
    loginForm.reset();
    loginError.hidden = true;
}

loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const username = loginUserInput.value.trim().toLowerCase();
    const password = loginPasswordInput.value;

    const users = getUsers();
    const found = users.find(
        (u) => u.username.toLowerCase() === username && u.password === password
    );

    if (!found) {
        loginError.textContent = "Usuário ou senha inválidos.";
        loginError.hidden = false;
        return;
    }

    loginError.hidden = true;
    showApp(found);
});

openRegisterBtn.addEventListener("click", () => {
    registerForm.hidden = !registerForm.hidden;
    registerMsg.hidden = true;
});

cancelRegisterBtn.addEventListener("click", () => {
    registerForm.hidden = true;
    registerForm.reset();
});

registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("reg-name").value.trim();
    const username = document.getElementById("reg-user").value.trim().toLowerCase();
    const password = document.getElementById("reg-password").value;

    if (!name || !username || !password) return;

    const users = getUsers();
    if (users.some((u) => u.username.toLowerCase() === username)) {
        registerMsg.textContent = "Esse nome de usuário já existe.";
        registerMsg.className = "error-msg";
        registerMsg.hidden = false;
        return;
    }

    users.push({ name, username, password });
    saveUsers(users);
    registerMsg.textContent = `Usuário "${username}" criado! Agora faça login acima.`;
    registerMsg.className = "info-msg";
    registerMsg.hidden = false;
    registerForm.reset();
    loginUserInput.value = username;
});

logoutBtn.addEventListener("click", showLogin);

// Períodos
savePeriodBtn.addEventListener("click", () => {
    persistPeriods();
    const current = getActivePeriod();
    showFeedback(`Período "${current.name}" salvo com sucesso.`);
});

periodSelect.addEventListener("change", () => {
    activePeriodId = periodSelect.value;
    searchInput.value = "";
    categoryFilter.value = "Todas";
    syncBudgetInput();
    renderDashboard();
    const current = getActivePeriod();
    showFeedback(`Consultando "${current.name}".`);
});

newPeriodBtn.addEventListener("click", () => {
    periodForm.reset();
    periodBudgetInput.value = "0";
    periodModal.hidden = false;
    periodNameInput.focus();
});

closePeriodModalBtn.addEventListener("click", () => {
    periodModal.hidden = true;
});

periodModal.addEventListener("click", (e) => {
    if (e.target === periodModal) periodModal.hidden = true;
});

periodForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = periodNameInput.value.trim();
    const budget = Number(periodBudgetInput.value);
    if (!name) return;

    const freshPeriod = createEmptyPeriod(name, Number.isNaN(budget) || budget < 0 ? 0 : budget);
    periods.push(freshPeriod);
    activePeriodId = freshPeriod.id;
    persistPeriods();
    renderPeriodSelect();
    syncBudgetInput();
    periodModal.hidden = true;
    renderDashboard();
    showFeedback(`Novo período "${freshPeriod.name}" criado e zerado.`);
});

deletePeriodBtn.addEventListener("click", () => {
    const current = getActivePeriod();
    if (!current) return;

    const confirmed = window.confirm(
        `Tem certeza de que deseja excluir o período "${current.name}" e todas as transações dele? Essa ação não pode ser desfeita.`
    );
    if (!confirmed) return;

    const deletedName = current.name;
    periods = periods.filter((p) => p.id !== current.id);

    if (periods.length === 0) {
        const fresh = createEmptyPeriod("Dezembro 2026", 0);
        periods = [fresh];
    }

    activePeriodId = periods[periods.length - 1].id;
    searchInput.value = "";
    categoryFilter.value = "Todas";
    persistPeriods();
    renderPeriodSelect();
    syncBudgetInput();
    renderDashboard();
    showFeedback(`Período "${deletedName}" excluído.`);
});

// Exportar Excel
exportExcelBtn.addEventListener("click", () => {
    const current = getActivePeriod();
    if (!current || !current.transactions.length) {
        showFeedback("Não há transações neste período para exportar.");
        return;
    }

    const headers = ["Período", "Data", "Tipo", "Categoria", "Descrição", "Valor (R$)"];
    const rows = current.transactions.map((t) => {
        const tipoLabel = t.type === "income" ? "Receita" : "Despesa";
        const signedAmount = t.type === "income" ? t.amount : -t.amount;
        const formattedNum = signedAmount.toFixed(2).replace(".", ",");
        return [
            current.name,
            t.date,
            tipoLabel,
            t.category,
            t.description,
            formattedNum
        ];
    });

    const csvLines = [headers, ...rows]
        .map((row) =>
            row
                .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
                .join(";")
        )
        .join("\r\n");

    const blob = new Blob(["\uFEFF" + csvLines], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeFileName = current.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, "_")
        .replace(/^_|_$/g, "");

    link.href = url;
    link.download = `clara_${safeFileName || "periodo"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showFeedback(`Planilha de "${current.name}" exportada para Excel.`);
});

// Orçamento
saveBudgetBtn.addEventListener("click", () => {
    const val = Number(budgetInput.value);
    if (Number.isNaN(val) || val < 0) return;
    const current = getActivePeriod();
    current.budget = val;
    persistPeriods();
    renderDashboard();
    showFeedback("Limite do período atualizado.");
});

// Modal Nova Transação
function setTxType(type) {
    txType = type;
    if (type === "expense") {
        typeExpenseBtn.className = "type-option active-expense";
        typeIncomeBtn.className = "type-option";
        txCategoryField.hidden = false;
    } else {
        typeIncomeBtn.className = "type-option active-income";
        typeExpenseBtn.className = "type-option";
        txCategoryField.hidden = true;
    }
}

typeExpenseBtn.addEventListener("click", () => setTxType("expense"));
typeIncomeBtn.addEventListener("click", () => setTxType("income"));

openTxModalBtn.addEventListener("click", () => {
    txForm.reset();
    txDate.value = "Hoje";
    setTxType("expense");
    txModal.hidden = false;
});

closeTxModalBtn.addEventListener("click", () => {
    txModal.hidden = true;
});

txModal.addEventListener("click", (e) => {
    if (e.target === txModal) txModal.hidden = true;
});

txForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const description = txDesc.value.trim();
    const amount = Number(txAmount.value);
    const date = txDate.value.trim() || "Hoje";
    const category = txType === "income" ? "Receita" : txCategory.value;

    if (!description || !amount || amount <= 0) return;

    const current = getActivePeriod();
    current.transactions.unshift({
        id: String(Date.now()),
        description,
        category,
        amount,
        type: txType,
        date
    });

    persistPeriods();
    txModal.hidden = true;
    renderDashboard();
});

function deleteTransaction(id) {
    const current = getActivePeriod();
    current.transactions = current.transactions.filter((t) => t.id !== id);
    persistPeriods();
    renderDashboard();
}

function renderChart(expenseItems) {
    const ctx = document.getElementById("category-chart");
    const totalsByCategory = {};

    expenseItems.forEach((item) => {
        totalsByCategory[item.category] = (totalsByCategory[item.category] || 0) + item.amount;
    });

    const labels = Object.keys(totalsByCategory);
    const data = Object.values(totalsByCategory);
    const bgColors = labels.map((label) => CATEGORY_COLORS[label] || "#687570");

    if (chartInstance) {
        chartInstance.destroy();
    }

    chartInstance = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: labels.length ? labels : ["Sem despesas"],
            datasets: [
                {
                    data: data.length ? data : [1],
                    backgroundColor: labels.length ? bgColors : ["#E6ECE9"],
                    borderWidth: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "66%",
            plugins: {
                legend: {
                    position: "right"
                }
            }
        }
    });
}

function renderTransactionsTable() {
    const current = getActivePeriod();
    const list = current ? current.transactions : [];
    const term = searchInput.value.trim().toLowerCase();
    const selectedCat = categoryFilter.value;

    const filtered = list.filter((t) => {
        const matchesSearch = t.description.toLowerCase().includes(term);
        const matchesCat = selectedCat === "Todas" || t.category === selectedCat;
        return matchesSearch && matchesCat;
    });

    if (!filtered.length) {
        transactionsTbody.innerHTML = `
      <tr>
        <td colspan="5" class="muted" style="text-align:center; padding: 24px;">
          Nenhuma transação registrada neste período.
        </td>
      </tr>
    `;
        return;
    }

    transactionsTbody.innerHTML = filtered
        .map((t) => {
            const sign = t.type === "income" ? "+" : "-";
            const cls = t.type === "income" ? "amount-income" : "amount-expense";
            return `
        <tr>
          <td><strong>${escapeHtml(t.description)}</strong></td>
          <td>${escapeHtml(t.category)}</td>
          <td class="muted">${escapeHtml(t.date)}</td>
          <td class="right ${cls}">${sign} ${formatBRL(t.amount)}</td>
          <td class="right">
            <button type="button" class="del-btn" onclick="deleteTransaction('${t.id}')" title="Excluir">🗑</button>
          </td>
        </tr>
      `;
        })
        .join("");
}

function escapeHtml(str) {
    return str
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

function renderDashboard() {
    const current = getActivePeriod();
    const list = current ? current.transactions : [];
    const budget = current ? current.budget : 0;

    const incomes = list.filter((t) => t.type === "income");
    const expenses = list.filter((t) => t.type === "expense");

    const totalIncome = incomes.reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0);
    const balance = totalIncome - totalExpense;
    const remaining = Math.max(budget - totalExpense, 0);

    const pct =
        budget > 0
            ? Math.min(Math.round((totalExpense / budget) * 100), 100)
            : 0;

    balanceValue.textContent = formatBRL(balance);
    incomeValue.textContent = formatBRL(totalIncome);
    incomeCount.textContent = `${incomes.length} ${incomes.length === 1 ? "entrada" : "entradas"} neste período`;
    expenseValue.textContent = formatBRL(totalExpense);
    expenseCount.textContent = `${expenses.length} ${expenses.length === 1 ? "despesa" : "despesas"} neste período`;
    remainingValue.textContent = formatBRL(remaining);
    budgetCaption.textContent = `de ${formatBRL(budget)} planejados`;

    budgetPercent.textContent = `${pct}%`;
    budgetSpent.textContent = formatBRL(totalExpense);
    budgetTotal.textContent = `/ ${formatBRL(budget)}`;
    progressFill.style.width = `${pct}%`;
    progressFill.style.background = pct > 90 ? "#c64545" : "#266953";

    if (budget <= 0) {
        budgetMessage.textContent = "Defina um limite para este período para acompanhar seu orçamento.";
    } else if (totalExpense > budget) {
        budgetMessage.textContent = `Atenção: você ultrapassou o orçamento em ${formatBRL(totalExpense - budget)}.`;
    } else {
        budgetMessage.textContent = `Você ainda tem ${formatBRL(remaining)} para usar neste período.`;
    }

    renderChart(expenses);
    renderTransactionsTable();
}

searchInput.addEventListener("input", renderTransactionsTable);
categoryFilter.addEventListener("change", renderTransactionsTable);

// Inicialização
const savedSession = localStorage.getItem(SESSION_KEY);
if (savedSession) {
    showApp(JSON.parse(savedSession));
} else {
    showLogin();
}