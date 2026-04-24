// models/Diagnosis.js
const mongoose = require('mongoose');

const diagnosisSchema = new mongoose.Schema({
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: [true, 'Patient ID is required']
    },
    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: [true, 'Doctor ID is required']
    },
    diagnosis: {
        type: String,
        required: [true, 'Diagnosis type is required'],
        trim: true
    },
    diagnosedAt: {
        type: Date,
        required: [true, 'Diagnosis date is required']
    },
    diagnosisSummary: {
        type: String,
        trim: true,
        default: ''
    },
    additionalNotes: {
        type: String,
        trim: true,
        default: ''
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true // Automatically adds createdAt and updatedAt fields
});

module.exports = mongoose.model('Diagnosis', diagnosisSchema);