// Google Pay-like Split Workflow
const billsplit = {
    members: [], // {email, name}
    selectedMembers: [],
    splitName: '',
    totalAmount: 0,
    splits: {},
    currentStep: 1,

    // Initialize split UI
    init() {
        this.selectedMembers = [];
        this.splitName = '';
        this.totalAmount = 0;
        this.splits = {};
        this.lockedAmounts = new Set(); // Track manually entered amounts
        this.currentStep = 1;
        this.renderStep(1);
        this.loadMembers();
        
        // Reset form fields
        const splitTitleEl = document.getElementById('splitTitle');
        if (splitTitleEl) splitTitleEl.value = '';
        
        const totalAmountEl = document.getElementById('totalAmount');
        if (totalAmountEl) totalAmountEl.value = '';
        
        // Clear split preview
        const splitPreviewEl = document.getElementById('splitPreview');
        if (splitPreviewEl) splitPreviewEl.innerHTML = '';
        
        // Reset radio buttons
        document.querySelectorAll('input[name="splitType"]').forEach(r => r.checked = r.value === 'equal');
        
        // Hide custom split UI
        const customSplitUIEl = document.getElementById('customSplitUI');
        if (customSplitUIEl) customSplitUIEl.classList.add('hidden');
    },

    // Step navigation
    renderStep(step) {
        this.currentStep = step;
        const stepNameEl = document.getElementById('step-name');
        const stepMembersEl = document.getElementById('step-members');
        const stepAmountEl = document.getElementById('step-amount');
        const stepSplitTypeEl = document.getElementById('step-split-type');
        
        if (stepNameEl) stepNameEl.classList.toggle('hidden', step !== 1);
        if (stepMembersEl) stepMembersEl.classList.toggle('hidden', step !== 2);
        if (stepAmountEl) stepAmountEl.classList.toggle('hidden', step !== 3);
        if (stepSplitTypeEl) stepSplitTypeEl.classList.toggle('hidden', step !== 4);
        
        // Update step circles
        document.querySelectorAll('.step-circle').forEach((circle, idx) => {
            if (idx + 1 === step) {
                circle.classList.add('bg-indigo-600', 'text-white');
                circle.classList.remove('bg-gray-300', 'text-gray-600');
            } else {
                circle.classList.remove('bg-indigo-600', 'text-white');
                circle.classList.add('bg-gray-300', 'text-gray-600');
            }
        });
    },

    // Load all users for member selection
    loadMembers() {
        const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
        const currentUser = JSON.parse(localStorage.getItem('splitx_current_user'));
        
        // Filter out inactive users (but include current user for reference)
        this.members = data.users.filter(u => u.role === 'user' && u.active !== false);
        
        const membersList = document.getElementById('membersList');
        if (!membersList) return;
        
        membersList.innerHTML = this.members.map(user => {
            const isCurrentUser = user.email === currentUser.email;
            return `
                <div class="member-item flex items-center gap-3 p-2 rounded-lg border cursor-pointer 
                    ${this.selectedMembers.includes(user.email) ? 'bg-indigo-50 border-indigo-500' : 'bg-white border-gray-200'}" 
                    onclick="billsplit.toggleMember('${user.email}')">
                    <div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                        <i class="fas fa-user"></i>
                    </div>
                    <div>
                        <div class="font-medium">${user.name} ${isCurrentUser ? '(You)' : ''}</div>
                        <div class="text-xs text-gray-500">${user.email}</div>
                    </div>
                    <div class="ml-auto">
                        <input type="checkbox" ${this.selectedMembers.includes(user.email) ? 'checked' : ''} 
                            onclick="event.stopPropagation(); billsplit.toggleMember('${user.email}')">
                    </div>
                </div>
            `;
        }).join('');
        
        this.renderSelectedMembers();
        
        // Enable/disable continue button based on selection
        const continueToAmountBtn = document.getElementById('continueToMembers');
        if (continueToAmountBtn) {
            continueToAmountBtn.disabled = false; // Always allow continuing to member selection
        }
    },

    // Toggle member selection
    toggleMember(email) {
        const idx = this.selectedMembers.indexOf(email);
        if (idx === -1) {
            this.selectedMembers.push(email);
        } else {
            this.selectedMembers.splice(idx, 1);
            delete this.splits[email];
        }
        this.loadMembers();
    },

    // Render selected member tags
    renderSelectedMembers() {
        const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
        const selectedArea = document.getElementById('selectedMembers');
        if (!selectedArea) return;
        
        selectedArea.innerHTML = this.selectedMembers.map(email => {
            const user = data.users.find(u => u.email === email);
            return `
                <span class="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full flex items-center gap-2">
                    ${user ? user.name : email}
                    <button onclick="billsplit.toggleMember('${email}')" class="ml-1 text-indigo-600 hover:text-indigo-800">
                        <i class="fas fa-times"></i>
                    </button>
                </span>`;
        }).join('');
    },

    // Step 1: Save split name and go to members
    continueToMembers() {
        const splitTitleEl = document.getElementById('splitTitle');
        if (!splitTitleEl) return;
        
        this.splitName = splitTitleEl.value.trim();
        if (!this.splitName) {
            alert('Please enter a split name');
            return;
        }
        this.renderStep(2);
    },
    
    // Step 2: Go back to split name
    backToName() {
        this.renderStep(1);
    },

    // Step 2: Continue from members to amount
    continueToAmount() {
        if (this.selectedMembers.length === 0) {
            alert('Please select at least one member');
            return;
        }
        this.renderStep(3);
    },
    
    // Step 3: Go back to members
    backToMembers() {
        this.renderStep(2);
    },

    // Step 3: Save amount and go to split type
    continueToSplit() {
        const totalAmountEl = document.getElementById('totalAmount');
        if (!totalAmountEl) return;
        
        this.totalAmount = parseFloat(totalAmountEl.value) || 0;
        if (!this.totalAmount || this.totalAmount <= 0) {
            alert('Please enter a valid amount');
            return;
        }
        this.renderStep(4);
        this.updateSplitPreview();
    },
    
    // Step 4: Go back to amount
    backToAmount() {
        this.renderStep(3);
    },

    // Update split preview (equal or custom)
    updateSplitPreview() {
        const splitTypeRadio = document.querySelector('input[name="splitType"]:checked');
        if (!splitTypeRadio) return;
        
        const splitType = splitTypeRadio.value;
        const currentUser = JSON.parse(localStorage.getItem('splitx_current_user'));
        const allMembers = [...this.selectedMembers];
        
        // Add current user to the split if not already included
        if (!allMembers.includes(currentUser.email)) {
            allMembers.unshift(currentUser.email);
        }
        
        const splitPreviewEl = document.getElementById('splitPreview');
        const customSplitUIEl = document.getElementById('customSplitUI');
        
        if (!splitPreviewEl || !customSplitUIEl) return;
        
        let html = '';
        
        if (splitType === 'equal') {
            // For equal split - calculate even shares
            const perPerson = this.totalAmount / allMembers.length;
            
            // Display even split and save the amounts
            allMembers.forEach(email => {
                const isCurrentUser = email === currentUser.email;
                const user = isCurrentUser ? { name: 'You (Creator)' } : this.members.find(u => u.email === email) || { name: email };
                html += `
                    <div class='flex justify-between items-center py-2 border-b'>
                        <span class="font-medium">${user.name}</span>
                        <span class="text-indigo-600 font-medium">₹${perPerson.toFixed(2)}</span>
                    </div>`;
                this.splits[email] = perPerson;
            });
            
            customSplitUIEl.classList.add('hidden');
            splitPreviewEl.innerHTML = html;
        } else {
            // For custom split UI - create inputs for custom amounts
            let customHtml = '';
            
            // Initialize with equal splits if not set
            if (Object.keys(this.splits).length === 0) {
                const perPerson = this.totalAmount / allMembers.length;
                allMembers.forEach(email => {
                    this.splits[email] = perPerson;
                });
            }
            
            // Create UI for each member
            allMembers.forEach(email => {
                const isCurrentUser = email === currentUser.email;
                const user = isCurrentUser ? { name: 'You (Creator)' } : this.members.find(u => u.email === email) || { name: email };
                const val = this.splits[email] || (this.totalAmount / allMembers.length);
                
                customHtml += `
                    <div class='flex justify-between items-center py-2 border-b ${isCurrentUser ? "bg-indigo-50 rounded p-2" : ""}'>
                        <span class="font-medium">${user.name}</span>
                        <div class="relative">
                            <span class="absolute left-3 top-1.5 text-gray-500">₹</span>
                            <input type='number' class='custom-amount border rounded px-2 py-1 pl-7 w-24' 
                                value='${val.toFixed(2)}' 
                                onchange='billsplit.updateCustomAmount("${email}", this.value)'>
                        </div>
                    </div>`;
            });
            
            // Add a total summary 
            const currentTotal = Object.values(this.splits).reduce((sum, val) => sum + val, 0);
            const isBalanced = Math.abs(currentTotal - this.totalAmount) < 0.01;
            
            customHtml += `
                <div class="mt-3 pt-3 border-t flex justify-between">
                    <span>Total:</span>
                    <span class="${isBalanced ? 'text-green-600' : 'text-red-600'}">
                        ₹${currentTotal.toFixed(2)} / ₹${this.totalAmount.toFixed(2)}
                    </span>
                </div>`;
            
            customSplitUIEl.innerHTML = customHtml;
            customSplitUIEl.classList.remove('hidden');
            splitPreviewEl.innerHTML = '';
        }
    },

    // Update custom amount for a member and auto-adjust others
    updateCustomAmount(email, value) {
        value = parseFloat(value) || 0;
        this.splits[email] = value;
        
        // Initialize lockedAmounts if not exists
        if (!this.lockedAmounts) {
            this.lockedAmounts = new Set();
        }
        
        // Lock or unlock the amount based on whether user entered a value
        if (value > 0) {
            this.lockedAmounts.add(email);
        } else {
            this.lockedAmounts.delete(email);
        }
        
        // Auto-adjust remaining amounts for unlocked members only
        const currentUser = JSON.parse(localStorage.getItem('splitx_current_user'));
        const allMembers = [...this.selectedMembers];
        if (!allMembers.includes(currentUser.email)) {
            allMembers.unshift(currentUser.email);
        }
        
        // Find members who don't have locked amounts
        const unlockedMembers = allMembers.filter(e => e !== email && !this.lockedAmounts.has(e));
        
        if (unlockedMembers.length > 0) {
            // Calculate total amount already allocated to locked members
            const lockedTotal = Array.from(this.lockedAmounts).reduce((total, lockedEmail) => {
                return total + (this.splits[lockedEmail] || 0);
            }, 0);
            
            // Calculate remaining amount for unlocked members
            const remaining = Math.max(0, this.totalAmount - lockedTotal);
            const perUnlocked = remaining / unlockedMembers.length;
            
            // Update only unlocked members
            unlockedMembers.forEach(e => {
                this.splits[e] = perUnlocked;
                const input = document.querySelector(`input.custom-amount[onchange*='${e}']`);
                if (input) {
                    input.value = perUnlocked.toFixed(2);
                }
            });
        }
        
        // Update the preview to show the new splits
        const splitTypeRadio = document.querySelector('input[name="splitType"]:checked');
        if (splitTypeRadio && splitTypeRadio.value === 'custom') {
            this.updateSplitPreview();
        }
    },

    // Create the split
    createSplit() {
        // Validate split amounts
        const sum = Object.values(this.splits).reduce((a, b) => a + b, 0);
        if (Math.abs(sum - this.totalAmount) > 0.01) {
            alert('Split amounts do not add up to the total amount');
            return;
        }
        
        const currentUser = JSON.parse(localStorage.getItem('splitx_current_user'));
        if (!currentUser) {
            alert('User not logged in');
            return;
        }
        
        const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [], splits: [] };
        
        // Ensure bills array exists
        if (!data.bills) data.bills = [];
        if (!data.splits) data.splits = [];
        
        // Create new bill entry in the correct format for manage-bills
        const newBill = {
            id: Date.now().toString(),
            title: this.splitName,
            amount: this.totalAmount,
            date: new Date().toISOString(),
            members: [currentUser.email, ...this.selectedMembers],
            shares: { ...this.splits }, // Custom split amounts
            paid: [], // Track who has paid
            createdBy: currentUser.email,
            status: 'pending'
        };
        
        // Add to bills array (for manage-bills functionality)
        data.bills.push(newBill);
        
        // Also add to splits array for backward compatibility
        data.splits.push({
            id: newBill.id,
            name: this.splitName,
            totalAmount: this.totalAmount,
            createdBy: currentUser.email,
            createdAt: new Date().toISOString(),
            members: [currentUser.email, ...this.selectedMembers],
            splits: { ...this.splits },
            status: 'pending'
        });
        
        localStorage.setItem('splitx_data', JSON.stringify(data));
        
        // Debug: Log the created bill
        console.log('Created bill:', newBill);
        console.log('Total bills now:', data.bills.length);
        
        alert(`Split "${this.splitName}" created successfully! Total amount: ₹${this.totalAmount}`);
        
        // Reset and go back to manage bills section to see the new bill
        this.init();
        const navManageBtn = document.getElementById('nav-manage');
        if (navManageBtn) {
            navManageBtn.click();
        }
    }
};

// Event listeners for new workflow
document.addEventListener('DOMContentLoaded', () => {
    const sectionSplit = document.getElementById('section-split');
    if (!sectionSplit) return;
    
    // Initialize billsplit
    billsplit.init();
    
    // Step 1 listeners
    const continueToMembersBtn = document.getElementById('continueToMembers');
    if (continueToMembersBtn) {
        continueToMembersBtn.onclick = () => billsplit.continueToMembers();
    }
    
    // Step 2 listeners
    const backToNameBtn = document.getElementById('backToName');
    if (backToNameBtn) {
        backToNameBtn.onclick = () => billsplit.backToName();
    }
    
    const continueToAmountBtn = document.getElementById('continueToAmount');
    if (continueToAmountBtn) {
        continueToAmountBtn.onclick = () => billsplit.continueToAmount();
    }
    
    // Step 3 listeners
    const backToMembersBtn = document.getElementById('backToMembers');
    if (backToMembersBtn) {
        backToMembersBtn.onclick = () => billsplit.backToMembers();
    }
    
    const continueToSplitBtn = document.getElementById('continueToSplit');
    if (continueToSplitBtn) {
        continueToSplitBtn.onclick = () => billsplit.continueToSplit();
    }
    
    // Step 4 listeners
    const backToAmountBtn = document.getElementById('backToAmount');
    if (backToAmountBtn) {
        backToAmountBtn.onclick = () => billsplit.backToAmount();
    }
    
    // Setup radio button listeners
    document.querySelectorAll('input[name="splitType"]').forEach(r => {
        r.onchange = () => billsplit.updateSplitPreview();
    });
    
    const createSplitBtn = document.getElementById('createSplitBtn');
    if (createSplitBtn) {
        createSplitBtn.onclick = () => billsplit.createSplit();
    }
    
    const totalAmountInput = document.getElementById('totalAmount');
    if (totalAmountInput) {
        totalAmountInput.oninput = () => {
            // Store the total amount when it changes
            billsplit.totalAmount = parseFloat(totalAmountInput.value) || 0;
            
            // If we're on step 4, update the split preview
            const stepSplitTypeEl = document.getElementById('step-split-type');
            if (stepSplitTypeEl && !stepSplitTypeEl.classList.contains('hidden')) {
                billsplit.updateSplitPreview();
            }
        };
    }
    
    const splitTitleInput = document.getElementById('splitTitle');
    if (splitTitleInput) {
        splitTitleInput.oninput = e => billsplit.splitName = e.target.value;
    }
    
    // Create a loadBillsList function if it doesn't exist
    if (typeof window.loadBillsList !== 'function') {
        window.loadBillsList = function() {
            const billsList = document.getElementById('billsList');
            if (billsList) {
                const data = JSON.parse(localStorage.getItem('splitx_data')) || { splits: [] };
                const currentUser = JSON.parse(localStorage.getItem('splitx_current_user'));
                
                const myBills = data.splits.filter(split => 
                    split.createdBy === currentUser.email || 
                    (split.members && split.members.includes(currentUser.email))
                );
                
                if (myBills.length === 0) {
                    billsList.innerHTML = '<p class="text-center text-gray-500 py-8">No bills found</p>';
                } else {
                    billsList.innerHTML = myBills.map(bill => `
                        <div class="border rounded-lg p-4 space-y-2">
                            <div class="flex justify-between items-start">
                                <div>
                                    <h3 class="font-medium">${bill.name}</h3>
                                    <p class="text-sm text-gray-500">Created on: ${new Date(bill.createdAt).toLocaleDateString()}</p>
                                </div>
                                <div class="text-xl font-bold">₹${bill.totalAmount.toFixed(2)}</div>
                            </div>
                            <div class="text-sm text-gray-700">Status: ${bill.status}</div>
                        </div>
                    `).join('');
                }
            }
        };
    }
});

    // Validate current step

