const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const patientController = require('../controllers/patientController');

router.get('/', auth, patientController.getAllPatients);
router.get('/:patientId/symptoms', auth, patientController.getPatientSymptoms)
router.get('/:id', auth, patientController.getPatientDetails);
router.post('/symptoms', auth, patientController.submitSymptoms);


module.exports = router;