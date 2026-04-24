const mongoose = require('mongoose');

const symptomSchema = new mongoose.Schema({
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: true
    },
    fever: {
        present: Boolean,
        severity: {
            type: String,
            enum: ['mild', 'moderate', 'severe']
        },
        duration: Number // in days
    },
    headache: {
        present: Boolean,
        severity: {
            type: String,
            enum: ['mild', 'moderate', 'severe']
        }
    },
    stomachAche: {
        present: Boolean,
        severity: {
            type: String,
            enum: ['mild', 'moderate', 'severe']
        }
    },
    weakness: Boolean,
    lossOfAppetite: Boolean,
    nausea: Boolean,
    vomiting: Boolean,
    diarrhea: Boolean,
    constipation: Boolean,
    rash: Boolean,
    cough: Boolean,
    additionalNotes: {
        type: String,
        required: true
    },
    reportedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Symptom', symptomSchema);