document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on the results page
    if (!document.querySelector('.results-container')) return;

    const token = localStorage.getItem('token');
    const userId = localStorage.getItem('userId');
    const role = localStorage.getItem('role');
    const patientId = localStorage.getItem('patientId')

    // Redirect to login if not authenticated
    if (!token || !userId || !role) {
        window.location.href = '/auth';
        return;
    }

    // Tab switching functionality
    const testsTab = document.getElementById('tests-tab');
    const diagnosisTab = document.getElementById('diagnosis-tab');
    const testsSection = document.getElementById('tests-section');
    const diagnosisSection = document.getElementById('diagnosis-section');

    testsTab.addEventListener('click', function(e) {
        e.preventDefault();
        testsTab.classList.add('active');
        diagnosisTab.classList.remove('active');
        testsSection.classList.add('active');
        diagnosisSection.classList.remove('active');
    });

    diagnosisTab.addEventListener('click', function(e) {
        e.preventDefault();
        diagnosisTab.classList.add('active');
        testsTab.classList.remove('active');
        diagnosisSection.classList.add('active');
        testsSection.classList.remove('active');
    });

    // Logout button
    const logoutBtn = document.getElementById('logout-btn');
    logoutBtn.addEventListener('click', function() {
        localStorage.removeItem('token');
        localStorage.removeItem('userId');
        localStorage.removeItem('role');
        window.location.href = '/';
    });

    // Load test results
    async function loadTestResults() {
        try {
          const url = "/api/doctors/test-results";
      
          const response = await fetch(url, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
      
          const data = await response.json();
      
          if (!response.ok) {
            throw new Error(data.message || "Failed to load test results");
          }
      
          const testResults = data;
      
          const testResultsTable = document
            .getElementById("test-results-table")
            .querySelector("tbody");
          if (!testResults || testResults.length === 0) {
            testResultsTable.innerHTML =
              '<tr><td colspan="6">No test results available</td></tr>';
            return;
          }
      
          testResultsTable.innerHTML = testResults
            .map(
              (result) => `
                <tr>
                  <td>${new Date(result.conductedAt).toLocaleDateString()}</td>
                  <td>${result.testName}</td>
                  <td>${result.testType.replace("_", " ")}</td>
                  <td>${result.result}</td>
                  <td><span class="interpretation ${result.interpretation}">${
                result.interpretation
              }</span></td>
                  <td>${result.conductedBy?.fullName || "N/A"}</td>
                </tr>
              `
            )
            .join("");
        } catch (error) {
          console.error("Error loading test results:", error);
          const testResultsTable = document
            .getElementById("test-results-table")
            .querySelector("tbody");
          testResultsTable.innerHTML = `<tr><td colspan="6">Error: ${error.message}</td></tr>`;
        }
      }
    // Load diagnosis
    async function loadDiagnosis() {
        try {
            let url = '/api/diagnosis/patient';
            if (role === 'patient') {
                // Check if viewing a specific patient's diagnosis
                const urlParams = new URLSearchParams(window.location.search);
                const patientId = urlParams.get('patient');
                if (patientId) {
                    url = `/api/patients/${patientId}`;
                }
            }

            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to load diagnosis');
            }

            // For doctor viewing specific patient
            const diagnoses = role === 'doctor' && data.diagnoses ? data.diagnoses : data;

            const diagnosisDetails = document.getElementById('diagnosis-details');
            if (diagnoses.length === 0) {
                diagnosisDetails.innerHTML = `
                    <div class="diagnosis-card">
                        <h3>No diagnosis available</h3>
                        <p>You don't have any diagnosis records yet.</p>
                    </div>
                `;
                return;
            }

            diagnosisDetails.innerHTML = diagnoses.map(diagnosis => `
                <div class="diagnosis-card">
                    <h3>Diagnosis: ${diagnosis.diagnosis.replace('_', ' ')}</h3>
                    <p><strong>Date:</strong> ${new Date(diagnosis.diagnosedAt).toLocaleDateString()}</p>
                    <p><strong>Doctor:</strong> ${diagnosis.doctor?.fullName || 'N/A'}</p>
                    
                    <div class="diagnosis-summary">
                        <h4>Summary</h4>
                        <p>${diagnosis.diagnosisSummary || 'No summary provided.'}</p>
                    </div>
                    
                    <div class="treatment-plan">
                        <h4>Treatment Plan</h4>
                        ${diagnosis.treatmentPlan?.length > 0 ? 
                            `<ul>${diagnosis.treatmentPlan.map(treatment => `
                                <li>
                                    <strong>${treatment.medication}:</strong> 
                                    ${treatment.dosage} ${treatment.frequency} for ${treatment.duration}
                                </li>
                            `).join('')}</ul>` : 
                            '<p>No treatment plan provided.</p>'}
                    </div>
                    
                    <div class="recommendations">
                        <h4>Recommendations</h4>
                        ${diagnosis.recommendations?.length > 0 ? 
                            `<ul>${diagnosis.recommendations.map(rec => `<li>${rec}</li>`).join('')}</ul>` : 
                            '<p>No recommendations provided.</p>'}
                    </div>
                    
                    ${diagnosis.followUpDate ? 
                        `<p><strong>Follow-up Date:</strong> ${new Date(diagnosis.followUpDate).toLocaleDateString()}</p>` : ''}
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading diagnosis:', error);
        }
    }

    // Initial load
    loadTestResults();
    loadDiagnosis();

    // Search and filter functionality
    document.getElementById('test-search').addEventListener('input', function() {
        const searchTerm = this.value.toLowerCase();
        const rows = document.querySelectorAll('#test-results-table tbody tr');
        
        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            row.style.display = text.includes(searchTerm) ? '' : 'none';
        });
    });

    document.getElementById('test-filter').addEventListener('change', function() {
        const filterValue = this.value;
        const rows = document.querySelectorAll('#test-results-table tbody tr');
        
        rows.forEach(row => {
            if (filterValue === 'all') {
                row.style.display = '';
            } else {
                const testType = row.cells[2].textContent.toLowerCase().replace(' ', '_');
                row.style.display = testType.includes(filterValue) ? '' : 'none';
            }
        });
    });
});