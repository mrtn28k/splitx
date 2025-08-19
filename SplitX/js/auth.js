// Check if user is authenticated
function isAuthenticated() {
    return localStorage.getItem('splitx_current_user') !== null || 
           localStorage.getItem('splitx_user') !== null;
}

// Get current user data
function getCurrentUser() {
    // Try to get from splitx_current_user first
    let userData = localStorage.getItem('splitx_current_user');
    
    // If not found, try splitx_user as fallback
    if (!userData) {
        userData = localStorage.getItem('splitx_user');
    }
    
    return userData ? JSON.parse(userData) : null;
}

// Handle login functionality
function handleLogin(email, password) {
    const data = JSON.parse(localStorage.getItem('splitx_data')) || { users: [] };
    
    // Debug info
    console.log("Login attempt with:", email);
    console.log("Users in storage:", data.users.length);
    console.log("User emails in storage:", data.users.map(u => u.email));
    
    // Case-insensitive email comparison, exact password match
    const user = data.users.find(u => 
        u.email.toLowerCase() === email.toLowerCase() && 
        u.password === password
    );
    
    if (user) {
        console.log("User found:", user);
        
        if (user.active === false) {
            alert('Your account has been deactivated. Please contact admin.');
            return false;
        }
        
        // Store logged in user (using both storage keys for compatibility)
        localStorage.setItem('splitx_current_user', JSON.stringify(user));
        localStorage.setItem('splitx_user', JSON.stringify(user));
        console.log("User stored in localStorage");
        
        // Redirect based on role
        if (user.role === 'admin') {
            window.location.href = 'admin.html';
        } else {
            window.location.href = 'user.html';
        }
        return true;
    }
    console.log("Login failed: User not found or password mismatch");
    return false;
}

// Redirect to appropriate page based on auth status and current page
function handleAuthRedirect() {
    const currentPath = window.location.pathname;
    const isLoginPage = currentPath.includes('login.html');
    const isSignupPage = currentPath.includes('signup.html');
    const isAuthPage = isLoginPage || isSignupPage;
    const isAdminPage = currentPath.includes('admin.html');
    const isUserPage = currentPath.includes('user.html');

    const user = getCurrentUser();

    // If not authenticated and not on auth pages, redirect to login
    if (!user && !isAuthPage) {
        window.location.href = 'login.html';
        return;
    }

    // If authenticated and on auth pages, redirect to appropriate dashboard
    if (user && isAuthPage) {
        window.location.href = user.role === 'admin' ? 'admin.html' : 'user.html';
        return;
    }

    // Role-specific page checks
    if (user) {
        if (isAdminPage && user.role !== 'admin') {
            window.location.href = 'user.html';
        } else if (isUserPage && user.role === 'admin') {
            window.location.href = 'admin.html';
        }
    }
}

// Handle logout
function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        // Clear current user data from both storage keys
        localStorage.removeItem('splitx_current_user');
        localStorage.removeItem('splitx_user');
        window.location.href = 'login.html';
    }
}

// Check authentication status on page load
document.addEventListener('DOMContentLoaded', () => {
    handleAuthRedirect();

    // Add event listeners to logout buttons
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    const adminLogoutBtn = document.getElementById('admin-logout-btn');
    if (adminLogoutBtn) {
        adminLogoutBtn.addEventListener('click', handleLogout);
    }
});
