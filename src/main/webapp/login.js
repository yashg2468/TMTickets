document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('signupForm').addEventListener('submit', handleSignup);
});

async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();
    
    if (!username || !password) {
        alert('Please fill in all fields');
        return;
    }
    
    try {
        const response = await fetch('/yygupta_CSCI201_Assignment3/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const result = await response.json();
        
        if (result.success) {
            localStorage.setItem('logged-in', 'true');
            localStorage.setItem('user-username', username);
            localStorage.setItem('user-id', result.userId);
            window.location.href = 'index.html';
        } else {
            alert(result.message || 'Login failed. Please check your credentials.');
        }
    } catch (error) {
        console.error('Error logging in:', error);
        alert('Login failed. Please try again.');
    }
}

async function handleSignup(e) {
    e.preventDefault();
    
    const username = document.getElementById('signupUsername').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value.trim();
    const confirmPassword = document.getElementById('signupConfirmPassword').value.trim();
    
    if (!username || !email || !password || !confirmPassword) {
        alert('Data is missing');
        return;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        alert('Please enter a valid email address');
        // Clear all signup fields
        clearSignupForm();
        return;
    }
    
    // Check if passwords match
    if (password !== confirmPassword) {
        alert('Passwords do not match');
        // Clear all signup fields
        clearSignupForm();
        return;
    }
    
    try {
        const response = await fetch('/yygupta_CSCI201_Assignment3/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        
        const result = await response.json();
        
        if (result.success) {
            localStorage.setItem('logged-in', 'true');
            localStorage.setItem('user-username', username);
            localStorage.setItem('user-id', result.userId);
            window.location.href = 'index.html';
        } else {
            alert(result.message || 'There is already an account associated with the email');
            // Clear all signup fields when username/email already exists
            clearSignupForm();
        }
    } catch (error) {
        console.error('Error signing up:', error);
        alert('Registration failed. Please try again.');
        clearSignupForm();
    }
}

// Helper function to clear all signup form fields
function clearSignupForm() {
    document.getElementById('signupUsername').value = '';
    document.getElementById('signupEmail').value = '';
    document.getElementById('signupPassword').value = '';
    document.getElementById('signupConfirmPassword').value = '';
    document.getElementById('signupUsername').focus();
}
