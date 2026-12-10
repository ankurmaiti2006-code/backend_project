const express = require('express');
const {
  registerEmployee,
  registerAdmin,
  loginEmployee,
  loginAdmin,
} = require('../controllers/authController');

const router = express.Router();

// Registration routes
router.post('/register', registerEmployee);
router.post('/register-admin', registerAdmin);

// Separate Login routes
router.post('/login/employee', loginEmployee);
router.post('/login/admin', loginAdmin);

module.exports = router;