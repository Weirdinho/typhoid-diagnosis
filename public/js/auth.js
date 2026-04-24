document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on the auth page
    if (!document.querySelector('.auth-container')) return;

    // Get URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const registerParam = urlParams.get('register');

    // Tab switching functionality
    const loginTab = document.getElementById('login-tab');
    const registerTab = document.getElementById('register-tab');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const switchToRegister = document.getElementById('switch-to-register');
    const switchToLogin = document.getElementById('switch-to-login');

    // Show register form if register param is true
    if (registerParam === 'true') {
        loginTab.classList.remove('active');
        registerTab.classList.add('active');
        loginForm.classList.remove('active');
        registerForm.classList.add('active');
    }

    // Tab click handlers
    loginTab.addEventListener('click', function(e) {
        e.preventDefault();
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
        loginForm.classList.add('active');
        registerForm.classList.remove('active');
    });

    registerTab.addEventListener('click', function(e) {
        e.preventDefault();
        registerTab.classList.add('active');
        loginTab.classList.remove('active');
        registerForm.classList.add('active');
        loginForm.classList.remove('active');
    });

    // Switch link handlers
    switchToRegister.addEventListener('click', function(e) {
        e.preventDefault();
        registerTab.click();
    });

    switchToLogin.addEventListener('click', function(e) {
        e.preventDefault();
        loginTab.click();
    });

    // Role-specific field visibility
    const roleSelect = document.getElementById('register-role');
    const patientFields = document.getElementById('patient-fields');
    const doctorFields = document.getElementById('doctor-fields');

    roleSelect.addEventListener('change', function() {
        patientFields.style.display = 'none';
        doctorFields.style.display = 'none';

        if (this.value === 'patient') {
            patientFields.style.display = 'block';
        } else if (this.value === 'doctor') {
            doctorFields.style.display = 'block';
        }
    });

    // Login form submission
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Login failed');
            }

            // Store token and redirect to dashboard
            localStorage.setItem('token', data.token);
            localStorage.setItem('userId', data.userId);
            localStorage.setItem('Name', data.username ) 
            localStorage.setItem('doctorId', data.doctorId)
            localStorage.setItem('patientId', data.patientId)
            localStorage.setItem('role', data.role);
            window.location.href = '/dashboard';
        } catch (error) {
            alert(error.message);
        }
    });

    // Registration form submission
    registerForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const username = document.getElementById('register-username').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const role = document.getElementById('register-role').value;

        let additionalData = {};
        if (role === 'patient') {
            additionalData = {
                fullName: document.getElementById('patient-fullname').value,
                age: document.getElementById('patient-age').value,
                gender: document.getElementById('patient-gender').value
            };
        } else if (role === 'doctor') {
            additionalData = {
                fullName: document.getElementById('doctor-fullname').value,
                specialization: document.getElementById('doctor-specialization').value,
                licenseNumber: document.getElementById('doctor-license').value
            };
        }
 
        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, email, password, role, ...additionalData })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Registration failed');
            }

            // Store token and redirect to dashboard
            localStorage.setItem('token', data.token);
            localStorage.setItem('userId', data.userId);
            localStorage.setItem('Name', data.username )
            localStorage.setItem('role', data.role);
            window.location.href = '/dashboard';
        } catch (error) {
            alert(error.message);
        }
    });

    // Check if user is already logged in
    const token = localStorage.getItem('token');
    if (token) {
        window.location.href = '/dashboard';
    }
});