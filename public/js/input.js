document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on the input page
    if (!document.querySelector('.input-container')) return;

    const token = localStorage.getItem('token');
    const userId = localStorage.getItem('userId');
    const role = localStorage.getItem('role');

    // Redirect to login if not authenticated
    if (!token || !userId || !role) {
        window.location.href = '/auth';
        return;
    }

    // Show the appropriate input form based on role
    const symptomInput = document.getElementById('symptom-input');
    const testInput = document.getElementById('test-input');

    if (role === 'patient') {
        symptomInput.style.display = 'block';
        setupSymptomForm();
    } else if (role === 'doctor') {
        testInput.style.display = 'block';
        setupTestForm();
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

    // Toggle symptom details based on checkbox
    document.getElementById('fever-present').addEventListener('change', function() {
        document.getElementById('fever-details').style.display = this.checked ? 'block' : 'none';
    });

    document.getElementById('headache-present').addEventListener('change', function() {
        document.getElementById('headache-details').style.display = this.checked ? 'block' : 'none';
    });

    document.getElementById('stomach-ache-present').addEventListener('change', function() {
        document.getElementById('stomach-ache-details').style.display = this.checked ? 'block' : 'none';
    });

    // Setup symptom form submission
    function setupSymptomForm() {
        const form = document.getElementById('symptom-form');
        form.addEventListener('submit', async function(e) {
            e.preventDefault();

            const symptomData = {
                fever: {
                    present: document.getElementById('fever-present').checked,
                    severity: document.getElementById('fever-severity').value,
                    duration: document.getElementById('fever-duration').value
                },
                headache: {
                    present: document.getElementById('headache-present').checked,
                    severity: document.getElementById('headache-severity').value
                },
                stomachAche: {
                    present: document.getElementById('stomach-ache-present').checked,
                    severity: document.getElementById('stomach-ache-severity').value
                },
                weakness: document.getElementById('weakness-present').checked,
                lossOfAppetite: document.getElementById('loss-appetite-present').checked,
                nausea: document.getElementById('nausea-present').checked,
                vomiting: document.getElementById('vomiting-present').checked,
                diarrhea: document.getElementById('diarrhea-present').checked,
                constipation: document.getElementById('constipation-present').checked,
                rash: document.getElementById('rash-present').checked,
                cough: document.getElementById('cough-present').checked,
                additionalNotes: document.getElementById('additional-notes').value
            };

            try {
                const response = await fetch('/api/patients/symptoms', {
                    method: 'POST',
                    headers: { 
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(symptomData)
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Failed to submit symptoms');
                }

                alert('Symptoms submitted successfully!');
                window.location.href = '/dashboard';
            } catch (error) {
                alert(error.message);
            }
        });
    }

    // Setup test form submission
    async function setupTestForm() {
        // Load assigned patients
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

            const patientSelect = document.getElementById('test-patient');
            patientSelect.innerHTML = '<option value="">Select Patient</option>' + 
                data.map(patient => 
                    `<option value="${patient._id}">${patient.fullName} (${patient.age} ${patient.gender})</option>`
                ).join('');
        } catch (error) {
            console.error('Error loading patients:', error);
        }

        // Form submission
        const form = document.getElementById('test-form');
        form.addEventListener('submit', async function(e) {
            e.preventDefault();

            const testData = {
                patientId: document.getElementById('test-patient').value,
                testType: document.getElementById('test-type').value,
                testName: document.getElementById('test-name').value,
                result: document.getElementById('test-result').value,
                interpretation: document.getElementById('test-interpretation').value,
                notes: document.getElementById('test-notes').value
            };

            try {
                const response = await fetch('/api/doctors/test-results', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(testData)
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Failed to submit test results');
                }

                alert('Test results submitted successfully!');
                window.location.href = '/dashboard';
            } catch (error) {
                alert(error.message);
            }
        });
    }
});