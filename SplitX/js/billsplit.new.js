/* Bill Split Functionality */
window.billsplit = {
    selectedMembers: [],
    currentStep: 1,
    customSplitAmounts: {},
    currentBillId: null,

    // Initialize bill creation
    init() {
        this.selectedMembers = [];
        this.currentStep = 1;
        this.customSplitAmounts = {};
        this.currentBillId = null;
        
        this.updateStepCircles();
        document.querySelectorAll('.step-content').forEach(el => el.classList.add('hidden'));
        document.getElementById('step-bill-info').classList.remove('hidden');
    },

    // Handle step navigation
    goToStep(step) {
        if (step < 1 || step > 3) return;
        
        if (step > this.currentStep && !this.validateCurrentStep()) return;
        
        this.currentStep = step;
        this.updateStepCircles();
        
        document.querySelectorAll('.step-content').forEach(el => el.classList.add('hidden'));
        const stepMap = {
            1: 'step-bill-info',
            2: 'step-members',
            3: 'step-amount'
        };
        document.getElementById(stepMap[step]).classList.remove('hidden');
        
        if (step === 2) this.loadMemberList();
        if (step === 3) this.updateSplitPreview();
    },

    // Validate current step
    validateCurrentStep() {
        switch(this.currentStep) {
            case 1:
                const splitName = document.getElementById('splitName').value.trim();
                if (!splitName) {
                    alert('Please enter a bill name');
                    return false;
                }
                return true;
                
            case 2:
                if (this.selectedMembers.length === 0) {
                    alert('Please select at least one member');
                    return false;
                }
                return true;
                
            case 3:
                const amount = parseFloat(document.getElementById('totalAmount').value);
                if (!amount || amount <= 0) {
                    alert('Please enter a valid amount');
                    return false;
                }
                return true;
        }
        return true;
    },

    // Update step circles UI
    updateStepCircles() {
        document.querySelectorAll('.step-circle').forEach((circle, index) => {
            const step = index + 1;
            if (step === this.currentStep) {
                circle.classList.remove('bg-gray-300', 'text-gray-600');
                circle.classList.add('bg-indigo-600', 'text-white');
            } else if (step < this.currentStep) {
                circle.classList.remove('bg-gray-300', 'text-gray-600');
                circle.classList.add('bg-green-500', 'text-white');
                circle.innerHTML = '<i class="fas fa-check"></i>';
            } else {
                circle.classList.remove('bg-indigo-600', 'text-white', 'bg-green-500');
                circle.classList.add('bg-gray-300', 'text-gray-600');
                circle.textContent = step;
            }
        });
    },

    // Load member list with checkboxes
    loadMemberList() {
        const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
        const memberList = document.getElementById('memberList');
        
        memberList.innerHTML = data.users
            .filter(user => user.role === 'user' && user.active !== false && user.email !== currentUser.email)
            .map(user => `
                <div class="flex items-center p-2 hover:bg-gray-50 rounded-lg">
                    <input type="checkbox" 
                           id="member-${user.email}" 
                           value="${user.email}"
                           ${this.selectedMembers.includes(user.email) ? 'checked' : ''}
                           onchange="billsplit.toggleMember(this)"
                           class="w-4 h-4 text-indigo-600 rounded">
                    <label for="member-${user.email}" class="ml-3 cursor-pointer flex-1">
                        <div class="font-medium">${user.name}</div>
                        <div class="text-sm text-gray-500">${user.email}</div>
                    </label>
                </div>
            `).join('');
    },

    // Toggle member selection
    toggleMember(checkbox) {
        if (checkbox.checked) {
            this.selectedMembers.push(checkbox.value);
        } else {
            this.selectedMembers = this.selectedMembers.filter(email => email !== checkbox.value);
        }
    },

    // Show split preview
    updateSplitPreview() {
        const splitPreview = document.getElementById('splitPreview');
        const totalAmount = parseFloat(document.getElementById('totalAmount').value) || 0;
        
        if (!totalAmount || this.selectedMembers.length === 0) return;

        const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
        const perPerson = totalAmount / (this.selectedMembers.length + 1);
        
        const amounts = Object.keys(this.customSplitAmounts).length > 0 ? 
            this.customSplitAmounts : {
                [currentUser.email]: perPerson,
                ...Object.fromEntries(this.selectedMembers.map(email => [email, perPerson]))
            };

        splitPreview.innerHTML = `
            <div class="space-y-3">
                ${Object.entries(amounts).map(([email, amount]) => {
                    const user = email === currentUser.email ? 
                        { name: currentUser.name + ' (You)' } : 
                        data.users.find(u => u.email === email);
                    return `
                        <div class="flex justify-between items-center py-2">
                            <span class="font-medium">${user?.name || email}</span>
                            <span>₹${amount.toFixed(2)}</span>
                        </div>
                    `;
                }).join('')}
                <div class="flex justify-between items-center pt-3 border-t mt-2">
                    <span class="font-medium">Total</span>
                    <span class="font-medium">₹${totalAmount.toFixed(2)}</span>
                </div>
            </div>
        `;
    },

    // Create final bill
    async createBill() {
        if (!this.validateCurrentStep()) return;
        
        const billData = {
            id: Date.now().toString(),
            name: document.getElementById('splitName').value.trim(),
            amount: parseFloat(document.getElementById('totalAmount').value),
            creator: currentUser.email,
            members: [currentUser.email, ...this.selectedMembers],
            splits: {},
            status: 'pending',
            created: new Date().toISOString()
        };

        // Calculate splits
        if (Object.keys(this.customSplitAmounts).length > 0) {
            billData.splits = this.customSplitAmounts;
        } else {
            const perPerson = billData.amount / (this.selectedMembers.length + 1);
            billData.splits = {
                [currentUser.email]: perPerson,
                ...Object.fromEntries(this.selectedMembers.map(email => [email, perPerson]))
            };
        }

        // Add payment status for each member
        billData.payments = Object.fromEntries(
            Object.keys(billData.splits).map(email => [email, 'pending'])
        );

        // Save to local storage
        const data = JSON.parse(localStorage.getItem('splitx_data')) || {};
        if (!data.bills) data.bills = [];
        data.bills.push(billData);
        localStorage.setItem('splitx_data', JSON.stringify(data));

        // Show success message and redirect to manage bills
        alert('Bill created successfully!');
        document.querySelector('#nav-manage').click();
    }
};

// Load bills list
window.loadBillsList = function() {
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
    const billsList = document.getElementById('billsList');
    
    const myBills = data.bills.filter(bill => 
        bill.creator === currentUser.email || bill.members.includes(currentUser.email)
    );

    billsList.innerHTML = myBills.length ? myBills.map(bill => {
        return `
        <div class="border rounded-lg p-4 space-y-4">
            <div class="flex justify-between items-start">
                <div>
                    <h3 class="font-medium text-lg">${bill.name}</h3>
                    <p class="text-sm text-gray-500">Created by: ${
                        bill.creator === currentUser.email ? 'You' : 
                        data.users.find(u => u.email === bill.creator)?.name || bill.creator
                    }</p>
                </div>
                <div class="text-right">
                    <div class="font-medium">₹${bill.amount.toFixed(2)}</div>
                    <div class="text-sm text-gray-500">Your share: ₹${bill.splits[currentUser.email]?.toFixed(2) || '0.00'}</div>
                </div>
            </div>

            <div class="border-t pt-4">
                <h4 class="font-medium mb-2">Members & Status</h4>
                <div class="space-y-2">
                    ${Object.entries(bill.splits).map(([email, amount]) => {
                        const user = email === currentUser.email ? 
                            { name: 'You' } : 
                            data.users.find(u => u.email === email);
                        const status = bill.payments[email];
                        let actionBtn = '';
                        // If current user is creator, can mark others as paid
                        if (bill.creator === currentUser.email && email !== currentUser.email && status !== 'paid') {
                            actionBtn = `<button onclick="markAsPaid('${bill.id}', '${email}')"
                                class="text-sm px-3 py-1 rounded bg-gray-100 hover:bg-gray-200">Mark as Paid</button>`;
                        }
                        // If current user is this member, can settle/pay if not paid
                        if (email === currentUser.email && status !== 'paid') {
                            actionBtn = `<button onclick="settleBill('${bill.id}')"
                                class="text-sm px-3 py-1 rounded bg-green-600 text-white hover:bg-green-700">Settle</button>`;
                        }
                        return `
                            <div class="flex justify-between items-center">
                                <div class="flex items-center gap-2">
                                    <span>${user?.name || email}</span>
                                    <span class="text-sm px-2 py-0.5 rounded ${
                                        status === 'paid' ? 'bg-green-100 text-green-700' :
                                        'bg-yellow-100 text-yellow-700'
                                    }">${status}</span>
                                </div>
                                <div class="flex items-center gap-2">
                                    <span>₹${amount.toFixed(2)}</span>
                                    ${actionBtn}
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        </div>
        `;
    }).join('') : '<p class="text-gray-500 text-center py-8">No bills found</p>';
};

// Mark a bill as paid
window.markAsPaid = function(billId, memberEmail) {
    const data = JSON.parse(localStorage.getItem('splitx_data'));
    const bill = data.bills.find(b => b.id === billId);
    
    if (bill && bill.creator === currentUser.email) {
        bill.payments[memberEmail] = 'paid';
        localStorage.setItem('splitx_data', JSON.stringify(data));
        loadBillsList();
    }
};

// Settle a bill
window.settleBill = function(billId) {
    const data = JSON.parse(localStorage.getItem('splitx_data'));
    const bill = data.bills.find(b => b.id === billId);
    
    if (bill) {
        bill.payments[currentUser.email] = 'paid';
        localStorage.setItem('splitx_data', JSON.stringify(data));
        alert('Payment marked as settled!');
        loadBillsList();
    }
};

// Initialize event listeners
document.addEventListener('DOMContentLoaded', () => {
    // Step navigation
    document.getElementById('nextToMembers').addEventListener('click', () => billsplit.goToStep(2));
    document.getElementById('nextToAmount').addEventListener('click', () => billsplit.goToStep(3));
    document.querySelectorAll('.prev-step').forEach(btn => 
        btn.addEventListener('click', () => billsplit.goToStep(billsplit.currentStep - 1))
    );

    // Create bill button
    document.getElementById('createSplitBtn').addEventListener('click', () => billsplit.createBill());

    // Update preview when amount changes
    document.getElementById('totalAmount').addEventListener('input', () => billsplit.updateSplitPreview());
    
    // Navigation between sections
    document.getElementById('nav-split').addEventListener('click', () => {
        document.querySelectorAll('section').forEach(s => s.classList.add('hidden'));
        document.getElementById('split-section').classList.remove('hidden');
        billsplit.init();
    });
    
    document.getElementById('nav-manage').addEventListener('click', () => {
        document.querySelectorAll('section').forEach(s => s.classList.add('hidden'));
        document.getElementById('manage-section').classList.remove('hidden');
        loadBillsList();
    });
});
