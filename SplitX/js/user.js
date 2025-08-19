// user.js - Handles all user dashboard logic for user.html

// Global variables
let currentUser = null;
let selectedMembers = [];

// Initialize user dashboard
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is logged in (check both storage keys)
    const userJson = localStorage.getItem('splitx_current_user') || localStorage.getItem('splitx_user');
    if (!userJson) {
        window.location.href = 'login.html';
        return;
    }
    
    // Parse user data
    currentUser = JSON.parse(userJson);
    
    // Make currentUser globally accessible for chat
    window.currentUser = currentUser;
    
    // Verify user role
    if (currentUser.role === 'admin') {
        window.location.href = 'admin.html';
        return;
    }
    
    // Update profile information
    updateProfileDisplay();
    
    // Setup navigation
    setupNavigation();
    
    // Show profile section by default
    document.getElementById('nav-profile').click();
});

// Function to update profile display
function updateProfileDisplay() {
    // Update main profile header elements
    document.getElementById('profile-name').textContent = currentUser.name || 'User Name';
    document.getElementById('profile-email').textContent = currentUser.email || 'user@email.com';
    
    // Update username in sidebar badge
    const usernameDisplay = document.getElementById('username-display');
    if (usernameDisplay) {
        usernameDisplay.textContent = (currentUser.name || 'USER').toUpperCase();
    }
    
    // Update profile cards
    const emailCard = document.getElementById('profile-email-card');
    if (emailCard) emailCard.textContent = currentUser.email || 'user@email.com';
    
    const phoneCard = document.getElementById('profile-phone-card');
    if (phoneCard) phoneCard.textContent = currentUser.phone || 'Not provided';
    
    const roleCard = document.getElementById('profile-role-card');
    if (roleCard) roleCard.textContent = currentUser.role || 'User';
    
    const statusCard = document.getElementById('profile-status-card');
    if (statusCard) statusCard.textContent = currentUser.active !== false ? 'Active' : 'Inactive';
    
    const accountCard = document.getElementById('profile-account-card');
    if (accountCard) accountCard.textContent = currentUser.accountNo || 'Not provided';
    
    const ifscCard = document.getElementById('profile-ifsc-card');
    if (ifscCard) ifscCard.textContent = currentUser.ifsc || 'Not provided';
    
    // Update statistics
    updateProfileStats();
    
    // Pre-populate edit form
    const form = document.getElementById('profile-edit-form');
    if (form) {
        form.querySelector('#edit-name').value = currentUser.name || '';
        form.querySelector('#edit-email').value = currentUser.email || '';
        form.querySelector('#edit-phone').value = currentUser.phone || '';
        form.querySelector('#edit-account').value = currentUser.accountNo || '';
        form.querySelector('#edit-ifsc').value = currentUser.ifsc || '';
        form.querySelector('#edit-pin').value = currentUser.pin || '';
    }
}

// Update profile statistics
function updateProfileStats() {
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
    
    // Get user's bills (where user is a member)
    const userBills = data.bills.filter(bill => 
        bill.members && bill.members.includes(currentUser.email)
    );
    
    // Get bills created by user
    const createdBills = data.bills.filter(bill => 
        bill.createdBy === currentUser.email
    );
    
    // Calculate pending amount
    let pendingAmount = 0;
    userBills.forEach(bill => {
        const isPaid = bill.paid && bill.paid.includes(currentUser.email);
        if (!isPaid) {
            const share = bill.customAmounts?.[currentUser.email] || bill.amount / bill.members.length;
            pendingAmount += share;
        }
    });
    
    // Update stat elements
    const totalBillsStat = document.getElementById('total-bills-stat');
    if (totalBillsStat) totalBillsStat.textContent = userBills.length;
    
    const pendingAmountStat = document.getElementById('pending-amount-stat');
    if (pendingAmountStat) pendingAmountStat.textContent = `₹${pendingAmount.toFixed(0)}`;
    
    const splitsCreatedStat = document.getElementById('splits-created-stat');
    if (splitsCreatedStat) splitsCreatedStat.textContent = createdBills.length;
}

// Setup navigation
function setupNavigation() {
    const sections = ['profile', 'split', 'manage', 'chat', 'admin', 'bills'];
    
    sections.forEach(section => {
        const navBtn = document.getElementById(`nav-${section}`);
        if (navBtn) {
            navBtn.addEventListener('click', () => {
                // Update active state
                document.querySelectorAll('nav button').forEach(btn => btn.classList.remove('active'));
                navBtn.classList.add('active');
                
                // Hide all sections
                document.querySelectorAll('section').forEach(s => s.classList.add('hidden'));
                
                // Show selected section
                const sectionElem = document.getElementById(`section-${section}`);
                if (sectionElem) {
                    sectionElem.classList.remove('hidden');
                }
                
                // Initialize section if needed
                if (section === 'split' && window.billsplit) {
                    window.billsplit.init();
                } else if (section === 'manage' || section === 'bills') {
                    if (typeof window.loadBillsList === 'function') {
                        window.loadBillsList();
                    }
                }
            });
        }
    });
    
    // Setup quick action buttons
    setupQuickActions();
}

// Setup quick action button handlers
function setupQuickActions() {
    // Get all quick action buttons
    const quickActionButtons = document.querySelectorAll('.bg-gradient-to-r');
    
    if (quickActionButtons.length >= 4) {
        // Create New Split button
        quickActionButtons[0].addEventListener('click', () => {
            document.getElementById('nav-split').click();
        });
        
        // View Bill History button
        quickActionButtons[1].addEventListener('click', () => {
            document.getElementById('nav-bills').click();
        });
        
        // Manage Bills button
        quickActionButtons[2].addEventListener('click', () => {
            document.getElementById('nav-manage').click();
        });
        
        // Open Chat button
        quickActionButtons[3].addEventListener('click', () => {
            document.getElementById('nav-chat').click();
        });
    }
}

// Navigation between steps
function showStep(step) {
  // Hide all steps
  ['members', 'amount', 'split-type', 'confirmation'].forEach(s => {
    document.getElementById(`step-${s}`)?.classList.add('hidden');
  });
  
  // Show requested step
  document.getElementById(`step-${step}`)?.classList.remove('hidden');
  
  // Special handling for split-type step
  if (step === 'split-type') {
    updateSplitPreview();
  }
}

function backToMembers() {
  showStep('members');
}

function backToAmount() {
  showStep('amount');
}

function goToSplitType() {
  const amount = parseFloat(document.getElementById('totalAmount')?.value || '0');
  const title = document.getElementById('splitTitle')?.value || '';
  
  if (!amount || !title) {
    alert('Please enter both title and amount');
    return;
  }
  
  showStep('split-type');
  updateSplitPreview();
}

function loadMembers() {
  const membersList = document.getElementById('membersList');
  if (!membersList) return;

  const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
  const members = data.users.filter(u => 
    u.role === 'user' && 
    u.active !== false
  );

  membersList.innerHTML = members.map(user => `
    <div class="member-item flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer"
         data-email="${user.email}" onclick="toggleMember('${user.email}', '${user.name}')">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
          <i class="fas fa-user"></i>
        </div>
        <div>
          <div class="font-medium">${user.name}</div>
          <div class="text-sm text-gray-500">${user.email}</div>
        </div>
      </div>
      <div class="member-check hidden text-green-500">
        <i class="fas fa-check-circle"></i>
      </div>
    </div>
  `).join('');
}

// Member selection handling
window.toggleMember = function(email, name) {
  const memberItem = document.querySelector(`[data-email="${email}"]`);
  const checkmark = memberItem.querySelector('.member-check');
  const selectedArea = document.getElementById('selectedMembers');
  
  if (selectedMembers.includes(email)) {
    // Remove member
    selectedMembers = selectedMembers.filter(m => m !== email);
    checkmark.classList.add('hidden');
    document.querySelector(`[data-tag="${email}"]`)?.remove();
  } else {
    // Add member
    selectedMembers.push(email);
    checkmark.classList.remove('hidden');
    
    const tag = document.createElement('div');
    tag.setAttribute('data-tag', email);
    tag.className = 'bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full flex items-center gap-2';
    tag.innerHTML = `
      <span>${name}</span>
      <button onclick="toggleMember('${email}', '${name}')" class="text-indigo-600 hover:text-indigo-800">
        <i class="fas fa-times"></i>
      </button>
    `;
    selectedArea.appendChild(tag);
  }

  // Update continue button state
  document.getElementById('continueToAmount').disabled = selectedMembers.length === 0;
};

function filterMembers(e) {
  const search = e.target.value.toLowerCase();
  document.querySelectorAll('.member-item').forEach(item => {
    const name = item.querySelector('.font-medium').textContent.toLowerCase();
    const email = item.getAttribute('data-email').toLowerCase();
    item.style.display = name.includes(search) || email.includes(search) ? 'flex' : 'none';
  });
}

// Section navigation
function showGroupSection() {
  const groupSection = document.getElementById('groupSection');
  const amountSection = document.getElementById('amountSection');
  const confirmationSection = document.getElementById('confirmationSection');
  
  if (groupSection) groupSection.style.display = 'block';
  if (amountSection) amountSection.style.display = 'none';
  if (confirmationSection) confirmationSection.style.display = 'none';
}

function showAmountSection() {
  const groupSection = document.getElementById('groupSection');
  const amountSection = document.getElementById('amountSection');
  
  if (groupSection) groupSection.style.display = 'none';
  if (amountSection) {
    amountSection.style.display = 'block';
    if (typeof updateSplitPreview === 'function') {
      updateSplitPreview();
    }
  }
}

// Custom split handling
window.showCustomSplitUI = function() {
  const customUI = document.getElementById('customSplitUI');
  const totalAmount = parseFloat(document.getElementById('totalAmount').value) || 0;
  
  if (!customUI || !totalAmount) return;
  
  const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
  customUI.innerHTML = `
    <div class="font-medium text-sm text-gray-700 mb-2">Enter amount for each person:</div>
    <div class="space-y-2">
      <div class="flex items-center justify-between">
        <label class="text-sm">${currentUser.name} (You)</label>
        <input type="number" class="custom-amount border rounded px-2 py-1 w-24" 
               data-email="${currentUser.email}" 
               onchange="updateCustomSplit()"
               placeholder="0.00">
      </div>
      ${selectedMembers.map(email => {
        const user = data.users.find(u => u.email === email);
        return user ? `
          <div class="flex items-center justify-between">
            <label class="text-sm">${user.name}</label>
            <input type="number" class="custom-amount border rounded px-2 py-1 w-24" 
                   data-email="${user.email}"
                   onchange="updateCustomSplit()"
                   placeholder="0.00">
          </div>
        ` : '';
      }).join('')}
    </div>
    <div id="customSplitTotal" class="text-right text-sm mt-2">
      Total: ₹<span>0.00</span> / ₹${totalAmount.toFixed(2)}
    </div>
  `;
  customUI.classList.remove('hidden');
};

window.updateCustomSplit = function() {
  const totalAmount = parseFloat(document.getElementById('totalAmount').value) || 0;
  let currentTotal = 0;
  
  document.querySelectorAll('.custom-amount').forEach(input => {
    const amount = parseFloat(input.value) || 0;
    currentTotal += amount;
    customSplitAmounts[input.dataset.email] = amount;
  });

  const totalSpan = document.querySelector('#customSplitTotal span');
  if (totalSpan) {
    totalSpan.textContent = currentTotal.toFixed(2);
    totalSpan.classList.toggle('text-red-500', Math.abs(currentTotal - totalAmount) > 0.01);
  }

  updateSplitPreview();
};

// Split preview and creation
function updateSplitPreview() {
  const previewDiv = document.getElementById('splitPreview');
  const amount = parseFloat(document.getElementById('totalAmount')?.value || 0);
  const isCustomSplit = document.querySelector('input[name="splitType"]:checked')?.value === 'custom';

  if (!previewDiv || !amount) {
    previewDiv.innerHTML = '<p class="text-gray-500">Enter amount to see split preview</p>';
    return;
  }

  const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
  let shares;

  if (isCustomSplit) {
    shares = { ...customSplitAmounts };
    const total = Object.values(shares).reduce((sum, val) => sum + val, 0);
    
    // If total doesn't match, adjust proportionally
    if (Math.abs(total - amount) > 0.01) {
      const ratio = amount / total;
      Object.keys(shares).forEach(email => {
        shares[email] *= ratio;
      });
    }
  } else {
    const perPerson = amount / (selectedMembers.length + 1);
    shares = {
      [currentUser.email]: perPerson,
      ...Object.fromEntries(selectedMembers.map(email => [email, perPerson]))
    };
  }

  previewDiv.innerHTML = `
    <h3 class="font-medium text-gray-800 mb-3">Split Preview</h3>
    <div class="space-y-2">
      <div class="flex justify-between items-center py-2 border-b">
        <div>
          <div class="font-medium">${currentUser.name} (You)</div>
          <div class="text-sm text-gray-500">${currentUser.email}</div>
        </div>
        <span class="font-medium">₹${(shares[currentUser.email] || 0).toFixed(2)}</span>
      </div>
      ${selectedMembers.map(email => {
        const user = data.users.find(u => u.email === email);
        return user ? `
          <div class="flex justify-between items-center py-2 border-b">
            <div>
              <div class="font-medium">${user.name}</div>
              <div class="text-sm text-gray-500">${user.email}</div>
            </div>
            <span class="font-medium">₹${(shares[email] || 0).toFixed(2)}</span>
          </div>
        ` : '';
      }).join('')}
    </div>
  `;
}

window.createSplit = async function() {
  const title = document.getElementById('splitTitle').value;
  const amount = parseFloat(document.getElementById('totalAmount').value);
  const isCustomSplit = document.querySelector('input[name="splitType"]:checked')?.value === 'custom';

  if (!title || !amount || selectedMembers.length === 0) {
    alert('Please fill in all required fields');
    return;
  }

  // Validate custom split total if using custom split
  if (isCustomSplit) {
    const total = Object.values(customSplitAmounts).reduce((sum, amt) => sum + amt, 0);
    if (Math.abs(total - amount) > 0.01) {
      alert('Custom split amounts must equal the total amount');
      return;
    }
  }

  // Create bill object with proper structure
  const bill = {
    id: Date.now().toString(),
    title,
    amount,
    date: new Date().toISOString(),
    members: [currentUser.email, ...selectedMembers],
    shares: isCustomSplit ? customSplitAmounts : null,
    paid: [], // Track who has paid
    createdBy: currentUser.email
  };

  // Save to storage
  const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
  data.bills = data.bills || [];
  data.bills.push(bill);
  localStorage.setItem('splitx_data', JSON.stringify(data));

  // Show confirmation
  const confirmationSection = document.getElementById('confirmationSection');
  const groupSection = document.getElementById('groupSection');
  const amountSection = document.getElementById('amountSection');
  
  if (groupSection) groupSection.style.display = 'none';
  if (amountSection) amountSection.style.display = 'none';
  if (confirmationSection) {
    confirmationSection.style.display = 'block';
    const msgEl = document.getElementById('splitConfirmationMsg');
    if (msgEl) {
      msgEl.textContent = `You split ₹${amount.toFixed(2)} with ${selectedMembers.length} ${selectedMembers.length === 1 ? 'person' : 'people'}`;
    }
  }

  // Reset state
  selectedMembers = [];
  customSplitAmounts = {};
  
  // Refresh bills display
  if (typeof loadBills === 'function') {
    loadBills();
  }
  
  // Also refresh manage bills if that section is active
  if (typeof loadManageBillsList === 'function') {
    loadManageBillsList();
  }
};

window.resetSplit = function() {
  // Clear selections and inputs
  selectedMembers = [];
  customSplitAmounts = {};
  document.getElementById('selectedMembers').innerHTML = '';
  document.getElementById('memberSearch').value = '';
  document.getElementById('splitTitle').value = '';
  document.getElementById('totalAmount').value = '';
  document.querySelectorAll('.member-check').forEach(check => check.classList.add('hidden'));
  document.getElementById('continueToAmount').disabled = true;
  
  // Reset split type to equal
  document.querySelector('input[name="splitType"][value="equal"]').checked = true;
  
  // Show first section
  showGroupSection();
};

// Pay bill function
window.payBill = function(billId) {
  const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
  const billIndex = data.bills.findIndex(b => b.id === billId);
  
  if (billIndex === -1) {
    alert('Bill not found');
    return;
  }

  if (confirm('Mark this bill as paid?')) {
    // Add current user to paid list
    data.bills[billIndex].paid = data.bills[billIndex].paid || [];
    if (!data.bills[billIndex].paid.includes(currentUser.email)) {
      data.bills[billIndex].paid.push(currentUser.email);
    }

    // Save back to storage
    localStorage.setItem('splitx_data', JSON.stringify(data));
    
    // Refresh display
    loadBills();
  }
};

// Function to initialize bill sorting
function initializeBillSorting() {
  window.sortBillsByDate = function(newestFirst = true) {
    loadBills(newestFirst);
  };
}

document.addEventListener('DOMContentLoaded', function() {
  // Check authentication from both storage keys
  const userJson = localStorage.getItem('splitx_current_user') || localStorage.getItem('splitx_user');
  currentUser = userJson ? JSON.parse(userJson) : null;
  
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }
  
  // Verify user role
  if (currentUser.role !== 'user') {
    if (currentUser.role === 'admin') {
      window.location.href = 'admin.html';
    } else {
      window.location.href = 'login.html';
    }
    return;
  }

  // Check if user is active
  if (!currentUser.active) {
    localStorage.removeItem('splitx_user');
    window.location.href = 'login.html';
    return;
  }

  // Initialize everything
  updateUserInfo();
  setupNavigation();
  loadBills();
  setupProfileForm();
  setupAccountActions();
  setupSplitBill();

  // Initialize bill sorting
  initializeBillSorting();

  // Initialize UI with user info
  function updateUserInfo() {
    const nameDisplay = document.getElementById('user-name');
    if (nameDisplay) {
      nameDisplay.textContent = currentUser.name;
    }
  }

  // Handle navigation
  function setupNavigation() {
    // List of nav-section pairs as in HTML
    const navSectionPairs = [
      {nav: 'nav-profile', section: 'section-profile'},
      {nav: 'nav-bills', section: 'section-bills'},
      {nav: 'nav-split', section: 'section-split'},
      {nav: 'nav-manage', section: 'section-manage'},
      {nav: 'nav-chat', section: 'section-chat'},
      {nav: 'nav-admin', section: 'section-admin'}
    ];

    // Setup section navigation
    navSectionPairs.forEach(({nav, section}) => {
      const navBtn = document.getElementById(nav);
      navBtn?.addEventListener('click', () => {
        // Hide all sections and remove highlight
        navSectionPairs.forEach(({nav, section}) => {
          document.getElementById(section)?.classList.add('hidden');
          document.getElementById(nav)?.classList.remove('bg-blue-700', 'active');
        });
        // Show selected section and highlight nav
        document.getElementById(section)?.classList.remove('hidden');
        navBtn.classList.add('bg-blue-700', 'active');
        
        // Load data when switching to specific sections
        if (nav === 'nav-manage') {
          if (typeof loadManageBillsList === 'function') {
            loadManageBillsList();
          }
        } else if (nav === 'nav-bills') {
          loadBills();
        }
      });
    });

    // Logout is handled by auth.js
    // Show profile by default
    document.getElementById('section-profile').classList.remove('hidden');
    document.getElementById('nav-profile').classList.add('bg-blue-700', 'active');
  }

  // Handle bill loading and display
  function loadBills() {
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
    
    // Get all bills where user is a member
    let allUserBills = data.bills.filter(b => b.members && b.members.includes(currentUser.email));
    
    // For Bills section, show only pending bills (unpaid by current user)
    const bills = allUserBills.filter(bill => {
      const isPaid = bill.paid && bill.paid.includes(currentUser.email);
      return !isPaid; // Only show unpaid bills
    });
    
    let unpaidCount = 0;
    let totalPending = 0;

    // Sort bills by date (newest first)
    bills.sort((a, b) => new Date(b.date) - new Date(a.date));

    const container = document.getElementById('bills-container');
    if (!container) return;

    container.innerHTML = bills.map(bill => {
      const isPaid = bill.paid && bill.paid.includes(currentUser.email);
      const share = bill.customAmounts?.[currentUser.email] || bill.amount / bill.members.length;
      
      if (!isPaid) {
        unpaidCount++;
        totalPending += share;
      }

      return `
        <div class="bg-white rounded-lg shadow-md p-4 mb-4">
          <div class="flex justify-between items-start">
            <div>
              <h3 class="font-semibold text-lg">${bill.title || 'Unnamed Bill'}</h3>
              <p class="text-gray-600">Total: ₹${bill.amount.toFixed(2)}</p>
              <p class="text-gray-600">Your Share: ₹${share.toFixed(2)}</p>
              <p class="text-gray-600">Date: ${new Date(bill.date).toLocaleDateString()}</p>
              <div class="text-sm text-gray-500 mt-1">
                Members: ${bill.members.join(', ')}
              </div>
            </div>
            <div class="flex flex-col items-end gap-2">
              <span class="${isPaid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'} px-3 py-1 rounded-full text-sm">
                ${isPaid ? 'Paid' : 'Unpaid'}
              </span>
              ${!isPaid ? `
                <button onclick="payBill('${bill.id}')" 
                  class="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors">
                  Pay Now
                </button>
              ` : ''}
              <button onclick="showBillDetails('${bill.id}')"
                class="text-blue-500 hover:text-blue-600 text-sm underline">
                View Details
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('') || '<div class="text-center py-8"><i class="fas fa-check-circle text-4xl text-green-400 mb-4"></i><p class="text-gray-500 text-lg">No pending bills!</p><p class="text-gray-400 text-sm">All your bills are paid up</p></div>';

    // Update notifications
    const badge = document.getElementById('notification-badge');
    if (badge) {
      badge.textContent = unpaidCount;
      badge.classList.toggle('hidden', unpaidCount === 0);
    }

    // Update pending amount
    const pendingEl = document.getElementById('pending-amount');
    if (pendingEl) {
      pendingEl.textContent = `₹${totalPending.toFixed(2)}`;
    }
  }

  // Bill payment handler
  window.payBill = function(billId) {
    const data = JSON.parse(localStorage.getItem('splitx_data'));
    const bill = data.bills.find(b => b.id === billId);
    
    if (!bill) {
      alert('Bill not found!');
      return;
    }

    // Verify with PIN
    const pin = prompt('Enter your 4-digit PIN to confirm payment:');
    if (!pin || pin !== currentUser.pin) {
      alert('Incorrect PIN!');
      return;
    }

    if (confirm(`Pay your share of ₹${(bill.amount / bill.members.length).toFixed(2)}?`)) {
      if (!bill.paid) bill.paid = [];
      bill.paid.push(currentUser.email);
      
      localStorage.setItem('splitx_data', JSON.stringify(data));
      loadBills();
      alert('Payment successful!');
    }
  };
  
  // Settle bill function - mark the bill as paid for the current user
  window.settleBill = function(billId) {
    const data = JSON.parse(localStorage.getItem('splitx_data'));
    const bill = data.bills.find(b => b.id === billId);
    
    if (!bill) {
      alert('Bill not found!');
      return;
    }
    
    // Create modal for settlement
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50';
    modal.innerHTML = `
      <div class="bg-white rounded-lg p-6 max-w-md w-full">
        <h3 class="text-xl font-bold mb-4">Settle Bill: ${bill.title || 'Unnamed Bill'}</h3>
        <p class="mb-4">Amount to settle: ₹${(bill.amount / bill.members.length).toFixed(2)}</p>
        
        <div class="mb-4">
          <label class="block text-sm font-medium text-gray-700 mb-1">Enter your 4-digit PIN to confirm:</label>
          <input type="password" id="settle-pin" maxlength="4" class="border rounded px-3 py-2 w-full" 
                 placeholder="4-digit PIN">
        </div>
        
        <div class="flex gap-4 mt-6">
          <button id="cancel-settle" class="flex-1 border border-gray-300 rounded px-4 py-2">Cancel</button>
          <button id="confirm-settle" class="flex-1 bg-green-500 text-white rounded px-4 py-2">Confirm Settlement</button>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // Add event listeners
    document.getElementById('cancel-settle').addEventListener('click', () => {
      modal.remove();
    });
    
    document.getElementById('confirm-settle').addEventListener('click', () => {
      const pinInput = document.getElementById('settle-pin').value;
      
      if (!pinInput || pinInput !== currentUser.pin) {
        alert('Incorrect PIN!');
        return;
      }
      
      // Mark bill as paid for current user
      if (!bill.paid) bill.paid = [];
      if (!bill.paid.includes(currentUser.email)) {
        bill.paid.push(currentUser.email);
      }
      
      localStorage.setItem('splitx_data', JSON.stringify(data));
      modal.remove();
      loadBills();
      alert('Bill settled successfully!');
    });
  };

  // Show bill details
  window.showBillDetails = function(billId) {
    const data = JSON.parse(localStorage.getItem('splitx_data'));
    const bill = data.bills.find(b => b.id === billId);
    
    if (!bill) {
      alert('Bill not found!');
      return;
    }

    const details = `
      Bill Details:
      Title: ${bill.title}
      Total Amount: ₹${bill.amount.toFixed(2)}
      Date: ${new Date(bill.date).toLocaleDateString()}
      Members: ${bill.members.join(', ')}
      Paid By: ${bill.paid?.join(', ') || 'None'}
      Your Share: ₹${(bill.customAmounts?.[currentUser.email] || bill.amount / bill.members.length).toFixed(2)}
    `;

    alert(details);
  };

  // Handle profile form
  function setupProfileForm() {
    const form = document.getElementById('profile-edit-form');
    if (!form) return;

    // Get current user from both storage keys
    const userJson = localStorage.getItem('splitx_current_user') || localStorage.getItem('splitx_user');
    const currentUser = userJson ? JSON.parse(userJson) : null;
    
    if (!currentUser) return;

    // Pre-fill form
    form.querySelector('#edit-name').value = currentUser.name || '';
    form.querySelector('#edit-email').value = currentUser.email || '';
    form.querySelector('#edit-phone').value = currentUser.phone || '';
    form.querySelector('#edit-account').value = currentUser.accountNo || '';
    form.querySelector('#edit-ifsc').value = currentUser.ifsc || '';
    form.querySelector('#edit-pin').value = currentUser.pin || '';

    // Handle submission
    form.addEventListener('submit', e => {
      e.preventDefault();

      // Validate PIN
      const pin = form.querySelector('#edit-pin').value.trim();
      if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
        alert('PIN must be exactly 4 digits!');
        return;
      }

      // Update user data
      const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
      const idx = data.users.findIndex(u => u.email === currentUser.email);
      
      if (idx === -1) {
        alert('User not found!');
        return;
      }

      const updatedUser = {
        ...data.users[idx],
        name: form.querySelector('#edit-name').value.trim(),
        email: form.querySelector('#edit-email').value.trim(),
        phone: form.querySelector('#edit-phone').value.trim(),
        accountNo: form.querySelector('#edit-account').value.trim(),
        ifsc: form.querySelector('#edit-ifsc').value.trim(),
        pin: pin
      };

      data.users[idx] = updatedUser;
      localStorage.setItem('splitx_data', JSON.stringify(data));
      
      // Update both storage keys for compatibility
      localStorage.setItem('splitx_current_user', JSON.stringify(updatedUser));
      localStorage.setItem('splitx_user', JSON.stringify(updatedUser));
      
      // Update current user variable
      currentUser = updatedUser;
      
      alert('Profile updated successfully!');
      
      // Update profile display without reload
      updateProfileDisplay();
    });
  }

  // Handle account actions
  function setupAccountActions() {
    // Password reset
    document.getElementById('reset-password-btn')?.addEventListener('click', () => {
      const currentPass = prompt('Enter current password:');
      if (!currentPass) return;

      const data = JSON.parse(localStorage.getItem('splitx_data'));
      const user = data.users.find(u => u.email === currentUser.email);
      
      if (!user || user.password !== currentPass) {
        alert('Current password is incorrect!');
        return;
      }

      const newPass = prompt('Enter new password (minimum 6 characters):');
      if (!newPass || newPass.length < 6) {
        alert('Password must be at least 6 characters long!');
        return;
      }

      const idx = data.users.findIndex(u => u.email === currentUser.email);
      data.users[idx].password = newPass;
      localStorage.setItem('splitx_data', JSON.stringify(data));
      alert('Password updated successfully!');
    });

    // Account deactivation
    document.getElementById('deactivate-btn')?.addEventListener('click', () => {
      if (!confirm('Are you sure you want to deactivate your account? This cannot be undone!')) {
        return;
      }

      const pass = prompt('Enter your password to confirm:');
      if (!pass) return;

      const data = JSON.parse(localStorage.getItem('splitx_data'));
      const user = data.users.find(u => u.email === currentUser.email);

      if (!user || user.password !== pass) {
        alert('Incorrect password!');
        return;
      }

      const idx = data.users.findIndex(u => u.email === currentUser.email);
      data.users[idx].active = false;
      localStorage.setItem('splitx_data', JSON.stringify(data));
      localStorage.removeItem('currentUser');
      alert('Your account has been deactivated.');
      window.location.href = 'login.html';
    });

    // Logout
    document.getElementById('logout-btn')?.addEventListener('click', () => {
      if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('currentUser');
        window.location.href = 'login.html';
      }
    });
  }

  // Expose sortBillsByDate to window
  window.sortBillsByDate = function(newestFirst = true) {
    loadBills(newestFirst);
  };

  // Split bill functionality
  let selectedMembers = [];
  let customSplitAmounts = {};

  function setupSplitBill() {
    // Load and show available members
    loadMembers();
    
    // Setup event listeners
    document.getElementById('memberSearch')?.addEventListener('input', filterMembers);
    document.getElementById('continueToAmount')?.addEventListener('click', showAmountSection);
    document.getElementById('totalAmount')?.addEventListener('input', updateSplitPreview);
    
    // Initialize sections
    showGroupSection();
  }

  function loadMembers() {
    const membersList = document.getElementById('membersList');
    if (!membersList) return;

    const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
    const members = data.users.filter(u => 
      u.role === 'user' && 
      u.active !== false && 
      u.email !== currentUser.email
    );

    membersList.innerHTML = members.map(user => `
      <div class="member-item flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer"
           data-email="${user.email}" onclick="toggleMember('${user.email}', '${user.name}')">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i class="fas fa-user"></i>
          </div>
          <div>
            <div class="font-medium">${user.name}</div>
            <div class="text-sm text-gray-500">${user.email}</div>
          </div>
        </div>
        <div class="member-check hidden text-green-500">
          <i class="fas fa-check-circle"></i>
        </div>
      </div>
    `).join('');
  }

  function filterMembers(e) {
    const search = e.target.value.toLowerCase();
    document.querySelectorAll('.member-item').forEach(item => {
      const name = item.querySelector('.font-medium').textContent.toLowerCase();
      const email = item.getAttribute('data-email').toLowerCase();
      item.style.display = name.includes(search) || email.includes(search) ? 'flex' : 'none';
    });
  }

  function toggleMember(email, name) {
    const memberItem = document.querySelector(`[data-email="${email}"]`);
    const checkmark = memberItem.querySelector('.member-check');
    const selectedArea = document.getElementById('selectedMembers');
    
    if (selectedMembers.includes(email)) {
      // Remove member
      selectedMembers = selectedMembers.filter(m => m !== email);
      checkmark.classList.add('hidden');
      document.querySelector(`[data-tag="${email}"]`)?.remove();
    } else {
      // Add member
      selectedMembers.push(email);
      checkmark.classList.remove('hidden');
      
      const tag = document.createElement('div');
      tag.setAttribute('data-tag', email);
      tag.className = 'bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full flex items-center gap-2';
      tag.innerHTML = `
        <span>${name}</span>
        <button onclick="toggleMember('${email}', '${name}')" class="text-indigo-600 hover:text-indigo-800">
          <i class="fas fa-times"></i>
        </button>
      `;
      selectedArea.appendChild(tag);
    }

    // Update continue button state
    document.getElementById('continueToAmount').disabled = selectedMembers.length === 0;
  }


  // New stepper navigation for Google Pay-like UI
  function showStep(step) {
    // Hide all steps
    ['members', 'amount', 'split-type'].forEach(s => {
      const el = document.getElementById(`step-${s}`);
      if (el) el.classList.add('hidden');
    });
    // Show requested step
    const showEl = document.getElementById(`step-${step}`);
    if (showEl) showEl.classList.remove('hidden');
    // Update stepper circles
    document.querySelectorAll('.step-circle').forEach(circle => {
      if (circle.dataset.step === (step === 'members' ? '1' : step === 'amount' ? '2' : '3')) {
        circle.classList.add('bg-indigo-600', 'text-white');
        circle.classList.remove('bg-gray-300', 'text-gray-600');
      } else {
        circle.classList.remove('bg-indigo-600', 'text-white');
        circle.classList.add('bg-gray-300', 'text-gray-600');
      }
    });
  }

  // Navigation button handlers for new UI
  document.getElementById('continueToAmount')?.addEventListener('click', () => showStep('amount'));
  document.getElementById('backToMembers')?.addEventListener('click', () => showStep('members'));
  document.getElementById('continueToSplit')?.addEventListener('click', () => showStep('split-type'));
  document.getElementById('backToAmount')?.addEventListener('click', () => showStep('amount'));

  function showCustomSplitUI() {
    const customUI = document.getElementById('customSplitUI');
    const totalAmount = parseFloat(document.getElementById('totalAmount').value) || 0;
    
    if (!customUI || !totalAmount) return;
    
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
    customUI.innerHTML = `
      <div class="font-medium text-sm text-gray-700 mb-2">Enter amount for each person:</div>
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <label class="text-sm">${currentUser.name} (You)</label>
          <input type="number" class="custom-amount border rounded px-2 py-1 w-24" 
                 data-email="${currentUser.email}" 
                 onchange="updateCustomSplit()"
                 placeholder="0.00">
        </div>
        ${selectedMembers.map(email => {
          const user = data.users.find(u => u.email === email);
          return user ? `
            <div class="flex items-center justify-between">
              <label class="text-sm">${user.name}</label>
              <input type="number" class="custom-amount border rounded px-2 py-1 w-24" 
                     data-email="${user.email}"
                     onchange="updateCustomSplit()"
                     placeholder="0.00">
            </div>
          ` : '';
        }).join('')}
      </div>
      <div id="customSplitTotal" class="text-right text-sm mt-2">
        Total: ₹<span>0.00</span> / ₹${totalAmount.toFixed(2)}
      </div>
    `;
    customUI.classList.remove('hidden');
  }

  function updateCustomSplit() {
    const totalAmount = parseFloat(document.getElementById('totalAmount').value) || 0;
    let currentTotal = 0;
    
    document.querySelectorAll('.custom-amount').forEach(input => {
      const amount = parseFloat(input.value) || 0;
      currentTotal += amount;
      customSplitAmounts[input.dataset.email] = amount;
    });

    const totalSpan = document.querySelector('#customSplitTotal span');
    if (totalSpan) {
      totalSpan.textContent = currentTotal.toFixed(2);
      totalSpan.classList.toggle('text-red-500', Math.abs(currentTotal - totalAmount) > 0.01);
    }

    updateSplitPreview();
  }

  function updateSplitPreview() {
    const previewDiv = document.getElementById('splitPreview');
    const amount = parseFloat(document.getElementById('totalAmount')?.value || 0);
    const isCustomSplit = document.querySelector('input[name="splitType"]:checked')?.value === 'custom';

    if (!previewDiv || !amount) {
      previewDiv.innerHTML = '<p class="text-gray-500">Enter amount to see split preview</p>';
      return;
    }

    const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
    let shares;

    if (isCustomSplit) {
      shares = customSplitAmounts;
    } else {
      const perPerson = amount / (selectedMembers.length + 1);
      shares = {
        [currentUser.email]: perPerson,
        ...Object.fromEntries(selectedMembers.map(email => [email, perPerson]))
      };
    }

    previewDiv.innerHTML = `
      <h3 class="font-medium text-gray-800 mb-3">Split Preview</h3>
      <div class="space-y-2">
        <div class="flex justify-between items-center py-2 border-b">
          <div>
            <div class="font-medium">${currentUser.name} (You)</div>
            <div class="text-sm text-gray-500">${currentUser.email}</div>
          </div>
          <span class="font-medium">₹${(shares[currentUser.email] || 0).toFixed(2)}</span>
        </div>
        ${selectedMembers.map(email => {
          const user = data.users.find(u => u.email === email);
          return user ? `
            <div class="flex justify-between items-center py-2 border-b">
              <div>
                <div class="font-medium">${user.name}</div>
                <div class="text-sm text-gray-500">${user.email}</div>
              </div>
              <span class="font-medium">₹${(shares[email] || 0).toFixed(2)}</span>
            </div>
          ` : '';
        }).join('')}
      </div>
    `;
  }

  async function createSplit() {
    const title = document.getElementById('splitTitle').value;
    const amount = parseFloat(document.getElementById('totalAmount').value);
    const isCustomSplit = document.querySelector('input[name="splitType"]:checked')?.value === 'custom';

    if (!title || !amount || selectedMembers.length === 0) {
      alert('Please fill in all required fields');
      return;
    }

    // Validate custom split total if using custom split
    if (isCustomSplit) {
      const total = Object.values(customSplitAmounts).reduce((sum, amt) => sum + amt, 0);
      if (Math.abs(total - amount) > 0.01) {
        alert('Custom split amounts must equal the total amount');
        return;
      }
    }

    // Create bill object
    const bill = {
      id: Date.now().toString(),
      title,
      amount,
      date: new Date().toISOString(),
      members: [currentUser.email, ...selectedMembers],
      shares: isCustomSplit ? customSplitAmounts : null,
      paid: [],
      createdBy: currentUser.email
    };

    // Save to storage
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
    data.bills = data.bills || [];
    data.bills.push(bill);
    localStorage.setItem('splitx_data', JSON.stringify(data));

    // Show confirmation
    document.getElementById('groupSection').style.display = 'none';
    document.getElementById('amountSection').style.display = 'none';
    document.getElementById('confirmationSection').style.display = 'block';
    
    document.getElementById('splitConfirmationMsg').textContent = 
      `You split ₹${amount.toFixed(2)} with ${selectedMembers.length} ${selectedMembers.length === 1 ? 'person' : 'people'}`;

    // Reset state
    selectedMembers = [];
    customSplitAmounts = {};
    
    // Refresh bills display
    loadBills();
  }

  function resetSplit() {
    // Clear selections and inputs
    selectedMembers = [];
    customSplitAmounts = {};
    document.getElementById('selectedMembers').innerHTML = '';
    document.getElementById('memberSearch').value = '';
    document.getElementById('splitTitle').value = '';
    document.getElementById('totalAmount').value = '';
    document.querySelectorAll('.member-check').forEach(check => check.classList.add('hidden'));
    document.getElementById('continueToAmount').disabled = true;
    

    // Reset split type to equal
    document.querySelector('input[name="splitType"][value="equal"]').checked = true;
    // Show first section
    showGroupSection();
    // Add amount input listener
    document.getElementById('split-amount')?.addEventListener('input', updateSplitPreview);
  }

  // Bills display sorting
  window.sortBillsByDate = function(newestFirst = true) {
    loadBills(newestFirst);
  };

  // Load and display bills
  function loadBills(newestFirst = true) {
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { bills: [] };
    
    // Initialize bills array if it doesn't exist
    if (!Array.isArray(data.bills)) {
      data.bills = [];
      localStorage.setItem('splitx_data', JSON.stringify(data));
    }
    
    // Get bills for current user
    const myBills = Array.isArray(data.bills) ? 
      data.bills.filter(bill => bill && bill.members && bill.members.includes(currentUser.email)) : [];
    
    // Sort bills by date
    myBills.sort((a, b) => {
      const dateA = new Date(a.date || 0);
      const dateB = new Date(b.date || 0);
      return newestFirst ? dateB - dateA : dateA - dateB;
    });

    let totalPending = 0;
    let unpaidCount = 0;

    const container = document.getElementById('bills-container');
    if (!container) return;

    if (myBills.length === 0) {
      // Create a sample bill for testing if none exist
      const sampleBill = {
        id: Date.now().toString(),
        title: "Sample Restaurant Bill",
        amount: 1200,
        date: new Date().toISOString(),
        members: [currentUser.email],
        paid: [],
        createdBy: currentUser.email
      };
      
      data.bills.push(sampleBill);
      myBills.push(sampleBill);
      localStorage.setItem('splitx_data', JSON.stringify(data));
    }

    container.innerHTML = myBills.map(bill => {
      if (!bill || !bill.members) return '';
      
      // Initialize paid array if it doesn't exist
      if (!Array.isArray(bill.paid)) {
        bill.paid = [];
      }
      
      const isPaid = bill.paid.includes(currentUser.email);
      
      // Calculate share amount - handle both custom splits and equal splits
      let share;
      if (bill.shares && bill.shares[currentUser.email]) {
        share = bill.shares[currentUser.email];
      } else {
        share = bill.amount / bill.members.length;
      }
      
      if (!isPaid) {
        unpaidCount++;
        totalPending += share;
      }

      return `
        <div class="bg-white rounded-lg shadow-md p-4 mb-4">
          <div class="flex justify-between items-start">
            <div>
              <h3 class="font-semibold text-lg">${bill.title || 'Unnamed Bill'}</h3>
              <p class="text-gray-600">Total Amount: ₹${(bill.amount || 0).toFixed(2)}</p>
              <p class="text-gray-600">Your Share: ₹${share.toFixed(2)}</p>
              <p class="text-sm text-gray-500">Created ${new Date(bill.date || Date.now()).toLocaleDateString()}</p>
              <div class="mt-2 text-sm text-gray-500">
                Members: ${bill.members.map(email => {
                  const user = data.users?.find(u => u.email === email);
                  return user ? user.name : email;
                }).join(', ')}
              </div>
              <div class="mt-1 text-sm text-gray-500">
                Created by: ${bill.createdBy === currentUser.email ? 'You' : 
                  data.users?.find(u => u.email === bill.createdBy)?.name || bill.createdBy}
              </div>
            </div>
            <div class="flex flex-col items-end gap-2">
              <span class="${isPaid ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'} px-3 py-1 rounded-full text-sm">
                ${isPaid ? 'Paid' : 'Unpaid'}
              </span>
              ${!isPaid ? `
                <div class="flex gap-2">
                  <button onclick="payBill('${bill.id}')" class="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded text-sm transition-colors">
                    Pay Now
                  </button>
                  <button onclick="settleBill('${bill.id}')" class="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded text-sm transition-colors">
                    Settle
                  </button>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    // Update pending amount display
    const pendingAmount = document.getElementById('pending-amount');
    if (pendingAmount) {
      pendingAmount.textContent = `₹${totalPending.toFixed(2)}`;
    }

    // Update notification badge
    const badge = document.getElementById('notif-unpaid');
    if (badge) {
      badge.textContent = unpaidCount;
      badge.classList.toggle('hidden', unpaidCount === 0);
    }
  }

  // Initialize everything
  updateUserInfo();
  setupNavigation();
  loadBills();

  setupProfileForm();
  setupAccountActions();
  setupSplitBill();
});
