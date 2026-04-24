const TestResult = require('../models/TestResult');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');

exports.createTestResult = async (req, res) => {
    try {
        const { patientId, testType, testName, result, interpretation, notes } = req.body;
        
        // Verify patient exists
        const patient = await Patient.findById(patientId);
        if (!patient) { 
            return res.status(404).json({ message: 'Patient not found' });
        }

        // Verify doctor exists
        const doctor = await Doctor.findOne({ user: req.user._id });
        if (!doctor) {
            return res.status(403).json({ message: 'Only doctors can create test results' });
        }

        // Check if patient is assigned to this doctor
        if (!doctor.patients.includes(patientId)) {
            return res.status(403).json({ message: 'Patient not assigned to you' });
        }

        const testResult = new TestResult({
            patient: patientId,
            testType,
            testName,
            result,
            interpretation,
            notes,
            conductedBy: doctor._id
        });

        await testResult.save();

        // Add test result to patient's record
        patient.testResults.push(testResult._id);
        await patient.save();

        res.status(201).json({
            message: 'Test result created successfully',
            testResult
        });

    } catch (error) {
        res.status(500).json({ 
            message: 'Error creating test result',
            error: error.message 
        });
    }
};

exports.getPatientTestResults = async (req, res) => {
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

        const testResults = await TestResult.find({ patient: patientId })
            .populate('conductedBy', 'fullName')
            .sort({ conductedAt: -1 });

        res.status(200).json(testResults);

    } catch (error) {
        res.status(500).json({ 
            message: 'Error fetching test results',
            error: error.message 
        });
    }
};

exports.updateTestResult = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        // Verify test result exists
        const testResult = await TestResult.findById(id);
        if (!testResult) {
            return res.status(404).json({ message: 'Test result not found' });
        }

        // Verify doctor is the one who created this test result
        const doctor = await Doctor.findOne({ user: req.user._id });
        if (!doctor || testResult.conductedBy.toString() !== doctor._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to update this test result' });
        }

        // Update only allowed fields
        const allowedUpdates = ['testType', 'testName', 'result', 'interpretation', 'notes'];
        const updatedFields = {};
        
        for (const field of allowedUpdates) {
            if (updates[field] !== undefined) {
                updatedFields[field] = updates[field];
            }
        }

        const updatedTestResult = await TestResult.findByIdAndUpdate(
            id,
            updatedFields,
            { new: true, runValidators: true }
        );

        res.status(200).json({
            message: 'Test result updated successfully',
            testResult: updatedTestResult
        });

    } catch (error) {
        res.status(500).json({ 
            message: 'Error updating test result',
            error: error.message 
        });
    }
};

exports.deleteTestResult = async (req, res) => {
    try {
        const { id } = req.params;

        // Verify test result exists
        const testResult = await TestResult.findById(id);
        if (!testResult) {
            return res.status(404).json({ message: 'Test result not found' });
        }

        // Verify doctor is the one who created this test result
        const doctor = await Doctor.findOne({ user: req.user._id });
        if (!doctor || testResult.conductedBy.toString() !== doctor._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to delete this test result' });
        }

        // Remove from patient's test results array
        await Patient.findByIdAndUpdate(
            testResult.patient,
            { $pull: { testResults: testResult._id } }
        );

        await TestResult.findByIdAndDelete(id);

        res.status(200).json({ message: 'Test result deleted successfully' });

    } catch (error) {
        res.status(500).json({ 
            message: 'Error deleting test result',
            error: error.message 
        });
    }
};