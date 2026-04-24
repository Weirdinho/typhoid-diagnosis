const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const testResultController = require('../controllers/testResultController');

router.post('/', auth(['doctor']), testResultController.createTestResult);
router.get('/patient/:patientId', auth(['doctor', 'patient']), testResultController.getPatientTestResults);
router.put('/:id', auth(['doctor']), testResultController.updateTestResult); 
router.delete('/:id', auth(['doctor']), testResultController.deleteTestResult);

module.exports = router;