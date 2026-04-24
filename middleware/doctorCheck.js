const Doctor = require('../models/Doctor');

module.exports = async (req, res, next) => {
    if (req.user.role !== 'doctor') return next();
    
    try {
        const doctor = await Doctor.findOne({ user: req.user._id });
        if (!doctor) {
            return res.status(403).json({ message: 'Doctor profile not found' });
        }
        
        req.doctor = doctor;
        next();
    } catch (error) {
        res.status(500).json({ message: 'Error verifying doctor profile', error: error.message });
    }
};