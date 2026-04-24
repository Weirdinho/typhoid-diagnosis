const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const userController = require('../controllers/userController');

router.get('/', auth, userController.getAllUsers);
router.get('/profile', auth, userController.getUserProfile);
router.put('/profile', auth, userController.updateProfile);

module.exports = router;