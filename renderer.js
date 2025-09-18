const { ipcRenderer } = require('electron');

class FinanceApp {
    constructor() {
        this.data = null;
        this.currentDate = this.getMoscowDate();
        this.selectedDate = this.getMoscowDate(); 
        this.init();
    }

    getMoscowDate() {
        
        const now = new Date();
        const moscowOffset = 3 * 60; 
        const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
        const moscowTime = new Date(utc + (moscowOffset * 60000));
        return new Date(2025, 8, 18); 
    }

    getTodayString() {
        return this.currentDate.toISOString().split('T')[0];
    }

    getSelectedDateString() {
        return this.selectedDate.toISOString().split('T')[0];
    }

    formatDateForDisplay(date) {
        const months = [
            'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
            'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
        ];
        return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
    }

    updateSelectedDateDisplay() {
        document.getElementById('selected-date').textContent = this.formatDateForDisplay(this.selectedDate);
    }

    async init() {
        await this.loadData();
        this.setupEventListeners();
        this.populateCategories();
        this.updateStats();
        this.renderCalendar();
        this.updateBudgetDisplay();
        this.updateSelectedDateDisplay();
    }

    async loadData() {
        try {
            this.data = await ipcRenderer.invoke('get-data');
        } catch (error) {
            console.error('Ошибка загрузки данных:', error);
            this.data = {
                expenses: [],
                categories: ['Продукты', 'Транспорт', 'Развлечения', 'Здоровье', 'Одежда', 'Дом', 'Другое'],
                budget: {},
                settings: {}
            };
        }
    }

    async saveData() {
        try {
            await ipcRenderer.invoke('save-data', this.data);
        } catch (error) {
            console.error('Ошибка сохранения данных:', error);
        }
    }

    setupEventListeners() {
        document.getElementById('expense-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addExpense();
        });

        document.getElementById('set-budget-btn').addEventListener('click', () => {
            this.showBudgetModal();
        });

        document.getElementById('cancel-budget').addEventListener('click', () => {
            this.hideBudgetModal();
        });

        document.getElementById('save-budget').addEventListener('click', () => {
            this.saveBudget();
        });

        // Закрытие модального окна по клику вне его
        document.getElementById('budget-modal').addEventListener('click', (e) => {
            if (e.target.id === 'budget-modal') {
                this.hideBudgetModal();
            }
        });

        // Закрытие модального окна по Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && document.getElementById('budget-modal').style.display === 'flex') {
                this.hideBudgetModal();
            }
        });

        document.getElementById('prev-month').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() - 1);
            this.renderCalendar();
        });

        document.getElementById('next-month').addEventListener('click', () => {
            this.currentDate.setMonth(this.currentDate.getMonth() + 1);
            this.renderCalendar();
        });
    }

    populateCategories() {
        const categorySelect = document.getElementById('category');
        categorySelect.innerHTML = '<option value="">Без категории</option>';
        
        this.data.categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categorySelect.appendChild(option);
        });
    }

    async addExpense() {
        const amount = parseFloat(document.getElementById('amount').value);
        const category = document.getElementById('category').value || 'Без категории';
        const note = document.getElementById('note').value || '';
        const date = this.getSelectedDateString();

        if (!amount || amount <= 0) {
            alert('Пожалуйста, введите корректную сумму');
            return;
        }

        const expense = {
            id: Date.now(),
            amount,
            category,
            note,
            date,
            timestamp: new Date().toISOString()
        };

        try {
            const savedExpense = await ipcRenderer.invoke('add-expense', expense);
            this.data.expenses.push(savedExpense);
            
            this.updateStats();
            this.renderCalendar();
            this.updateBudgetDisplay();
            
            document.getElementById('expense-form').reset();
        } catch (error) {
            console.error('Ошибка добавления расхода:', error);
            alert('Ошибка при добавлении расхода: ' + error.message);
        }
    }

    updateStats() {
        const todayStr = this.getTodayString();
        
        const weekStart = new Date(this.currentDate);
        weekStart.setDate(this.currentDate.getDate() - this.currentDate.getDay() + 1);
        
        const monthStart = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1);

        const todayExpenses = this.data.expenses
            .filter(expense => expense.date === todayStr)
            .reduce((sum, expense) => sum + expense.amount, 0);

        const weekExpenses = this.data.expenses
            .filter(expense => {
                const expenseDate = new Date(expense.date);
                return expenseDate >= weekStart && expenseDate <= this.currentDate;
            })
            .reduce((sum, expense) => sum + expense.amount, 0);

        const monthExpenses = this.data.expenses
            .filter(expense => {
                const expenseDate = new Date(expense.date);
                return expenseDate >= monthStart && expenseDate <= this.currentDate;
            })
            .reduce((sum, expense) => sum + expense.amount, 0);

        document.getElementById('today-amount').textContent = `${todayExpenses.toFixed(2)} ₽`;
        document.getElementById('week-amount').textContent = `${weekExpenses.toFixed(2)} ₽`;
        document.getElementById('month-amount').textContent = `${monthExpenses.toFixed(2)} ₽`;
    }

    renderCalendar() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        const monthNames = [
            'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
            'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
        ];

        document.getElementById('current-month').textContent = `${monthNames[month]} ${year}`;

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDate = new Date(firstDay);
        const dayOfWeek = firstDay.getDay();
        const adjustedDayOfWeek = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        startDate.setDate(firstDay.getDate() - adjustedDayOfWeek);

        const calendarDays = document.getElementById('calendar-days');
        calendarDays.innerHTML = '';

        const todayStr = this.getTodayString();
        const selectedStr = this.getSelectedDateString();

        for (let i = 0; i < 42; i++) {
            const currentDay = new Date(startDate);
            currentDay.setDate(startDate.getDate() + i);
            
            const dayStr = currentDay.toISOString().split('T')[0];
            const dayElement = document.createElement('div');
            dayElement.className = 'calendar-day';
            
            if (currentDay.getMonth() !== month) {
                dayElement.classList.add('other-month');
            }
            
            if (dayStr === todayStr) {
                dayElement.classList.add('today');
            }

            if (dayStr === selectedStr) {
                dayElement.classList.add('selected');
            }

            const dayExpenses = this.data.expenses
                .filter(expense => expense.date === dayStr)
                .reduce((sum, expense) => sum + expense.amount, 0);

            if (dayExpenses > 0) {
                dayElement.classList.add('has-expenses');
            }

            dayElement.innerHTML = `
                <div class="day-number">${currentDay.getDate()}</div>
                ${dayExpenses > 0 ? `<div class="expense-amount">${dayExpenses.toFixed(0)} ₽</div>` : ''}
            `;

            
            dayElement.addEventListener('click', () => {
                this.selectedDate = new Date(currentDay);
                this.updateSelectedDateDisplay();
                this.renderCalendar();
            });

            calendarDays.appendChild(dayElement);
        }
    }

    showBudgetModal() {
        const currentMonth = `${this.currentDate.getFullYear()}-${String(this.currentDate.getMonth() + 1).padStart(2, '0')}`;
        const currentBudget = this.data.budget[currentMonth] || 0;
        
        document.getElementById('budget-amount').value = currentBudget;
        document.getElementById('budget-modal').style.display = 'flex';
    }

    hideBudgetModal() {
        document.getElementById('budget-modal').style.display = 'none';
    }

    async saveBudget() {
        const amount = parseFloat(document.getElementById('budget-amount').value);
        
        if (!amount || amount <= 0) {
            alert('Пожалуйста, введите корректную сумму бюджета');
            return;
        }

        const currentMonth = `${this.currentDate.getFullYear()}-${String(this.currentDate.getMonth() + 1).padStart(2, '0')}`;
        
        try {
            const result = await ipcRenderer.invoke('set-budget', currentMonth, amount);
            
            this.data.budget[currentMonth] = amount;
            this.updateBudgetDisplay();
            this.hideBudgetModal();
        } catch (error) {
            console.error('Ошибка сохранения бюджета:', error);
            alert('Ошибка при сохранении бюджета: ' + error.message);
        }
    }

    updateBudgetDisplay() {
        const currentMonth = `${this.currentDate.getFullYear()}-${String(this.currentDate.getMonth() + 1).padStart(2, '0')}`;
        const budget = this.data.budget[currentMonth];
        
        if (!budget) {
            document.getElementById('budget-info').style.display = 'none';
            return;
        }

        const monthStart = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), 1);
        
        const monthExpenses = this.data.expenses
            .filter(expense => {
                const expenseDate = new Date(expense.date);
                return expenseDate >= monthStart && expenseDate <= this.currentDate;
            })
            .reduce((sum, expense) => sum + expense.amount, 0);

        const percentage = (monthExpenses / budget) * 100;
        const remaining = budget - monthExpenses;

        document.getElementById('budget-info').style.display = 'block';
        
        const progressFill = document.getElementById('budget-progress');
        progressFill.style.width = `${Math.min(percentage, 100)}%`;
        
        if (percentage > 100) {
            progressFill.classList.add('over-budget');
        } else {
            progressFill.classList.remove('over-budget');
        }

        const budgetText = document.getElementById('budget-text');
        if (remaining >= 0) {
            budgetText.textContent = `Остается: ${remaining.toFixed(2)} ₽ из ${budget.toFixed(2)} ₽`;
            budgetText.style.color = '#4caf50';
        } else {
            budgetText.textContent = `Превышение: ${Math.abs(remaining).toFixed(2)} ₽ из ${budget.toFixed(2)} ₽`;
            budgetText.style.color = '#f44336';
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new FinanceApp();
});