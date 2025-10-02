const { ipcRenderer } = require('electron');

class FinanceApp {
    constructor() {
        this.data = null;
        this.currentDate = this.getMoscowDate();
        this.selectedDate = this.getMoscowDate();
        this.init();
    }

    getMoscowDate() {
        return new Date();
    }

    getTodayString() {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    getSelectedDateString() {
        const year = this.selectedDate.getFullYear();
        const month = String(this.selectedDate.getMonth() + 1).padStart(2, '0');
        const day = String(this.selectedDate.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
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

        document.getElementById('export-data-btn').addEventListener('click', () => {
            this.showExportModal();
        });

        document.getElementById('cancel-export').addEventListener('click', () => {
            this.hideExportModal();
        });

        document.getElementById('preview-export').addEventListener('click', () => {
            this.showExportPreview();
        });

        document.getElementById('export-download').addEventListener('click', () => {
            this.exportData();
        });

        document.getElementById('back-to-export').addEventListener('click', () => {
            this.hideExportPreview();
            this.showExportModal();
        });

        document.getElementById('cancel-preview').addEventListener('click', () => {
            this.hideExportPreview();
        });

        document.getElementById('manage-categories-btn').addEventListener('click', () => {
            this.showCategoriesModal();
        });

        document.getElementById('add-category-btn').addEventListener('click', () => {
            this.addCategory();
        });

        document.getElementById('new-category-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addCategory();
            }
        });

        document.getElementById('save-categories').addEventListener('click', () => {
            this.saveCategoriesAndClose();
        });

        document.getElementById('cancel-categories').addEventListener('click', () => {
            this.hideCategoriesModal();
        });

        document.getElementById('export-period').addEventListener('change', (e) => {
            const customPeriod = document.getElementById('custom-period');
            if (e.target.value === 'custom') {
                customPeriod.style.display = 'block';
            } else {
                customPeriod.style.display = 'none';
            }
        });

        document.getElementById('cancel-budget').addEventListener('click', () => {
            this.hideBudgetModal();
        });

        document.getElementById('save-budget').addEventListener('click', () => {
            this.saveBudget();
        });

        document.getElementById('budget-modal').addEventListener('click', (e) => {
            if (e.target.id === 'budget-modal') {
                this.hideBudgetModal();
            }
        });

        document.getElementById('export-modal').addEventListener('click', (e) => {
            if (e.target.id === 'export-modal') {
                this.hideExportModal();
            }
        });

        document.getElementById('export-preview-modal').addEventListener('click', (e) => {
            if (e.target.id === 'export-preview-modal') {
                this.hideExportPreview();
            }
        });

        document.getElementById('categories-modal').addEventListener('click', (e) => {
            if (e.target.id === 'categories-modal') {
                this.hideCategoriesModal();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if (document.getElementById('budget-modal').style.display === 'flex') {
                    this.hideBudgetModal();
                }
                if (document.getElementById('export-modal').style.display === 'flex') {
                    this.hideExportModal();
                }
                if (document.getElementById('export-preview-modal').style.display === 'flex') {
                    this.hideExportPreview();
                }
                if (document.getElementById('categories-modal').style.display === 'flex') {
                    this.hideCategoriesModal();
                }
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
        const date = this.getSelectedDateString();

        if (!amount || amount <= 0) {
            alert('Пожалуйста, введите корректную сумму');
            return;
        }

        const expense = {
            id: Date.now(),
            amount,
            category,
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
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        const todayStr = `${year}-${month}-${day}`;
        
        const weekStart = new Date(today);
        weekStart.setDate(today.getDate() - today.getDay() + 1);
        
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

        const todayExpenses = this.data.expenses
            .filter(expense => expense.date === todayStr)
            .reduce((sum, expense) => sum + expense.amount, 0);

        const weekExpenses = this.data.expenses
            .filter(expense => {
                const expenseDate = new Date(expense.date);
                return expenseDate >= weekStart && expenseDate <= today;
            })
            .reduce((sum, expense) => sum + expense.amount, 0);

        const currentYearMonth = `${year}-${month}`;
        const monthExpenses = this.data.expenses
            .filter(expense => expense.date && expense.date.startsWith(currentYearMonth))
            .reduce((sum, expense) => sum + expense.amount, 0);

        document.getElementById('today-amount').textContent = `${todayExpenses.toFixed(2)} ₽`;
        document.getElementById('week-amount').textContent = `${weekExpenses.toFixed(2)} ₽`;
        document.getElementById('month-amount').textContent = `${monthExpenses.toFixed(2)} ₽`;
    }

    renderCalendar() {
        this.updateBudgetDisplay();
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        
        const monthNames = [
            'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
            'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
        ];

        document.getElementById('current-month').textContent = `${monthNames[month]} ${year}`;

        const firstDay = new Date(year, month, 1);
        const firstDayOfWeek = firstDay.getDay();
        const adjustedFirstDay = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
        const startDate = new Date(year, month, 1 - adjustedFirstDay);

        const calendarGrid = document.getElementById('calendar-grid');
        const dateCells = calendarGrid.querySelectorAll('.date-cell');
        dateCells.forEach(cell => cell.remove());

        const realToday = new Date();
        const realTodayStr = `${realToday.getFullYear()}-${String(realToday.getMonth() + 1).padStart(2, '0')}-${String(realToday.getDate()).padStart(2, '0')}`;
        const selectedStr = this.getSelectedDateString();

        for (let i = 0; i < 42; i++) {
            const currentDay = new Date(startDate);
            currentDay.setDate(startDate.getDate() + i);
            
            const dayStr = `${currentDay.getFullYear()}-${String(currentDay.getMonth() + 1).padStart(2, '0')}-${String(currentDay.getDate()).padStart(2, '0')}`;
            const dayElement = document.createElement('div');
            dayElement.className = 'date-cell';
            
            if (currentDay.getMonth() !== month) {
                dayElement.classList.add('other-month');
            } else {
                dayElement.classList.add('current-month');
            }
            
            if (dayStr === realTodayStr && currentDay.getMonth() === month) {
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

            if (currentDay.getMonth() === month) {
                dayElement.addEventListener('click', () => {
                    this.selectedDate = new Date(currentDay);
                    this.updateSelectedDateDisplay();
                    this.renderCalendar();
                });
            }

            calendarGrid.appendChild(dayElement);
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

    showExportModal() {
        document.getElementById('export-modal').style.display = 'flex';
    }

    hideExportModal() {
        document.getElementById('export-modal').style.display = 'none';
    }

    showExportPreview() {
        try {
            const period = document.getElementById('export-period').value;
            const filteredExpenses = this.getFilteredExpenses(period);
            
            if (filteredExpenses.length === 0) {
                alert('Нет данных для экспорта в выбранном периоде');
                return;
            }
            
            this.currentExportData = filteredExpenses;
            this.renderExportPreview(filteredExpenses, period);
            this.hideExportModal();
            document.getElementById('export-preview-modal').style.display = 'flex';
        } catch (error) {
            alert('Ошибка при создании предварительного просмотра: ' + error.message);
        }
    }

    hideExportPreview() {
        document.getElementById('export-preview-modal').style.display = 'none';
    }

    renderExportPreview(expenses, period) {
        const totalRecords = expenses.length;
        const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
        
        document.getElementById('preview-total-records').textContent = totalRecords;
        document.getElementById('preview-total-amount').textContent = `${totalAmount.toFixed(2)} ₽`;
        document.getElementById('preview-period').textContent = this.getPeriodDisplayName(period);
        
        this.renderCategoryBreakdown(expenses);
        this.renderPreviewTable(expenses);
    }

    getPeriodDisplayName(period) {
        const now = new Date();
        const periodNames = {
            'all': 'Все данные',
            'current-month': `${now.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })}`,
            'last-month': new Date(now.getFullYear(), now.getMonth() - 1).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }),
            'current-year': now.getFullYear().toString(),
            'custom': `${document.getElementById('export-date-from').value} - ${document.getElementById('export-date-to').value}`
        };
        return periodNames[period] || 'Выбранный период';
    }

    renderCategoryBreakdown(expenses) {
        const categoryTotals = {};
        
        expenses.forEach(expense => {
            const category = expense.category || 'Без категории';
            categoryTotals[category] = (categoryTotals[category] || 0) + expense.amount;
        });
        
        const categoriesContainer = document.getElementById('preview-categories');
        categoriesContainer.innerHTML = '';
        
        const sortedCategories = Object.entries(categoryTotals)
            .sort(([,a], [,b]) => b - a);
        
        sortedCategories.forEach(([category, amount]) => {
            const categoryItem = document.createElement('div');
            categoryItem.className = 'category-item';
            categoryItem.innerHTML = `
                <span class="category-name">${category}</span>
                <span class="category-amount">${amount.toFixed(2)} ₽</span>
            `;
            categoriesContainer.appendChild(categoryItem);
        });
    }

    renderPreviewTable(expenses) {
        const tableBody = document.getElementById('preview-table-body');
        tableBody.innerHTML = '';
        
        expenses.forEach((expense, index) => {
            const row = document.createElement('tr');
            row.dataset.expenseIndex = index;
            
            const date = new Date(expense.date).toLocaleDateString('ru-RU');
            const category = expense.category || 'Без категории';
            
            row.innerHTML = `
                <td>${date}</td>
                <td>${expense.amount.toFixed(2)} ₽</td>
                <td>${category}</td>
                <td>
                    <button class="exclude-btn" onclick="window.financeApp.toggleExpenseExclusion(${index})">
                        Исключить
                    </button>
                </td>
            `;
            
            tableBody.appendChild(row);
        });
    }

    toggleExpenseExclusion(index) {
        const row = document.querySelector(`tr[data-expense-index="${index}"]`);
        const button = row.querySelector('button');
        
        if (row.classList.contains('excluded-row')) {
            row.classList.remove('excluded-row');
            button.textContent = 'Исключить';
            button.className = 'exclude-btn';
            this.currentExportData[index].excluded = false;
        } else {
            row.classList.add('excluded-row');
            button.textContent = 'Включить';
            button.className = 'include-btn';
            this.currentExportData[index].excluded = true;
        }
        
        this.updatePreviewStats();
    }

    updatePreviewStats() {
        const activeExpenses = this.currentExportData.filter(exp => !exp.excluded);
        const totalRecords = activeExpenses.length;
        const totalAmount = activeExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        
        document.getElementById('preview-total-records').textContent = totalRecords;
        document.getElementById('preview-total-amount').textContent = `${totalAmount.toFixed(2)} ₽`;
        
        this.renderCategoryBreakdown(activeExpenses);
    }

    showCategoriesModal() {
        this.renderCategoriesManagement();
        document.getElementById('categories-modal').style.display = 'flex';
    }

    hideCategoriesModal() {
        document.getElementById('categories-modal').style.display = 'none';
    }

    renderCategoriesManagement() {
        const categoriesList = document.getElementById('categories-list');
        categoriesList.innerHTML = '';
        
        if (this.data.categories.length === 0) {
            categoriesList.innerHTML = '<div class="empty-categories-message">Нет пользовательских категорий</div>';
            return;
        }
        
        const categoryUsage = this.getCategoryUsage();
        
        this.data.categories.forEach((category, index) => {
            const isDefault = this.isDefaultCategory(category);
            const usageCount = categoryUsage[category] || 0;
            
            const categoryItem = document.createElement('div');
            categoryItem.className = `category-management-item ${isDefault ? 'default-category' : ''}`;
            
            categoryItem.innerHTML = `
                <div>
                    <span class="category-name-display">${category}</span>
                    ${isDefault ? '<span class="default-label">системная</span>' : ''}
                    <span class="category-usage-count">(${usageCount} записей)</span>
                </div>
                <div class="category-actions">
                    <button class="delete-category-btn" 
                            onclick="window.financeApp.deleteCategory(${index})"
                            ${isDefault || usageCount > 0 ? 'disabled' : ''}>
                        Удалить
                    </button>
                </div>
            `;
            
            categoriesList.appendChild(categoryItem);
        });
    }

    getCategoryUsage() {
        const usage = {};
        this.data.expenses.forEach(expense => {
            if (expense.category) {
                usage[expense.category] = (usage[expense.category] || 0) + 1;
            }
        });
        return usage;
    }

    isDefaultCategory(category) {
        const defaultCategories = [
            "Еда и напитки",
            "Транспорт", 
            "Развлечения",
            "Покупки",
            "Здоровье",
            "Образование",
            "Коммунальные услуги",
            "Путешествия",
            "Спорт",
            "Прочее"
        ];
        return defaultCategories.includes(category);
    }

    addCategory() {
        const input = document.getElementById('new-category-input');
        const categoryName = input.value.trim();
        
        if (!categoryName) {
            alert('Введите название категории');
            return;
        }
        
        if (categoryName.length > 50) {
            alert('Название категории слишком длинное (максимум 50 символов)');
            return;
        }
        
        if (this.data.categories.includes(categoryName)) {
            alert('Такая категория уже существует');
            return;
        }
        
        this.data.categories.push(categoryName);
        input.value = '';
        this.renderCategoriesManagement();
        
        alert('Категория добавлена!');
    }

    deleteCategory(index) {
        const category = this.data.categories[index];
        
        if (this.isDefaultCategory(category)) {
            alert('Нельзя удалить системную категорию');
            return;
        }
        
        const usage = this.getCategoryUsage();
        if (usage[category] > 0) {
            alert(`Нельзя удалить категорию "${category}" - она используется в ${usage[category]} записях`);
            return;
        }
        
        if (confirm(`Удалить категорию "${category}"?`)) {
            this.data.categories.splice(index, 1);
            this.renderCategoriesManagement();
        }
    }

    async saveCategoriesAndClose() {
        try {
            await ipcRenderer.invoke('save-data', this.data);
            this.populateCategories();
            this.hideCategoriesModal();
        } catch (error) {
            console.error('Ошибка сохранения категорий:', error);
            alert('Ошибка при сохранении категорий');
        }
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

        const monthExpenses = this.data.expenses
            .filter(expense => expense.date && expense.date.startsWith(currentMonth))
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

    async exportData() {
        try {
            const format = document.getElementById('export-format').value;
            const period = document.getElementById('export-period').value;
            
            let filteredExpenses;
            if (this.currentExportData) {
                filteredExpenses = this.currentExportData.filter(exp => !exp.excluded);
            } else {
                filteredExpenses = this.getFilteredExpenses(period);
            }
            
            if (filteredExpenses.length === 0) {
                alert('Нет данных для экспорта');
                return;
            }
            
            let content, extension;
            
            if (format === 'xlsx') {
                content = this.generateXLSX(filteredExpenses, period);
                extension = 'xlsx';
            } else {
                content = this.generateCSV(filteredExpenses);
                extension = 'csv';
            }
            
            const result = await ipcRenderer.invoke('export-data', content, extension, period);
            
            if (result.success) {
                alert(`Данные успешно экспортированы в файл:\n${result.path}`);
                this.hideExportPreview();
                this.currentExportData = null;
            } else {
                alert('Экспорт отменен');
            }
        } catch (error) {
            console.error('Ошибка экспорта:', error);
            alert('Ошибка при экспорте данных: ' + error.message);
        }
    }

    getFilteredExpenses(period) {
        const now = new Date();
        let filteredExpenses = [...this.data.expenses];
        
        switch (period) {
            case 'current-month':
                const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                filteredExpenses = filteredExpenses.filter(expense => 
                    expense.date && expense.date.startsWith(currentMonth)
                );
                break;
                
            case 'last-month':
                const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                const lastMonthStr = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;
                filteredExpenses = filteredExpenses.filter(expense => 
                    expense.date && expense.date.startsWith(lastMonthStr)
                );
                break;
                
            case 'current-year':
                const currentYear = now.getFullYear().toString();
                filteredExpenses = filteredExpenses.filter(expense => 
                    expense.date && expense.date.startsWith(currentYear)
                );
                break;
                
            case 'custom':
                const dateFrom = document.getElementById('export-date-from').value;
                const dateTo = document.getElementById('export-date-to').value;
                
                if (!dateFrom || !dateTo) {
                    throw new Error('Укажите даты для пользовательского периода');
                }
                
                filteredExpenses = filteredExpenses.filter(expense => {
                    return expense.date && expense.date >= dateFrom && expense.date <= dateTo;
                });
                break;
                
            case 'all':
            default:
                break;
        }
        
        return filteredExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));
    }

    generateXLSX(expenses, period) {
        const XLSX = require('xlsx');
        
        const wb = XLSX.utils.book_new();
        
        const data = [
            ['Дата', 'Сумма', 'Категория']
        ];
        
        expenses.forEach(expense => {
            const date = new Date(expense.date).toLocaleDateString('ru-RU');
            const amount = expense.amount;
            const category = expense.category || 'Без категории';
            
            data.push([date, amount, category]);
        });
        
        const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
        
        data.push([]);
        data.push(['ИТОГО:', totalAmount, '']);
        data.push(['Записей:', expenses.length, '']);
        data.push(['Период:', this.getPeriodDisplayName(period), '']);
        
        const ws = XLSX.utils.aoa_to_sheet(data);
        
        ws['!cols'] = [
            { width: 15 },
            { width: 12 },
            { width: 20 }
        ];
        
        const range = XLSX.utils.decode_range(ws['!ref']);
        const totalRow = range.e.r - 2;
        const totalCell = XLSX.utils.encode_cell({r: totalRow, c: 1});
        
        if (ws[totalCell]) {
            ws[totalCell].s = {
                font: { bold: true, color: { rgb: "4CAF50" } },
                fill: { fgColor: { rgb: "E8F5E8" } }
            };
        }
        
        XLSX.utils.book_append_sheet(wb, ws, 'Расходы');
        
        const categoryTotals = {};
        expenses.forEach(expense => {
            const category = expense.category || 'Без категории';
            categoryTotals[category] = (categoryTotals[category] || 0) + expense.amount;
        });
        
        const analyticsData = [
            ['Категория', 'Сумма', 'Процент от общей суммы']
        ];
        
        Object.entries(categoryTotals)
            .sort(([,a], [,b]) => b - a)
            .forEach(([category, amount]) => {
                const percentage = ((amount / totalAmount) * 100).toFixed(1);
                analyticsData.push([category, amount, `${percentage}%`]);
            });
        
        const analyticsWs = XLSX.utils.aoa_to_sheet(analyticsData);
        analyticsWs['!cols'] = [
            { width: 20 },
            { width: 12 },
            { width: 15 }
        ];
        
        XLSX.utils.book_append_sheet(wb, analyticsWs, 'Аналитика');
        
        return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    }

    generateCSV(expenses) {
        const headers = ['Дата', 'Сумма', 'Категория'];
        const rows = [headers];
        
        expenses.forEach(expense => {
            const date = new Date(expense.date).toLocaleDateString('ru-RU');
            const amount = expense.amount.toString().replace('.', ',');
            const category = expense.category || 'Без категории';
            
            rows.push([date, amount, category]);
        });
        
        return rows.map(row => 
            row.map(cell => `"${cell.toString().replace(/"/g, '""')}"`).join(';')
        ).join('\n');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.financeApp = new FinanceApp();
});