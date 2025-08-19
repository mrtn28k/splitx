// Manage Bills functionality
document.addEventListener('DOMContentLoaded', function() {
    // Initialize the bills management
    setupManageBills();
    
    // Setup event listener for manage bills navigation
    const manageNavBtn = document.getElementById('nav-manage');
    if (manageNavBtn) {
        manageNavBtn.addEventListener('click', function() {
            loadManageBillsList();
        });
    }
});

// Function to setup bills management
function setupManageBills() {
    // Add global functions for bill management
    window.markAsPaid = function(billId, memberEmail) {
        // Get current user
        const currentUser = JSON.parse(localStorage.getItem('splitx_current_user') || localStorage.getItem('splitx_user'));
        if (!currentUser) return;
        
        // Get data from storage
        const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
        const bill = data.bills.find(b => b.id === billId);
        
        if (!bill) {
            alert('Bill not found');
            return;
        }
        
        if (bill.createdBy !== currentUser.email) {
            alert('You can only mark payments for bills you created');
            return;
        }
        
        // Find the member name for confirmation
        const member = data.users?.find(u => u.email === memberEmail);
        const memberName = member ? member.name : memberEmail;
        
        if (confirm(`Mark payment as received from ${memberName}?`)) {
            // Mark the payment as paid
            if (!bill.paid) bill.paid = [];
            if (!bill.paid.includes(memberEmail)) {
                bill.paid.push(memberEmail);
                localStorage.setItem('splitx_data', JSON.stringify(data));
                alert(`Payment from ${memberName} marked as received`);
                loadManageBillsList(); // Refresh the list
                
                // Also refresh bills section if it exists
                if (typeof loadBills === 'function') {
                    loadBills();
                }
            } else {
                alert(`${memberName} has already been marked as paid`);
            }
        }
    };
    
    // Function to delete a bill (only by creator)
    window.deleteBill = function(billId) {
        // Get current user
        const currentUser = JSON.parse(localStorage.getItem('splitx_current_user') || localStorage.getItem('splitx_user'));
        if (!currentUser) return;
        
        // Get data from storage
        const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
        const billIndex = data.bills.findIndex(b => b.id === billId);
        
        if (billIndex === -1) {
            alert('Bill not found');
            return;
        }
        
        const bill = data.bills[billIndex];
        
        if (bill.createdBy !== currentUser.email) {
            alert('You can only delete bills you created');
            return;
        }
        
        if (confirm(`Are you sure you want to delete "${bill.title}"? This action cannot be undone.`)) {
            // Remove from bills array
            data.bills.splice(billIndex, 1);
            
            // Also remove from splits array if it exists
            if (data.splits) {
                const splitIndex = data.splits.findIndex(s => s.id === billId);
                if (splitIndex !== -1) {
                    data.splits.splice(splitIndex, 1);
                }
            }
            
            localStorage.setItem('splitx_data', JSON.stringify(data));
            alert('Bill deleted successfully');
            loadManageBillsList(); // Refresh the list
            
            // Also refresh bills section if it exists
            if (typeof loadBills === 'function') {
                loadBills();
            }
        }
    };
    
    // Function to settle a bill (mark your share as paid)
    window.settleBill = function(billId) {
        // Get current user
        const currentUser = JSON.parse(localStorage.getItem('splitx_current_user') || localStorage.getItem('splitx_user'));
        if (!currentUser) return;
        
        // Get data from storage
        const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
        const bill = data.bills.find(b => b.id === billId);
        
        if (!bill) {
            alert('Bill not found');
            return;
        }
        
        // Check if user has a PIN set
        if (!currentUser.pin) {
            alert('Please set a PIN in your profile settings first');
            return;
        }
        
        // Create modal for settlement with PIN verification
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50';
        modal.innerHTML = `
            <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
                <h3 class="text-xl font-bold mb-4">Settle Bill: ${bill.title || 'Unnamed Bill'}</h3>
                <p class="mb-4 text-gray-600">Your share: ₹${(bill.amount / bill.members.length).toFixed(2)}</p>
                
                <div class="mb-4">
                    <label class="block text-sm font-medium text-gray-700 mb-2">Enter your 4-digit PIN to confirm payment:</label>
                    <input type="password" id="settle-pin" maxlength="4" class="border border-gray-300 rounded-lg px-3 py-2 w-full focus:ring-2 focus:ring-green-500 focus:border-green-500" 
                        placeholder="Enter 4-digit PIN">
                </div>
                
                <div class="flex gap-3 mt-6">
                    <button id="cancel-settle" class="flex-1 border border-gray-300 rounded-lg px-4 py-2 hover:bg-gray-50 transition-colors">Cancel</button>
                    <button id="confirm-settle" class="flex-1 bg-green-500 text-white rounded-lg px-4 py-2 hover:bg-green-600 transition-colors">Confirm Payment</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Focus on PIN input
        setTimeout(() => {
            document.getElementById('settle-pin').focus();
        }, 100);
        
        // Add event listeners
        document.getElementById('cancel-settle').addEventListener('click', () => {
            modal.remove();
        });
        
        document.getElementById('confirm-settle').addEventListener('click', () => {
            const pin = document.getElementById('settle-pin').value;
            
            if (!pin) {
                alert('Please enter your PIN');
                return;
            }
            
            if (pin !== currentUser.pin) {
                alert('Incorrect PIN! Please try again.');
                document.getElementById('settle-pin').value = '';
                document.getElementById('settle-pin').focus();
                return;
            }
            
            // Mark bill as paid for current user
            if (!bill.paid) bill.paid = [];
            if (!bill.paid.includes(currentUser.email)) {
                bill.paid.push(currentUser.email);
            }
            
            localStorage.setItem('splitx_data', JSON.stringify(data));
            modal.remove();
            loadManageBillsList(); // Refresh the list
            
            // Also refresh bills section if it exists
            if (typeof loadBills === 'function') {
                loadBills();
            }
            
            alert('Payment settled successfully!');
        });
        
        // Allow Enter key to confirm
        document.getElementById('settle-pin').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                document.getElementById('confirm-settle').click();
            }
        });
    };
}

// Function to load and display bills in the manage bills section
function loadManageBillsList() {
    const billsList = document.getElementById('billsList');
    if (!billsList) return;
    
    // Get current user
    const currentUser = JSON.parse(localStorage.getItem('splitx_current_user') || localStorage.getItem('splitx_user'));
    if (!currentUser) return;
    
    // Get data from storage
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
    
    // Debug: Log the data
    console.log('Loading manage bills for user:', currentUser.email);
    console.log('Total bills in storage:', data.bills?.length || 0);
    console.log('All bills:', data.bills);
    
    // Ensure bills array exists
    if (!data.bills) data.bills = [];
    
    // Create sample bills if none exist and current user exists
    if (data.bills.length === 0 && currentUser) {
        const sampleBills = [
            {
                id: "sample1_" + Date.now(),
                title: "Restaurant Dinner",
                amount: 1500,
                date: new Date().toISOString(),
                members: [currentUser.email],
                paid: [],
                createdBy: currentUser.email
            },
            {
                id: "sample2_" + Date.now(),
                title: "Grocery Shopping",
                amount: 800,
                date: new Date(Date.now() - 86400000).toISOString(),
                members: [currentUser.email],
                paid: [],
                createdBy: currentUser.email
            }
        ];
        
        data.bills = sampleBills;
        localStorage.setItem('splitx_data', JSON.stringify(data));
        console.log('Created sample bills:', sampleBills);
    }
    
    // Filter bills created by the current user only (for Manage Bills section)
    const relevantBills = data.bills.filter(bill => 
        bill && bill.createdBy === currentUser.email
    );
    
    console.log('Relevant bills for user:', relevantBills.length);
    console.log('Relevant bills:', relevantBills);
    
    if (relevantBills.length === 0) {
        billsList.innerHTML = '<div class="text-center py-8"><i class="fas fa-plus-circle text-4xl text-blue-400 mb-4"></i><p class="text-gray-500 text-lg">No bills created yet</p><p class="text-gray-400 text-sm">Create a split to see it here</p></div>';
        return;
    }
    
    // Sort bills by date (newest first)
    relevantBills.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    
    // Render each bill
    billsList.innerHTML = relevantBills.map(bill => {
        // Ensure paid array exists
        if (!bill.paid) bill.paid = [];
        
        // Determine if current user has paid
        const isPaid = bill.paid.includes(currentUser.email);
        
        // Determine share amount - handle both custom splits and equal splits
        let perPerson;
        if (bill.shares && bill.shares[currentUser.email]) {
            perPerson = bill.shares[currentUser.email];
        } else {
            perPerson = bill.amount / bill.members.length;
        }
        
        return `
            <div class="bg-white rounded-lg shadow-md p-4 mb-4">
                <div class="flex justify-between items-start">
                    <div>
                        <h3 class="font-semibold text-lg">${bill.title || 'Unnamed Bill'}</h3>
                        <p class="text-gray-600">Total: ₹${bill.amount.toFixed(2)}</p>
                        <p class="text-gray-600">Your Share: ₹${perPerson.toFixed(2)}</p>
                        <p class="text-gray-600">Date: ${new Date(bill.date || Date.now()).toLocaleDateString()}</p>
                        <div class="text-sm text-gray-500 mt-1">
                            Created by: ${bill.createdBy === currentUser.email ? 'You' : 
                                data.users?.find(u => u.email === bill.createdBy)?.name || bill.createdBy}
                        </div>
                    </div>
                    <div class="flex flex-col items-end gap-2">
                        ${!isPaid ? `
                            <button onclick="settleBill('${bill.id}')" class="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded text-sm transition-colors">
                                Settle Up
                            </button>
                        ` : `
                            <span class="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                                Paid
                            </span>
                        `}
                        ${bill.createdBy === currentUser.email ? `
                            <button onclick="deleteBill('${bill.id}')" class="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-xs transition-colors">
                                Delete Split
                            </button>
                        ` : ''}
                    </div>
                </div>
                
                ${bill.createdBy === currentUser.email ? `
                    <div class="border-t mt-4 pt-4">
                        <h4 class="font-medium mb-2">Member Payment Status</h4>
                        <div class="space-y-2">
                            ${bill.members.map(email => {
                                const user = data.users?.find(u => u.email === email);
                                const memberPaid = bill.paid.includes(email);
                                
                                // Calculate member share
                                let memberShare;
                                if (bill.shares && bill.shares[email]) {
                                    memberShare = bill.shares[email];
                                } else {
                                    memberShare = bill.amount / bill.members.length;
                                }
                                
                                return `
                                    <div class="flex justify-between items-center">
                                        <div>
                                            <span class="font-medium">${user ? user.name : email}</span>
                                            <span class="${memberPaid ? 'text-green-600' : 'text-red-600'} ml-2 text-sm">
                                                ${memberPaid ? '✓ Paid' : '✗ Unpaid'}
                                            </span>
                                        </div>
                                        <div class="flex items-center gap-2">
                                            <span class="text-gray-600">₹${memberShare.toFixed(2)}</span>
                                            ${!memberPaid && email !== currentUser.email ? `
                                                <button onclick="markAsPaid('${bill.id}', '${email}')" class="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-xs">
                                                    Mark as Paid
                                                </button>
                                            ` : ''}
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');
}

// Export functions to global scope
window.loadManageBillsList = loadManageBillsList;
