const express = require('express');
const router = express.Router();
const {
  getAllCandidates,
  getCandidate,
  createCandidate,
  updateCandidate,
  deleteCandidate,
} = require('../controllers/candidateController');
const { authenticate, requireAdmin } = require('../middleware/auth');

// Public routes
router.get('/', getAllCandidates);
router.get('/:id', getCandidate);

// Admin-only routes
router.post('/', authenticate, requireAdmin, createCandidate);
router.put('/:id', authenticate, requireAdmin, updateCandidate);
router.delete('/:id', authenticate, requireAdmin, deleteCandidate);

module.exports = router;