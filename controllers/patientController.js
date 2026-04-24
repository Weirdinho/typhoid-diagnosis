const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const Symptom = require('../models/Symptom');
const TestResult = require('../models/TestResult');
const Diagnosis = require('../models/Diagnosis');

// Get all patients (with role-based access)
exports.getAllPatients = async (req, res) => {
    try {
        let patients;
        
        if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user.userId });
            if (!doctor) {
                return res.status(404).json({ message: 'Doctor profile not found' });
            }
            patients = await Patient.find({ _id: { $in: doctor.patients } })
                .populate('assignedDoctor', 'fullName specialization');
        } 
        else if (req.user.role === 'admin') {
            patients = await Patient.find().populate('assignedDoctor', 'fullName specialization');
        }
        else {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.json(patients);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching patients', error: error.message });
    }
};

// Get comprehensive patient details
exports.getPatientDetails = async (req, res) => {
    try {
        const patientId = req.params.id;
        let patient;

        // Role-based access control
        if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user.userId });
            if (!doctor.patients.includes(patientId)) {
                return res.status(403).json({ message: 'Patient not assigned to you' });
            }
            patient = await Patient.findById(patientId);
        } 
        else if (req.user.role === 'patient') {
            patient = await Patient.findOne({ user: req.user.userId });
            if (patient._id.toString() !== patientId) {
                return res.status(403).json({ message: 'Access denied' });
            }
        }
        else if (req.user.role === 'admin') {
            patient = await Patient.findById(patientId);
        }
        else {
            return res.status(403).json({ message: 'Access denied' });
        }

        if (!patient) {
            return res.status(404).json({ message: 'Patient not found' });
        }

        // Parallel fetching of related data
        const [symptoms, testResults, diagnoses] = await Promise.all([
            Symptom.find({ patient: patientId }).sort({ reportedAt: -1 }).limit(50),
            TestResult.find({ patient: patientId }).sort({ conductedAt: -1 }).limit(50),
            Diagnosis.find({ patient: patientId })
                .populate('doctor', 'fullName specialization')
                .sort({ diagnosedAt: -1 })
                .limit(10)
        ]);

        res.json({
            _id: patient._id,
            fullName: patient.fullName,
            age: patient.age,
            gender: patient.gender,
            contact: patient.contact,
            assignedDoctor: patient.assignedDoctor,
            medicalHistory: patient.medicalHistory,
            symptoms,
            testResults,
            diagnoses,
            createdAt: patient.createdAt,
            updatedAt: patient.updatedAt
        });

    } catch (error) {
        res.status(500).json({ 
            message: 'Error fetching patient details', 
            error: error.message 
        });
    }
};

// Submit new symptoms
exports.submitSymptoms = async (req, res) => {
    try {
        let patient;
        
        if (req.user.role === 'patient') {
            patient = await Patient.findOne({ user: req.user.userId });
        } 
        else if (req.user.role === 'doctor') {
            patient = await Patient.findById(req.body.patientId);
            if (!patient) {
                return res.status(404).json({ message: 'Patient not found' });
            }
        }
        else {
            return res.status(403).json({ message: 'Access denied' });
        }

        if (!patient) {
            return res.status(404).json({ message: 'Patient profile not found' });
        }

        const symptom = new Symptom({
            patient: patient._id,
            reportedBy: req.user.role === 'doctor' ? 'doctor' : 'patient',
            ...req.body
        });

        await symptom.save();

        // Update patient's last updated timestamp
        await Patient.findByIdAndUpdate(patient._id, { updatedAt: new Date() });

        res.status(201).json({
            message: 'Symptoms submitted successfully',
            symptom: {
                _id: symptom._id,
                name: symptom.name,
                severity: symptom.severity,
                duration: symptom.duration,
                reportedAt: symptom.reportedAt
            }
        });

    } catch (error) {
        res.status(500).json({ 
            message: 'Error submitting symptoms', 
            error: error.message 
        });
    }
};

// Get patient symptoms
exports.getPatientSymptoms = async (req, res) => {
    try {
        const { patientId } = req.params;

        // Verify patient exists
        const patient = await Patient.findById(patientId);
        if (!patient) {
            return res.status(404).json({ message: 'Patient not found' });
        }

        // For doctors: verify they're assigned to this patient
        if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user._id });
            
            // Check if doctor exists
            if (!doctor) {
                return res.status(403).json({ message: 'Doctor profile not found' });
            }
            
            // Check if doctor has this patient assigned
            if (!doctor.patients || !doctor.patients.includes(patientId)) {
                return res.status(403).json({ message: 'Not authorized to access this patient' });
            }
        }

        // Get symptoms
        const symptoms = await Symptom.find({ patient: patientId })
            .sort({ reportedAt: -1 });
            console.log(`symptoms: ${symptoms}`)

        res.status(200).json(symptoms);
    } catch (error) {
        console.error('Error fetching symptoms:', error);
        res.status(500).json({ 
            message: 'Failed to fetch symptoms',
            error: error.message
        });
    }
};
// Additional helper function for doctors
exports.getPatientForDoctor = async (req, res) => {
    try {
        if (req.user.role !== 'doctor') {
            return res.status(403).json({ message: 'Access denied' });
        }

        const doctor = await Doctor.findOne({ user: req.user.userId });
        if (!doctor) {
            return res.status(404).json({ message: 'Doctor profile not found' });
        }

        const patient = await Patient.findOne({
            _id: req.params.id,
            _id: { $in: doctor.patients }
        }).populate('assignedDoctor', 'fullName specialization');

        if (!patient) {
            return res.status(404).json({ message: 'Patient not found or not assigned to you' });
        }

        res.json(patient);
    } catch (error) {
        res.status(500).json({ 
            message: 'Error fetching patient', 
            error: error.message 
        });
    }
};