const express = require('express');
const {
  checkIn,
  checkOut,
  getAttendance,
  updateAttendance,
  deleteAttendance,
  getDashboardStats,
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/stats/dashboard', protect, getDashboardStats);
router.post('/check-in', protect, authorizeRoles('employee'), checkIn);
router.put('/check-out', protect, authorizeRoles('employee'), checkOut);
router.get('/', protect, getAttendance);
router.put('/:id', protect, authorizeRoles('admin'), updateAttendance);
router.delete('/:id', protect, authorizeRoles('admin'), deleteAttendance);

module.exports = router;