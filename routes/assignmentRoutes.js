const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const assignmentController = require('../controllers/assignmentController');

// Assign patient to doctor
router.post('/assign', auth, assignmentController.assignPatientToDoctor);

// Get all doctors (for dropdown selection)
router.get('/doctors', auth, assignmentController.getAllDoctors);

// Get a doctor's patients
router.get('/doctor/:id/patients', auth, assignmentController.getDoctorPatients);

router.delete("/:patientId", auth, assignmentController.removeAssignment);

module.exports = router;