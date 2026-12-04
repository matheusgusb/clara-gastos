import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

// CONFIGURAÇÃO DO SEU PROJETO FIREBASE
const firebaseConfig = {
  apiKey: "AIzaSyALLBG2BIj8MJWHfRw_UJmkwnNaKG4ldzo",
  authDomain: "clara-app-47b83.firebaseapp.com",
  projectId: "clara-app-47b83",
  storageBucket: "clara-app-47b83.firebasestorage.app",
  messagingSenderId: "274046477669",
  appId: "1:274046477669:web:559bf2fe77e02b1f09ed8c"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

function createPiggyItem(name, overrides = {}) {
  return {
    id: `piggy_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    bankSelect: "Mercado Pago",
    customBank: "",
    amount: 0,
    cdiPercent: 0,
    cdiBaseAnnual: 10.65,
    ...overrides
  };
}

function getDefaultPiggies() {
  return [
    createPiggyItem("Emergencial"),
    createPiggyItem("Artreco")
  ];
}

const DEFAULT_SPLIT = {
  sourceMode: "balance", // "balance", "remaining" ou "custom"
  customAmount: 0,
  matheusPct: 50
};

const CATEGORY_COLORS = {
  Moradia: "#266953",
  Alimentação: "#E2B275",
  Cartões: "#8E82C6",
  Celulares: "#6CA2B0",
  Imprevisto: "#DC8B85",
  Emergências: "#9DB88F",
  Artreco: "#FF7F50",
  Receita: "#266953"
};

let currentUser = null;
let periods = [];
let activePeriodId = null;
let piggies = [];
let activePiggyId = null;
let splitData = { ...DEFAULT_SPLIT };
let txType = "expense";
let chartInstance = null;
let feedbackTimer = null;
let cloudSaveTimer = null;

// Elementos de Auth e Layout
const loginScreen = document.getElementById("login-screen");
const appScreen = document.getElementById("app-screen");
const loginForm = document.getElementById("login-form");
const loginEmailInput = document.getElementById("login-email");
const loginPasswordInput = document.getElementById("login-password");
const loginError = document.getElementById("login-error");
const loginInfo = document.getElementById("login-info");
const loginSubmitBtn = document.getElementById("login-submit-btn");
const forgotPasswordBtn = document.getElementById("forgot-password-btn");

const openRegisterBtn = document.getElementById("open-register-btn");
const cancelRegisterBtn = document.getElementById("cancel-register-btn");
const registerForm = document.getElementById("register-form");
const registerMsg = document.getElementById("register-msg");
const registerSubmitBtn = document.getElementById("register-submit-btn");

const userAvatar = document.getElementById("user-avatar");
const userBadge = document.getElementById("user-badge");
const userEmailSub = document.getElementById("user-email-sub");
const logoutBtn = document.getElementById("logout-btn");
const syncBadge = document.getElementById("sync-badge");

// Navegação lateral
const navItems = document.querySelectorAll(".nav-item");
const viewOverview = document.getElementById("view-overview");
const viewPiggy = document.getElementById("view-piggy");
const viewSplit = document.getElementById("view-split");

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

// Cofrinhos múltiplos
const addPiggyBtn = document.getElementById("add-piggy-btn");
const piggyListEl = document.getElementById("piggy-list");
const piggyEditorTitle = document.getElementById("piggy-editor-title");
const piggyNameInput = document.getElementById("piggy-name-input");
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
const deletePiggyBtn = document.getElementById("delete-piggy-btn");
const savePiggyBtn = document.getElementById("save-piggy-btn");

// Modal Novo Cofrinho
const piggyModal = document.getElementById("piggy-modal");
const closePiggyModalBtn = document.getElementById("close-piggy-modal-btn");
const piggyForm = document.getElementById("piggy-form");
const newPiggyNameInput = document.getElementById("new-piggy-name");
const newPiggyBankSelect = document.getElementById("new-piggy-bank");
const newPiggyCustomBankField = document.getElementById("new-piggy-custom-bank-field");
const newPiggyCustomBankInput = document.getElementById("new-piggy-custom-bank");
const newPiggyAmountInput = document.getElementById("new-piggy-amount");
const newPiggyCdiPctInput = document.getElementById("new-piggy-cdi-pct");
const newPiggyCdiBaseInput = document.getElementById("new-piggy-cdi-base");

// Divisão Matheus e Larissa
const splitSyncBalanceBtn = document.getElementById("split-sync-balance-btn");
const splitSyncRemainingBtn = document.getElementById("split-sync-remaining-btn");
const splitEqualBtn = document.getElementById("split-equal-btn");
const splitPeriodRef = document.getElementById("split-period-ref");
const splitTotalAmountInput = document.getElementById("split-total-amount");
const splitMatheusPctInput = document.getElementById("split-matheus-pct");
const splitLarissaPctInput = document.getElementById("split-larissa-pct");
const splitRangeInput = document.getElementById("split-range");
const splitBaseDisplay = document.getElementById("split-base-display");
const splitSourceLabel = document.getElementById("split-source-label");
const splitMatheusLabel = document.getElementById("split-matheus-label");
const splitMatheusValue = document.getElementById("split-matheus-value");
const splitLarissaLabel = document.getElementById("split-larissa-label");
const splitLarissaValue = document.getElementById("split-larissa-value");
const splitSummary = document.getElementById("split-summary");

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

function setSyncStatus(state) {
  if (!syncBadge) return;
  if (state === "saving") {
    syncBadge.textContent = "⏳ Salvando...";
  } else if (state === "error") {
    syncBadge.textContent = "⚠️ Erro ao salvar";
  } else {
    syncBadge.textContent = "☁️ Sincronizado";
  }
}

function formatBRL(val) {
  return val.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function translateFirebaseError(code) {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "E-mail ou senha incorretos.";
    case "auth/invalid-email":
      return "Digite um e-mail válido.";
    case "auth/email-already-in-use":
      return "Este e-mail já está cadastrado.";
    case "auth/weak-password":
      return "A senha precisa ter pelo menos 6 caracteres.";
    case "auth/too-many-requests":
      return "Muitas tentativas. Aguarde alguns instantes e tente novamente.";
    default:
      return "Não foi possível concluir a operação. Verifique os dados e tente novamente.";
  }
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

function getActivePiggy() {
  return piggies.find((p) => p.id === activePiggyId) || piggies[0];
}

function calculatePiggyProjection(item) {
  const amount = Math.max(0, Number(item.amount) || 0);
  const cdiPct = Math.max(0, Number(item.cdiPercent) || 0);
  const cdiBase = Math.max(0, Number(item.cdiBaseAnnual) || 0);

  const bankName =
    item.bankSelect === "Outro"
      ? (item.customBank || "Banco personalizado").trim()
      : (item.bankSelect || "Mercado Pago");

  const annualRate = (cdiBase / 100) * (cdiPct / 100);
  const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;

  const total12 = amount * Math.pow(1 + monthlyRate, 12);
  const gain12 = total12 - amount;

  const total24 = amount * Math.pow(1 + monthlyRate, 24);
  const gain24 = total24 - amount;

  return { amount, cdiPct, cdiBase, bankName, annualRate, total12, gain12, total24, gain24 };
}

async function persistUserCloudData() {
  if (!currentUser) return;
  setSyncStatus("saving");
  try {
    const userRef = doc(db, "users", currentUser.uid);
    await setDoc(
      userRef,
      {
        displayName: currentUser.displayName || "",
        email: currentUser.email || "",
        periods,
        activePeriodId,
        piggies,
        activePiggyId,
        splitData,
        updatedAt: new Date().toISOString()
      },
      { merge: true }
    );
    setSyncStatus("saved");
  } catch (err) {
    console.error("Erro ao salvar no Firestore:", err);
    setSyncStatus("error");
    showFeedback("Erro ao sincronizar com a nuvem. Verifique as regras do Firestore.");
  }
}

function scheduleCloudSave() {
  clearTimeout(cloudSaveTimer);
  setSyncStatus("saving");
  cloudSaveTimer = setTimeout(() => {
    persistUserCloudData();
  }, 700);
}

function renderPeriodSelect() {
  periodSelect.innerHTML = periods
    .map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`)
    .join("");
  periodSelect.value = activePeriodId;
}

function hydratePiggiesFromCloud(data) {
  if (Array.isArray(data.piggies) && data.piggies.length > 0) {
    piggies = data.piggies.map((item, idx) =>
      createPiggyItem(item.name || `Cofrinho ${idx + 1}`, item)
    );
  } else if (data.piggyData && typeof data.piggyData === "object") {
    piggies = [
      createPiggyItem("Principal", data.piggyData),
      createPiggyItem("Artreco")
    ];
  } else {
    piggies = getDefaultPiggies();
  }

  activePiggyId =
    data.activePiggyId && piggies.some((p) => p.id === data.activePiggyId)
      ? data.activePiggyId
      : piggies[0].id;
}

async function loadUserCloudData(user) {
  setSyncStatus("saving");
  try {
    const userRef = doc(db, "users", user.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      const data = snap.data();
      if (Array.isArray(data.periods) && data.periods.length > 0) {
        periods = data.periods;
        activePeriodId =
          data.activePeriodId && periods.some((p) => p.id === data.activePeriodId)
            ? data.activePeriodId
            : periods[periods.length - 1].id;
      } else {
        const initialPeriod = createEmptyPeriod("Dezembro 2026", 0);
        periods = [initialPeriod];
        activePeriodId = initialPeriod.id;
      }

      hydratePiggiesFromCloud(data);
      splitData = data.splitData ? { ...DEFAULT_SPLIT, ...data.splitData } : { ...DEFAULT_SPLIT };
    } else {
      const initialPeriod = createEmptyPeriod("Dezembro 2026", 0);
      periods = [initialPeriod];
      activePeriodId = initialPeriod.id;
      piggies = getDefaultPiggies();
      activePiggyId = piggies[0].id;
      splitData = { ...DEFAULT_SPLIT };
      await persistUserCloudData();
    }

    setSyncStatus("saved");
  } catch (err) {
    console.error("Erro ao carregar do Firestore:", err);
    if (!periods.length) {
      const initialPeriod = createEmptyPeriod("Dezembro 2026", 0);
      periods = [initialPeriod];
      activePeriodId = initialPeriod.id;
    }
    if (!piggies.length) {
      piggies = getDefaultPiggies();
      activePiggyId = piggies[0].id;
    }
    splitData = { ...DEFAULT_SPLIT };
    setSyncStatus("error");
  }

  renderPeriodSelect();
  syncBudgetInput();
  syncPiggyInputs();
  syncSplitInputs();
}

function syncBudgetInput() {
  const current = getActivePeriod();
  budgetInput.value = current ? current.budget : 0;
}

function renderPiggyCards() {
  if (!piggyListEl) return;

  piggyListEl.innerHTML = piggies
    .map((item) => {
      const proj = calculatePiggyProjection(item);
      const isSelected = item.id === activePiggyId;
      return `
        <article
          class="card ${isSelected ? "card-balance" : ""}"
          style="cursor: pointer;"
          onclick="selectPiggy('${item.id}')"
        >
          <div class="card-top">
            <strong>${escapeHtml(item.name)}</strong>
            <span class="${isSelected ? "pill-dark" : "pill-green"}">${proj.cdiPct > 0 ? `${proj.cdiPct}% CDI` : "Cofrinho"}</span>
          </div>
          <strong class="${isSelected ? "balance-amount" : "stat-amount"}">${formatBRL(proj.amount)}</strong>
          <small style="${isSelected ? "" : "color: var(--muted);"}">
            ${escapeHtml(proj.bankName)} · 12m: +${formatBRL(proj.gain12)}
          </small>
        </article>
      `;
    })
    .join("");
}

window.selectPiggy = function (piggyId) {
  if (!piggies.some((p) => p.id === piggyId)) return;
  activePiggyId = piggyId;
  syncPiggyInputs();
  scheduleCloudSave();
};

function syncPiggyInputs() {
  const current = getActivePiggy();
  if (!current) return;

  activePiggyId = current.id;
  piggyEditorTitle.textContent = `Cofrinho: ${current.name}`;
  piggyNameInput.value = current.name || "";
  piggyBankSelect.value = current.bankSelect || "Mercado Pago";
  piggyCustomBankField.hidden = piggyBankSelect.value !== "Outro";
  piggyCustomBankInput.value = current.customBank || "";
  piggyAmountInput.value = current.amount > 0 ? current.amount : "";
  piggyCdiPctInput.value = current.cdiPercent > 0 ? current.cdiPercent : "";
  piggyCdiBaseInput.value = current.cdiBaseAnnual;

  renderPiggyCards();
  renderPiggySimulation();
}

function renderPiggySimulation() {
  const current = getActivePiggy();
  if (!current) return;

  const { amount, cdiPct, cdiBase, bankName, annualRate, total12, gain12, total24, gain24 } =
    calculatePiggyProjection(current);

  piggyPrincipal.textContent = formatBRL(amount);
  piggyBankLabel.textContent =
    cdiPct > 0 ? `${bankName} · ${cdiPct}% do CDI` : `${bankName} · Informe o % do CDI`;

  piggy12mGain.textContent = `+ ${formatBRL(gain12)}`;
  piggy12mTotal.textContent = `Total acumulado: ${formatBRL(total12)}`;

  piggy24mGain.textContent = `+ ${formatBRL(gain24)}`;
  piggy24mTotal.textContent = `Total acumulado: ${formatBRL(total24)}`;

  if (amount <= 0 || cdiPct <= 0) {
    piggySummary.textContent =
      "Preencha o valor guardado e o percentual do CDI oferecido pelo banco para visualizar a estimativa.";
  } else {
    const effectiveAnnualPct = (annualRate * 100).toFixed(2).replace(".", ",");
    piggySummary.textContent = `Taxa efetiva estimada de ${effectiveAnnualPct}% ao ano (CDI base de ${cdiBase}% a.a.). Simulação bruta com juros compostos, sujeita à variação do CDI e impostos.`;
  }
}

// Divisão Matheus e Larissa
function getCurrentPeriodBalances() {
  const current = getActivePeriod();
  const list = current ? current.transactions : [];
  const budget = current ? current.budget : 0;

  const totalIncome = list
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = list
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + t.amount, 0);

  return {
    periodName: current ? current.name : "Período atual",
    balance: totalIncome - totalExpense,
    remaining: Math.max(budget - totalExpense, 0)
  };
}

function syncSplitInputs() {
  const { periodName, balance, remaining } = getCurrentPeriodBalances();
  splitPeriodRef.textContent = `Referência: ${periodName}`;

  let baseAmount = 0;
  if (splitData.sourceMode === "balance") {
    baseAmount = balance;
    splitSourceLabel.textContent = `Saldo disponível (${periodName})`;
  } else if (splitData.sourceMode === "remaining") {
    baseAmount = remaining;
    splitSourceLabel.textContent = `Orçamento restante (${periodName})`;
  } else {
    baseAmount = Number(splitData.customAmount) || 0;
    splitSourceLabel.textContent = "Valor personalizado";
  }

  splitTotalAmountInput.value = baseAmount.toFixed(2);
  const mPct = Math.min(100, Math.max(0, Number(splitData.matheusPct) ?? 50));
  const lPct = 100 - mPct;

  splitMatheusPctInput.value = mPct;
  splitLarissaPctInput.value = lPct;
  splitRangeInput.value = mPct;

  renderSplitCalculation(baseAmount, mPct);
}

function renderSplitCalculation(baseAmount, matheusPct) {
  const mPct = Math.min(100, Math.max(0, Number(matheusPct) || 0));
  const lPct = 100 - mPct;

  const matheusShare = baseAmount * (mPct / 100);
  const larissaShare = baseAmount * (lPct / 100);

  splitBaseDisplay.textContent = formatBRL(baseAmount);
  splitMatheusLabel.textContent = `${mPct}%`;
  splitLarissaLabel.textContent = `${lPct}%`;

  splitMatheusValue.textContent = formatBRL(matheusShare);
  splitLarissaValue.textContent = formatBRL(larissaShare);

  if (baseAmount < 0) {
    splitSummary.textContent = `O saldo está negativo em ${formatBRL(Math.abs(baseAmount))}. Cada um cobriria ${formatBRL(Math.abs(matheusShare))} (Matheus) e ${formatBRL(Math.abs(larissaShare))} (Larissa).`;
  } else if (baseAmount === 0) {
    splitSummary.textContent = "Não há saldo positivo disponível para dividir neste momento.";
  } else {
    splitSummary.textContent = `Do total de ${formatBRL(baseAmount)}, ficam ${formatBRL(matheusShare)} para o Matheus e ${formatBRL(larissaShare)} para a Larissa.`;
  }
}

splitSyncBalanceBtn.addEventListener("click", () => {
  splitData.sourceMode = "balance";
  syncSplitInputs();
  scheduleCloudSave();
});

splitSyncRemainingBtn.addEventListener("click", () => {
  splitData.sourceMode = "remaining";
  syncSplitInputs();
  scheduleCloudSave();
});

splitEqualBtn.addEventListener("click", () => {
  splitData.matheusPct = 50;
  syncSplitInputs();
  scheduleCloudSave();
});

splitTotalAmountInput.addEventListener("input", () => {
  splitData.sourceMode = "custom";
  splitData.customAmount = Number(splitTotalAmountInput.value) || 0;
  splitSourceLabel.textContent = "Valor personalizado";
  renderSplitCalculation(splitData.customAmount, splitData.matheusPct);
  scheduleCloudSave();
});

splitRangeInput.addEventListener("input", () => {
  splitData.matheusPct = Number(splitRangeInput.value) || 0;
  syncSplitInputs();
  scheduleCloudSave();
});

splitMatheusPctInput.addEventListener("input", () => {
  const val = Math.min(100, Math.max(0, Number(splitMatheusPctInput.value) || 0));
  splitData.matheusPct = val;
  syncSplitInputs();
  scheduleCloudSave();
});

splitLarissaPctInput.addEventListener("input", () => {
  const val = Math.min(100, Math.max(0, Number(splitLarissaPctInput.value) || 0));
  splitData.matheusPct = 100 - val;
  syncSplitInputs();
  scheduleCloudSave();
});

// Alternar abas da Sidebar
function switchView(viewName) {
  navItems.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
  viewOverview.hidden = viewName !== "overview";
  viewPiggy.hidden = viewName !== "piggy";
  viewSplit.hidden = viewName !== "split";
  if (viewName === "piggy") {
    syncPiggyInputs();
  } else if (viewName === "split") {
    syncSplitInputs();
  }
}

navItems.forEach((btn) => {
  btn.addEventListener("click", () => {
    switchView(btn.dataset.view);
  });
});

// Eventos dos Cofrinhos múltiplos
addPiggyBtn.addEventListener("click", () => {
  piggyForm.reset();
  newPiggyCustomBankField.hidden = true;
  newPiggyCdiBaseInput.value = "10.65";
  piggyModal.hidden = false;
  newPiggyNameInput.focus();
});

closePiggyModalBtn.addEventListener("click", () => {
  piggyModal.hidden = true;
});

piggyModal.addEventListener("click", (e) => {
  if (e.target === piggyModal) piggyModal.hidden = true;
});

newPiggyBankSelect.addEventListener("change", () => {
  newPiggyCustomBankField.hidden = newPiggyBankSelect.value !== "Outro";
});

piggyForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = newPiggyNameInput.value.trim();
  if (!name) return;

  const created = createPiggyItem(name, {
    bankSelect: newPiggyBankSelect.value,
    customBank: newPiggyCustomBankInput.value.trim(),
    amount: Math.max(0, Number(newPiggyAmountInput.value) || 0),
    cdiPercent: Math.max(0, Number(newPiggyCdiPctInput.value) || 0),
    cdiBaseAnnual: Math.max(0, Number(newPiggyCdiBaseInput.value) || 10.65)
  });

  piggies.push(created);
  activePiggyId = created.id;
  piggyModal.hidden = true;
  syncPiggyInputs();
  await persistUserCloudData();
  showFeedback(`Cofrinho "${created.name}" criado.`);
});

piggyBankSelect.addEventListener("change", () => {
  const current = getActivePiggy();
  if (!current) return;
  current.bankSelect = piggyBankSelect.value;
  piggyCustomBankField.hidden = current.bankSelect !== "Outro";
  renderPiggyCards();
  renderPiggySimulation();
  scheduleCloudSave();
});

[piggyNameInput, piggyCustomBankInput, piggyAmountInput, piggyCdiPctInput, piggyCdiBaseInput].forEach((input) => {
  input.addEventListener("input", () => {
    const current = getActivePiggy();
    if (!current) return;

    current.name = piggyNameInput.value.trim() || "Cofrinho";
    piggyEditorTitle.textContent = `Cofrinho: ${current.name}`;
    current.customBank = piggyCustomBankInput.value;
    current.amount = Math.max(0, Number(piggyAmountInput.value) || 0);
    current.cdiPercent = Math.max(0, Number(piggyCdiPctInput.value) || 0);
    current.cdiBaseAnnual = Math.max(0, Number(piggyCdiBaseInput.value) || 0);

    renderPiggyCards();
    renderPiggySimulation();
    scheduleCloudSave();
  });
});

savePiggyBtn.addEventListener("click", async () => {
  const current = getActivePiggy();
  if (!current) return;
  current.name = piggyNameInput.value.trim() || current.name || "Cofrinho";
  syncPiggyInputs();
  await persistUserCloudData();
  showFeedback(`Cofrinho "${current.name}" salvo na nuvem.`);
});

resetPiggyBtn.addEventListener("click", () => {
  const current = getActivePiggy();
  if (!current) return;
  current.amount = 0;
  current.cdiPercent = 0;
  piggyAmountInput.value = "";
  piggyCdiPctInput.value = "";
  renderPiggyCards();
  renderPiggySimulation();
  persistUserCloudData();
});

deletePiggyBtn.addEventListener("click", async () => {
  const current = getActivePiggy();
  if (!current) return;

  if (piggies.length === 1) {
    showFeedback("Você precisa manter pelo menos um cofrinho.");
    return;
  }

  const confirmed = window.confirm(`Deseja excluir o cofrinho "${current.name}"?`);
  if (!confirmed) return;

  const deletedName = current.name;
  piggies = piggies.filter((p) => p.id !== current.id);
  activePiggyId = piggies[0].id;
  syncPiggyInputs();
  await persistUserCloudData();
  showFeedback(`Cofrinho "${deletedName}" excluído.`);
});

// Monitora estado de autenticação do Firebase
onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user;
    const displayName = user.displayName || user.email.split("@")[0];
    loginScreen.hidden = true;
    appScreen.hidden = false;
    userBadge.textContent = displayName;
    userEmailSub.textContent = user.email;
    userAvatar.textContent = displayName.charAt(0).toUpperCase();
    await loadUserCloudData(user);
    switchView("overview");
    renderDashboard();
  } else {
    currentUser = null;
    appScreen.hidden = true;
    loginScreen.hidden = false;
    loginForm.reset();
    loginError.hidden = true;
    loginInfo.hidden = true;
  }
});

// Login com Firebase
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = loginEmailInput.value.trim();
  const password = loginPasswordInput.value;

  loginError.hidden = true;
  loginInfo.hidden = true;
  loginSubmitBtn.disabled = true;
  loginSubmitBtn.textContent = "Entrando...";

  try {
    await signInWithEmailAndPassword(auth, email, password);
  } catch (err) {
    loginError.textContent = translateFirebaseError(err.code);
    loginError.hidden = false;
  } finally {
    loginSubmitBtn.disabled = false;
    loginSubmitBtn.textContent = "Entrar";
  }
});

// Recuperação de senha por e-mail
forgotPasswordBtn.addEventListener("click", async () => {
  const email = loginEmailInput.value.trim();
  loginError.hidden = true;
  loginInfo.hidden = true;

  if (!email) {
    loginError.textContent = "Digite seu e-mail no campo acima e clique em 'Esqueci minha senha'.";
    loginError.hidden = false;
    loginEmailInput.focus();
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    loginInfo.textContent = `Enviamos um link de redefinição de senha para ${email}. Confira sua caixa de entrada ou spam.`;
    loginInfo.hidden = false;
  } catch (err) {
    loginError.textContent = translateFirebaseError(err.code);
    loginError.hidden = false;
  }
});

// Cadastro no Firebase
openRegisterBtn.addEventListener("click", () => {
  registerForm.hidden = !registerForm.hidden;
  registerMsg.hidden = true;
});

cancelRegisterBtn.addEventListener("click", () => {
  registerForm.hidden = true;
  registerForm.reset();
});

registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("reg-name").value.trim();
  const email = document.getElementById("reg-email").value.trim();
  const password = document.getElementById("reg-password").value;

  if (!name || !email || !password) return;

  registerMsg.hidden = true;
  registerSubmitBtn.disabled = true;
  registerSubmitBtn.textContent = "Criando...";

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    userBadge.textContent = name;
    userAvatar.textContent = name.charAt(0).toUpperCase();
    registerForm.reset();
    registerForm.hidden = true;
  } catch (err) {
    registerMsg.textContent = translateFirebaseError(err.code);
    registerMsg.className = "error-msg";
    registerMsg.hidden = false;
  } finally {
    registerSubmitBtn.disabled = false;
    registerSubmitBtn.textContent = "Cadastrar";
  }
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
});

// Períodos
savePeriodBtn.addEventListener("click", async () => {
  await persistUserCloudData();
  const current = getActivePeriod();
  showFeedback(`Período "${current.name}" salvo na nuvem.`);
});

periodSelect.addEventListener("change", () => {
  activePeriodId = periodSelect.value;
  searchInput.value = "";
  categoryFilter.value = "Todas";
  syncBudgetInput();
  renderDashboard();
  persistUserCloudData();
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

periodForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = periodNameInput.value.trim();
  const budget = Number(periodBudgetInput.value);
  if (!name) return;

  const freshPeriod = createEmptyPeriod(name, Number.isNaN(budget) || budget < 0 ? 0 : budget);
  periods.push(freshPeriod);
  activePeriodId = freshPeriod.id;
  renderPeriodSelect();
  syncBudgetInput();
  periodModal.hidden = true;
  renderDashboard();
  await persistUserCloudData();
  showFeedback(`Novo período "${freshPeriod.name}" criado e zerado.`);
});

deletePeriodBtn.addEventListener("click", async () => {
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
  renderPeriodSelect();
  syncBudgetInput();
  renderDashboard();
  await persistUserCloudData();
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
saveBudgetBtn.addEventListener("click", async () => {
  const val = Number(budgetInput.value);
  if (Number.isNaN(val) || val < 0) return;
  const current = getActivePeriod();
  current.budget = val;
  renderDashboard();
  await persistUserCloudData();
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

txForm.addEventListener("submit", async (e) => {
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

  txModal.hidden = true;
  renderDashboard();
  await persistUserCloudData();
});

window.deleteTransaction = async function (id) {
  const current = getActivePeriod();
  current.transactions = current.transactions.filter((t) => t.id !== id);
  renderDashboard();
  await persistUserCloudData();
};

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
  syncSplitInputs();
}

searchInput.addEventListener("input", renderTransactionsTable);
categoryFilter.addEventListener("change", renderTransactionsTable);