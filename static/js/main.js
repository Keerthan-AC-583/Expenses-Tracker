// main.js — Enhanced Expense Tracker with interactive features

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('expense-form');
    const expensesList = document.getElementById('expenses-list');
    const totalAmountEl = document.getElementById('total-amount');
    const expenseCountEl = document.getElementById('expense-count');
    const expenseAvgEl = document.getElementById('expense-avg');
    const chartSection = document.getElementById('chart-section');

    if (form) {
        form.addEventListener('submit', handleAddExpense);
    }

    if (expensesList) {
        // Add delete button listeners to existing expenses
        document.querySelectorAll('.expense-item .btn-icon.delete').forEach(btn => {
            btn.addEventListener('click', handleDeleteExpense);
        });
    }

    // Initialize chart if expenses exist
    updateChart();
});

/**
 * Handle form submission to add a new expense
 */
async function handleAddExpense(e) {
    e.preventDefault();

    const description = document.getElementById('description').value.trim();
    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value;

    // Validation
    if (!description) {
        showNotification('Please enter a description', 'error');
        return;
    }

    if (amount <= 0) {
        showNotification('Please enter a valid amount', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('description', description);
    formData.append('amount', amount);
    formData.append('category', category);

    try {
        const response = await fetch('/expenses/add', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (data.success) {
            addExpenseToList(description, amount, category);
            updateStats(data.expenses, data.total);
            updateChart();
            e.target.reset();
            showNotification('Expense added successfully!', 'success');
        } else {
            showNotification('Error: ' + data.error, 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('Failed to add expense', 'error');
    }
}

/**
 * Add expense item to the DOM
 */
function addExpenseToList(description, amount, category = 'Other') {
    const list = document.getElementById('expenses-list');
    
    // Remove empty state if exists
    const emptyState = document.querySelector('.expenses-empty');
    if (emptyState) {
        emptyState.remove();
    }

    // Get next ID
    const nextId = document.querySelectorAll('.expense-item').length;

    // Create new list item
    const li = document.createElement('li');
    li.className = 'expense-item';
    li.dataset.id = nextId;
    li.innerHTML = `
        <div class="expense-description">${escapeHtml(description)}</div>
        <div class="expense-date">${escapeHtml(category)}</div>
        <div class="expense-amount">$${amount.toFixed(2)}</div>
        <div class="expense-actions">
            <button type="button" class="btn-icon delete" title="Delete">🗑️</button>
        </div>
    `;

    // Add delete listener
    li.querySelector('.btn-icon.delete').addEventListener('click', handleDeleteExpense);

    // Add to list and animate
    if (list) {
        list.insertBefore(li, list.firstChild);
    } else {
        // Create list if it doesn't exist
        const container = document.querySelector('.expenses-list');
        container.innerHTML = '<h3>💰 Your Expenses</h3><ul id="expenses-list"></ul>';
        const newList = document.getElementById('expenses-list');
        newList.appendChild(li);
    }
}

/**
 * Handle expense deletion
 */
async function handleDeleteExpense(e) {
    e.preventDefault();
    e.stopPropagation();

    const item = e.target.closest('.expense-item');
    if (!item) return;

    const expenseId = item.dataset.id;

    if (confirm('Are you sure you want to delete this expense?')) {
        // Fade out animation
        item.style.animation = 'fadeOut 0.3s ease-out forwards';

        setTimeout(async () => {
            try {
                const response = await fetch(`/expenses/${expenseId}/delete`, {
                    method: 'POST'
                });

                const data = await response.json();

                if (data.success) {
                    item.remove();

                    // Show empty state if no expenses left
                    const list = document.getElementById('expenses-list');
                    if (list && list.children.length === 0) {
                        const container = document.querySelector('.expenses-list');
                        container.innerHTML = `
                            <h3>💰 Your Expenses</h3>
                            <div class="expenses-empty">
                                <p>No expenses yet. Start tracking by adding one above!</p>
                            </div>
                        `;
                    }

                    // Update stats with new data
                    updateStats(data.expenses, data.total);
                    updateChart();
                    showNotification('Expense deleted', 'success');
                } else {
                    showNotification('Error deleting expense', 'error');
                }
            } catch (error) {
                console.error('Error:', error);
                showNotification('Failed to delete expense', 'error');
            }
        }, 300);
    }
}

/**
 * Update statistics display
 */
function updateStats(expenses, total) {
    const count = expenses.length;
    const average = count > 0 ? (total / count).toFixed(2) : 0;

    if (document.getElementById('total-amount')) {
        document.getElementById('total-amount').textContent = '$' + total.toFixed(2);
    }

    if (document.getElementById('expense-count')) {
        document.getElementById('expense-count').textContent = count;
    }

    if (document.getElementById('expense-avg')) {
        document.getElementById('expense-avg').textContent = '$' + average;
    }
}

/**
 * Update category chart
 */
function updateChart() {
    const items = document.querySelectorAll('.expense-item');
    const categories = {};

    // Group expenses by category
    items.forEach(item => {
        const description = item.querySelector('.expense-description').textContent;
        const amount = parseFloat(item.querySelector('.expense-amount').textContent.replace('$', ''));
        const categoryEl = item.querySelector('.expense-date');
        const category = categoryEl ? categoryEl.textContent.trim() : 'Other';
        
        if (!categories[category]) {
            categories[category] = 0;
        }
        categories[category] += amount;
    });

    const chartSection = document.getElementById('chart-section');
    const chartBars = document.getElementById('chart-bars');

    if (Object.keys(categories).length === 0) {
        if (chartSection) {
            chartSection.style.display = 'none';
        }
        return;
    }

    if (chartSection) {
        chartSection.style.display = 'block';
    }

    // Find max value for scaling
    const maxValue = Math.max(...Object.values(categories));

    // Clear and populate chart
    if (chartBars) {
        chartBars.innerHTML = '';

        Object.entries(categories)
            .sort((a, b) => b[1] - a[1])  // Sort by amount descending
            .forEach(([category, amount]) => {
                const percentage = (amount / maxValue) * 100;
                
                const chartItem = document.createElement('div');
                chartItem.className = 'chart-bar-container';
                chartItem.innerHTML = `
                    <div class="chart-label">${escapeHtml(category)}</div>
                    <div class="chart-bar-track">
                        <div class="chart-bar-fill" style="width: 0%"></div>
                    </div>
                    <div class="chart-value">$${amount.toFixed(2)}</div>
                `;

                chartBars.appendChild(chartItem);

                // Animate bar fill
                setTimeout(() => {
                    chartItem.querySelector('.chart-bar-fill').style.width = percentage + '%';
                }, 50);
            });
    }
}

/**
 * Show notification message
 */
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: ${type === 'success' ? '#1a472a' : type === 'error' ? '#c0392b' : '#2d2d2d'};
        color: white;
        border-radius: 6px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 1000;
        animation: slideInRight 0.3s ease-out;
        font-weight: 500;
    `;

    document.body.appendChild(notification);

    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out forwards';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(10px);
        }
    }

    @keyframes slideInRight {
        from {
            opacity: 0;
            transform: translateX(400px);
        }
        to {
            opacity: 1;
            transform: translateX(0);
        }
    }

    @keyframes slideOutRight {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(400px);
        }
    }
`;
document.head.appendChild(style);
