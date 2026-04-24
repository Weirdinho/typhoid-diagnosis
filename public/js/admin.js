document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on the admin page
    if (!document.querySelector('.admin-container')) return;

    const token = localStorage.getItem('token');
    const userId = localStorage.getItem('userId');
    const role = localStorage.getItem('role');

    // Debug: Log token and role
    console.log('Auth details:', { token, userId, role });
    // Decode JWT payload
    try {
        const jwtPayload = token ? JSON.parse(atob(token.split('.')[1])) : null;
        console.log('JWT Payload:', jwtPayload);
    } catch (error) {
        console.error('Error decoding JWT:', error);
    }

    // Redirect to login if not authenticated or not admin
    if (!token || !userId || role !== 'admin') {
        console.warn('Redirecting to /auth due to missing auth or non-admin role');
        window.location.href = '/auth';
        return;
    }

    // Tab switching functionality
    const usersTab = document.getElementById('users-tab');
    const analyticsTab = document.getElementById('analytics-tab');
    const usersSection = document.getElementById('users-section');
    const analyticsSection = document.getElementById('analytics-section');

    usersTab.addEventListener('click', function(e) {
        e.preventDefault();
        usersTab.classList.add('active');
        analyticsTab.classList.remove('active');
        usersSection.classList.add('active');
        analyticsSection.classList.remove('active');
    });

    analyticsTab.addEventListener('click', function(e) {
        e.preventDefault();
        analyticsTab.classList.add('active');
        usersTab.classList.remove('active');
        analyticsSection.classList.add('active');
        usersSection.classList.remove('active');
        renderCharts();
    });

    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    logoutBtn.addEventListener('click', function() {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        localStorage.removeItem('Name');
        localStorage.removeItem('role');
        window.location.href = '/';
    });

    // Modal functionality
    const modal = document.getElementById('user-modal');
    const addUserBtn = document.getElementById('add-user-btn');
    const closeBtn = document.querySelector('.close-btn');
    const cancelBtn = document.getElementById('cancel-btn');

    addUserBtn.addEventListener('click', function() {
        document.getElementById('modal-title').textContent = 'Add New User';
        document.getElementById('user-form').reset();
        document.getElementById('user-id').value = '';
        modal.style.display = 'block';
    });
 
    closeBtn.addEventListener('click', function() {
        modal.style.display = 'none';
    });

    cancelBtn.addEventListener('click', function() {
        modal.style.display = 'none';
    });

    window.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });

    // Role-specific field visibility in modal
    const modalRoleSelect = document.getElementById('modal-role');
    const modalPatientFields = document.getElementById('modal-patient-fields');
    const modalDoctorFields = document.getElementById('modal-doctor-fields');

    modalRoleSelect.addEventListener('change', function() {
        modalPatientFields.style.display = 'none';
        modalDoctorFields.style.display = 'none';

        if (this.value === 'patient') {
            modalPatientFields.style.display = 'block';
        } else if (this.value === 'doctor') {
            modalDoctorFields.style.display = 'block';
        }
    });

    // Load users
    async function loadUsers() {
        try {
            const response = await fetch('/api/users', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const data = await response.json();
            console.log(data)

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load users');
            }

            const usersTable = document.getElementById('users-table').querySelector('tbody');
            usersTable.innerHTML = data.map(user => `
                <tr>
                    <td>${user.username}</td>
                    <td>${user.email}</td>
                    <td>${user.role}</td>
                    <td>${new Date(user.createdAt).toLocaleDateString()}</td>
                    <td>
                        <button class="btn edit-user" data-id="${user._id}">Edit</button>
                        <button class="btn btn-danger delete-user" data-id="${user._id}">Delete</button>
                    </td>
                </tr>
            `).join('');

            // Add event listeners to edit and delete buttons
            document.querySelectorAll('.edit-user').forEach(btn => {
                btn.addEventListener('click', function() {
                    editUser(this.dataset.id);
                });
            });

            document.querySelectorAll('.delete-user').forEach(btn => {
                btn.addEventListener('click', function() {
                    if (confirm('Are you sure you want to delete this user?')) {
                        deleteUser(this.dataset.id);
                    }
                });
            });
        } catch (error) {
            console.error('Error loading users:', error);
        }
    }

    // Edit user
    async function editUser(userId) {
        try {
            const response = await fetch(`/api/users/${userId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load user');
            }

            // Fill the form
            document.getElementById('modal-title').textContent = 'Edit User';
            document.getElementById('user-id').value = data.user._id;
            document.getElementById('modal-username').value = data.user.username;
            document.getElementById('modal-email').value = data.user.email;
            document.getElementById('modal-role').value = data.user.role;

            // Clear role-specific fields first
            document.getElementById('modal-patient-fullname').value = '';
            document.getElementById('modal-patient-age').value = '';
            document.getElementById('modal-doctor-fullname').value = '';
            document.getElementById('modal-doctor-specialization').value = '';

            // Fill role-specific fields if available
            if (data.user.role === 'patient' && data.profile) {
                document.getElementById('modal-patient-fullname').value = data.profile.fullName || '';
                document.getElementById('modal-patient-age').value = data.profile.age || '';
            } else if (data.user.role === 'doctor' && data.profile) {
                document.getElementById('modal-doctor-fullname').value = data.profile.fullName || '';
                document.getElementById('modal-doctor-specialization').value = data.profile.specialization || '';
            }

            // Show the modal
            modal.style.display = 'block';
        } catch (error) {
            console.error('Error editing user:', error);
            alert('Failed to load user data');
        } 
    }

    // Delete user
    async function deleteUser(userId) {
        try {
            const userId = localStorage.getItem('userId');
            const response = await fetch(`/api/admin/users/${userId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            console.log('Delete user response:', data);

            if (!response.ok) {
                throw new Error(data.message || 'Failed to delete user');
            }

            alert('User deleted successfully');
            loadUsers();
        } catch (error) {
            console.error('Error deleting user:', error);
            alert(`Failed to delete user: ${error.message}`);
        }
    }

    // User form submission
    document.getElementById('user-form').addEventListener('submit', async function(e) {
        e.preventDefault();

        const userId = document.getElementById('user-id').value;
        const username = document.getElementById('modal-username').value;
        const email = document.getElementById('modal-email').value;
        const password = document.getElementById('modal-password').value;
        const role = document.getElementById('modal-role').value;

        let additionalData = {};
        if (role === 'patient') {
            additionalData = {
                fullName: document.getElementById('modal-patient-fullname').value,
                age: document.getElementById('modal-patient-age').value
            };
        } else if (role === 'doctor') {
            additionalData = {
                fullName: document.getElementById('modal-doctor-fullname').value,
                specialization: document.getElementById('modal-doctor-specialization').value
            };
        }

        try {
            const url = userId ? `/api/users/${userId}` : '/api/users';
            const method = userId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method,
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, email, password, role, ...additionalData })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to save user');
            }

            alert('User saved successfully');
            modal.style.display = 'none';
            loadUsers();
        } catch (error) {
            console.error('Error saving user:', error);
            alert(error.message);
        }
    });

    // Search and filter functionality
    document.getElementById('user-search').addEventListener('input', function() {
        const searchTerm = this.value.toLowerCase();
        const rows = document.querySelectorAll('#users-table tbody tr');
        
        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm) ? '' : 'none';
        });
    });

    document.getElementById('role-filter').addEventListener('change', function() {
        const filterValue = this.value;
        const rows = document.querySelectorAll('#users-table tbody tr');
        
        rows.forEach(row => {
            if (filterValue === 'all') {
                row.style.display = '';
            } else {
                const role = row.cells[2].textContent.toLowerCase();
                row.style.display = role.includes(filterValue) ? '' : 'none';
            }
        });
    });

    // Render charts (simplified example)
    function renderCharts() {
        // Registration chart
        const registrationsCtx = document.getElementById('registrations-chart').getContext('2d');
        new Chart(registrationsCtx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
                datasets: [{
                    label: 'User Registrations',
                    data: [12, 19, 3, 5, 2, 3],
                    backgroundColor: 'rgba(52, 152, 219, 0.2)',
                    borderColor: 'rgba(52, 152, 219, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });

        // Diagnosis chart
        const diagnosisCtx = document.getElementById('diagnosis-chart').getContext('2d');
        new Chart(diagnosisCtx, {
            type: 'pie',
            data: {
                labels: ['Confirmed Typhoid', 'Suspected Typhoid', 'Not Typhoid', 'Inconclusive'],
                datasets: [{
                    data: [12, 5, 8, 3],
                    backgroundColor: [
                        'rgba(231, 76, 60, 0.7)',
                        'rgba(241, 196, 15, 0.7)',
                        'rgba(46, 204, 113, 0.7)',
                        'rgba(149, 165, 166, 0.7)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true
            }
        });

        // Activity chart
        const activityCtx = document.getElementById('activity-chart').getContext('2d');
        new Chart(activityCtx, {
            type: 'bar',
            data: {
                labels: ['Symptoms', 'Tests', 'Diagnosis', 'Logins'],
                datasets: [{
                    label: 'Last 30 Days',
                    data: [65, 59, 80, 81],
                    backgroundColor: 'rgba(52, 152, 219, 0.7)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    // Initial load
    loadUsers();
});