document.addEventListener("DOMContentLoaded", function () {
  // Get user data
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");
  const userId = localStorage.getItem("userId");

  // Redirect if not doctor
  if (!token || role !== "doctor") {
    window.location.href = "/dashboard";
    return;
  }

  // DOM Elements
  const patientList = document.getElementById("patient-list");
  const patientName = document.getElementById("patient-name");
  const patientAgeGender = document.getElementById("patient-age-gender");
  const patientDoctor = document.getElementById("patient-doctor");
  const tabButtons = document.querySelectorAll(".tab-btn");
  const tabPanes = document.querySelectorAll(".tab-pane");
  const addButtons = {
    symptom: document.getElementById("add-symptom-btn"),
    test: document.getElementById("add-test-btn"),
    diagnosis: document.getElementById("add-diagnosis-btn"),
    treatment: document.getElementById("add-treatment-btn"),
  };

  // Modal elements
  const symptomModal = document.getElementById("symptom-modal");
  const symptomForm = document.getElementById("symptom-form");
  const diagnosisModal = document.getElementById("diagnosis-modal");
  const diagnosisForm = document.getElementById("diagnosis-form");

  // Validate DOM elements
  if (!patientList) console.error("Element with ID 'patient-list' not found");
  if (!patientName) console.error("Element with ID 'patient-name' not found");
  if (!patientAgeGender)
    console.error("Element with ID 'patient-age-gender' not found");
  if (!patientDoctor)
    console.error("Element with ID 'patient-doctor' not found");
  if (!symptomModal) console.error("Element with ID 'symptom-modal' not found");
  if (!symptomForm) console.error("Element with ID 'symptom-form' not found");
  if (!diagnosisModal)
    console.error("Element with ID 'diagnosis-modal' not found");
  if (!diagnosisForm)
    console.error("Element with ID 'diagnosis-form' not found");
  if (tabButtons.length === 0)
    console.error("No elements with class 'tab-btn' found");
  if (tabPanes.length === 0)
    console.error("No elements with class 'tab-pane' found");

  let currentPatient = null;
  let doctorPatients = [];

  // Initialize the page
  async function init() {
    await loadDoctorPatients();
    setupEventListeners();
    setupSymptomModalListeners();
    setupDiagnosisModalListeners();
    setupTreatmentModalListeners();
  }

  // Load patients assigned to this doctor
  async function loadDoctorPatients() {
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`/api/doctors/patients`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load patients");
      }

      doctorPatients = data;
      renderPatientList();

      if (doctorPatients.length > 0) {
        selectPatient(doctorPatients[0]._id);
      }
    } catch (error) {
      console.error("Error loading patients:", error);
      if (patientList) {
        patientList.innerHTML = `<div class="error">${error.message}</div>`;
      } else {
        console.error("Cannot display error: patient-list element not found");
      }
    }
  }

  // Render patient list
  function renderPatientList() {
    if (!patientList) return;
    patientList.innerHTML = doctorPatients
      .map(
        (patient) => `
            <div class="patient-card" data-id="${patient._id}">
                <h3>${patient.fullName}</h3>
                <p>${patient.age} years • ${patient.gender}</p>
                <p>Last visit: ${new Date(
                  patient.updatedAt
                ).toLocaleDateString()}</p>
            </div>
        `
      )
      .join("");
  }

  // Select a patient
  async function selectPatient(patientId) {
    document.querySelectorAll(".patient-card").forEach((card) => {
      card.classList.toggle("active", card.dataset.id === patientId);
    });
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`/api/patients/${patientId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load patient details");
      }

      currentPatient = data;

      updatePatientDisplay();
      await loadPatientData();
    } catch (error) {
      console.error("Error loading patient details:", error);
      alert(error.message);
    }
  }

  // Update patient display
  function updatePatientDisplay() {
    Doctor=localStorage.getItem("Name")
    if (!currentPatient) return;

    if (patientName) patientName.textContent = currentPatient.fullName;
    if (patientAgeGender) {
      patientAgeGender.textContent = `${currentPatient.age} years • ${currentPatient.gender}`;
    }
    if (patientDoctor) {
      patientDoctor.textContent = `Doctor: ${
        Doctor || "Not assigned"
      }`;
    }
  }

  // Load patient data for all tabs
  async function loadPatientData() {
    if (!currentPatient) return;

    await loadOverviewData();
    await loadSymptoms();
    await loadTests();
    await loadDiagnosis();
    await loadTreatment();
  }

  // Load overview data
  async function loadOverviewData() {
    const recentSymptoms = currentPatient.symptoms?.slice(0, 3) || [];
    console.log(recentSymptoms);
    const recentSymptomsEl = document.getElementById("recent-symptoms");
    if (recentSymptomsEl) {
      recentSymptomsEl.innerHTML =
        recentSymptoms.length > 0
          ? `<ul>${recentSymptoms
              .map((s) => `<li>${s.additionalNotes} (${s.fever.severity})</li>`)
              .join("")}</ul>`
          : "<p>No recent symptoms reported</p>";
    }

    const latestTests = currentPatient.testResults?.slice(0, 3) || [];
    const latestTestsEl = document.getElementById("latest-tests");
    if (latestTestsEl) {
      latestTestsEl.innerHTML =
        latestTests.length > 0
          ? `<ul>${latestTests
              .map(
                (t) =>
                  `<li>${t.testName}: ${t.result} (${t.interpretation})</li>`
              )
              .join("")}</ul>`
          : "<p>No test results available</p>";
    }

    const currentDiagnosis = currentPatient.diagnoses?.[0];
    const currentDiagnosisEl = document.getElementById("current-diagnosis");
    if (currentDiagnosisEl) {
      currentDiagnosisEl.innerHTML = currentDiagnosis
        ? `<p><strong>${currentDiagnosis.diagnosis.replace(
            "_",
            " "
          )}</strong></p>
             <p>${
               currentDiagnosis.diagnosisSummary || "No summary provided"
             }</p>`
        : "<p>No diagnosis recorded</p>";
    }

    // Fetch treatments from backend
    let currentTreatment = [];
    if (currentPatient && currentPatient._id) {
      try {
        const response = await fetch(
          `/api/doctors/patients/${currentPatient._id}/treatments`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch treatments");
        }

        const { treatments } = await response.json();
        console.log("Fetched treatments for overview:", treatments);
        currentTreatment = treatments || [];
      } catch (error) {
        console.error("Error fetching treatments for overview:", error);
        currentTreatment = [];
      }
    }

    const treatmentPlanEl = document.getElementById("treatment-plan");
    if (treatmentPlanEl) {
      treatmentPlanEl.innerHTML =
        currentTreatment.length > 0
          ? `<ul>${currentTreatment
              .map(
                (t) => `<li>${t.medication}: ${t.dosage} ${t.frequency}</li>`
              )
              .join("")}</ul>`
          : "<p>No treatment plan</p>";
    }
  
  }

  // Load symptoms
  async function loadSymptoms() {
    if (!currentPatient || !currentPatient._id) {
      console.warn("No patient selected");
      const symptomsTableBody = document.querySelector("#symptoms-table tbody");
      if (symptomsTableBody) {
        symptomsTableBody.innerHTML = `
          <tr><td colspan="5">Please select a patient</td></tr>
        `;
      }
      return;
    }
    console.log(currentPatient);
    const patientId = currentPatient._id;
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(
        `/api/doctors/patients/${patientId}/symptoms`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) throw new Error("Failed to fetch symptoms");

      const { symptoms } = await response.json();
      renderSymptoms(symptoms);
    } catch (error) {
      console.error("Error loading symptoms:", error);
      const symptomsTableBody = document.querySelector("#symptoms-table tbody");
      if (symptomsTableBody) {
        symptomsTableBody.innerHTML = `
          <tr><td colspan="5">Error: ${error.message}</td></tr>
        `;
      }
    }
  }

  function renderSymptoms(symptoms) {
    const tbody = document.querySelector("#symptoms-table tbody");
    if (!tbody) {
      console.error("Symptoms table body not found");
      return;
    }

    if (!symptoms || symptoms.length === 0) {
      tbody.innerHTML = "<tr><td colspan='5'>No symptoms recorded</td></tr>";
      return;
    }

    // Helper function to determine the highest severity
    function getHighestSeverity(symptom) {
      const severities = [
        symptom.symptoms.fever?.severity,
        symptom.symptoms.headache?.severity,
        symptom.symptoms.stomachAche?.severity,
      ].filter(Boolean); // Remove null/undefined

      if (severities.length === 0) return "none";

      const severityOrder = { severe: 3, moderate: 2, mild: 1 };
      return severities.reduce((highest, current) => {
        return severityOrder[current] > severityOrder[highest]
          ? current
          : highest;
      }, "mild");
    }

    // Helper function to get symptom duration
    function getSymptomDuration(symptom) {
      return symptom.symptoms.fever?.duration || "N/A";
    }

    // Render symptoms in the table
    tbody.innerHTML = symptoms
      .map(
        (symptom) => `
          <tr>
            <td>${new Date(symptom.reportedAt).toLocaleDateString()}</td>
            <td>${symptom.notes || ""}</td>
            <td class="severity-${getHighestSeverity(symptom)}">
              ${getHighestSeverity(symptom)}
            </td>
            <td>${getSymptomDuration(symptom)}</td>
            <td>
              <button class="btn btn-small edit-symptom" data-id="${
                symptom._id
              }">Edit</button>
              <button class="btn btn-small btn-danger delete-symptom" data-id="${
                symptom._id
              }">Delete</button>
            </td>
          </tr>
        `
      )
      .join("");

    // Add event listeners to action buttons
    document.querySelectorAll(".edit-symptom").forEach((btn) => {
      btn.addEventListener("click", () => editSymptom(btn.dataset.id));
    });

    document.querySelectorAll(".delete-symptom").forEach((btn) => {
      btn.addEventListener("click", () => deleteSymptom(btn.dataset.id));
    });
  }

  // Helper functions for symptoms
  function getSymptomNames(symptom) {
    const names = [];
    if (symptom.fever?.present) names.push("Fever");
    if (symptom.headache?.present) names.push("Headache");
    if (symptom.stomachAche?.present) names.push("Stomach Ache");
    if (symptom.weakness) names.push("Weakness");
    if (symptom.lossOfAppetite) names.push("Loss of Appetite");
    return names.length > 0 ? names.join(", ") : "No symptoms";
  }

  function getHighestSeverity(symptom) {
    const severities = [];
    if (symptom.fever?.present) severities.push(symptom.fever.severity);
    if (symptom.headache?.present) severities.push(symptom.headache.severity);
    if (symptom.stomachAche?.present)
      severities.push(symptom.stomachAche.severity);

    if (severities.includes("severe")) return "severe";
    if (severities.includes("moderate")) return "moderate";
    if (severities.includes("mild")) return "mild";
    return "none";
  }

  function getSymptomDuration(symptom) {
    return symptom.fever?.duration ? `${symptom.fever.duration} days` : "N/A";
  }

  // Symptom CRUD operations
  async function editSymptom(symptomId) {
    try {
      const response = await fetch(`/api/doctors/symptoms/${symptomId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to fetch symptom");

      const symptom = await response.json();
      openSymptomModal(symptom);
    } catch (error) {
      console.error("Error editing symptom:", error);
      alert(`Error: ${error.message}`);
    }
  }

  async function deleteSymptom(symptomId) {
    if (!confirm("Are you sure you want to delete this symptom record?"))
      return;
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`/api/doctors/symptoms/${symptomId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to delete symptom");

      await loadSymptoms();
      await loadOverviewData();
      alert("Symptom deleted successfully");
    } catch (error) {
      console.error("Error deleting symptom:", error);
      alert(`Error: ${error.message}`);
    }
  }

  // Load tests
  async function loadTests() {
    const tests = currentPatient.testResults || [];
    const tbody = document.querySelector("#tests-table tbody");
    if (!tbody) {
      console.error("Tests table body not found");
      return;
    }

    tbody.innerHTML =
      tests.length > 0
        ? tests
            .map(
              (test) => `
                <tr>
                    <td>${new Date(test.conductedAt).toLocaleDateString()}</td>
                    <td>${test.testName}</td>
                    <td>${test.testType.replace("_", " ")}</td>
                    <td>${test.result}</td>
                    <td class="${test.interpretation}">${
                test.interpretation
              }</td>
                </tr>
            `
            )
            .join("")
        : '<tr><td colspan="6">No test results available</td></tr>';
  }

  // Load diagnosis
  async function loadDiagnosis() {
    const diagnoses = currentPatient.diagnoses || [];
    const container = document.getElementById("diagnosis-history");
    if (!container) {
      console.error("Element with ID 'diagnosis-history' not found");
      return;
    }

    container.innerHTML =
      diagnoses.length > 0
        ? diagnoses
            .map(
              (diagnosis, index) => `
                <div class="diagnosis-card ${index === 0 ? "current" : ""}">
                    <h3>${diagnosis.diagnosis.replace(/_/g, " ")}</h3>
                    <p><strong>Date:</strong> ${new Date(
                      diagnosis.diagnosedAt
                    ).toLocaleDateString()}</p>
                    <p><strong>Summary:</strong> ${
                      diagnosis.diagnosisSummary || "No summary provided"
                    }</p>
                    ${
                      diagnosis.additionalNotes
                        ? `<p><strong>Notes:</strong> ${diagnosis.additionalNotes}</p>`
                        : ""
                    }
                    <div class="actions">
                        <button class="btn btn-small edit-diagnosis" data-id="${
                          diagnosis._id
                        }">Edit</button>
                        <button class="btn btn-small btn-danger delete-diagnosis" data-id="${
                          diagnosis._id
                        }">Delete</button>
                    </div>
                </div>
            `
            )
            .join("")
        : "<p>No diagnosis recorded</p>";

    // Add event listeners to action buttons
    document.querySelectorAll(".edit-diagnosis").forEach((btn) => {
      btn.addEventListener("click", () => editDiagnosis(btn.dataset.id));
    });

    document.querySelectorAll(".delete-diagnosis").forEach((btn) => {
      btn.addEventListener("click", () => deleteDiagnosis(btn.dataset.id));
    });
  }

  async function editDiagnosis(diagnosisId) {
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`/api/doctors/diagnoses/${diagnosisId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to fetch diagnosis");

      const diagnosis = await response.json();
      openDiagnosisModal(diagnosis);
    } catch (error) {
      console.error("Error editing diagnosis:", error);
      alert(`Error: ${error.message}`);
    }
  }

  async function deleteDiagnosis(diagnosisId) {
    if (!confirm("Are you sure you want to delete this diagnosis?")) return;
    const token = localStorage.getItem("token");

    try {
      const response = await fetch(`/api/doctors/diagnosis/${diagnosisId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Failed to delete diagnosis");

      await loadDiagnosis();
      await loadOverviewData();
      alert("Diagnosis deleted successfully");
    } catch (error) {
      console.error("Error deleting diagnosis:", error);
      alert(`Error: ${error.message}`); 
    }
  }

  // Load treatment
  async function loadTreatment() {
    if (!currentPatient || !currentPatient._id) {
      console.warn("No patient selected");
      const treatmentHistory = document.getElementById("treatment-history");
      if (treatmentHistory) {
        treatmentHistory.innerHTML = "<p>Please select a patient</p>";
      } else {
        console.error("Element with ID 'treatment-history' not found");
      }
      return;
    }

    const token = localStorage.getItem("token");
    try {
      const response = await fetch(
        `/api/doctors/patients/${currentPatient._id}/treatments`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) throw new Error("Failed to fetch treatments");
      const { treatments } = await response.json();

      const container = document.getElementById("treatment-history");
      if (container) {
        container.innerHTML =
          treatments.length > 0
            ? `<ul>${treatments
                .map(
                  (treatment) => `
                  <li>
                    <strong>${treatment.medication}:</strong> ${
                    treatment.dosage
                  } ${treatment.frequency} for ${treatment.duration}
                    ${
                      treatment.notes
                        ? `<br><em>Notes:</em> ${treatment.notes}`
                        : ""
                    }
                    <div class="actions">
                      <button class="btn btn-small edit-treatment" data-id="${
                        treatment._id
                      }">Edit</button>
                      <button class="btn btn-small btn-danger delete-treatment" data-id="${
                        treatment._id
                      }">Delete</button>
                    </div>
                  </li>`
                )
                .join("")}</ul>`
            : "<p>No treatment plan</p>";

        // Add event listeners for edit and delete buttons
        document.querySelectorAll(".edit-treatment").forEach((btn) => {
          btn.addEventListener("click", () => editTreatment(btn.dataset.id));
        });
        document.querySelectorAll(".delete-treatment").forEach((btn) => {
          btn.addEventListener("click", () => deleteTreatment(btn.dataset.id));
        });
      } else {
        console.error("Element with ID 'treatment-history' not found");
      }
    } catch (error) {
      console.error("Error loading treatments:", error);
      const treatmentHistory = document.getElementById("treatment-history");
      if (treatmentHistory) {
        treatmentHistory.innerHTML = `<p>Error: ${error.message}</p>`;
      } else {
        console.error("Element with ID 'treatment-history' not found");
      }
    }
  }

  // Symptom Modal Functions
  function openSymptomModal(existingSymptom = null) {
    if (!symptomForm || !symptomModal) return;
    // Reset form
    symptomForm.reset();
    document.getElementById("fever-details").style.display = "none";
    document.getElementById("headache-details").style.display = "none";
    document.getElementById("stomach-ache-details").style.display = "none";

    // Fill form if editing existing symptom
    if (existingSymptom) {
      if (existingSymptom.fever?.present) {
        document.getElementById("fever-present").checked = true;
        document.getElementById("fever-severity").value =
          existingSymptom.fever.severity || "mild";
        document.getElementById("fever-duration").value =
          existingSymptom.fever.duration || "";
        document.getElementById("fever-details").style.display = "block";
      }

      if (existingSymptom.headache?.present) {
        document.getElementById("headache-present").checked = true;
        document.getElementById("headache-severity").value =
          existingSymptom.headache.severity || "mild";
        document.getElementById("headache-details").style.display = "block";
      }

      if (existingSymptom.stomachAche?.present) {
        document.getElementById("stomach-ache-present").checked = true;
        document.getElementById("stomach-ache-severity").value =
          existingSymptom.stomachAche.severity || "mild";
        document.getElementById("stomach-ache-details").style.display = "block";
      }

      document.getElementById("weakness-present").checked =
        existingSymptom.weakness || false;
      document.getElementById("loss-appetite-present").checked =
        existingSymptom.lossOfAppetite || false;
      document.getElementById("additional-notes").value =
        existingSymptom.additionalNotes || "";
    }

    symptomModal.style.display = "block";
  }

  function closeSymptomModal() {
    if (symptomModal) symptomModal.style.display = "none";
  }

  function setupSymptomModalListeners() {
    if (!symptomModal || !symptomForm) return;
    // Close modal
    const closeBtn = document.querySelector(".close-btn");
    if (closeBtn) {
      closeBtn.addEventListener("click", closeSymptomModal);
    }
    const cancelSymptom = document.getElementById("cancel-symptom");
    if (cancelSymptom) {
      cancelSymptom.addEventListener("click", closeSymptomModal);
    }

    // Close when clicking outside modal
    window.addEventListener("click", (e) => {
      if (e.target === symptomModal) {
        closeSymptomModal();
      }
    });

    // Toggle symptom details
    const feverPresent = document.getElementById("fever-present");
    if (feverPresent) {
      feverPresent.addEventListener("change", function () {
        document.getElementById("fever-details").style.display = this.checked
          ? "block"
          : "none";
      });
    }

    const headachePresent = document.getElementById("headache-present");
    if (headachePresent) {
      headachePresent.addEventListener("change", function () {
        document.getElementById("headache-details").style.display = this.checked
          ? "block"
          : "none";
      });
    }

    const stomachAchePresent = document.getElementById("stomach-ache-present");
    if (stomachAchePresent) {
      stomachAchePresent.addEventListener("change", function () {
        document.getElementById("stomach-ache-details").style.display = this
          .checked
          ? "block"
          : "none";
      });
    }

    // Form submission
    symptomForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await submitSymptoms();
    });
  }

  async function submitSymptoms() {
    if (!currentPatient) {
      alert("Please select a patient first");
      return;
    }

    const symptomData = {
      fever: {
        present: document.getElementById("fever-present").checked,
        severity: document.getElementById("fever-severity").value,
        duration: document.getElementById("fever-duration").value || undefined,
      },
      headache: {
        present: document.getElementById("headache-present").checked,
        severity: document.getElementById("headache-severity").value,
      },
      stomachAche: {
        present: document.getElementById("stomach-ache-present").checked,
        severity: document.getElementById("stomach-ache-severity").value,
      },
      weakness: document.getElementById("weakness-present").checked,
      lossOfAppetite: document.getElementById("loss-appetite-present").checked,
      additionalNotes: document.getElementById("additional-notes").value,
      patientId: currentPatient._id,
    };

    // Validate at least one symptom is selected
    if (
      !symptomData.fever.present &&
      !symptomData.headache.present &&
      !symptomData.stomachAche.present &&
      !symptomData.weakness &&
      !symptomData.lossOfAppetite
    ) {
      alert("Please select at least one symptom");
      return;
    }
    const token = localStorage.getItem("token");
    const doctorId = localStorage.getItem("doctorId");

    if (!doctorId) {
      alert("Doctor profile not found. Please contact support.");
      return;
    }

    try {
      const response = await fetch("/api/patients/symptoms", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(symptomData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit symptoms");
      }

      alert("Symptoms submitted successfully!");
      closeSymptomModal();
      await loadSymptoms();
      await loadOverviewData();
    } catch (error) {
      console.error("Error submitting symptoms:", error);
      alert(error.message);
    }
  }

  // Diagnosis Modal Functions
  function openDiagnosisModal(existingDiagnosis = null) {
    if (!diagnosisForm || !diagnosisModal) return;
    // Reset form
    diagnosisForm.reset();

    // Set default date to today
    document.getElementById("diagnosis-date").valueAsDate = new Date();

    // Fill form if editing existing diagnosis
    if (existingDiagnosis) {
      document.getElementById("diagnosis-type").value =
        existingDiagnosis.diagnosis;
      document.getElementById("diagnosis-date").value = new Date(
        existingDiagnosis.diagnosedAt
      )
        .toISOString()
        .split("T")[0];
      document.getElementById("diagnosis-summary").value =
        existingDiagnosis.diagnosisSummary || "";
      document.getElementById("diagnosis-notes").value =
        existingDiagnosis.additionalNotes || "";
    }

    diagnosisModal.style.display = "block";
  }

  function closeDiagnosisModal() {
    if (diagnosisModal) diagnosisModal.style.display = "none";
  }

  function setupDiagnosisModalListeners() {
    if (!diagnosisModal || !diagnosisForm) return;
    // Close modal
    const closeBtn = document.querySelector("#diagnosis-modal .close-btn");
    if (closeBtn) {
      closeBtn.addEventListener("click", closeDiagnosisModal);
    }
    const cancelDiagnosis = document.getElementById("cancel-diagnosis");
    if (cancelDiagnosis) {
      cancelDiagnosis.addEventListener("click", closeDiagnosisModal);
    }

    // Close when clicking outside modal
    window.addEventListener("click", (e) => {
      if (e.target === diagnosisModal) {
        closeDiagnosisModal();
      }
    });

    // Form submission
    diagnosisForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await submitDiagnosis();
    });
  }

  async function submitDiagnosis() {
    if (!currentPatient) {
      alert("Please select a patient first");
      return;
    }
    const token = localStorage.getItem("token");

    const diagnosisData = {
      diagnosis: document.getElementById("diagnosis-type").value,
      diagnosedAt: document.getElementById("diagnosis-date").value,
      diagnosisSummary: document.getElementById("diagnosis-summary").value,
      additionalNotes: document.getElementById("diagnosis-notes").value,
      patientId: currentPatient._id,
    };

    try {
      const response = await fetch("/api/doctors/diagnosis", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(diagnosisData),
      });

      const contentType = response.headers.get("content-type");

      if (!response.ok) {
        if (contentType && contentType.includes("application/json")) {
          const errorData = await response.json();
          throw new Error(errorData.message || "Failed to submit diagnosis");
        } else {
          const errorText = await response.text();
          throw new Error(`Unexpected error: ${errorText}`);
        }
      }

      const data = await response.json();
      alert("Diagnosis submitted successfully!");
      closeDiagnosisModal();
      await loadDiagnosis();
      await loadOverviewData();
    } catch (error) {
      console.error("Error submitting diagnosis:", error);
      alert(error.message);
    }
  }

  // Treatment Modal Functions
  function openTreatmentModal(existingTreatment = null) {
    const treatmentForm = document.getElementById("treatment-form");
    const treatmentModal = document.getElementById("treatment-modal");
    if (!treatmentForm || !treatmentModal) return;

    // Reset form
    treatmentForm.reset();

    // Fill form if editing existing treatment
    if (existingTreatment) {
      document.getElementById("medication").value =
        existingTreatment.medication || "";
      document.getElementById("dosage").value = existingTreatment.dosage || "";
      document.getElementById("frequency").value =
        existingTreatment.frequency || "";
      document.getElementById("duration").value =
        existingTreatment.duration || "";
      document.getElementById("treatment-notes").value =
        existingTreatment.notes || "";
    }

    treatmentModal.style.display = "block";
  }

  function closeTreatmentModal() {
    const treatmentModal = document.getElementById("treatment-modal");
    if (treatmentModal) treatmentModal.style.display = "none";
  }

  function setupTreatmentModalListeners() {
    const treatmentModal = document.getElementById("treatment-modal");
    const treatmentForm = document.getElementById("treatment-form");
    if (!treatmentModal || !treatmentForm) return;

    // Close modal
    const closeBtn = document.querySelector("#treatment-modal .close-btn");
    if (closeBtn) {
      closeBtn.addEventListener("click", closeTreatmentModal);
    }
    const cancelTreatment = document.getElementById("cancel-treatment");
    if (cancelTreatment) {
      cancelTreatment.addEventListener("click", closeTreatmentModal);
    }

    // Close when clicking outside modal
    window.addEventListener("click", (e) => {
      if (e.target === treatmentModal) {
        closeTreatmentModal();
      }
    });

    // Form submission
    treatmentForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      await submitTreatment();
    });
  }

  async function submitTreatment() {
    if (!currentPatient) {
      alert("Please select a patient first");
      return;
    }
    doctorId = localStorage.getItem("doctorId");
    
    const treatmentData = {
      medication: document.getElementById("medication").value,
      dosage: document.getElementById("dosage").value,
      frequency: document.getElementById("frequency").value,
      duration: document.getElementById("duration").value,
      notes: document.getElementById("treatment-notes").value,
      patientId: currentPatient._id,
      doctorId: localStorage.getItem("doctorId"),
    };

    const token = localStorage.getItem("token");

    try {
      const response = await fetch("/api/doctors/treatments", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(treatmentData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to submit treatment");
      }

      alert("Treatment submitted successfully!");
      closeTreatmentModal();
      await loadTreatment();
      await loadOverviewData();
    } catch (error) {
      console.error("Error submitting treatment:", error);
      alert(error.message);
    }
  }

  async function editTreatment(treatmentId) {
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`/api/doctors/treatments/${treatmentId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error("Failed to fetch treatment");
      const treatment = await response.json();
      openTreatmentModal(treatment);
    } catch (error) {
      console.error("Error editing treatment:", error);
      alert(`Error: ${error.message}`);
    }
  }

  async function deleteTreatment(treatmentId) {
    if (!confirm("Are you sure you want to delete this treatment?")) return;
    const token = localStorage.getItem("token");
    try {
      const response = await fetch(`/api/doctors/treatments/${treatmentId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error("Failed to delete treatment");
      await loadTreatment();
      await loadOverviewData();
      alert("Treatment deleted successfully");
    } catch (error) {
      console.error("Error deleting treatment:", error);
      alert(`Error: ${error.message}`);
    }
  }

  // Setup event listeners
  function setupEventListeners() {
    // Patient selection
    if (patientList) {
      patientList.addEventListener("click", (e) => {
        const patientCard = e.target.closest(".patient-card");
        if (patientCard) {
          selectPatient(patientCard.dataset.id);
        }
      });
    }

    // Tab switching
    tabButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const tabName = button.dataset.tab;
        const tabPane = document.getElementById(`${tabName}-tab`);
        if (!tabPane) {
          console.error(`Tab pane with ID '${tabName}-tab' not found`);
          return;
        }

        tabButtons.forEach((btn) => btn.classList.remove("active"));
        button.classList.add("active");

        tabPanes.forEach((pane) => pane.classList.remove("active"));
        tabPane.classList.add("active");
      });
    });

    // Add buttons
    if (addButtons.symptom) {
      addButtons.symptom.addEventListener("click", () => openSymptomModal());
    }
    if (addButtons.test) {
      addButtons.test.addEventListener("click", () => openTestModal());
    }
    if (addButtons.diagnosis) {
      addButtons.diagnosis.addEventListener("click", () =>
        openDiagnosisModal()
      );
    }
    if (addButtons.treatment) {
      addButtons.treatment.addEventListener("click", () =>
        openTreatmentModal()
      );
    }

    // Logout button
    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        localStorage.removeItem("token");
        localStorage.removeItem("userId");
        localStorage.removeItem("role");
        window.location.href = "/";
      });
    } else {
      console.warn("Logout button not found in the DOM");
    }
  }

  // Placeholder functions for other modals
  function openTestModal() {
    console.log("Open test modal");
  }

  // Initialize the page
  init();
});
