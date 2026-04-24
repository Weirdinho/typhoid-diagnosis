const Doctor = require("../models/Doctor");
const Patient = require("../models/Patient");
const TestResult = require("../models/TestResult");
const Diagnosis = require("../models/Diagnosis");
const Symptom = require('../models/Symptom')
const Treatment = require("../models/Treatment");


// Submit test results
exports.submitTestResults = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user.userId });
    if (!doctor) {
      return res.status(404).json({ message: "Doctor profile not found" });
    }

    const patient = await Patient.findById(req.body.patientId);
    if (!patient) {
      return res.status(404).json({ message: "Patient not found" });
    }

    // Check if patient is assigned to doctor
    if (!doctor.patients.includes(patient._id)) {
      return res.status(403).json({ message: "Patient not assigned to you" });
    }

    const testResult = new TestResult({
      patient: patient._id,
      conductedBy: doctor._id,
      ...req.body,
    });
    await testResult.save();

    res
      .status(201)
      .json({ message: "Test results submitted successfully", testResult });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error submitting test results", error: error.message });
  }
};
// New controller to get test results
exports.getTestResults = async (req, res) => {
  try {
    // Find the patient associated with the authenticated user
    const patient = await Patient.findOne({ user: req.user.userId });
    if (!patient) {
      return res.status(404).json({ message: "Patient profile not found" });
    }

    // Fetch test results for this patient, populating doctor's fullName
    const testResults = await TestResult.find({ patient: patient._id })
      .populate("conductedBy", "fullName")
      .lean(); // Convert to plain JS object for easier manipulation

    if (!testResults || testResults.length === 0) {
      return res.status(200).json([]); // Return empty array if no results
    }

    res.status(200).json(testResults);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching test results", error: error.message });
  }
};
// Submit diagnosis
exports.submitDiagnosis = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user.userId });
    if (!doctor) {
      return res.status(404).json({ message: "Doctor profile not found" });
    }

    const patient = await Patient.findById(req.body.patientId);
    if (!patient) {
      return res.status(404).json({ message: "Patient not found" });
    }

    if (!doctor.patients.includes(patient._id)) {
      return res.status(403).json({ message: "Patient not assigned to you" });
    }

    const diagnosis = new Diagnosis({
      patient: patient._id,
      doctor: doctor._id,
      diagnosis: req.body.diagnosis,
      diagnosedAt: req.body.diagnosedAt,
      diagnosisSummary: req.body.diagnosisSummary,
      additionalNotes: req.body.additionalNotes,
    });

    await diagnosis.save();

    patient.diagnoses.push(diagnosis._id);
    await patient.save();

    res
      .status(201)
      .json({ message: "Diagnosis submitted successfully", diagnosis });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation error",
        errors: Object.values(error.errors).map((err) => err.message),
      });
    }
    console.error("Error in submitDiagnosis:", error);
    res
      .status(500)
      .json({ message: "Error submitting diagnosis", error: error.message });
  }
};

// Get assigned patients
exports.getAssignedPatients = async (req, res) => {
  try {
    const doctor = await Doctor.findOne({ user: req.user.userId }).populate(
      "patients"
    );
    if (!doctor) {
      return res.status(404).json({ message: "Doctor profile not found" });
    }

    res.json(doctor.patients);
  } catch (error) {
    res
      .status(500)
      .json({
        message: "Error fetching assigned patients",
        error: error.message,
      });
  }
};
exports.getDoctorPatients = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.doctorId).populate(
      "patients",
      "fullName _id"
    );

    if (!doctor) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    res.status(200).json(doctor.patients);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching patients", error: error.message });
  }
};
// Get symptoms for an assigned patient
exports.getPatientSymptoms = async (req, res) => {
    try {
      // 1. Verify the doctor exists
      console.log(`Checking doctor for userId: ${req.user.userId}`);
      const doctor = await Doctor.findOne({ user: req.user.userId });
      if (!doctor) {
        console.log(`Doctor profile not found for userId: ${req.user.userId}`);
        return res.status(404).json({ message: "Doctor profile not found" });
      }
      console.log(`Doctor found: ${doctor._id}`);
  
      // 2. Verify the patient exists and is assigned
      const patient = await Patient.findById(req.params.patientId);
      if (!patient) {
        console.log(`Patient not found: ${req.params.patientId}`);
        return res.status(404).json({ message: "Patient not found" });
      }
      console.log(`Patient found: ${patient._id}`);
  
      if (!doctor.patients.includes(patient._id)) {
        console.log(`Patient ${patient._id} not in doctor ${doctor._id}'s patients list`);
        return res.status(403).json({ message: "Patient not assigned to you" });
      }
  
      // 3. Get symptoms with optional filters
      const { startDate, endDate, sortBy = "-reportedAt" } = req.query;
      let query = { patient: patient._id };
  
      if (startDate || endDate) {
        query.reportedAt = {};
        if (startDate) {
          const start = new Date(startDate);
          if (isNaN(start.getTime())) return res.status(400).json({ message: "Invalid startDate" });
          query.reportedAt.$gte = start;
        }
        if (endDate) {
          const end = new Date(endDate);
          if (isNaN(end.getTime())) return res.status(400).json({ message: "Invalid endDate" });
          query.reportedAt.$lte = end;
        }
      }
  
      // 4. Fetch symptoms
      const symptoms = await Symptom.find(query).sort(sortBy).lean();
      console.log(`Fetched ${symptoms.length} symptoms`);
  
      // 5. Format response
      const formattedSymptoms = symptoms.map((symptom) => ({
        _id: symptom._id,
        reportedAt: symptom.reportedAt,
        symptoms: {
          fever: symptom.fever?.present ? { severity: symptom.fever.severity, duration: symptom.fever.duration } : null,
          headache: symptom.headache?.present ? { severity: symptom.headache.severity } : null,
          stomachAche: symptom.stomachAche?.present ? { severity: symptom.stomachAche.severity } : null,
          weakness: symptom.weakness || false,
          lossOfAppetite: symptom.lossOfAppetite || false,
          nausea: symptom.nausea || false,
          vomiting: symptom.vomiting || false,
          diarrhea: symptom.diarrhea || false,
          constipation: symptom.constipation || false,
          rash: symptom.rash || false,
          cough: symptom.cough || false,
        },
        notes: symptom.additionalNotes || "",
      }));
  
      res.status(200).json({
        patient: { _id: patient._id, name: patient.fullName },
        symptoms: formattedSymptoms,
        count: formattedSymptoms.length,
        notes: formattedSymptoms.additionalNotes,
        fever: formattedSymptoms.fever,
      });
    } catch (error) {
      console.error(`Error in getPatientSymptoms for patient ${req.params.patientId}:`, error);
      res.status(500).json({ message: "Error fetching symptoms", error: error.message });
    }
  };

  exports.submitTreatment = async (req, res) => {
    try {
      const { patientId, doctorId, medication, dosage, frequency, duration, notes } = req.body;
  
      if (!patientId || !medication || !dosage || !frequency || !duration) {
        return res.status(400).json({ message: "All required fields must be provided" });
      }
  
      // Verify patient exists
      const patient = await Patient.findById(patientId);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }
  
      const treatment = new Treatment({
        patientId,
        doctorId, // From auth middleware
        medication,
        dosage,
        frequency,
        duration,
        notes,
      });
  
      await treatment.save();
  
      res.status(201).json({ message: "Treatment submitted successfully", treatment });
    } catch (error) {
      console.error("Error submitting treatment:", error);
      res.status(500).json({ message: "Server error" });
    }
  };
  
  exports.getPatientTreatments = async (req, res) => {
    try {
      const { patientId } = req.params;
  
      const treatments = await Treatment.find({ patientId })
        .sort({ createdAt: -1 })
        .lean();
  
      res.status(200).json({ treatments });
    } catch (error) {
      console.error("Error fetching treatments:", error);
      res.status(500).json({ message: "Server error" });
    }
  };
  
  exports.getTreatment = async (req, res) => {
    try {
      const { treatmentId } = req.params;
  
      const treatment = await Treatment.findById(treatmentId).lean();
      if (!treatment) {
        return res.status(404).json({ message: "Treatment not found" });
      }
  
      res.status(200).json(treatment);
    } catch (error) {
      console.error("Error fetching treatment:", error);
      res.status(500).json({ message: "Server error" });
    }
  };
  
  exports.updateTreatment = async (req, res) => {
    try {
      const { treatmentId } = req.params;
      const { medication, dosage, frequency, duration, notes } = req.body;
  
      const treatment = await Treatment.findById(treatmentId);
      if (!treatment) {
        return res.status(404).json({ message: "Treatment not found" });
      }
  
      // Update fields
      treatment.medication = medication || treatment.medication;
      treatment.dosage = dosage || treatment.dosage;
      treatment.frequency = frequency || treatment.frequency;
      treatment.duration = duration || treatment.duration;
      treatment.notes = notes !== undefined ? notes : treatment.notes;
  
      await treatment.save();
  
      res.status(200).json({ message: "Treatment updated successfully", treatment });
    } catch (error) {
      console.error("Error updating treatment:", error);
      res.status(500).json({ message: "Server error" });
    }
  };
  
  exports.deleteTreatment = async (req, res) => {
    try {
      const { treatmentId } = req.params;
  
      const treatment = await Treatment.findByIdAndDelete(treatmentId);
      if (!treatment) {
        return res.status(404).json({ message: "Treatment not found" });
      }
  
      res.status(200).json({ message: "Treatment deleted successfully" });
    } catch (error) {
      console.error("Error deleting treatment:", error);
      res.status(500).json({ message: "Server error" });
    }
  };

  