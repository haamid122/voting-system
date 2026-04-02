const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  getAllVotes,
  getDashboardStats,
  toggleUserStatus,
  getElection,
  updateElection,
} = require('../controllers/adminController');
const { authenticate, requireAdmin } = require('../middleware/auth');

// All admin routes require authentication + admin role
router.use(authenticate, requireAdmin);

router.get('/stats', getDashboardStats);
router.get('/users', getAllUsers);
router.get('/votes', getAllVotes);
router.patch('/users/:id/toggle', toggleUserStatus);
router.get('/elections', getElection);
router.put('/elections/:id', updateElection);

module.exports = router;