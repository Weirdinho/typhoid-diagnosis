const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const diagnosisController = require('../controllers/diagnosisController');

router.get('/patient', auth, diagnosisController.getDiagnosisForPatient);
router.get('/:id', auth, diagnosisController.getDiagnosisDetails);

module.exports = router;