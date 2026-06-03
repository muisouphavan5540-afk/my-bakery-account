const INCOME_CATEGORIES = [
  'ຂາຍເຂົ້າ',
  'ລາຍຮັບອື່ນໆ',
];

const EXPENSE_CATEGORIES = [
  'ວັດຖຸດິບ',
  'ຄ່າແຮງງານ',
  'ຄ່າແກ໊ສ',
  'ຄ່ານ້ຳ',
  'ຄ່າໄຟ',
  'ຄ່າທຳຄວາມສະອາດ',
  'ສົ່ງເສຍຄອບຄົວ',
  'ລາຍຈ່າຍອື່ນໆ',
];

const STORAGE_KEY = 'bakery_transactions';

function loadTransactions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTransactions(txs) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(txs));
}

function currentMonth() {
  return document.getElementById('monthSelect').value;
}

function filterByMonth(txs, month) {
  if (!month) return txs;
  return txs.filter(tx => tx.date.startsWith(month));
}

function formatNumber(n) {
  return n.toLocaleString('lo-LA');
}

// --- Rendering ---

function renderDashboard() {
  const txs = filterByMonth(loadTransactions(), currentMonth());
  const income = txs.filter(t => t.type === 'income');
  const expense = txs.filter(t => t.type === 'expense');

  const totalInc = income.reduce((s, t) => s + t.amount, 0);
  const totalExp = expense.reduce((s, t) => s + t.amount, 0);
  const profit = totalInc - totalExp;

  document.getElementById('totalIncome').textContent = formatNumber(totalInc) + ' ກີບ';
  document.getElementById('totalExpense').textContent = formatNumber(totalExp) + ' ກີບ';
  document.getElementById('totalProfit').textContent = formatNumber(profit) + ' ກີບ';

  const profitCard = document.querySelector('.profit-card');
  profitCard.classList.toggle('negative', profit < 0);

  renderBarChart('incomeChart', income, INCOME_CATEGORIES, 'income');
  renderBarChart('expenseChart', expense, EXPENSE_CATEGORIES, 'expense');
}

function renderBarChart(containerId, txs, categories, type) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  const totals = {};
  txs.forEach(t => {
    totals[t.category] = (totals[t.category] || 0) + t.amount;
  });

  const entries = Object.entries(totals).filter(([, v]) => v > 0);
  if (entries.length === 0) {
    container.innerHTML = '<div class="empty-chart">ຍັງບໍ່ມີຂໍ້ມູນ</div>';
    return;
  }

  const max = Math.max(...entries.map(([, v]) => v));

  entries.sort((a, b) => b[1] - a[1]).forEach(([cat, val]) => {
    const pct = max > 0 ? (val / max) * 100 : 0;
    const row = document.createElement('div');
    row.className = 'bar-row';
    row.innerHTML = `
      <div class="bar-label">
        <span>${cat}</span>
        <span>${formatNumber(val)}</span>
      </div>
      <div class="bar-track">
        <div class="bar-fill ${type}" style="width: ${pct}%"></div>
      </div>
    `;
    container.appendChild(row);
  });
}

function renderHistory() {
  const txs = filterByMonth(loadTransactions(), currentMonth());
  const list = document.getElementById('transactionList');
  list.innerHTML = '';

  if (txs.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <div>ຍັງບໍ່ມີລາຍການ</div>
      </div>`;
    return;
  }

  const sorted = [...txs].sort((a, b) => b.date.localeCompare(a.date));
  sorted.forEach(tx => {
    const item = document.createElement('div');
    item.className = 'tx-item';
    const icon = tx.type === 'income' ? '💰' : '💸';
    const meta = [tx.date, tx.note].filter(Boolean).join(' · ');
    item.innerHTML = `
      <div class="tx-left">
        <div class="tx-icon">${icon}</div>
        <div class="tx-details">
          <div class="tx-category">${tx.category}</div>
          <div class="tx-meta">${meta}</div>
        </div>
      </div>
      <div class="tx-right">
        <div class="tx-amount ${tx.type}">${tx.type === 'income' ? '+' : '-'}${formatNumber(tx.amount)} ກີບ</div>
        <button class="tx-delete" data-id="${tx.id}" title="ລຶບ">🗑️</button>
      </div>
    `;
    list.appendChild(item);
  });
}

function renderAll() {
  renderDashboard();
  renderHistory();
}

// --- Category Select ---

function updateCategorySelect(type) {
  const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const sel = document.getElementById('txCategory');
  sel.innerHTML = cats.map(c => `<option value="${c}">${c}</option>`).join('');
}

// --- Event Listeners ---

document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(s => s.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
    renderAll();
  });
});

document.getElementById('monthSelect').addEventListener('change', renderAll);

document.querySelectorAll('.type-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('txType').value = btn.dataset.type;
    updateCategorySelect(btn.dataset.type);
  });
});

document.getElementById('transactionForm').addEventListener('submit', e => {
  e.preventDefault();
  const type = document.getElementById('txType').value;
  const category = document.getElementById('txCategory').value;
  const amount = parseFloat(document.getElementById('txAmount').value);
  const date = document.getElementById('txDate').value;
  const note = document.getElementById('txNote').value.trim();

  if (!amount || amount <= 0 || !date) return;

  const txs = loadTransactions();
  txs.push({ id: Date.now().toString(), type, category, amount, date, note });
  saveTransactions(txs);

  e.target.reset();
  document.getElementById('txDate').value = date;
  showToast('✅ ບັນທຶກສຳເລັດ!');
  renderAll();
});

document.getElementById('transactionList').addEventListener('click', e => {
  const btn = e.target.closest('.tx-delete');
  if (!btn) return;
  if (!confirm('ທ່ານຕ້ອງການລຶບລາຍການນີ້ແທ້ບໍ?')) return;
  const txs = loadTransactions().filter(t => t.id !== btn.dataset.id);
  saveTransactions(txs);
  showToast('🗑️ ລຶບສຳເລັດ');
  renderAll();
});

document.getElementById('deleteMonthBtn').addEventListener('click', () => {
  const month = currentMonth();
  const label = month || 'ທັງໝົດ';
  if (!confirm(`ລຶບລາຍການທັງໝົດຂອງເດືອນ ${label} ແທ້ບໍ?`)) return;
  const txs = loadTransactions().filter(t => !t.date.startsWith(month));
  saveTransactions(txs);
  showToast('🗑️ ລຶບເດືອນສຳເລັດ');
  renderAll();
});

// --- Toast ---

let toastTimer;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

// --- Init ---

(function init() {
  const now = new Date();
  const month = now.toISOString().slice(0, 7);
  document.getElementById('monthSelect').value = month;

  const today = now.toISOString().slice(0, 10);
  document.getElementById('txDate').value = today;

  updateCategorySelect('income');
  renderAll();
})();
