const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const symptomController = require('../controllers/symptomController');

router.post('/', auth(['patient', 'doctor']), symptomController.createSymptom);
router.get('/patient/:patientId', auth(['doctor', 'patient']), symptomController.getPatientSymptoms);
router.put('/:id', auth(['doctor']), symptomController.updateSymptom);
router.delete('/:id', auth(['doctor']), symptomController.deleteSymptom); 

module.exports = router;