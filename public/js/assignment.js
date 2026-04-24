document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    
    // Redirect if not admin or doctor
    if (!token || (role !== 'admin' && role !== 'doctor')) {
        window.location.href = '/dashboard';
        return;
    }

    const patientSelect = document.getElementById('patient-select');
    const doctorSelect = document.getElementById('doctor-select');
    const assignBtn = document.getElementById('assign-btn');
    const assignmentsList = document.getElementById('assignments-list');

    // Load patients and doctors
    async function loadPatients() {
        try {
            const response = await fetch('/api/patients', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await response.json();
            
            if (!response.ok) throw new Error(data.message || 'Failed to load patients');
            
            patientSelect.innerHTML = '<option value="">Select Patient</option>' + 
                data.map(patient => 
                    `<option value="${patient._id}">${patient.fullName} (${patient.age})</option>`
                ).join('');
        } catch (error) {
            console.error('Error loading patients:', error);
            patientSelect.innerHTML = '<option value="">Error loading patients</option>';
        }
    }

    async function loadDoctors() {
        try {
            const response = await fetch('/api/assignments/doctors', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await response.json();
            
            if (!response.ok) throw new Error(data.message || 'Failed to load doctors');
            
            doctorSelect.innerHTML = '<option value="">Select Doctor</option>' + 
                data.map(doctor => 
                    `<option value="${doctor._id}">Dr. ${doctor.fullName} (${doctor.specialization})</option>`
                ).join('');
        } catch (error) {
            console.error('Error loading doctors:', error);
            doctorSelect.innerHTML = '<option value="">Error loading doctors</option>';
        }
    }

    async function loadAssignments() {
        try {
            const response = await fetch('/api/patients', {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            const patients = await response.json();
            
            if (!response.ok) throw new Error(patients.message || 'Failed to load assignments');
            
            const assignedPatients = patients.filter(p => p.assignedDoctor);
            
            if (assignedPatients.length === 0) {
                assignmentsList.innerHTML = '<p>No assignments found</p>';
                return;
            }
            
            assignmentsList.innerHTML = assignedPatients.map(patient => `
                <div class="assignment-card">
                    <p><strong>Patient:</strong> ${patient.fullName}</p>
                    <p><strong>Assigned to:</strong> Dr. ${patient.assignedDoctor?.fullName || 'Unknown'}</p>
                    <button class="btn btn-small reassign-btn" data-patient-id="${patient._id}">Unassign</button>
                </div>
            `).join('');

            // Add event listeners for reassign buttons
            document.querySelectorAll('.reassign-btn').forEach(button => {
                button.addEventListener('click', async () => {
                    const patientId = button.dataset.patientId;
                    await deleteAssignment(patientId);
                });
            });
        } catch (error) {
            console.error('Error loading assignments:', error);
            assignmentsList.innerHTML = '<p>Error loading assignments</p>';
        }
    }

    // Delete assignment
    async function deleteAssignment(patientId) {
        if (!confirm('Are you sure you want to remove this assignment?')) return;

        try {
            const response = await fetch(`/api/assignments/${patientId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (!response.ok) throw new Error(data.message || 'Failed to delete assignment');

            alert('Assignment removed successfully!');
            loadAssignments(); // Refresh the list
        } catch (error) {
            console.error('Error deleting assignment:', error);
            alert(error.message);
        }
    }

    // Handle assignment
    assignBtn.addEventListener('click', async function() {
        const patientId = patientSelect.value;
        const doctorId = doctorSelect.value;
        
        if (!patientId || !doctorId) {
            alert('Please select both patient and doctor');
            return;
        }
        
        try {
            const response = await fetch('/api/assignments/assign', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ patientId, doctorId })
            });
            
            const data = await response.json();
            
            if (!response.ok) throw new Error(data.message || 'Assignment failed');
            
            alert('Patient assigned successfully!');
            loadAssignments();
        } catch (error) {
            alert(error.message);
        }
    });

    // Logout button
    document.getElementById('logout-btn').addEventListener('click', function() {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        localStorage.removeItem('role');
        window.location.href = '/';
    });

    // Initial load
    loadPatients();
    loadDoctors();
    loadAssignments();
});