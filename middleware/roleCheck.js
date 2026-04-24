const Admin = require('../models/Admin');

exports.checkAdmin = async (req, res, next) => {
    try {
        const admin = await Admin.findOne({ user: req.user.userId });
        if (!admin || req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Admin access required' });
        }
        next();
    } catch (error) {
        res.status(500).json({ message: 'Error verifying admin status', error: error.message });
    }
};