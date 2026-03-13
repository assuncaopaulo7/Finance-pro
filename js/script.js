// Authentication Check
const token = localStorage.getItem('token');
const userStr = localStorage.getItem('user');

if (!token || !userStr) {
    window.location.href = 'login.html';
}

const user = JSON.parse(userStr);
document.getElementById('authUserName').textContent = user.username;
document.getElementById('authUserEmail').textContent = user.email;

// Sync Profile Page with Auth Data
function syncAccountUI() {
    const dispName = document.getElementById('dispName');
    const dispEmail = document.getElementById('dispEmail');
    const dispLocation = document.getElementById('dispLocation');
    const dispLocationHeader = document.getElementById('dispLocationHeader');
    const profileNameDisplay = document.getElementById('profileNameDisplay');
    
    const editName = document.getElementById('editName');
    const editEmail = document.getElementById('editEmail');
    const editLocation = document.getElementById('editLocation');

    if (dispName) dispName.textContent = user.username;
    if (dispEmail) dispEmail.textContent = user.email;
    if (dispLocation) dispLocation.textContent = user.location || 'Brasil';
    if (dispLocationHeader) dispLocationHeader.textContent = user.location || 'Brasil';
    if (profileNameDisplay) profileNameDisplay.textContent = user.username;

    if (editName) editName.value = user.username;
    if (editEmail) editEmail.value = user.email;
    if (editLocation) editLocation.value = user.location || 'Brasil';
}

syncAccountUI();

// Load Profile Picture from DB if exists (simulation/cached in user object or fetch)
if (user.profile_picture) {
    const avatars = document.querySelectorAll('.avatar img, #profileAvatar');
    avatars.forEach(img => img.src = user.profile_picture);
}

// Logout Functionality
function logoutUser() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}

document.getElementById('btnLogout').addEventListener('click', (e) => {
    e.preventDefault();
    logoutUser();
});

// Inactivity Logout (2 minutes)
let inactivityTimer;
const INACTIVITY_LIMIT = 2 * 60 * 1000; // 2 minutes in milliseconds

function resetInactivityTimer() {
    clearTimeout(inactivityTimer);
    inactivityTimer = setTimeout(() => {
        console.log("Inatividade detectada. Deslogando...");
        logoutUser();
    }, INACTIVITY_LIMIT);
}

// Initial timer start
resetInactivityTimer();

// Listen for activity events
['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(event => {
    document.addEventListener(event, resetInactivityTimer, true);
});

// State
let transactions = [];

// DOM Elements
let btnNewTransaction, transactionModal, btnCloseModal, btnCancelModal, transactionForm, transactionsList;
let valTotalBalance, valIncome, valExpenses, valTransactionCount;

// Chart Instances
let balanceChartInstance = null;
let limitChartInstance = null;
let historyChartInstance = null;
const chartColors = ['#3BC1D8', '#33A6B9'];

// Initialize Elements
function initElements() {
    btnNewTransaction = document.getElementById('btnNewTransaction');
    transactionModal = document.getElementById('transactionModal');
    btnCloseModal = document.getElementById('btnCloseModal');
    btnCancelModal = document.getElementById('btnCancelModal');
    transactionForm = document.getElementById('transactionForm');
    transactionsList = document.getElementById('transactionsList');

    valTotalBalance = document.getElementById('valTotalBalance');
    valIncome = document.getElementById('valIncome');
    valExpenses = document.getElementById('valExpenses');
    valTransactionCount = document.getElementById('valTransactionCount');

    // Profile Elements
    const btnEditProfile = document.getElementById('btnEditProfile');
    const btnCancelEdit = document.getElementById('btnCancelEdit');
    const profileEditMode = document.getElementById('profileEditMode');
    const profileViewMode = document.getElementById('profileViewMode');
    const btnChangeAvatar = document.getElementById('btnChangeAvatar');
    const avatarFileInput = document.getElementById('avatarFileInput');
    const btnConfirmPhoto = document.getElementById('btnConfirmPhoto');
    const btnResetData = document.getElementById('btnResetData');

    if (btnEditProfile) {
        btnEditProfile.addEventListener('click', () => {
            profileViewMode.style.display = 'none';
            profileEditMode.style.display = 'block';
            btnEditProfile.style.display = 'none';
        });

        btnCancelEdit.addEventListener('click', () => {
            profileViewMode.style.display = 'grid';
            profileEditMode.style.display = 'none';
            btnEditProfile.style.display = 'block';
        });

        profileEditMode.addEventListener('submit', async (e) => {
            e.preventDefault();
            const newName = document.getElementById('editName').value;
            const newLocation = document.getElementById('editLocation').value;
            const profilePic = profileAvatar.src; // Current src (might be base64)

            try {
                const res = await fetch('/api/auth/profile', {
                    method: 'PUT',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}` 
                    },
                    body: JSON.stringify({ username: newName, profile_picture: profilePic, location: newLocation })
                });

                if (res.ok) {
                    // Update user object in memory
                    user.username = newName;
                    user.location = newLocation;
                    user.profile_picture = profilePic;
                    
                    // Update UI components
                    syncAccountUI();
                    document.getElementById('authUserName').textContent = newName;
                    
                    // Switch back to view mode
                    profileViewMode.style.display = 'grid';
                    profileEditMode.style.display = 'none';
                    btnEditProfile.style.display = 'block';

                    // Update local storage
                    const updatedUser = { ...user, username: newName, profile_picture: profilePic };
                    localStorage.setItem('user', JSON.stringify(updatedUser));
                    
                    // Update all avatar instances on page
                    document.querySelectorAll('.avatar img').forEach(img => img.src = profilePic);
                } else {
                    alert('Erro ao atualizar perfil.');
                }
            } catch (err) {
                console.error(err);
                alert('Erro de conexão ao servidor.');
            }
        });
    }

    if (btnChangeAvatar && avatarFileInput && btnConfirmPhoto) {
        btnChangeAvatar.addEventListener('click', () => avatarFileInput.click());

        avatarFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const base64 = event.target.result;
                    profileAvatar.src = base64;
                    btnConfirmPhoto.style.display = 'inline-flex';
                };
                reader.readAsDataURL(file);
            }
        });

        btnConfirmPhoto.addEventListener('click', async () => {
            const profilePic = profileAvatar.src;
            const currentName = user.username;

            try {
                const res = await fetch('/api/auth/profile', {
                    method: 'PUT',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}` 
                    },
                    body: JSON.stringify({ username: user.username, profile_picture: profilePic, location: user.location })
                });

                if (res.ok) {
                    btnConfirmPhoto.style.display = 'none';
                    
                    // Update local storage
                    const updatedUser = { ...user, profile_picture: profilePic };
                    localStorage.setItem('user', JSON.stringify(updatedUser));
                    
                    // Update all avatar instances on page
                    document.querySelectorAll('.avatar img').forEach(img => img.src = profilePic);
                    alert('Foto de perfil atualizada com sucesso!');
                } else {
                    alert('Erro ao guardar foto.');
                }
            } catch (err) {
                console.error(err);
                alert('Erro de conexão.');
            }
        });
    }

    if (btnResetData) {
        btnResetData.addEventListener('click', async () => {
            const confirmed = confirm("TEM CERTEZA? Esta ação apagará todas as suas transações e metas permanentemente.");
            if (!confirmed) return;

            const secondConfirmation = confirm("ÚLTIMO AVISO: Todos os seus registros financeiros serão perdidos. Deseja prosseguir?");
            if (!secondConfirmation) return;

            try {
                const res = await fetch('/api/auth/reset-data', {
                    method: 'DELETE',
                    headers: { 
                        'Authorization': `Bearer ${token}` 
                    }
                });

                if (res.ok) {
                    alert('Dados limpos com sucesso!');
                    
                    // Full reset of frontend state
                    transactions = [];
                    goals = [];
                    
                    // Destroy all chart instances to prevent visual bugs
                    if (balanceChartInstance) {
                        balanceChartInstance.destroy();
                        balanceChartInstance = null;
                    }
                    if (limitChartInstance) {
                        limitChartInstance.destroy();
                        limitChartInstance = null;
                    }
                    if (historyChartInstance) {
                        historyChartInstance.destroy();
                        historyChartInstance = null;
                    }
                    
                    // Force a total refresh from the server (which should return empty arrays)
                    await fetchTransactions(); 
                    await fetchGoals(true); // true triggers updateDashboard()
                    
                    // Navigate to dashboard automatically
                    showView('view-dashboard');
                } else {
                    alert('Erro ao limpar dados.');
                }
            } catch (err) {
                console.error(err);
                alert('Erro de conexão ao servidor.');
            }
        });
    }

    if (btnNewTransaction) {
        btnNewTransaction.addEventListener('click', openModal);
        btnCloseModal.addEventListener('click', closeModal);
        btnCancelModal.addEventListener('click', closeModal);

        transactionModal.addEventListener('click', (e) => {
            if (e.target === transactionModal) closeModal();
        });

        // Toggle mobile sidebar
        const toggleBtn = document.querySelector('.toggle-sidebar');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                document.querySelector('.sidebar').classList.toggle('open');
            });
        }
    }
}

// Modal toggle functions
function openModal() {
    transactionModal.classList.add('active');
    document.getElementById('dateInput').valueAsDate = new Date();
}

function closeModal() {
    transactionModal.classList.remove('active');
    transactionForm.reset();
}

// Format Currency (Euro)
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('pt-PT', {
        style: 'currency',
        currency: 'EUR'
    }).format(amount);
};

// API Fetch transactions
async function fetchTransactions() {
    try {
        const res = await fetch('/api/transactions', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!res.ok) {
            if (res.status === 401 || res.status === 403) {
                // Token expired or invalid
                localStorage.removeItem('token');
                window.location.href = 'login.html';
                return;
            }
            throw new Error('Failed to fetch data');
        }
        
        transactions = await res.json();
        
        // Ensure goals are loaded before updating dashboard math
        fetchGoals(true); 

    } catch (err) {
        console.error(err);
    }
}

// Update Dashboard UI
function updateDashboard() {
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((acc, t) => acc + t.amount, 0);
        
    const expenses = transactions
        .filter(t => t.type.startsWith('expense'))
        .reduce((acc, t) => acc + t.amount, 0);

    // Calculate this month's expenses for the progress chart
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthlyExpenses = transactions
        .filter(t => t.type.startsWith('expense') && t.date.startsWith(currentMonth))
        .reduce((acc, t) => acc + t.amount, 0);

    // Calculate total funds locked in goals
    const lockedInGoals = goals.reduce((acc, g) => acc + g.current_amount, 0);
        
    const total = income - expenses - lockedInGoals;

    valTotalBalance.textContent = formatCurrency(total);
    valIncome.textContent = formatCurrency(income);
    valExpenses.textContent = formatCurrency(expenses);
    valTransactionCount.textContent = transactions.length;

    const limit = user.monthly_spending_limit || 0;
    
    // Update all charts
    updateBalanceChart(income, expenses);
    updateLimitChart(monthlyExpenses, limit);
    updateHistoryChart();
    
    renderTransactions();
    renderDashboardGoals();
}

// Chart Helper for Financial Flow
function updateBalanceChart(income, expenses) {
    const ctx = document.getElementById('balanceChart');
    if (!ctx) return;

    const hasData = income > 0 || expenses > 0;
    const chartData = hasData ? [income, expenses] : [1, 1];
    const bgColors = hasData ? ['#3BC1D8', '#33A6B9'] : ['#e2e8f0', '#cbd5e1'];

    if (balanceChartInstance) {
        balanceChartInstance.data.datasets[0].data = chartData;
        balanceChartInstance.data.datasets[0].backgroundColor = bgColors;
        balanceChartInstance.update();
    } else {
        balanceChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Receitas', 'Despesas'],
                datasets: [{
                    data: chartData,
                    backgroundColor: bgColors,
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '75%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            usePointStyle: true,
                            font: { family: "'Inter', sans-serif", size: 11 },
                            color: '#64748b',
                            padding: 10,
                            generateLabels: function(chart) {
                                const data = chart.data;
                                if (data.labels.length && data.datasets.length) {
                                    const total = data.datasets[0].data.reduce((acc, val) => acc + val, 0);
                                    return data.labels.map((label, i) => {
                                        const value = data.datasets[0].data[i];
                                        const percentage = total > 0 ? ((value / total) * 100).toFixed(1) + '%' : '0%';
                                        return {
                                            text: `${label}: ${formatCurrency(value)} (${percentage})`,
                                            fillStyle: data.datasets[0].backgroundColor[i],
                                            hidden: isNaN(data.datasets[0].data[i]),
                                            index: i
                                        };
                                    });
                                }
                                return [];
                            }
                        }
                    }
                }
            }
        });
    }
}

// Chart Helper for Spending Limit
function updateLimitChart(spent, limit) {
    const ctx = document.getElementById('limitChart');
    if (!ctx) return;

    let chartData, labels, bgColors;
    
    if (limit > 0) {
        const available = Math.max(0, limit - spent);
        chartData = [spent, available];
        labels = ['Gasto', 'Disponível'];
        bgColors = ['#dc2626', '#e2e8f0']; // Red for spent, Gray for available
    } else {
        chartData = [0, 1];
        labels = ['Gasto', 'Nenhum limite definido'];
        bgColors = ['#e2e8f0', '#cbd5e1'];
    }

    if (limitChartInstance) {
        limitChartInstance.data.datasets[0].data = chartData;
        limitChartInstance.data.datasets[0].backgroundColor = bgColors;
        limitChartInstance.data.labels = labels;
        limitChartInstance.update();
    } else {
        limitChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: chartData,
                    backgroundColor: bgColors,
                    borderWidth: 0,
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '75%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            usePointStyle: true,
                            font: { family: "'Inter', sans-serif", size: 11 },
                            color: '#64748b',
                            padding: 10,
                            generateLabels: function(chart) {
                                const data = chart.data;
                                if (data.labels.length && data.datasets.length) {
                                    const total = data.datasets[0].data.reduce((acc, val) => acc + val, 0);
                                    return data.labels.map((label, i) => {
                                        const value = data.datasets[0].data[i];
                                        const percentage = (limit > 0 && total > 0) ? ((value / total) * 100).toFixed(1) + '%' : '0%';
                                        let text = `${label} (${percentage})`;
                                        if (limit > 0) text = `${label}: ${formatCurrency(value)} (${percentage})`;
                                        
                                        return {
                                            text: text,
                                            fillStyle: data.datasets[0].backgroundColor[i],
                                            hidden: isNaN(data.datasets[0].data[i]),
                                            index: i
                                        };
                                    });
                                }
                                return [];
                            }
                        }
                    }
                }
            }
        });
    }
}

// Chart Helper for Balance History (Line Chart)
function updateHistoryChart() {
    const ctx = document.getElementById('historyChart');
    if (!ctx) return;

    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const currentYear = now.getFullYear();
    const currentMonthNum = now.getMonth();
    
    // Labels for each day
    const labels = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    
    // Calculate progressive balance
    let progressiveBalance = [];
    let currentTotal = 0;
    
    // First, get starting balance (sum of all transactions BEFORE this month)
    const firstOfMonth = new Date(currentYear, currentMonthNum, 1);
    const prevTransactions = transactions.filter(t => new Date(t.date) < firstOfMonth);
    const startBalance = prevTransactions.reduce((acc, t) => {
        return t.type === 'income' ? acc + t.amount : acc - t.amount;
    }, 0);
    
    currentTotal = startBalance;
    
    // Filter this month's transactions
    const thisMonthTransactions = transactions.filter(t => {
        const d = new Date(t.date);
        return d.getFullYear() === currentYear && d.getMonth() === currentMonthNum;
    });

    // Determine the max day to show (either current day or the day of the latest transaction this month)
    const latestTransactionDay = thisMonthTransactions.length > 0 
        ? Math.max(...thisMonthTransactions.map(t => new Date(t.date).getDate()))
        : 0;
    const maxDayToShow = Math.max(now.getDate(), latestTransactionDay);

    for (let day = 1; day <= daysInMonth; day++) {
        // Find transactions for this specific day
        const dayTransactions = thisMonthTransactions.filter(t => new Date(t.date).getDate() === day);
        
        dayTransactions.forEach(t => {
            currentTotal += (t.type === 'income' ? t.amount : -t.amount);
        });
        
        // Show history up to the latest activity in the month
        if (day <= maxDayToShow) {
            progressiveBalance.push(currentTotal);
        } else {
            progressiveBalance.push(null);
        }
    }

    if (historyChartInstance) {
        historyChartInstance.data.datasets[0].data = progressiveBalance;
        historyChartInstance.update();
    } else {
        historyChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Saldo',
                    data: progressiveBalance,
                    borderColor: '#3BC1D8',
                    backgroundColor: 'rgba(59, 193, 216, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 4,
                    pointBackgroundColor: '#3BC1D8',
                    pointBorderColor: '#fff',
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (context) => `Saldo: ${formatCurrency(context.parsed.y)}`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: '#64748b' }
                    },
                    y: {
                        grid: { color: '#f1f5f9' },
                        ticks: {
                            color: '#64748b',
                            callback: (value) => formatCurrency(value)
                        }
                    }
                }
            }
        });
    }
}

// Delete Transaction via API
window.deleteTransaction = async (id) => {
    if (!confirm('Deseja realmente deletar esta movimentação?')) return;
    
    try {
        const res = await fetch(`/api/transactions/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (res.ok) {
            fetchTransactions(); // Refresh list
            if (document.getElementById('view-historico').classList.contains('active')) renderHistory();
            if (document.getElementById('view-relatorios').classList.contains('active')) renderReport();
        }
    } catch (err) {
        console.error(err);
    }
}

// Render Dashboard Transactions List (Only top 5)
function renderTransactions() {
    if (!transactionsList) return;
    transactionsList.innerHTML = '';
    
    if (transactions.length === 0) {
        transactionsList.innerHTML = `
            <div class="empty-state">
                <i class="ph ph-receipt"></i>
                <p>Nenhuma movimentação registrada</p>
            </div>
        `;
        return;
    }

    // Only show last 5 for dashboard
    transactions.slice(0, 5).forEach(t => {
        const isIncome = t.type === 'income';
        const iconClass = isIncome ? 'ph-arrow-down-left text-positive' : 'ph-arrow-up-right text-negative';
        const bgClass = isIncome ? 'bg-lightgreen' : 'bg-lightred';
        const amountClass = isIncome ? 'text-positive' : 'text-negative';
        const sign = isIncome ? '+' : '-';
        
        let typeText = "Receita";
        if (t.type === 'expense-fixed') typeText = "Gasto Fixo";
        if (t.type === 'expense-variable') typeText = "Gasto Variável";

        const div = document.createElement('div');
        div.className = 'transaction-item';
        div.innerHTML = `
            <div class="t-icon ${bgClass}">
                <i class="ph ${iconClass}"></i>
            </div>
            <div class="t-details">
                <div class="t-title" style="display:flex; justify-content:space-between;">
                    <span>${t.description}</span>
                    <button class="btn btn-text text-negative" onclick="deleteTransaction(${t.id})" title="Deletar">
                        <i class="ph ph-trash"></i>
                    </button>
                </div>
                <div class="t-date">${new Date(t.date).toLocaleDateString('pt-BR')} • ${typeText}</div>
            </div>
            <div class="t-amount ${amountClass}" style="align-self: flex-start; margin-top: 4px;">
                ${sign} ${formatCurrency(t.amount)}
            </div>
        `;
        transactionsList.appendChild(div);
    });
}

// Handle Form Submission
if (document.getElementById('transactionForm')) {
    document.getElementById('transactionForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const type = document.querySelector('input[name="type"]:checked').value;
        const description = document.getElementById('descInput').value;
        const amount = parseFloat(document.getElementById('valueInput').value);
        const date = document.getElementById('dateInput').value;

        if (!description || !amount || !date) return;

        try {
            const btnSave = transactionForm.querySelector('button[type="submit"]');
            const originalText = btnSave.innerHTML;
            btnSave.innerHTML = 'Salvando...';
            btnSave.disabled = true;

            const res = await fetch('/api/transactions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ type, description, amount, date })
            });

            if (res.ok) {
                fetchTransactions(); // Refresh the list from the server
                closeModal();
            } else {
                alert('Erro ao salvar movimentação');
            }

            btnSave.innerHTML = originalText;
            btnSave.disabled = false;

        } catch (err) {
            console.error(err);
            alert('Erro de conexão ao servidor.');
        }
    });
}



// --- SPA NAVIGATION --- //
document.querySelectorAll('[data-view]').forEach(item => {
    item.addEventListener('click', (e) => {
        if (!item.hasAttribute('data-view')) return;
        e.preventDefault();
        
        document.querySelectorAll('[data-view]').forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');
        
        document.querySelectorAll('.view-section').forEach(view => view.classList.remove('active'));
        
        const targetView = item.getAttribute('data-view');
        const viewEl = document.getElementById(`view-${targetView}`);
        if(viewEl) viewEl.classList.add('active');
        
        if (targetView === 'metas') fetchGoals();
        if (targetView === 'historico') renderHistory();
        if (targetView === 'relatorios') setupReports();
    });
});

// --- GOALS SYSTEM --- //
let goals = [];
let goalModal, fundsModal;

function setGoalsModals() {
    goalModal = document.getElementById('goalModal');
    fundsModal = document.getElementById('fundsModal');

    if (document.getElementById('btnNewGoal')) {
        document.getElementById('btnNewGoal').addEventListener('click', () => {
            goalModal.classList.add('active');
        });
        document.getElementById('btnCloseGoalModal').addEventListener('click', () => goalModal.classList.remove('active'));
        document.getElementById('btnCancelGoalModal').addEventListener('click', () => goalModal.classList.remove('active'));
        document.getElementById('btnCloseFundsModal').addEventListener('click', () => fundsModal.classList.remove('active'));
        document.getElementById('btnCancelFundsModal').addEventListener('click', () => fundsModal.classList.remove('active'));

        document.getElementById('goalForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = document.getElementById('goalTitleInput').value;
            const target_amount = parseFloat(document.getElementById('goalAmountInput').value);

            try {
                const res = await fetch('/api/goals', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ title, target_amount })
                });
                if (res.ok) {
                    goalModal.classList.remove('active');
                    document.getElementById('goalForm').reset();
                    fetchGoals();
                }
            } catch (err) { console.error(err); }
        });

        document.getElementById('fundsForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const goalId = document.getElementById('fundsGoalId').value;
            const amount = parseFloat(document.getElementById('fundsAmountInput').value);

            try {
                const res = await fetch(`/api/goals/${goalId}/add_funds`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ amount })
                });
                if (res.ok) {
                    fundsModal.classList.remove('active');
                    document.getElementById('fundsForm').reset();
                    fetchGoals();
                }
            } catch (err) { console.error(err); }
        });
    }

    // Spending Limit Logic
    const btnSaveLimit = document.getElementById('btnSaveLimit');
    const spendingLimitInput = document.getElementById('spendingLimitInput');

    if (btnSaveLimit) {
        if (user.monthly_spending_limit) {
            spendingLimitInput.value = user.monthly_spending_limit;
        }

        btnSaveLimit.addEventListener('click', async () => {
            const limitValue = parseFloat(spendingLimitInput.value);
            if (isNaN(limitValue) || limitValue < 0) return alert('Por favor, insira um valor válido.');

            try {
                const res = await fetch('/api/auth/profile', {
                    method: 'PUT',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}` 
                    },
                    body: JSON.stringify({ 
                        username: user.username, 
                        location: user.location, 
                        profile_picture: user.profile_picture,
                        monthly_spending_limit: limitValue 
                    })
                });

                if (res.ok) {
                    user.monthly_spending_limit = limitValue;
                    localStorage.setItem('user', JSON.stringify(user));
                    alert('Limite de gastos salvo com sucesso!');
                    updateDashboard();
                } else {
                    alert('Erro ao salvar limite.');
                }
            } catch (err) {
                console.error(err);
                alert('Erro de conexão ao servidor.');
            }
        });
    }
}





window.openAddFundsModal = (goalId) => {
    document.getElementById('fundsGoalId').value = goalId;
    fundsModal.classList.add('active');
};

async function fetchGoals(triggerDashboardUpdate = false) {
    try {
        const res = await fetch('/api/goals', { headers: { 'Authorization': `Bearer ${token}` } });
        if (res.ok) {
            goals = await res.json();
            renderGoals();
            
            // Only update dashboard if this fetch was triggered by the main data flow
            if (triggerDashboardUpdate) {
                updateDashboard();
            } else if (document.getElementById('view-dashboard') && document.getElementById('view-dashboard').classList.contains('active')) {
                // Also update dashboard if user just added funds from the modal while on the dashboard
                updateDashboard(); 
            }
        }
    } catch (err) { console.error(err); }
}

function renderDashboardGoals() {
    const list = document.getElementById('dashboardGoalsList');
    if (!list) return;
    
    list.innerHTML = '';
    
    if (goals.length === 0) {
        list.innerHTML = '<p class="text-neutral" style="font-size: 14px; text-align: center; margin-top: 32px;">Nenhuma meta ativa.</p>';
        return;
    }

    goals.slice(0, 3).forEach(g => {
        const percent = Math.min((g.current_amount / g.target_amount) * 100, 100).toFixed(0);
        const percentStr = percent >= 100 ? 'Concluída!' : `${percent}%`;
        const activeColor = percent >= 100 ? 'var(--clr-positive)' : 'var(--clr-primary)';
        
        list.innerHTML += `
            <div style="background:var(--clr-bg-main); border-radius: 8px; padding: 12px; border: 1px solid var(--clr-border);">
                <div class="flex-between" style="margin-bottom: 8px;">
                    <span style="font-size: 14px; font-weight: 500;">${g.title}</span>
                    <span style="font-size: 13px; font-weight: 600; color: ${activeColor};">${percentStr}</span>
                </div>
                <div style="background: #e2e8f0; height: 6px; border-radius: 3px; overflow: hidden; margin-bottom: 8px;">
                    <div style="background: ${activeColor}; height: 100%; width: ${percent}%;"></div>
                </div>
                <div class="flex-between">
                    <span class="text-neutral" style="font-size: 12px;">${formatCurrency(g.current_amount)}</span>
                </div>
            </div>
        `;
    });
}

function renderGoals() {
    const list = document.getElementById('goalsList');
    if (!list) return;

    list.innerHTML = '';
    
    if (goals.length === 0) {
        list.innerHTML = '<p class="text-neutral">Você ainda não tem metas. Clique em "Nova Meta" para começar.</p>';
        return;
    }

    goals.forEach(g => {
        const percent = Math.min((g.current_amount / g.target_amount) * 100, 100).toFixed(1);
        list.innerHTML += `
            <div class="card" style="border-left: 4px solid var(--clr-primary);">
                <div class="flex-between">
                    <div>
                        <h3 style="margin-bottom: 4px;">${g.title}</h3>
                        <p class="text-neutral">${formatCurrency(g.current_amount)} de ${formatCurrency(g.target_amount)} atingidos</p>
                    </div>
                    <button class="btn btn-primary" onclick="openAddFundsModal(${g.id})">Adicionar Fundos</button>
                </div>
                <div style="background: #e2e8f0; height: 12px; border-radius: 6px; margin-top: 16px; overflow: hidden;">
                    <div style="background: var(--clr-primary); height: 100%; width: ${percent}%;"></div>
                </div>
                <p style="text-align: right; margin-top: 8px; font-size: 13px; font-weight: 600;">${percent}% Concluído</p>
            </div>
        `;
    });
}

// --- HISTORY SYSTEM --- //
function renderHistory() {
    const list = document.getElementById('historyList');
    if (!list) return;
    list.innerHTML = '';
    
    if (transactions.length === 0) {
        list.innerHTML = '<p class="text-neutral">Nenhuma movimentação registrada.</p>';
        return;
    }

    transactions.forEach(t => {
        const isIncome = t.type === 'income';
        const sign = isIncome ? '+' : '-';
        const color = isIncome ? 'text-positive' : 'text-negative';
        
        list.innerHTML += `
            <div class="transaction-item" style="padding: 16px 0; border-bottom: 1px solid var(--clr-border);">
                <div style="flex: 1;">
                    <div style="font-weight: 500;">${t.description}</div>
                    <div class="text-neutral" style="font-size: 13px;">${new Date(t.date).toLocaleDateString('pt-PT')}</div>
                </div>
                <div class="${color}" style="font-weight: 600; margin-right: 16px;">
                    ${sign} ${formatCurrency(t.amount)}
                </div>
                <button class="btn btn-text text-negative" onclick="deleteTransaction(${t.id})" title="Deletar">
                    <i class="ph ph-trash"></i>
                </button>
            </div>
        `;
    });
}

// --- REPORTS SYSTEM --- //
function setupReports() {
    const select = document.getElementById('reportMonthSelect');
    
    // Extract unique format "YYYY-MM"
    const months = [...new Set(transactions.map(t => t.date.substring(0, 7)))].sort().reverse();
    
    select.innerHTML = months.map(m => {
        const [year, month] = m.split('-');
        const date = new Date(year, month - 1);
        const name = date.toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
        return `<option value="${m}">${name.charAt(0).toUpperCase() + name.slice(1)}</option>`;
    }).join('');
    
    if (months.length === 0) {
        select.innerHTML = '<option value="">Sem dados</option>';
    }

    select.addEventListener('change', renderReport);
    renderReport();
}

function renderReport() {
    const select = document.getElementById('reportMonthSelect');
    const list = document.getElementById('reportList');
    if (!list) return;
    const valInc = document.getElementById('reportIncome');
    const valExp = document.getElementById('reportExpenses');
    
    if (!select.value) {
        list.innerHTML = '<p class="text-neutral">Sem dados.</p>';
        valInc.textContent = formatCurrency(0);
        valExp.textContent = formatCurrency(0);
        return;
    }

    const targetMonth = select.value; // YYYY-MM
    let inc = 0, exp = 0;
    
    list.innerHTML = '';
    const filtered = transactions.filter(t => t.date.startsWith(targetMonth));
    
    filtered.forEach(t => {
        const isIncome = t.type === 'income';
        if (isIncome) inc += t.amount;
        else exp += t.amount;
        
        const sign = isIncome ? '+' : '-';
        const color = isIncome ? 'text-positive' : 'text-negative';
        
        list.innerHTML += `
            <div class="transaction-item" style="padding: 12px 0; border-bottom: 1px solid var(--clr-border);">
                <div style="flex: 1;">
                    <div style="font-weight: 500;">${t.description}</div>
                    <div class="text-neutral" style="font-size: 13px;">${new Date(t.date).toLocaleDateString('pt-PT')}</div>
                </div>
                <div class="${color}" style="font-weight: 600;">
                    ${sign} ${formatCurrency(t.amount)}
                </div>
            </div>
        `;
    });

    if (filtered.length === 0) list.innerHTML = '<p class="text-neutral">Sem dados neste mês.</p>';
    
    valInc.textContent = formatCurrency(inc);
    valExp.textContent = formatCurrency(exp);
}

// Initialization on Page Load
document.addEventListener('DOMContentLoaded', () => {
    initElements();
    setGoalsModals();
    
    // Only run fetch on dashboard page where valTotalBalance is loaded safely
    if (document.getElementById('valTotalBalance')) {
        // fetchTransactions now automatically pulls fetchGoals(true) internally
        // rendering both global charts and the deducted math upon completion.
        fetchTransactions();
    }
});
