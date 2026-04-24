const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const doctorController = require('../controllers/doctorController');
const patientController = require('../controllers/patientController')


router.get('/patients', auth, doctorController.getAssignedPatients);
router.post('/test-results', auth, doctorController.submitTestResults);
router.get("/test-results", auth, doctorController.getTestResults);
router.post('/diagnosis', auth, doctorController.submitDiagnosis);
router.get('/patients/:patientId/symptoms', auth, doctorController.getPatientSymptoms);
router.get('/:doctorId/patients', auth, doctorController.getDoctorPatients);


router.post("/treatments", auth, doctorController.submitTreatment);
router.get("/patients/:patientId/treatments", auth, doctorController.getPatientTreatments);
router.get("/treatments/:treatmentId", auth, doctorController.getTreatment);
router.put("/treatments/:treatmentId", auth, doctorController.updateTreatment);
router.delete("/treatments/:treatmentId", auth, doctorController.deleteTreatment);

module.exports = router; 