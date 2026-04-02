const express = require('express');
const router = express.Router();
const { castVote, getResults, checkVoteStatus } = require('../controllers/voteController');
const { authenticate } = require('../middleware/auth');

router.post('/', authenticate, castVote);
router.get('/results/:election_id', getResults);
router.get('/status/:election_id', authenticate, checkVoteStatus);

module.exports = router;