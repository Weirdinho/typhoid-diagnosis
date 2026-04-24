const Diagnosis = require('../models/Diagnosis');
const Patient = require('../models/Patient');

// Get diagnosis for patient
exports.getDiagnosisForPatient = async (req, res) => {
    try {
        const patient = await Patient.findOne({ user: req.user.userId });
        if (!patient) {
            return res.status(404).json({ message: 'Patient profile not found' });
        }

        const diagnoses = await Diagnosis.find({ patient: patient._id })
            .populate('doctor', 'fullName specialization')
            .sort({ diagnosedAt: -1 });

        res.json(diagnoses);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching diagnoses', error: error.message });
    }
};

// Get diagnosis details
exports.getDiagnosisDetails = async (req, res) => {
    try {
        const diagnosisId = req.params.id;
        const diagnosis = await Diagnosis.findById(diagnosisId)
            .populate('patient', 'fullName age gender')
            .populate('doctor', 'fullName specialization');

        if (!diagnosis) {
            return res.status(404).json({ message: 'Diagnosis not found' });
        }

        // Check access rights
        if (req.user.role === 'patient') {
            const patient = await Patient.findOne({ user: req.user.userId });
            if (diagnosis.patient._id.toString() !== patient._id.toString()) {
                return res.status(403).json({ message: 'Access denied' });
            }
        } else if (req.user.role === 'doctor') {
            if (diagnosis.doctor._id.toString() !== req.user.userId.toString()) {
                return res.status(403).json({ message: 'Access denied' });
            }
        }

        res.json(diagnosis);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching diagnosis details', error: error.message });
    }
};