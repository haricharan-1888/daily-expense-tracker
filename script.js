
// ======================================
// DAILY EXPENSE TRACKER
// USER-WISE DATA MANAGEMENT
// ======================================

// Get logged-in user
const loggedInUserForData = JSON.parse(
    localStorage.getItem("loggedInUser")
);

const userEmail = loggedInUserForData?.email
    ? loggedInUserForData.email.toLowerCase()
    : "guest";

// Create separate storage keys for each user
const expensesKey = "expenses_" + encodeURIComponent(userEmail);
const budgetKey = "budget_" + encodeURIComponent(userEmail);

// ======================================
// LOAD USER DATA
// ======================================

// Load expenses
let savedExpenses = localStorage.getItem(expensesKey);

// Migrate previous expenses for the first user
if (savedExpenses === null) {
    const oldExpenses = localStorage.getItem("expenses");

    if (oldExpenses !== null) {
        savedExpenses = oldExpenses;
        localStorage.setItem(expensesKey, oldExpenses);
        localStorage.removeItem("expenses");
    }
}

let expenses = savedExpenses
    ? JSON.parse(savedExpenses)
    : [];

// Load budget
let savedBudget = localStorage.getItem(budgetKey);

if (savedBudget === null) {
    const oldBudget = localStorage.getItem("budget");

    if (oldBudget !== null) {
        savedBudget = oldBudget;
        localStorage.setItem(budgetKey, oldBudget);
        localStorage.removeItem("budget");
    }
}

let monthlyBudget = savedBudget !== null
    ? Number(savedBudget)
    : 2000;

let editingIndex = -1;

// Chart variables
let expensePieChart = null;
let monthlyExpenseChart = null;

// ======================================
// GET HTML ELEMENTS
// ======================================

const expenseForm = document.getElementById("expenseForm");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const totalExpenseElement = document.getElementById("totalExpense");
const totalTransactionsElement = document.getElementById("totalTransactions");
const remainingBudgetElement = document.getElementById("remainingBudget");

const budgetInput = document.getElementById("budget");
const saveBudgetButton = document.getElementById("saveBudget");

const expenseList = document.getElementById("expenseList");
const emptyMessage = document.getElementById("emptyMessage");

const categoryChart = document.getElementById("categoryChart");

const searchExpense = document.getElementById("searchExpense");
const filterCategory = document.getElementById("filterCategory");
const filterDate = document.getElementById("filterDate");
const clearFiltersButton = document.getElementById("clearFilters");

const exportCSVButton = document.getElementById("exportCSV");

// Today's date
const today = new Date().toISOString().split("T")[0];

// Set default date
if (dateInput && !dateInput.value) {
    dateInput.value = today;
}

// Display saved budget
if (budgetInput) {
    budgetInput.value = monthlyBudget;
}

// ======================================
// SAVE USER DATA
// ======================================

function saveData() {
    localStorage.setItem(
        expensesKey,
        JSON.stringify(expenses)
    );

    localStorage.setItem(
        budgetKey,
        monthlyBudget
    );
}

// ======================================
// GET CURRENT MONTH EXPENSES
// ======================================

function getMonthlyExpenses() {
    const currentMonth = new Date()
        .toISOString()
        .slice(0, 7);

    return expenses.filter(expense =>
        expense.date.slice(0, 7) === currentMonth
    );
}

// ======================================
// UPDATE DASHBOARD
// ======================================

function updateDashboard() {
    const monthlyExpenses = getMonthlyExpenses();

    const total = monthlyExpenses.reduce(
        (sum, expense) =>
            sum + Number(expense.amount),
        0
    );

    const remaining = monthlyBudget - total;

    if (totalExpenseElement) {
        totalExpenseElement.textContent =
            "₹" + total.toFixed(2);
    }

    if (totalTransactionsElement) {
        totalTransactionsElement.textContent =
            monthlyExpenses.length;
    }

    if (remainingBudgetElement) {
        remainingBudgetElement.textContent =
            "₹" + remaining.toFixed(2);
    }

    updateCategoryChart();
    updatePieChart();
    updateMonthlyExpenseChart();
}

// ======================================
// CATEGORY ANALYSIS
// ======================================

function updateCategoryChart() {
    if (!categoryChart) return;

    const monthlyExpenses = getMonthlyExpenses();

    const categoryTotals = {};

    monthlyExpenses.forEach(expense => {
        const category = expense.category;

        categoryTotals[category] =
            (categoryTotals[category] || 0) +
            Number(expense.amount);
    });

    categoryChart.innerHTML = "";

    const categories = Object.keys(categoryTotals);

    if (categories.length === 0) {
        categoryChart.innerHTML =
            "<p>No expenses this month.</p>";
        return;
    }

    const maxAmount = Math.max(
        ...Object.values(categoryTotals)
    );

    categories.forEach(category => {
        const amount = categoryTotals[category];

        const percentage =
            (amount / maxAmount) * 100;

        const categoryItem = document.createElement("div");

        categoryItem.className = "category-item";

        categoryItem.innerHTML = `
            <div class="category-info">
                <span>${escapeHTML(category)}</span>
                <span>₹${amount.toFixed(2)}</span>
            </div>

            <div class="category-bar">
                <div class="category-progress"
                     style="width: ${percentage}%">
                </div>
            </div>
        `;

        categoryChart.appendChild(categoryItem);
    });
}

// ======================================
// PREVENT HTML INJECTION
// ======================================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// ======================================
// DISPLAY EXPENSES
// ======================================

function displayExpenses() {
    if (!expenseList) return;

    expenseList.innerHTML = "";

    const searchText = searchExpense
        ? searchExpense.value.toLowerCase().trim()
        : "";

    const selectedCategory = filterCategory
        ? filterCategory.value
        : "";

    const selectedDate = filterDate
        ? filterDate.value
        : "";

    const filteredExpenses = expenses
        .map((expense, index) => ({
            ...expense,
            originalIndex: index
        }))
        .filter(expense => {
            const matchesSearch =
                expense.description.toLowerCase()
                    .includes(searchText);

            const matchesCategory =
                !selectedCategory ||
                expense.category === selectedCategory;

            const matchesDate =
                !selectedDate ||
                expense.date === selectedDate;

            return matchesSearch &&
                matchesCategory &&
                matchesDate;
        });

    if (filteredExpenses.length === 0) {
        if (emptyMessage) {
            emptyMessage.style.display = "block";
        }
        return;
    }

    if (emptyMessage) {
        emptyMessage.style.display = "none";
    }

    filteredExpenses.forEach(expense => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(expense.description)}</td>
            <td>${escapeHTML(expense.category)}</td>
            <td>${escapeHTML(expense.date)}</td>
            <td>₹${Number(expense.amount).toFixed(2)}</td>

            <td>
                <button class="edit-btn"
                        data-index="${expense.originalIndex}">
                    Edit
                </button>

                <button class="delete-btn"
                        data-index="${expense.originalIndex}">
                    Delete
                </button>
            </td>
        `;

        expenseList.appendChild(row);
    });
}

// ======================================
// REFRESH ALL REPORTS
// ======================================

function refreshReports() {
    updateDashboard();

    if (typeof updateMonthlyReport === "function") {
        updateMonthlyReport();
    }
}

// ======================================
// ADD AND UPDATE EXPENSE
// ======================================

if (expenseForm) {
    expenseForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const description =
            descriptionInput.value.trim();

        const amount =
            Number(amountInput.value);

        const category =
            categoryInput.value;

        const date =
            dateInput.value;

        if (
            !description ||
            !category ||
            !date ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            alert("Please enter valid expense details.");
            return;
        }

        const expenseData = {
            description,
            amount,
            category,
            date
        };

        if (editingIndex === -1) {
            expenses.push(expenseData);

            alert("Expense added successfully!");
        } else {
            expenses[editingIndex] = expenseData;

            alert("Expense updated successfully!");

            editingIndex = -1;
            resetSubmitButton();
        }

        saveData();

        expenseForm.reset();

        dateInput.value = today;

        displayExpenses();
        refreshReports();
    });
}

// ======================================
// EDIT EXPENSE
// ======================================

function editExpense(index) {
    const expense = expenses[index];

    if (!expense) return;

    editingIndex = index;

    descriptionInput.value = expense.description;
    amountInput.value = expense.amount;
    categoryInput.value = expense.category;
    dateInput.value = expense.date;

    const submitButton = expenseForm.querySelector(
        'button[type="submit"], input[type="submit"]'
    );

    if (submitButton) {
        if (submitButton.tagName === "INPUT") {
            submitButton.value = "Update Expense";
        } else {
            submitButton.textContent = "Update Expense";
        }
    }

    expenseForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

// ======================================
// RESET SUBMIT BUTTON
// ======================================

function resetSubmitButton() {
    if (!expenseForm) return;

    const submitButton = expenseForm.querySelector(
        'button[type="submit"], input[type="submit"]'
    );

    if (submitButton) {
        if (submitButton.tagName === "INPUT") {
            submitButton.value = "Add Expense";
        } else {
            submitButton.textContent = "Add Expense";
        }
    }
}

// ======================================
// RESET FORM
// ======================================

if (expenseForm) {
    expenseForm.addEventListener("reset", function() {
        editingIndex = -1;
        resetSubmitButton();
    });
}

// ======================================
// DELETE EXPENSE
// ======================================

function deleteExpense(index) {
    if (!expenses[index]) return;

    const confirmDelete = confirm(
        "Are you sure you want to delete this expense?"
    );

    if (!confirmDelete) return;

    expenses.splice(index, 1);

    if (editingIndex === index) {
        editingIndex = -1;
        expenseForm.reset();
        resetSubmitButton();
    } else if (editingIndex > index) {
        editingIndex--;
    }

    saveData();

    displayExpenses();
    refreshReports();
}

// ======================================
// EDIT AND DELETE BUTTON EVENTS
// ======================================

if (expenseList) {
    expenseList.addEventListener("click", function(event) {
        const editButton =
            event.target.closest(".edit-btn");

        const deleteButton =
            event.target.closest(".delete-btn");

        if (editButton) {
            const index =
                Number(editButton.dataset.index);

            editExpense(index);
        }

        if (deleteButton) {
            const index =
                Number(deleteButton.dataset.index);

            deleteExpense(index);
        }
    });
}

// ======================================
// SAVE MONTHLY BUDGET
// ======================================

if (saveBudgetButton) {
    saveBudgetButton.addEventListener("click", function() {
        const newBudget = Number(budgetInput.value);

        if (
            !Number.isFinite(newBudget) ||
            newBudget < 0
        ) {
            alert("Please enter a valid budget.");
            return;
        }

        monthlyBudget = newBudget;

        saveData();
        updateDashboard();

        alert("Monthly budget saved successfully!");
    });
}

// ======================================
// SEARCH EXPENSES
// ======================================

if (searchExpense) {
    searchExpense.addEventListener(
        "input",
        displayExpenses
    );
}

// ======================================
// FILTER BY CATEGORY
// ======================================

if (filterCategory) {
    filterCategory.addEventListener(
        "change",
        displayExpenses
    );
}

// ======================================
// FILTER BY DATE
// ======================================

if (filterDate) {
    filterDate.addEventListener(
        "change",
        displayExpenses
    );
}

// ======================================
// CLEAR FILTERS
// ======================================

if (clearFiltersButton) {
    clearFiltersButton.addEventListener("click", function() {
        if (searchExpense) searchExpense.value = "";
        if (filterCategory) filterCategory.value = "";
        if (filterDate) filterDate.value = "";

        displayExpenses();
    });
}

// ======================================
// EXPORT USER EXPENSES TO CSV
// ======================================

if (exportCSVButton) {
    exportCSVButton.addEventListener("click", function() {
        if (expenses.length === 0) {
            alert("No expenses available to export.");
            return;
        }

        const headers = [
            "Description",
            "Category",
            "Date",
            "Amount"
        ];

        const rows = expenses.map(expense => [
            expense.description,
            expense.category,
            expense.date,
            expense.amount
        ]);

        function csvValue(value) {
            return '"' +
                String(value).replace(/"/g, '""') +
                '"';
        }

        const csvContent = [
            headers.map(csvValue).join(","),
            ...rows.map(row =>
                row.map(csvValue).join(",")
            )
        ].join("\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const downloadLink =
            document.createElement("a");

        downloadLink.href = url;
        downloadLink.download = "Daily_Expense_Report.csv";

        document.body.appendChild(downloadLink);

        downloadLink.click();

        document.body.removeChild(downloadLink);

        URL.revokeObjectURL(url);
    });
}

// ======================================
// CATEGORY-WISE PIE CHART
// ======================================

function updatePieChart() {
    const canvas =
        document.getElementById("expensePieChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    const monthlyExpenses = getMonthlyExpenses();

    const categoryTotals = {};

    monthlyExpenses.forEach(expense => {
        categoryTotals[expense.category] =
            (categoryTotals[expense.category] || 0) +
            Number(expense.amount);
    });

    const categories = Object.keys(categoryTotals);
    const amounts = Object.values(categoryTotals);

    if (expensePieChart) {
        expensePieChart.destroy();
    }

    if (categories.length === 0) {
        const context = canvas.getContext("2d");
        context.clearRect(0, 0, canvas.width, canvas.height);
        return;
    }

    expensePieChart = new Chart(canvas, {
        type: "pie",

        data: {
            labels: categories,

            datasets: [{
                data: amounts,

                backgroundColor: [
                    "#3498db",
                    "#e74c3c",
                    "#2ecc71",
                    "#f1c40f",
                    "#9b59b6",
                    "#e67e22",
                    "#1abc9c"
                ],

                borderWidth: 2,
                borderColor: "#ffffff"
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom"
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.label +
                                ": ₹" +
                                context.parsed.toFixed(2);
                        }
                    }
                }
            }
        }
    });
}

// ======================================
// MONTHLY SPENDING COMPARISON
// ======================================

function updateMonthlyExpenseChart() {
    const canvas =
        document.getElementById("monthlyExpenseChart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    const monthlyTotals = {};

    expenses.forEach(expense => {
        const month = expense.date.slice(0, 7);

        monthlyTotals[month] =
            (monthlyTotals[month] || 0) +
            Number(expense.amount);
    });

    const months = Object.keys(monthlyTotals)
        .sort()
        .slice(-6);

    const amounts = months.map(
        month => monthlyTotals[month]
    );

    const labels = months.map(month => {
        const [year, monthNumber] = month.split("-");

        return new Date(
            Number(year),
            Number(monthNumber) - 1
        ).toLocaleString("en-IN", {
            month: "short",
            year: "numeric"
        });
    });

    if (monthlyExpenseChart) {
        monthlyExpenseChart.destroy();
    }

    if (months.length === 0) {
        const context = canvas.getContext("2d");
        context.clearRect(0, 0, canvas.width, canvas.height);
        return;
    }

    monthlyExpenseChart = new Chart(canvas, {
        type: "bar",

        data: {
            labels: labels,

            datasets: [{
                label: "Monthly Expenses (₹)",
                data: amounts,
                backgroundColor: "#3498db",
                borderRadius: 6
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            scales: {
                y: {
                    beginAtZero: true,

                    title: {
                        display: true,
                        text: "Amount (₹)"
                    }
                },

                x: {
                    title: {
                        display: true,
                        text: "Months"
                    }
                }
            }
        }
    });
}

// ======================================
// INITIAL DISPLAY
// ======================================

saveData();

displayExpenses();

updateDashboard();
