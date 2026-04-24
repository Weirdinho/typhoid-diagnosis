const Symptom = require('../models/Symptom');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');

exports.createSymptom = async (req, res) => {
    try {
        const { patientId, name, severity, duration, additionalNotes } = req.body;
        
        // Verify patient exists
        const patient = await Patient.findById(patientId);
        if (!patient) {
            return res.status(404).json({ message: 'Patient not found' });
        }

        // For patients, verify they're creating their own symptom
        if (req.user.role === 'patient') {
            const patientRecord = await Patient.findOne({ user: req.user._id });
            if (!patientRecord || patientRecord._id.toString() !== patientId) {
                return res.status(403).json({ message: 'Not authorized' });
            }
        }

        // For doctors, verify they're assigned to this patient
        if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user._id });
            if (!doctor || !doctor.patients.includes(patientId)) {
                return res.status(403).json({ message: 'Patient not assigned to you' });
            }
        }

        const symptom = new Symptom({
            patient: patientId,
            name,
            severity,
            duration,
            additionalNotes,
            reportedBy: req.user.role === 'doctor' ? 'doctor' : 'patient'
        });

        await symptom.save();

        // Add symptom to patient's record
        patient.symptoms.push(symptom._id);
        await patient.save();

        res.status(201).json({
            message: 'Symptom recorded successfully',
            symptom
        });

    } catch (error) {
        res.status(500).json({ 
            message: 'Error recording symptom',
            error: error.message 
        });
    }
};

exports.getPatientSymptoms = async (req, res) => {
    try {
        const patientId = req.params.patientId;

        // For patients, verify they're accessing their own records
        if (req.user.role === 'patient') {
            const patient = await Patient.findOne({ user: req.user._id });
            if (!patient || patient._id.toString() !== patientId) {
                return res.status(403).json({ message: 'Access denied' });
            }
        }

        // For doctors, verify they're assigned to this patient
        if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user._id });
            if (!doctor || !doctor.patients.includes(patientId)) {
                return res.status(403).json({ message: 'Patient not assigned to you' });
            }
        }

        const symptoms = await Symptom.find({ patient: patientId })
            .sort({ reportedAt: -1 });

        res.status(200).json(symptoms);

    } catch (error) {
        res.status(500).json({ 
            message: 'Error fetching symptoms',
            error: error.message 
        });
    }
};

exports.updateSymptom = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        // Verify symptom exists
        const symptom = await Symptom.findById(id);
        if (!symptom) {
            return res.status(404).json({ message: 'Symptom not found' });
        }

        // Verify doctor is authorized to update
        if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user._id });
            if (!doctor || !doctor.patients.includes(symptom.patient)) {
                return res.status(403).json({ message: 'Not authorized to update this symptom' });
            }
        }

        // Verify patient is updating their own symptom
        if (req.user.role === 'patient') {
            const patient = await Patient.findOne({ user: req.user._id });
            if (!patient || patient._id.toString() !== symptom.patient.toString()) {
                return res.status(403).json({ message: 'Not authorized to update this symptom' });
            }
        }

        // Update only allowed fields
        const allowedUpdates = ['name', 'severity', 'duration', 'additionalNotes'];
        const updatedFields = {};
        
        for (const field of allowedUpdates) {
            if (updates[field] !== undefined) {
                updatedFields[field] = updates[field];
            }
        }

        const updatedSymptom = await Symptom.findByIdAndUpdate(
            id,
            updatedFields,
            { new: true, runValidators: true }
        );

        res.status(200).json({
            message: 'Symptom updated successfully',
            symptom: updatedSymptom
        });

    } catch (error) {
        res.status(500).json({ 
            message: 'Error updating symptom',
            error: error.message 
        });
    }
};

exports.deleteSymptom = async (req, res) => {
    try {
        const { id } = req.params;

        // Verify symptom exists
        const symptom = await Symptom.findById(id);
        if (!symptom) {
            return res.status(404).json({ message: 'Symptom not found' });
        }

        // Verify doctor is authorized to delete
        if (req.user.role === 'doctor') {
            const doctor = await Doctor.findOne({ user: req.user._id });
            if (!doctor || !doctor.patients.includes(symptom.patient)) {
                return res.status(403).json({ message: 'Not authorized to delete this symptom' });
            }
        }

        // Verify patient is deleting their own symptom
        if (req.user.role === 'patient') {
            const patient = await Patient.findOne({ user: req.user._id });
            if (!patient || patient._id.toString() !== symptom.patient.toString()) {
                return res.status(403).json({ message: 'Not authorized to delete this symptom' });
            }
        }

        // Remove from patient's symptoms array
        await Patient.findByIdAndUpdate(
            symptom.patient,
            { $pull: { symptoms: symptom._id } }
        );

        await Symptom.findByIdAndDelete(id);

        res.status(200).json({ message: 'Symptom deleted successfully' });

    } catch (error) {
        res.status(500).json({ 
            message: 'Error deleting symptom',
            error: error.message 
        });
    }
}; 