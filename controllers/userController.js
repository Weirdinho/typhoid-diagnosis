const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');

// Get all users (admin only)
exports.getAllUsers = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Access denied' });
        }

        const users = await User.find().select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching users', error: error.message });
    }
};

// Get user profile
exports.getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        let profile = null;
        if (user.role === 'patient') {
            profile = await Patient.findOne({ user: user._id });
        } else if (user.role === 'doctor') {
            profile = await Doctor.findOne({ user: user._id });
        }

        res.json({ user, profile });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching profile', error: error.message });
    }
};

// Update user profile
exports.updateProfile = async (req, res) => {
    try {
        const { username, email, ...profileData } = req.body;
        const user = await User.findById(req.user.userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Update user data
        if (username) user.username = username;
        if (email) user.email = email;
        await user.save();

        // Update profile data based on role
        if (user.role === 'patient') {
            await Patient.findOneAndUpdate(
                { user: user._id },
                profileData,
                { new: true }
            );
        } else if (user.role === 'doctor') {
            await Doctor.findOneAndUpdate(
                { user: user._id },
                profileData,
                { new: true }
            );
        }

        res.json({ message: 'Profile updated successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error updating profile', error: error.message });
    }
};