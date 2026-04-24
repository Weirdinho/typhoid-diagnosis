const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');

exports.assignPatientToDoctor = async (req, res) => {
    try {
        const { patientId, doctorId } = req.body;

        // Check if patient exists
        const patient = await Patient.findById(patientId);
        if (!patient) {
            return res.status(404).json({ message: 'Patient not found' });
        }

        // Check if doctor exists
        const doctor = await Doctor.findById(doctorId);
        if (!doctor) {
            return res.status(404).json({ message: 'Doctor not found' });
        }

        // Check if patient is already assigned to this doctor
        if (doctor.patients.includes(patientId)) {
            return res.status(400).json({ message: 'Patient already assigned to this doctor' });
        }

        // Update both doctor and patient records
        doctor.patients.push(patientId);
        patient.assignedDoctor = doctorId;

        await doctor.save();
        await patient.save();

        res.status(200).json({ 
            message: 'Patient assigned successfully',
            doctor: doctor,
            patient: patient
        });
    } catch (error) {
        res.status(500).json({ message: 'Assignment failed', error: error.message });
    }
};
exports.removeAssignment = async (req, res) => {
    try {
      const { patientId } = req.params;
  
      // Check if patient exists
      const patient = await Patient.findById(patientId);
      if (!patient) {
        return res.status(404).json({ message: 'Patient not found' });
      }
  
      // Check if patient has an assigned doctor
      if (!patient.assignedDoctor) {
        return res.status(400).json({ message: 'Patient not assigned to any doctor' });
      }
  
      // Authorization check: only admin or assigned doctor can unassign
      if (req.user.role !== 'admin') {
        const doctor = await Doctor.findOne({ user: req.user.userId });
        if (!doctor || patient.assignedDoctor.toString() !== doctor._id.toString()) {
          return res.status(403).json({ message: 'Unauthorized to remove this assignment' });
        }
      }
  
      // Get the doctor ID before clearing the assignment
      const doctorId = patient.assignedDoctor;
  
      // Remove assignment from patient
      patient.assignedDoctor = null;
      await patient.save();
  
      // Remove patient from doctor's patients array
      const doctor = await Doctor.findById(doctorId);
      if (doctor) {
        doctor.patients = doctor.patients.filter(id => id.toString() !== patientId);
        await doctor.save();
      }
  
      res.status(200).json({ message: 'Assignment removed successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Error removing assignment', error: error.message });
    }
  };

exports.getAllDoctors = async (req, res) => {
    try {
        const doctors = await Doctor.find().select('fullName specialization _id');
        res.status(200).json(doctors);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch doctors', error: error.message });
    }
};

exports.getDoctorPatients = async (req, res) => {
    try {
        const doctor = await Doctor.findById(req.params.id).populate('patients', 'fullName age gender');
        if (!doctor) {
            return res.status(404).json({ message: 'Doctor not found' });
        }
        res.status(200).json(doctor.patients);
    } catch (error) {
        res.status(500).json({ message: 'Failed to fetch patients', error: error.message });
    }
};