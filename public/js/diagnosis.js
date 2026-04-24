document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    const userId = localStorage.getItem('userId');
    
    // Redirect if not doctor
    if (!token || role !== 'doctor') {
        window.location.href = '/dashboard';
        return;
    }

    // DOM Elements
    const patientList = document.getElementById('patient-list');
    const patientName = document.getElementById('patient-name');
    const patientAgeGender = document.getElementById('patient-age-gender');
    const patientStatus = document.getElementById('patient-status');
    const diagnosisForm = document.getElementById('diagnosis-form');
    const addTreatmentBtn = document.getElementById('add-treatment-btn');
    const treatmentItems = document.getElementById('treatment-items');
    const treatmentTemplate = document.getElementById('treatment-template');
    
    let currentPatient = null;
    let doctorPatients = [];

    // Initialize the page
    async function init() {
        await loadDoctorPatients();
        setupEventListeners();
    }

    // Load patients assigned to this doctor
    async function loadDoctorPatients() {
        try {
            // Get doctor profile
            const doctorResponse = await fetch(`/api/doctors/patients`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const doctorData = await doctorResponse.json();
            
            if (!doctorResponse.ok) {
                throw new Error(doctorData.message || 'Failed to load doctor profile');
            }
            
            // Get patients with details
            const patientsResponse = await fetch(`/api/doctors/patients`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const patientsData = await patientsResponse.json();
            
            if (!patientsResponse.ok) {
                throw new Error(patientsData.message || 'Failed to load patients');
            }
            
            doctorPatients = patientsData;
            renderPatientList();
            
            // Select first patient by default if ID in URL
            const urlParams = new URLSearchParams(window.location.search);
            const patientId = urlParams.get('patient');
            
            if (patientId) {
                selectPatient(patientId);
            } else if (doctorPatients.length > 0) {
                selectPatient(doctorPatients[0]._id);
            }
        } catch (error) {
            console.error('Error loading patients:', error);
            patientList.innerHTML = `<div class="error">${error.message}</div>`;
        }
    }

    // Render patient list
    function renderPatientList() {
        patientList.innerHTML = doctorPatients.map(patient => `
            <div class="patient-card" data-id="${patient._id}">
                <h3>${patient.fullName}</h3>
                <p>${patient.age} years • ${patient.gender}</p>
                <p>Last visit: ${new Date(patient.updatedAt).toLocaleDateString()}</p>
            </div>
        `).join('');
    }

    // Select a patient
    async function selectPatient(patientId) {
        // Update UI
        document.querySelectorAll('.patient-card').forEach(card => {
            card.classList.toggle('active', card.dataset.id === patientId);
        });
        
        // Load patient details
        try {
            const response = await fetch(`/api/patients/${patientId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Failed to load patient details');
            }
            
            currentPatient = data;
            updatePatientDisplay();
            loadExistingDiagnosis();
        } catch (error) {
            console.error('Error loading patient details:', error);
            alert(error.message);
        }
    }

    // Update patient display
    function updatePatientDisplay() {
        if (!currentPatient) return;
        
        document.getElementById('patient-id').value = currentPatient._id;
        patientName.textContent = currentPatient.fullName;
        patientAgeGender.textContent = `${currentPatient.age} years • ${currentPatient.gender}`;
        
        // Determine patient status based on latest diagnosis
        const latestDiagnosis = currentPatient.diagnoses?.[0];
        if (latestDiagnosis) {
            const statusMap = {
                'confirmed_typhoid': 'Confirmed Typhoid',
                'suspected_typhoid': 'Suspected Typhoid',
                'not_typhoid': 'Not Typhoid',
                'inconclusive': 'Inconclusive'
            };
            patientStatus.textContent = `Status: ${statusMap[latestDiagnosis.diagnosis] || 'Unknown'}`;
        } else {
            patientStatus.textContent = 'Status: Not diagnosed';
        }
    }

    // Load existing diagnosis if available
    function loadExistingDiagnosis() {
        if (!currentPatient) return;
        
        const latestDiagnosis = currentPatient.diagnoses?.[0];
        if (!latestDiagnosis) {
            // Clear form if no diagnosis exists
            diagnosisForm.reset();
            treatmentItems.innerHTML = '';
            return;
        }
        
        // Fill diagnosis form
        document.getElementById('diagnosis-type').value = latestDiagnosis.diagnosis;
        document.getElementById('diagnosis-summary').value = latestDiagnosis.diagnosisSummary || '';
        document.getElementById('follow-up-date').value = latestDiagnosis.followUpDate ? 
            new Date(latestDiagnosis.followUpDate).toISOString().split('T')[0] : '';
        document.getElementById('recommendations').value = latestDiagnosis.recommendations?.join('\n') || '';
        
        // Fill treatment items
        treatmentItems.innerHTML = '';
        if (latestDiagnosis.treatmentPlan?.length > 0) {
            latestDiagnosis.treatmentPlan.forEach(treatment => {
                addTreatmentItem(
                    treatment.medication,
                    treatment.dosage,
                    treatment.frequency,
                    treatment.duration
                );
            });
        }
    }

    // Add a new treatment item
    function addTreatmentItem(medication = '', dosage = '', frequency = '', duration = '') {
        const clone = treatmentTemplate.content.cloneNode(true);
        const item = clone.querySelector('.treatment-item');
        
        if (medication) item.querySelector('.medication').value = medication;
        if (dosage) item.querySelector('.dosage').value = dosage;
        if (frequency) item.querySelector('.frequency').value = frequency;
        if (duration) item.querySelector('.duration').value = duration;
        
        item.querySelector('.remove-treatment').addEventListener('click', () => {
            item.remove();
        });
        
        treatmentItems.appendChild(clone);
    }

    // Setup event listeners
    function setupEventListeners() {
        // Patient selection
        patientList.addEventListener('click', (e) => {
            const patientCard = e.target.closest('.patient-card');
            if (patientCard) {
                selectPatient(patientCard.dataset.id);
            }
        });
        
        // Add treatment button
        addTreatmentBtn.addEventListener('click', () => {
            addTreatmentItem();
        });
        
        // Form submission
        diagnosisForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await submitDiagnosis(false);
        });
        
        // Save draft button
        document.getElementById('save-draft-btn').addEventListener('click', async () => {
            await submitDiagnosis(true);
        });
        
        // Logout button
        document.getElementById('logout-btn').addEventListener('click', () => {
            localStorage.removeItem('token');
            localStorage.removeItem('userId');
            localStorage.removeItem('role');
            window.location.href = '/';
        });
    }

    // Submit diagnosis
    async function submitDiagnosis(isDraft) {
        if (!currentPatient) {
            alert('Please select a patient first');
            return;
        }
        
        // Gather treatment items
        const treatmentPlan = [];
        document.querySelectorAll('.treatment-item').forEach(item => {
            treatmentPlan.push({
                medication: item.querySelector('.medication').value,
                dosage: item.querySelector('.dosage').value,
                frequency: item.querySelector('.frequency').value,
                duration: item.querySelector('.duration').value
            });
        });
        
        // Prepare diagnosis data
        const diagnosisData = {
            patientId: currentPatient._id,
            diagnosis: document.getElementById('diagnosis-type').value,
            diagnosisSummary: document.getElementById('diagnosis-summary').value,
            treatmentPlan: treatmentPlan,
            followUpDate: document.getElementById('follow-up-date').value || undefined,
            recommendations: document.getElementById('recommendations').value
                .split('\n')
                .filter(rec => rec.trim() !== ''),
            isDraft: isDraft
        };
        
        try {
            const response = await fetch('/api/doctors/diagnosis', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(diagnosisData)
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Failed to submit diagnosis');
            }
            
            alert(`Diagnosis ${isDraft ? 'saved as draft' : 'submitted'} successfully!`);
            selectPatient(currentPatient._id); // Refresh the data
        } catch (error) {
            console.error('Error submitting diagnosis:', error);
            alert(error.message);
        }
    }

    // Initialize the page
    init();
});