const db = require('../config/database');

// ─── GET ALL CANDIDATES ────────────────────────────────────────────────────────
exports.getAllCandidates = async (req, res) => {
  try {
    const [candidates] = await db.query(
      'SELECT id, name, party, symbol, symbol_emoji, bio, photo_url, vote_count, created_at FROM candidates WHERE is_active = TRUE ORDER BY name ASC'
    );
    res.json({ success: true, candidates });
  } catch (error) {
    console.error('Get candidates error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch candidates.' });
  }
};

// ─── GET SINGLE CANDIDATE ─────────────────────────────────────────────────────
exports.getCandidate = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM candidates WHERE id = ? AND is_active = TRUE',
      [req.params.id]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Candidate not found.' });
    }
    res.json({ success: true, candidate: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch candidate.' });
  }
};

// ─── CREATE CANDIDATE (Admin) ─────────────────────────────────────────────────
exports.createCandidate = async (req, res) => {
  try {
    const { name, party, symbol, symbol_emoji, bio, photo_url } = req.body;

    if (!name || !party || !symbol) {
      return res.status(400).json({ success: false, message: 'Name, party, and symbol are required.' });
    }

    const [result] = await db.query(
      'INSERT INTO candidates (name, party, symbol, symbol_emoji, bio, photo_url) VALUES (?, ?, ?, ?, ?, ?)',
      [name.trim(), party.trim(), symbol.trim(), symbol_emoji || '🏛️', bio || '', photo_url || '']
    );

    const [newCandidate] = await db.query('SELECT * FROM candidates WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, message: 'Candidate created successfully.', candidate: newCandidate[0] });
  } catch (error) {
    console.error('Create candidate error:', error);
    res.status(500).json({ success: false, message: 'Failed to create candidate.' });
  }
};

// ─── UPDATE CANDIDATE (Admin) ─────────────────────────────────────────────────
exports.updateCandidate = async (req, res) => {
  try {
    const { name, party, symbol, symbol_emoji, bio, photo_url } = req.body;
    const { id } = req.params;

    const [existing] = await db.query('SELECT id FROM candidates WHERE id = ?', [id]);
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Candidate not found.' });
    }

    await db.query(
      'UPDATE candidates SET name = ?, party = ?, symbol = ?, symbol_emoji = ?, bio = ?, photo_url = ? WHERE id = ?',
      [name, party, symbol, symbol_emoji || '🏛️', bio || '', photo_url || '', id]
    );

    const [updated] = await db.query('SELECT * FROM candidates WHERE id = ?', [id]);
    res.json({ success: true, message: 'Candidate updated successfully.', candidate: updated[0] });
  } catch (error) {
    console.error('Update candidate error:', error);
    res.status(500).json({ success: false, message: 'Failed to update candidate.' });
  }
};

// ─── DELETE CANDIDATE (Admin) ─────────────────────────────────────────────────
exports.deleteCandidate = async (req, res) => {
  try {
    const { id } = req.params;

    const [existing] = await db.query('SELECT id FROM candidates WHERE id = ?', [id]);
    if (!existing.length) {
      return res.status(404).json({ success: false, message: 'Candidate not found.' });
    }

    // Soft delete
    await db.query('UPDATE candidates SET is_active = FALSE WHERE id = ?', [id]);
    res.json({ success: true, message: 'Candidate removed successfully.' });
  } catch (error) {
    console.error('Delete candidate error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete candidate.' });
  }
};