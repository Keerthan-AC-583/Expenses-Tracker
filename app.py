from flask import Flask, render_template, request, redirect, url_for, session, jsonify

app = Flask(__name__)
app.secret_key = 'your_secret_key_here'  # Change this to a random secret key in production


# ------------------------------------------------------------------ #
# Routes                                                              #
# ------------------------------------------------------------------ #

@app.route("/")
def landing():
    return render_template("landing.html")


@app.route("/register", methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        # Placeholder: In a real app, save user to database
        return redirect(url_for('login'))
    return render_template("register.html")


@app.route("/login", methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        # Placeholder: In a real app, authenticate user
        return redirect(url_for('profile'))
    return render_template("login.html")


# ------------------------------------------------------------------ #
# Placeholder routes — students will implement these                  #
# ------------------------------------------------------------------ #

@app.route("/logout")
def logout():
    return "Logout — coming in Step 3"


@app.route("/profile")
def profile():
    expenses = session.get('expenses', [])
    total = sum(exp['amount'] for exp in expenses)
    return render_template("profile.html", expenses=expenses, total=total)


@app.route("/expenses/add", methods=['GET', 'POST'])
def add_expense():
    if request.method == 'POST':
        description = request.form.get('description')
        amount = float(request.form.get('amount', 0))
        category = request.form.get('category', 'Other')
        if description and amount > 0:
            expenses = session.get('expenses', [])
            expense_obj = {
                'id': len(expenses),
                'description': description, 
                'amount': amount,
                'category': category
            }
            expenses.append(expense_obj)
            session['expenses'] = expenses
            session.modified = True  # Ensure session is saved
            total = sum(exp['amount'] for exp in expenses)
            return jsonify({'success': True, 'expenses': expenses, 'total': total})
        return jsonify({'success': False, 'error': 'Invalid data'})
    return render_template("add_expense.html")


@app.route("/expenses/<int:id>/edit")
def edit_expense(id):
    return "Edit expense — coming in Step 8"


@app.route("/expenses/<int:id>/delete", methods=['POST'])
def delete_expense(id):
    expenses = session.get('expenses', [])
    if 0 <= id < len(expenses):
        expenses.pop(id)
        # Reindex remaining expenses
        for i, exp in enumerate(expenses):
            exp['id'] = i
        session['expenses'] = expenses
        session.modified = True
        total = sum(exp['amount'] for exp in expenses)
        return jsonify({'success': True, 'expenses': expenses, 'total': total})
    return jsonify({'success': False, 'error': 'Expense not found'})


@app.route("/api/expenses")
def get_expenses():
    """API endpoint to fetch all expenses"""
    expenses = session.get('expenses', [])
    total = sum(exp['amount'] for exp in expenses)
    return jsonify({'expenses': expenses, 'total': total})


if __name__ == "__main__":
    app.run(debug=True, port=5001)
