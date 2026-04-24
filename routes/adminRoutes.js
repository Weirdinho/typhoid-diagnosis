const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const auth = require('../middleware/auth');
const { checkAdmin } = require('../middleware/roleCheck');

// Admin middleware
router.use(auth); 
router.use(checkAdmin);

// Admin routes
router.get('/dashboard', adminController.getAdminDashboard);
router.get('/stats', adminController.getSystemStats);
router.post('/users/:action', adminController.manageUser);
router.delete('/:userId', auth, adminController.deleteUser); // New route for deletion

module.exports = router; 