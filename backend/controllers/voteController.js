const db = require('../config/database');

// ─── CAST VOTE ─────────────────────────────────────────────────────────────────
exports.castVote = async (req, res) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const { candidate_id, election_id } = req.body;
    const user_id = req.user.id;

    if (!candidate_id || !election_id) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Candidate and election are required.' });
    }

    // 1. Check user hasn't voted in this election
    const [existingVote] = await connection.query(
      'SELECT id FROM votes WHERE user_id = ? AND election_id = ?',
      [user_id, election_id]
    );
    if (existingVote.length) {
      await connection.rollback();
      return res.status(409).json({ success: false, message: 'You have already voted in this election.' });
    }

    // 2. Check election is active and within deadline
    const [election] = await connection.query(
      'SELECT * FROM elections WHERE id = ? AND is_active = TRUE',
      [election_id]
    );
    if (!election.length) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Election not found or inactive.' });
    }

    const now = new Date();
    const endDate = new Date(election[0].end_date);
    const startDate = new Date(election[0].start_date);

    if (now < startDate) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Voting has not started yet.' });
    }
    if (now > endDate) {
      await connection.rollback();
      return res.status(400).json({ success: false, message: 'Voting deadline has passed. You cannot vote anymore.' });
    }

    // 3. Check candidate exists
    const [candidate] = await connection.query(
      'SELECT id FROM candidates WHERE id = ? AND is_active = TRUE',
      [candidate_id]
    );
    if (!candidate.length) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Candidate not found.' });
    }

    // 4. Record vote
    await connection.query(
      'INSERT INTO votes (user_id, candidate_id, election_id, ip_address) VALUES (?, ?, ?, ?)',
      [user_id, candidate_id, election_id, req.ip]
    );

    // 5. Increment candidate vote count
    await connection.query(
      'UPDATE candidates SET vote_count = vote_count + 1 WHERE id = ?',
      [candidate_id]
    );

    // 6. Mark user as voted
    await connection.query(
      'UPDATE users SET has_voted = TRUE WHERE id = ?',
      [user_id]
    );

    await connection.commit();

    res.json({ success: true, message: '✅ Your vote has been recorded successfully!' });
  } catch (error) {
    await connection.rollback();
    console.error('Vote error:', error);

    // Handle duplicate vote at DB level (extra safety)
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'You have already voted.' });
    }
    res.status(500).json({ success: false, message: 'Failed to record vote. Please try again.' });
  } finally {
    connection.release();
  }
};

// ─── GET RESULTS ───────────────────────────────────────────────────────────────
exports.getResults = async (req, res) => {
  try {
    const { election_id } = req.params;

    const [candidates] = await db.query(
      `SELECT c.id, c.name, c.party, c.symbol, c.symbol_emoji, c.vote_count,
       ROUND(c.vote_count / NULLIF((SELECT SUM(vote_count) FROM candidates WHERE is_active = TRUE), 0) * 100, 1) AS percentage
       FROM candidates c
       WHERE c.is_active = TRUE
       ORDER BY c.vote_count DESC`
    );

    const [totalVotes] = await db.query(
      'SELECT COUNT(*) as total FROM votes WHERE election_id = ?',
      [election_id]
    );

    const [election] = await db.query(
      'SELECT * FROM elections WHERE id = ?',
      [election_id]
    );

    const [totalVoters] = await db.query(
      'SELECT COUNT(*) as total FROM users WHERE role = "voter" AND is_active = TRUE'
    );

    res.json({
      success: true,
      results: {
        candidates,
        total_votes: totalVotes[0].total,
        total_voters: totalVoters[0].total,
        election: election[0] || null,
        turnout_percentage: totalVoters[0].total > 0
          ? ((totalVotes[0].total / totalVoters[0].total) * 100).toFixed(1)
          : 0,
      },
    });
  } catch (error) {
    console.error('Get results error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch results.' });
  }
};

// ─── CHECK IF USER VOTED ───────────────────────────────────────────────────────
exports.checkVoteStatus = async (req, res) => {
  try {
    const { election_id } = req.params;
    const user_id = req.user.id;

    const [vote] = await db.query(
      `SELECT v.id, v.voted_at, c.name as candidate_name, c.party
       FROM votes v
       JOIN candidates c ON v.candidate_id = c.id
       WHERE v.user_id = ? AND v.election_id = ?`,
      [user_id, election_id]
    );

    res.json({
      success: true,
      has_voted: vote.length > 0,
      vote_info: vote.length > 0 ? vote[0] : null,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to check vote status.' });
  }
};