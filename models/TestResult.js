const mongoose = require('mongoose');

const testResultSchema = new mongoose.Schema({
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: true
    },
    testType: {
        type: String,
        enum: ['widal', 'blood_culture', 'stool_test', 'urine_test', 'other'],
        required: true
    },
    testName: {
        type: String,
        required: true
    },
    result: {
        type: String,
        required: true
    },
    interpretation: {
        type: String,
        enum: ['positive', 'negative', 'inconclusive'],
        required: true
    },
    notes: String,
    conductedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: true
    },
    conductedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('TestResult', testResultSchema);