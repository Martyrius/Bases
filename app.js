// === Bases: Vacation Finance Planner ===
// Built by Martyrius — Brethren of Thermopylae

// Category configuration
const CATEGORIES = {
  transportation: { icon: '✈️', name: 'Transportation' },
  accommodation: { icon: '🏨', name: 'Accommodation' },
  food: { icon: '🍽️', name: 'Food & Dining' },
  activities: { icon: '🎢', name: 'Activities' },
  shopping: { icon: '🛍️', name: 'Shopping' },
  misc: { icon: '🆘', name: 'Miscellaneous' }
};

// State
let state = {
  destination: '',
  travelers: 1,
  startDate: '',
  endDate: '',
  budgets: {
    transportation: 0,
    accommodation: 0,
    food: 0,
    activities: 0,
    shopping: 0,
    misc: 0
  },
  expenses: []
};

// Load state from localStorage
function loadState() {
  const saved = localStorage.getItem('bases-vacation-planner');
  if (saved) {
    try {
      state = JSON.parse(saved);
    } catch (e) {
      console.error('Failed to load saved state:', e);
    }
  }
}

// Save state to localStorage
function saveState() {
  localStorage.setItem('bases-vacation-planner', JSON.stringify(state));
}

// Format currency
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  }).format(amount);
}

// Calculate days between dates
function calculateDays(start, end) {
  if (!start || !end) return 0;
  const startDate = new Date(start);
  const endDate = new Date(end);
  const diffTime = endDate - startDate;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return diffDays > 0 ? diffDays : 0;
}

// Get total budget
function getTotalBudget() {
  return Object.values(state.budgets).reduce((sum, val) => sum + val, 0);
}

// Get total spent
function getTotalSpent() {
  return state.expenses.reduce((sum, exp) => sum + exp.amount, 0);
}

// Get spent by category
function getSpentByCategory(category) {
  return state.expenses
    .filter(exp => exp.category === category)
    .reduce((sum, exp) => sum + exp.amount, 0);
}

// Render trip summary
function renderTripSummary() {
  const summary = document.getElementById('trip-summary');
  const days = calculateDays(state.startDate, state.endDate);
  
  if (state.destination && days > 0) {
    const totalBudget = getTotalBudget();
    const dailyBudget = totalBudget / days;
    const perPersonBudget = totalBudget / state.travelers;
    
    summary.innerHTML = `
      📍 <strong>${state.destination}</strong> — 
      ${days} day${days !== 1 ? 's' : ''} · 
      ${state.travelers} traveler${state.travelers !== 1 ? 's' : ''} · 
      ${totalBudget > 0 ? `${formatCurrency(dailyBudget)}/day` : 'Set your budget below'}
    `;
    summary.classList.add('visible');
  } else {
    summary.classList.remove('visible');
  }
}

// Render budget overview
function renderBudgetOverview() {
  const totalBudget = getTotalBudget();
  const totalSpent = getTotalSpent();
  const remaining = totalBudget - totalSpent;
  const perPerson = totalSpent / state.travelers;
  const percentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
  
  document.getElementById('total-budget').textContent = formatCurrency(totalBudget);
  document.getElementById('total-spent').textContent = formatCurrency(totalSpent);
  document.getElementById('total-remaining').textContent = formatCurrency(remaining);
  document.getElementById('per-person').textContent = formatCurrency(perPerson);
  
  const progressFill = document.getElementById('budget-progress');
  progressFill.style.width = `${Math.min(percentage, 100)}%`;
  progressFill.classList.remove('warning', 'danger');
  
  if (percentage >= 100) {
    progressFill.classList.add('danger');
  } else if (percentage >= 80) {
    progressFill.classList.add('warning');
  }
  
  document.getElementById('progress-text').textContent = `${Math.round(percentage)}% spent`;
  
  // Color the remaining based on status
  const remainingEl = document.getElementById('total-remaining');
  remainingEl.style.color = remaining < 0 ? 'var(--color-danger)' : 
                            remaining < totalBudget * 0.2 ? 'var(--color-warning)' : 
                            'var(--color-success)';
}

// Render categories
function renderCategories() {
  const container = document.getElementById('categories-list');
  container.innerHTML = '';
  
  Object.entries(CATEGORIES).forEach(([key, cat]) => {
    const budget = state.budgets[key] || 0;
    const spent = getSpentByCategory(key);
    const percentage = budget > 0 ? (spent / budget) * 100 : 0;
    
    const item = document.createElement('div');
    item.className = 'category-item';
    item.innerHTML = `
      <span class="category-icon">${cat.icon}</span>
      <div class="category-info">
        <span class="category-name">${cat.name}</span>
        <div class="category-progress">
          <div class="category-progress-fill" style="width: ${Math.min(percentage, 100)}%; background: ${percentage >= 100 ? 'var(--color-danger)' : percentage >= 80 ? 'var(--color-warning)' : 'var(--color-primary)'}"></div>
        </div>
      </div>
      <div class="category-budget">
        <input type="number" 
               data-category="${key}" 
               value="${budget || ''}" 
               placeholder="Budget"
               min="0" 
               step="1">
        <span class="category-spent">${formatCurrency(spent)} spent</span>
      </div>
    `;
    container.appendChild(item);
  });
  
  // Add event listeners for budget inputs
  container.querySelectorAll('input[data-category]').forEach(input => {
    input.addEventListener('change', (e) => {
      const category = e.target.dataset.category;
      state.budgets[category] = parseFloat(e.target.value) || 0;
      saveState();
      renderBudgetOverview();
      renderCategories();
      renderTripSummary();
    });
  });
}

// Render expenses list
function renderExpenses() {
  const container = document.getElementById('expenses-list');
  
  if (state.expenses.length === 0) {
    container.innerHTML = '<p class="empty-state">No expenses yet. Add your first one above!</p>';
    return;
  }
  
  // Sort by date (newest first)
  const sorted = [...state.expenses].sort((a, b) => b.timestamp - a.timestamp);
  
  container.innerHTML = sorted.map(exp => {
    const cat = CATEGORIES[exp.category];
    return `
      <div class="expense-item" data-id="${exp.id}">
        <div class="expense-left">
          <span class="expense-icon">${cat.icon}</span>
          <div class="expense-details">
            <span class="expense-desc">${exp.description || cat.name}</span>
            <span class="expense-category-label">${cat.name}</span>
          </div>
        </div>
        <div class="expense-right">
          <span class="expense-amount">${formatCurrency(exp.amount)}</span>
          <button class="expense-delete" data-id="${exp.id}" title="Delete">✕</button>
        </div>
      </div>
    `;
  }).join('');
  
  // Add delete handlers
  container.querySelectorAll('.expense-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.dataset.id;
      deleteExpense(id);
    });
  });
}

// Add expense
function addExpense(category, amount, description) {
  const expense = {
    id: Date.now().toString(),
    category,
    amount,
    description,
    timestamp: Date.now()
  };
  state.expenses.push(expense);
  saveState();
  renderAll();
}

// Delete expense
function deleteExpense(id) {
  state.expenses = state.expenses.filter(exp => exp.id !== id);
  saveState();
  renderAll();
}

// Export data
function exportData() {
  const data = {
    ...state,
    exportedAt: new Date().toISOString(),
    summary: {
      totalBudget: getTotalBudget(),
      totalSpent: getTotalSpent(),
      remaining: getTotalBudget() - getTotalSpent(),
      perPerson: getTotalSpent() / state.travelers
    }
  };
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vacation-budget-${state.destination || 'trip'}-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// Reset all data
function resetAll() {
  if (confirm('Are you sure you want to reset all data? This cannot be undone.')) {
    localStorage.removeItem('bases-vacation-planner');
    state = {
      destination: '',
      travelers: 1,
      startDate: '',
      endDate: '',
      budgets: {
        transportation: 0,
        accommodation: 0,
        food: 0,
        activities: 0,
        shopping: 0,
        misc: 0
      },
      expenses: []
    };
    initializeForm();
    renderAll();
  }
}

// Initialize form with saved values
function initializeForm() {
  document.getElementById('destination').value = state.destination;
  document.getElementById('travelers').value = state.travelers;
  document.getElementById('start-date').value = state.startDate;
  document.getElementById('end-date').value = state.endDate;
}

// Render all components
function renderAll() {
  renderTripSummary();
  renderBudgetOverview();
  renderCategories();
  renderExpenses();
}

// Initialize app
function init() {
  loadState();
  initializeForm();
  renderAll();
  
  // Trip details event listeners
  document.getElementById('destination').addEventListener('input', (e) => {
    state.destination = e.target.value;
    saveState();
    renderTripSummary();
  });
  
  document.getElementById('travelers').addEventListener('change', (e) => {
    state.travelers = Math.max(1, parseInt(e.target.value) || 1);
    e.target.value = state.travelers;
    saveState();
    renderBudgetOverview();
    renderTripSummary();
  });
  
  document.getElementById('start-date').addEventListener('change', (e) => {
    state.startDate = e.target.value;
    saveState();
    renderTripSummary();
  });
  
  document.getElementById('end-date').addEventListener('change', (e) => {
    state.endDate = e.target.value;
    saveState();
    renderTripSummary();
  });
  
  // Expense form
  document.getElementById('expense-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const category = document.getElementById('expense-category').value;
    const amount = parseFloat(document.getElementById('expense-amount').value);
    const description = document.getElementById('expense-desc').value;
    
    if (amount > 0) {
      addExpense(category, amount, description);
      document.getElementById('expense-amount').value = '';
      document.getElementById('expense-desc').value = '';
    }
  });
  
  // Action buttons
  document.getElementById('export-btn').addEventListener('click', exportData);
  document.getElementById('reset-btn').addEventListener('click', resetAll);
}

// Start the app
document.addEventListener('DOMContentLoaded', init);
