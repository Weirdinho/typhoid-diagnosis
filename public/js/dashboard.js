document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on the dashboard page
    if (!document.querySelector('.dashboard')) return;

    const token = localStorage.getItem('token');
    const userId = localStorage.getItem('userId');
    const role = localStorage.getItem('role');
   const name= localStorage.getItem('Name')



    // Redirect to login if not authenticated
    if (!token || !name || !role || !userId) {
        window.location.href = '/auth';
        return;
    }
 


    // Set user greeting
    const userGreeting = document.getElementById('user-greeting');
    userGreeting.textContent = `Welcome, ${name}`; // In a real app, you'd fetch the username

    // Show the appropriate dashboard based on role
    const patientDashboard = document.getElementById('patient-dashboard');
    const doctorDashboard = document.getElementById('doctor-dashboard');
    const adminDashboard = document.getElementById('admin-dashboard');

    patientDashboard.style.display = 'none';
    doctorDashboard.style.display = 'none';
    adminDashboard.style.display = 'none';

    if (role === 'patient') {
        patientDashboard.style.display = 'block';
        loadPatientDashboard();
    } else if (role === 'doctor') {
        doctorDashboard.style.display = 'block';
        loadDoctorDashboard();
    } else if (role === 'admin') {
        adminDashboard.style.display = 'block';
        loadAdminDashboard();
    }

    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    logoutBtn.addEventListener('click', function() {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        localStorage.removeItem('Name')
        localStorage.removeItem('role');
        window.location.href = '/';
    });

    // Load patient dashboard data
    async function loadPatientDashboard() {
        try {
            const response = await fetch('/api/users/profile', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load profile');
            }

            userGreeting.textContent = `Welcome, ${data.profile.fullName || data.user.username}`;

            // Load recent activity (simplified example)
            const activityList = document.getElementById('patient-activity-list');
            activityList.innerHTML = `
                <div class="activity-item">
                    <span>Last login: ${new Date().toLocaleString()}</span>
                </div>
            `;
        } catch (error) {
            console.error('Error loading patient dashboard:', error);
        }
    }

    // Load doctor dashboard data
    async function loadDoctorDashboard() {
        try {
            const response = await fetch('/api/doctors/patients', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load patients');
            }

            const patientList = document.getElementById('patient-list');
            if (data.length === 0) {
                patientList.innerHTML = '<p>No patients assigned to you yet.</p>';
                return;
            }

            patientList.innerHTML = data.map(patient => `
                <div class="patient-card">
                    <div>
                        <h4>${patient.fullName}</h4>
                        <p>Age: ${patient.age} • ${patient.gender}</p>
                    </div>
                    <span>&rarr;</span>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading doctor dashboard:', error);
        }
    }

    // Load admin dashboard data
    async function loadAdminDashboard() {
        try {
            const response = await fetch('/api/users', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load users');
            }

            // Update stats (simplified example)
            document.getElementById('total-users').textContent = data.length;
            document.getElementById('active-patients').textContent = data.filter(u => u.role === 'patient').length;
            document.getElementById('registered-doctors').textContent = data.filter(u => u.role === 'doctor').length;
        } catch (error) {
            console.error('Error loading admin dashboard:', error);
        }
    }
});