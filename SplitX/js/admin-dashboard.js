// admin-dashboard.js - Enhanced admin dashboard functionality

// Check admin authentication on page load
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in
    const userJson = localStorage.getItem('splitx_current_user');
    if (!userJson) {
        window.location.href = 'login.html';
        return;
    }

    // Verify admin role
    const user = JSON.parse(userJson);
    if (user.role !== 'admin') {
        window.location.href = 'user.html';
        return;
    }
});

function updateDashboardStats() {
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [], users: [] };
    
    // Count pending splits
    const pendingSplits = data.bills.filter(bill => {
        return bill.members.some(member => !bill.paid || !bill.paid.includes(member));
    });
    
    // Calculate total pending amount
    const totalPending = pendingSplits.reduce((sum, bill) => sum + parseFloat(bill.amount || 0), 0);
    
    // Count active users
    const activeUsers = data.users.filter(user => user.active !== false).length;
    
    // Update stats
    document.getElementById('pending-splits-count').textContent = pendingSplits.length;
    document.getElementById('total-amount-pending').textContent = `₹${totalPending.toFixed(2)}`;
    document.getElementById('active-users-count').textContent = activeUsers;
    
    // Update recent activity
    updateRecentActivity();
    
    // Update pending splits view
    updatePendingSplits();
}

function updateRecentActivity() {
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [], users: [] };
    const activityDiv = document.getElementById('recent-activity');
    
    // Combine bills and messages for timeline
    let activities = [];
    
    // Add bills to activities
    data.bills.forEach(bill => {
        activities.push({
            type: 'bill',
            date: new Date(bill.date),
            data: bill
        });
        
        if (bill.paid) {
            bill.paid.forEach(userEmail => {
                activities.push({
                    type: 'payment',
                    date: new Date(bill.date), // Ideally, store payment date separately
                    data: {
                        billId: bill.id,
                        userEmail,
                        amount: bill.customAmounts ? bill.customAmounts[userEmail] : bill.amount / bill.members.length
                    }
                });
            });
        }
    });
    
    // Add group messages to activities
    const adminGroups = data.adminGroups || [];
    adminGroups.forEach(group => {
        group.messages.forEach(msg => {
            activities.push({
                type: 'message',
                date: new Date(msg.timestamp),
                data: {
                    groupName: group.name,
                    sender: msg.sender,
                    text: msg.text
                }
            });
        });
    });
    
    // Sort by date, most recent first
    activities.sort((a, b) => b.date - a.date);
    
    // Display recent activities
    activityDiv.innerHTML = activities.slice(0, 10).map(activity => {
        const date = activity.date.toLocaleDateString() + ' ' + activity.date.toLocaleTimeString();
        
        switch (activity.type) {
            case 'bill':
                return `
                    <div class="flex items-start space-x-3 p-3 bg-blue-50 rounded">
                        <div class="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white">
                            <i class="fas fa-file-invoice"></i>
                        </div>
                        <div class="flex-1">
                            <div class="font-semibold">New Split Created</div>
                            <div>${activity.data.title} - ₹${activity.data.amount}</div>
                            <div class="text-sm text-gray-500">${date}</div>
                        </div>
                    </div>
                `;
            
            case 'payment':
                return `
                    <div class="flex items-start space-x-3 p-3 bg-green-50 rounded">
                        <div class="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white">
                            <i class="fas fa-check"></i>
                        </div>
                        <div class="flex-1">
                            <div class="font-semibold">Payment Marked as Paid</div>
                            <div>${activity.data.userEmail} paid ₹${activity.data.amount.toFixed(2)}</div>
                            <div class="text-sm text-gray-500">${date}</div>
                        </div>
                    </div>
                `;
            
            case 'message':
                return `
                    <div class="flex items-start space-x-3 p-3 bg-purple-50 rounded">
                        <div class="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center text-white">
                            <i class="fas fa-comment"></i>
                        </div>
                        <div class="flex-1">
                            <div class="font-semibold">New Message in ${activity.data.groupName}</div>
                            <div>${activity.data.sender}: ${activity.data.text}</div>
                            <div class="text-sm text-gray-500">${date}</div>
                        </div>
                    </div>
                `;
        }
    }).join('');
}

function updatePendingSplits() {
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [], users: [] };
    const pendingDiv = document.getElementById('pending-splits');
    
    const pendingSplits = data.bills.filter(bill => {
        return bill.members.some(member => !bill.paid || !bill.paid.includes(member));
    });
    
    pendingDiv.innerHTML = pendingSplits.map(bill => {
        const unpaidMembers = bill.members.filter(member => !bill.paid || !bill.paid.includes(member));
        
        return `
            <div class="p-4 bg-white rounded-lg shadow">
                <div class="flex justify-between items-start mb-3">
                    <div>
                        <h4 class="font-bold">${bill.title}</h4>
                        <div class="text-sm text-gray-500">Created: ${new Date(bill.date).toLocaleDateString()}</div>
                    </div>
                    <div class="text-lg font-bold text-green-600">₹${bill.amount}</div>
                </div>
                
                <div class="mb-3">
                    <div class="text-sm font-medium mb-2">Pending Payments:</div>
                    ${unpaidMembers.map(member => `
                        <div class="flex items-center justify-between py-1">
                            <span>${member}</span>
                            <span>₹${(bill.customAmounts ? bill.customAmounts[member] : bill.amount / bill.members.length).toFixed(2)}</span>
                        </div>
                    `).join('')}
                </div>
                
                <div class="flex gap-2">
                    <button onclick="viewBillDetails(${bill.id})" 
                            class="text-sm px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200">
                        View Details
                    </button>
                    <button onclick="sendReminders(${bill.id})" 
                            class="text-sm px-3 py-1 bg-purple-100 text-purple-700 rounded hover:bg-purple-200">
                        Send Reminders
                    </button>
                </div>
            </div>
        `;
    }).join('') || '<div class="text-gray-500">No pending splits</div>';
}

function viewBillDetails(billId) {
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
    const bill = data.bills.find(b => b.id === billId);
    
    if (!bill) return;
    
    const dialog = document.createElement('div');
    dialog.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    dialog.innerHTML = `
        <div class="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div class="flex justify-between items-center mb-4">
                <h3 class="text-xl font-bold">${bill.title}</h3>
                <button onclick="this.closest('.fixed').remove()" class="text-gray-500 hover:text-gray-700">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div class="space-y-4">
                <div>
                    <div class="font-medium">Total Amount</div>
                    <div class="text-2xl text-green-600 font-bold">₹${bill.amount}</div>
                </div>
                
                <div>
                    <div class="font-medium mb-2">Members</div>
                    ${bill.members.map(member => `
                        <div class="flex items-center justify-between py-2 border-b">
                            <div>
                                <div>${member}</div>
                                <div class="text-sm text-gray-500">
                                    ${bill.paid && bill.paid.includes(member) ? 'Paid' : 'Pending'}
                                </div>
                            </div>
                            <div class="flex items-center gap-2">
                                <div class="font-medium">
                                    ₹${(bill.customAmounts ? bill.customAmounts[member] : bill.amount / bill.members.length).toFixed(2)}
                                </div>
                                ${!bill.paid || !bill.paid.includes(member) ? `
                                    <button onclick="markAsPaid(${bill.id}, '${member}')"
                                            class="px-2 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200">
                                        Mark Paid
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(dialog);
}

function markAsPaid(billId, memberEmail) {
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
    const billIndex = data.bills.findIndex(b => b.id === billId);
    
    if (billIndex === -1) return;
    
    const bill = data.bills[billIndex];
    bill.paid = bill.paid || [];
    if (!bill.paid.includes(memberEmail)) {
        bill.paid.push(memberEmail);
    }
    
    localStorage.setItem('splitx_data', JSON.stringify(data));
    updateDashboardStats();
    
    // Refresh the bill details dialog if open
    const dialog = document.querySelector('.fixed');
    if (dialog) {
        viewBillDetails(billId);
        dialog.remove();
    }
}

function sendReminders(billId) {
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
    const bill = data.bills.find(b => b.id === billId);
    
    if (!bill) return;
    
    const unpaidMembers = bill.members.filter(member => !bill.paid || !bill.paid.includes(member));
    alert(`Reminders sent to: ${unpaidMembers.join(', ')}`);
    
    // In a real app, this would integrate with your notification system
}

// Initialize dashboard when document is ready
document.addEventListener('DOMContentLoaded', () => {
    updateDashboardStats();
    
    // Set up interval to refresh dashboard (every 30 seconds)
    setInterval(updateDashboardStats, 30000);
});
