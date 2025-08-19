// Initialize app based on current page
function initializePage() {
    // Initialize data if not exists
    if (!localStorage.getItem('splitx_data')) {
        initializeAppData();
    }

    const path = window.location.pathname;

    // Setup navigation for user dashboard
    if (path.includes('user.html')) {
        setupUserDashboard();
        return;
    }

    // Handle signup page
    if (path.includes('signup.html')) {
        handleSignupPage();
        return;
    }

    // Handle login page
    if (path.includes('login.html')) {
        handleLoginPage();
        return;
    }

    // Handle root redirects
    handleRootRedirects(path);

function setupUserDashboard() {
    // Get all section elements
    const sections = {
        profile: document.getElementById('section-profile'),
        bills: document.getElementById('section-bills'),
        split: document.getElementById('section-split'),
        manage: document.getElementById('section-manage'),
        chat: document.getElementById('section-chat'),
        admin: document.getElementById('section-admin')
    };

    // Hide all sections initially
    Object.values(sections).forEach(section => {
        if (section) section.classList.add('hidden');
    });

    // Show profile section by default
    if (sections.profile) sections.profile.classList.remove('hidden');

    // Setup navigation buttons
    const navButtons = {
        profile: document.getElementById('nav-profile'),
        bills: document.getElementById('nav-bills'),
        split: document.getElementById('nav-split'),
        manage: document.getElementById('nav-manage'),
        chat: document.getElementById('nav-chat'),
        admin: document.getElementById('nav-admin')
    };

    // Add click handlers
    Object.entries(navButtons).forEach(([key, button]) => {
        if (button) {
            button.addEventListener('click', () => {
                // Remove active class from all buttons
                Object.values(navButtons).forEach(btn => {
                    if (btn) btn.classList.remove('active');
                });

                // Add active class to clicked button
                button.classList.add('active');

                // Hide all sections
                Object.values(sections).forEach(section => {
                    if (section) section.classList.add('hidden');
                });

                // Show selected section
                if (sections[key]) {
                    sections[key].classList.remove('hidden');
                    
                    // Initialize bill split if going to split section
                    if (key === 'split') {
                        if (window.billsplit && typeof window.billsplit.init === 'function') {
                            window.billsplit.init();
                        }
                    }
                }
            });
        }
    });

    // Setup logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('splitx_current_user');
            window.location.href = 'login.html';
        });
    }
}

function handleSignupPage() {
    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            
            const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
            
            // Check if email already exists (case insensitive)
            if (data.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
                alert('Email already exists. Please use a different email.');
                return;
            }

            // Create new user
            const newUser = {
                id: Date.now().toString(),
                name,
                email,
                password,
                role: 'user',
                active: true
            };

            data.users.push(newUser);
            localStorage.setItem('splitx_data', JSON.stringify(data));

            // Auto-login after signup (store in both locations)
            localStorage.setItem('splitx_current_user', JSON.stringify(newUser));
            localStorage.setItem('splitx_user', JSON.stringify(newUser));
            window.location.href = 'user.html';
        });
    }
}

function handleLoginPage() {
    // Try both storage keys for compatibility
    let userData = localStorage.getItem('splitx_current_user') || localStorage.getItem('splitx_user');
    const currentUser = userData ? JSON.parse(userData) : null;
    
    if (currentUser) {
        if (currentUser.role === 'admin') {
            window.location.href = 'admin.html';
        } else {
            window.location.href = 'user.html';
        }
        return;
    }
}

function handleRootRedirects(path) {
    if (path.endsWith('index.html') || path.endsWith('SplitX/')) {
        // Try both storage keys for compatibility
        let userData = localStorage.getItem('splitx_current_user') || localStorage.getItem('splitx_user');
        const currentUser = userData ? JSON.parse(userData) : null;
        
        if (currentUser) {
            if (currentUser.role === 'admin') {
                window.location.href = './html/admin.html';
            } else {
                window.location.href = './html/user.html';
            }
        } else {
            window.location.href = './html/login.html';
        }
    }
}

function initializeAppData() {
    const initialData = {
        users: [],
        splits: []
    };
    localStorage.setItem('splitx_data', JSON.stringify(initialData));
}
        // initializeAdminDashboard();
    }
// Removed stray closing braces

document.addEventListener('DOMContentLoaded', initializePage);

// Handle logout
function logout() {
    localStorage.removeItem('splitx_user');
    localStorage.removeItem('splitx_current_user');
    window.location.href = 'login.html';
}

// Remove import/export for browser compatibility
// export { checkAuth, logout };

function getAppData() {
    const data = localStorage.getItem('splitx_data');
    if (data) return JSON.parse(data);
    return { users: [], bills: [], payments: [], reminders: [] };
}
function setAppData(data) {
    localStorage.setItem('splitx_data', JSON.stringify(data));
}
function initializeAppData() {
    const initialData = {
        users: [
            {
                id: 1,
                name: "admin",
                email: "admin@gmail.com",
                password: "admin123",
                phone: "",
                role: "admin",
                active: true
            },
            {
                id: 2,
                name: "Abi",
                email: "abi@gmail.com",
                password: "abi123",
                phone: "9876543210",
                role: "user",
                active: true,
                pin: "1234"
            },
            {
                id: 3,
                name: "Vimal",
                email: "vimal@gmail.com",
                password: "vimal123",
                phone: "9876543211",
                role: "user",
                active: true,
                pin: "5678"
            }
        ],
        bills: [
            {
                id: "sample1",
                title: "Restaurant Dinner",
                amount: 1500,
                date: new Date().toISOString(),
                members: ["abi@gmail.com", "vimal@gmail.com"],
                paid: [],
                createdBy: "abi@gmail.com"
            },
            {
                id: "sample2",
                title: "Movie Tickets",
                amount: 800,
                date: new Date(Date.now() - 86400000).toISOString(), // Yesterday
                members: ["abi@gmail.com", "vimal@gmail.com"],
                paid: ["vimal@gmail.com"],
                createdBy: "vimal@gmail.com"
            }
        ],
        payments: [],
        reminders: []
    };
    localStorage.setItem('splitx_data', JSON.stringify(initialData));
}
// Example usage for signup, login, bill creation, etc.
function signupUser(name, email, password, phone) {
    const data = getAppData();
    if (data.users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
        alert('Email already registered!');
        return false;
    }
    const newUser = {
        id: Date.now(),
        name,
        email,
        password,
        phone,
        role: 'user',
        active: true
    };
    data.users.push(newUser);
    setAppData(data);
    alert('Signup successful! You can now login.');
    window.location.href = 'login.html';
    return true;
}

function loginUser(email, password) {
    const data = getAppData();
    
    // Check if user exists
    const user = data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if(!user) { 
        alert("Email not registered!"); 
        return false; 
    }
    
    // Validate password
    if(user.password !== password) { 
        alert("Incorrect password!"); 
        return false; 
    }
    
    // Check if account is active
    if(!user.active) { 
        alert("Your account is inactive. Please contact admin."); 
        return false; 
    }
    
    // Store user info in both storage locations for compatibility
    localStorage.setItem('splitx_user', JSON.stringify(user));
    localStorage.setItem('splitx_current_user', JSON.stringify(user));
    
    // Redirect based on role
    if(user.role === "admin") {
        window.location.href = "admin.html";
    } else {
        window.location.href = "user.html";
    }
    return true;
}
