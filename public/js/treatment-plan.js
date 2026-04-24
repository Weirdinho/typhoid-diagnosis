document.addEventListener("DOMContentLoaded", function () {
    // Get token and patient ID
    const token = localStorage.getItem("token");
    const patientId = localStorage.getItem("patientId"); // Adjust based on your auth setup
  
    // Redirect if not logged in or no patient ID
    if (!token || !patientId) {
      console.error("Missing token or patientId:", { token, patientId });
      window.location.href = "/dashboard";
      return;
    }
  
    // Load treatment plan
    async function loadTreatment() {
      try {
        const response = await fetch(`/api/doctors/patients/${patientId}/treatments`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
  
        const data = await response.json();
        console.log("Backend response:", data);
  
        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch treatments");
        }
  
        // Handle nested treatments (e.g., { treatments: [...] })
        const treatments = Array.isArray(data) ? data : data.treatments || [];
        console.log("Processed treatments:", treatments);
  
        const container = document.getElementById("treatment-history");
  
        if (!container) {
          console.error("Element with ID 'treatment-history' not found");
          return;
        }
  
        // Validate treatment fields
        const validTreatments = treatments.filter(treatment => {
          const isValid = treatment && treatment.medication && treatment.dosage && treatment.frequency && treatment.duration;
          if (!isValid) {
            console.warn("Invalid treatment object:", treatment);
          }
          return isValid;
        });
  
        container.innerHTML =
          validTreatments.length > 0
            ? `<ul>${validTreatments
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
                    </li>`
                )
                .join("")}</ul>`
            : "<p>No treatment plan</p>";
      } catch (error) {
        console.error("Error loading treatments:", error);
        const container = document.getElementById("treatment-history");
        if (container) {
          container.innerHTML = `<p class="error">Error: ${error.message}</p>`;
        }
      }
    }
  
    // Initialize
    loadTreatment();
  });