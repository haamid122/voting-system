const db = require('../config/database');

// ─── GET ALL USERS ─────────────────────────────────────────────────────────────
exports.getAllUsers = async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, full_name, email, national_id, role, has_voted, is_active, created_at FROM users ORDER BY created_at DESC'
    );
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch users.' });
  }
};

// ─── GET ALL VOTES ─────────────────────────────────────────────────────────────
exports.getAllVotes = async (req, res) => {
  try {
    const [votes] = await db.query(
      `SELECT v.id, u.full_name, u.email, c.name as candidate_name, c.party,
       e.title as election_title, v.voted_at, v.ip_address
       FROM votes v
       JOIN users u ON v.user_id = u.id
       JOIN candidates c ON v.candidate_id = c.id
       JOIN elections e ON v.election_id = e.id
       ORDER BY v.voted_at DESC`
    );
    res.json({ success: true, votes });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch votes.' });
  }
};

// ─── GET DASHBOARD STATS ───────────────────────────────────────────────────────
exports.getDashboardStats = async (req, res) => {
  try {
    const [[totalUsers]] = await db.query('SELECT COUNT(*) as count FROM users WHERE role = "voter"');
    const [[totalVotes]] = await db.query('SELECT COUNT(*) as count FROM votes');
    const [[totalCandidates]] = await db.query('SELECT COUNT(*) as count FROM candidates WHERE is_active = TRUE');
    const [[activeElections]] = await db.query('SELECT COUNT(*) as count FROM elections WHERE is_active = TRUE AND end_date > NOW()');

    const [recentVotes] = await db.query(
      `SELECT u.full_name, c.name as candidate_name, v.voted_at
       FROM votes v
       JOIN users u ON v.user_id = u.id
       JOIN candidates c ON v.candidate_id = c.id
       ORDER BY v.voted_at DESC LIMIT 10`
    );

    const [votesByHour] = await db.query(
      `SELECT HOUR(voted_at) as hour, COUNT(*) as count
       FROM votes
       WHERE DATE(voted_at) = CURDATE()
       GROUP BY HOUR(voted_at)
       ORDER BY hour`
    );

    res.json({
      success: true,
      stats: {
        total_users: totalUsers.count,
        total_votes: totalVotes.count,
        total_candidates: totalCandidates.count,
        active_elections: activeElections.count,
        voter_turnout: totalUsers.count > 0
          ? ((totalVotes.count / totalUsers.count) * 100).toFixed(1)
          : 0,
        recent_votes: recentVotes,
        votes_by_hour: votesByHour,
      },
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch dashboard stats.' });
  }
};

// ─── TOGGLE USER STATUS ────────────────────────────────────────────────────────
exports.toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot deactivate your own account.' });
    }
    await db.query('UPDATE users SET is_active = NOT is_active WHERE id = ?', [id]);
    res.json({ success: true, message: 'User status updated.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update user status.' });
  }
};

// ─── GET ELECTION ──────────────────────────────────────────────────────────────
exports.getElection = async (req, res) => {
  try {
    const [elections] = await db.query('SELECT * FROM elections ORDER BY created_at DESC');
    res.json({ success: true, elections });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch elections.' });
  }
};

// ─── UPDATE ELECTION ───────────────────────────────────────────────────────────
exports.updateElection = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, start_date, end_date, is_active } = req.body;
    await db.query(
      'UPDATE elections SET title = ?, description = ?, start_date = ?, end_date = ?, is_active = ? WHERE id = ?',
      [title, description, start_date, end_date, is_active, id]
    );
    res.json({ success: true, message: 'Election updated successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update election.' });
  }
};