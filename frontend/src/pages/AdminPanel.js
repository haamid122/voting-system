import React, { useEffect, useState, useCallback } from 'react';
import {
  getAdminStats, getAdminUsers, getAdminVotes,
  getCandidates, createCandidate, updateCandidate, deleteCandidate,
  toggleUserStatus, getElections, updateElection,
} from '../api';

// ─── Reusable Modal ────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 1000, padding: 24,
    }}>
      <div className="card" style={{ maxWidth: 540, width: '100%', padding: 36, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem' }}>{title}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-muted)' }}>×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── Candidate Form ────────────────────────────────────────────────────────────
function CandidateForm({ initial, onSave, onClose, loading }) {
  const [form, setForm] = useState(initial || { name: '', party: '', symbol: '', symbol_emoji: '🏛️', bio: '', photo_url: '' });
  const [error, setError] = useState('');

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.party || !form.symbol) {
      setError('Name, party, and symbol are required.');
      return;
    }
    onSave(form);
  };

  const EMOJIS = ['🏛️', '☀️', '🌸', '🌳', '⭐', '🦁', '🌊', '🔥', '🌙', '🦅'];

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="form-group">
        <label className="form-label">Candidate Name *</label>
        <input name="name" className="form-input" value={form.name} onChange={handleChange} placeholder="Full name" />
      </div>
      <div className="form-group">
        <label className="form-label">Party Name *</label>
        <input name="party" className="form-input" value={form.party} onChange={handleChange} placeholder="Party name" />
      </div>
      <div className="form-group">
        <label className="form-label">Symbol *</label>
        <input name="symbol" className="form-input" value={form.symbol} onChange={handleChange} placeholder="e.g. Rising Sun" />
      </div>
      <div className="form-group">
        <label className="form-label">Symbol Emoji</label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          {EMOJIS.map((e) => (
            <button
              key={e} type="button"
              onClick={() => setForm({ ...form, symbol_emoji: e })}
              style={{
                fontSize: '1.4rem', padding: '6px 10px', borderRadius: 8, cursor: 'pointer',
                border: `2px solid ${form.symbol_emoji === e ? 'var(--accent)' : 'var(--border)'}`,
                background: form.symbol_emoji === e ? '#fff5f5' : '#fff',
              }}
            >{e}</button>
          ))}
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Bio</label>
        <textarea name="bio" className="form-input" value={form.bio} onChange={handleChange} placeholder="Short biography…" />
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
        <button type="button" className="btn btn-outline" onClick={onClose} style={{ flex: 1 }}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={loading} style={{ flex: 1 }}>
          {loading ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Saving…</> : '💾 Save Candidate'}
        </button>
      </div>
    </form>
  );
}

// ─── MAIN ADMIN PANEL ─────────────────────────────────────────────────────────
export default function AdminPanel() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [votes, setVotes] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [elections, setElections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState('');

  // Modal state
  const [showCandidateModal, setShowCandidateModal] = useState(false);
  const [editCandidate, setEditCandidate] = useState(null);
  const [showElectionModal, setShowElectionModal] = useState(false);
  const [editElection, setEditElection] = useState(null);

  // Search
  const [userSearch, setUserSearch] = useState('');
  const [voteSearch, setVoteSearch] = useState('');

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, uRes, vRes, cRes, eRes] = await Promise.all([
        getAdminStats(), getAdminUsers(), getAdminVotes(), getCandidates(), getElections(),
      ]);
      setStats(sRes.data.stats);
      setUsers(uRes.data.users);
      setVotes(vRes.data.votes);
      setCandidates(cRes.data.candidates);
      setElections(eRes.data.elections || []);
    } catch (err) {
      showToast('❌ Failed to load data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── CANDIDATE ACTIONS ──────────────────────────────────────────────────────
  const handleSaveCandidate = async (formData) => {
    setActionLoading(true);
    try {
      if (editCandidate) {
        await updateCandidate(editCandidate.id, formData);
        showToast('✅ Candidate updated successfully!');
      } else {
        await createCandidate(formData);
        showToast('✅ Candidate created successfully!');
      }
      setShowCandidateModal(false);
      setEditCandidate(null);
      fetchAll();
    } catch (err) {
      showToast('❌ ' + (err.response?.data?.message || 'Failed to save candidate.'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteCandidate = async (id) => {
    if (!window.confirm('Remove this candidate? This cannot be undone.')) return;
    try {
      await deleteCandidate(id);
      showToast('✅ Candidate removed.');
      fetchAll();
    } catch {
      showToast('❌ Failed to delete candidate.');
    }
  };

  // ── USER ACTIONS ───────────────────────────────────────────────────────────
  const handleToggleUser = async (id) => {
    try {
      await toggleUserStatus(id);
      showToast('✅ User status updated.');
      fetchAll();
    } catch {
      showToast('❌ Failed to update user status.');
    }
  };

  // ── ELECTION ACTIONS ───────────────────────────────────────────────────────
  const handleSaveElection = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await updateElection(editElection.id, editElection);
      showToast('✅ Election updated!');
      setShowElectionModal(false);
      fetchAll();
    } catch {
      showToast('❌ Failed to update election.');
    } finally {
      setActionLoading(false);
    }
  };

  const tabs = [
    { key: 'overview', label: '📊 Overview' },
    { key: 'candidates', label: '🏛️ Candidates' },
    { key: 'users', label: '👥 Users' },
    { key: 'votes', label: '🗳️ Votes' },
    { key: 'election', label: '⚙️ Election' },
  ];

  const filteredUsers = users.filter(u =>
    u.full_name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredVotes = votes.filter(v =>
    v.full_name.toLowerCase().includes(voteSearch.toLowerCase()) ||
    v.candidate_name.toLowerCase().includes(voteSearch.toLowerCase())
  );

  if (loading) return (
    <div className="page"><div className="loading"><div className="spinner" /><span>Loading admin panel…</span></div></div>
  );

  return (
    <div className="page">
      <div className="container page-inner">

        {/* Toast */}
        {toast && (
          <div style={{
            position: 'fixed', top: 90, right: 24, zIndex: 2000,
            background: '#fff', border: '1px solid var(--border)',
            borderRadius: 12, padding: '14px 20px', boxShadow: 'var(--shadow-lg)',
            fontWeight: 600, fontSize: '0.92rem',
          }}>{toast}</div>
        )}

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="page-title">⚙️ Admin Panel</h1>
            <p className="page-subtitle">Manage the entire election system</p>
          </div>
          <button onClick={fetchAll} className="btn btn-outline btn-sm">🔄 Refresh</button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 28, flexWrap: 'wrap' }}>
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`btn btn-sm ${tab === t.key ? 'btn-primary' : 'btn-outline'}`}
            >{t.label}</button>
          ))}
        </div>

        {/* ── OVERVIEW TAB ───────────────────────────────────────────── */}
        {tab === 'overview' && stats && (
          <>
            <div className="grid grid-4" style={{ marginBottom: 28 }}>
              {[
                { icon: '👥', label: 'Total Voters', value: stats.total_users, bg: '#dbeafe', c: '#1e40af' },
                { icon: '🗳️', label: 'Votes Cast', value: stats.total_votes, bg: '#d1fae5', c: '#065f46' },
                { icon: '🏛️', label: 'Candidates', value: stats.total_candidates, bg: '#fef3c7', c: '#92400e' },
                { icon: '📈', label: 'Turnout', value: `${stats.voter_turnout}%`, bg: '#ede9fe', c: '#6d28d9' },
              ].map((s) => (
                <div key={s.label} className="stat-card">
                  <div className="stat-icon" style={{ background: s.bg, color: s.c }}>{s.icon}</div>
                  <div>
                    <div className="stat-value">{s.value}</div>
                    <div className="stat-label">{s.label}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Recent Votes */}
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 20 }}>🕐 Recent Votes</h3>
              {stats.recent_votes?.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No votes yet.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Voter</th>
                        <th>Voted For</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.recent_votes.map((v, i) => (
                        <tr key={i}>
                          <td><strong>{v.full_name}</strong></td>
                          <td>{v.candidate_name}</td>
                          <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                            {new Date(v.voted_at).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* ── CANDIDATES TAB ─────────────────────────────────────────── */}
        {tab === 'candidates' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>Manage Candidates ({candidates.length})</h2>
              <button
                className="btn btn-primary"
                onClick={() => { setEditCandidate(null); setShowCandidateModal(true); }}
              >
                + Add Candidate
              </button>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Symbol</th>
                    <th>Name</th>
                    <th>Party</th>
                    <th>Election Symbol</th>
                    <th>Votes</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.map((c) => (
                    <tr key={c.id}>
                      <td style={{ fontSize: '1.5rem' }}>{c.symbol_emoji}</td>
                      <td><strong>{c.name}</strong></td>
                      <td>{c.party}</td>
                      <td style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>{c.symbol}</td>
                      <td>
                        <span className="badge badge-primary">{c.vote_count}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            className="btn btn-sm btn-outline"
                            onClick={() => { setEditCandidate(c); setShowCandidateModal(true); }}
                          >✏️ Edit</button>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDeleteCandidate(c.id)}
                          >🗑️ Remove</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {candidates.length === 0 && (
                    <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>No candidates. Add one!</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Candidate Modal */}
            {showCandidateModal && (
              <Modal
                title={editCandidate ? '✏️ Edit Candidate' : '➕ Add Candidate'}
                onClose={() => { setShowCandidateModal(false); setEditCandidate(null); }}
              >
                <CandidateForm
                  initial={editCandidate}
                  onSave={handleSaveCandidate}
                  onClose={() => { setShowCandidateModal(false); setEditCandidate(null); }}
                  loading={actionLoading}
                />
              </Modal>
            )}
          </>
        )}

        {/* ── USERS TAB ──────────────────────────────────────────────── */}
        {tab === 'users' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>All Users ({users.length})</h2>
              <input
                className="form-input"
                placeholder="🔍 Search by name or email…"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                style={{ width: 260 }}
              />
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>National ID</th>
                    <th>Role</th>
                    <th>Voted</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u, i) => (
                    <tr key={u.id}>
                      <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                      <td><strong>{u.full_name}</strong></td>
                      <td style={{ fontSize: '0.88rem' }}>{u.email}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>{u.national_id}</td>
                      <td>
                        <span className={`badge ${u.role === 'admin' ? 'badge-primary' : 'badge-gray'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td>
                        {u.has_voted
                          ? <span className="badge badge-success">✅ Yes</span>
                          : <span className="badge badge-danger">❌ No</span>}
                      </td>
                      <td>
                        {u.is_active
                          ? <span className="badge badge-success">Active</span>
                          : <span className="badge badge-danger">Inactive</span>}
                      </td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td>
                        {u.role !== 'admin' && (
                          <button
                            className={`btn btn-sm ${u.is_active ? 'btn-danger' : 'btn-success'}`}
                            onClick={() => handleToggleUser(u.id)}
                          >
                            {u.is_active ? '🚫 Disable' : '✅ Enable'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr><td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>No users found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ── VOTES TAB ──────────────────────────────────────────────── */}
        {tab === 'votes' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>All Votes ({votes.length})</h2>
              <input
                className="form-input"
                placeholder="🔍 Search by voter or candidate…"
                value={voteSearch}
                onChange={(e) => setVoteSearch(e.target.value)}
                style={{ width: 280 }}
              />
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Voter Name</th>
                    <th>Email</th>
                    <th>Voted For</th>
                    <th>Party</th>
                    <th>Election</th>
                    <th>Date & Time</th>
                    <th>IP Address</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVotes.map((v, i) => (
                    <tr key={v.id}>
                      <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                      <td><strong>{v.full_name}</strong></td>
                      <td style={{ fontSize: '0.85rem' }}>{v.email}</td>
                      <td><strong>{v.candidate_name}</strong></td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>{v.party}</td>
                      <td style={{ fontSize: '0.82rem' }}>{v.election_title}</td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        {new Date(v.voted_at).toLocaleString()}
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {v.ip_address}
                      </td>
                    </tr>
                  ))}
                  {filteredVotes.length === 0 && (
                    <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>No votes recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Summary by candidate */}
            {votes.length > 0 && (
              <div className="card" style={{ marginTop: 24 }}>
                <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 16 }}>Vote Summary by Candidate</h3>
                <div className="grid grid-4">
                  {candidates.map((c) => (
                    <div key={c.id} style={{
                      background: '#f8f7f4', borderRadius: 12, padding: '16px 20px',
                      textAlign: 'center', border: '1px solid var(--border)',
                    }}>
                      <div style={{ fontSize: '2rem', marginBottom: 6 }}>{c.symbol_emoji}</div>
                      <div style={{ fontWeight: 700, fontSize: '1.5rem', color: 'var(--primary)' }}>{c.vote_count}</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{c.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{c.party}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ── ELECTION TAB ───────────────────────────────────────────── */}
        {tab === 'election' && (
          <>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', marginBottom: 20 }}>
              Election Settings
            </h2>

            {elections.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No elections found.</p>
            ) : (
              elections.map((el) => {
                const now = new Date();
                const start = new Date(el.start_date);
                const end = new Date(el.end_date);
                const status = now < start ? 'upcoming' : now > end ? 'ended' : 'active';
                return (
                  <div key={el.id} className="card" style={{ marginBottom: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 8 }}>{el.title}</h3>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 12 }}>{el.description}</p>
                        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                          <div style={{ background: '#f3f4f6', padding: '8px 14px', borderRadius: 8 }}>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Start Date</p>
                            <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{new Date(el.start_date).toLocaleString()}</p>
                          </div>
                          <div style={{ background: '#f3f4f6', padding: '8px 14px', borderRadius: 8 }}>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>End Date</p>
                            <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{new Date(el.end_date).toLocaleString()}</p>
                          </div>
                          <div style={{ background: '#f3f4f6', padding: '8px 14px', borderRadius: 8 }}>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status</p>
                            <span className={`badge ${status === 'active' ? 'badge-success' : status === 'ended' ? 'badge-danger' : 'badge-warning'}`}>
                              {status === 'active' ? '🟢 Active' : status === 'ended' ? '🔴 Ended' : '🟡 Upcoming'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        className="btn btn-primary"
                        onClick={() => { setEditElection({ ...el }); setShowElectionModal(true); }}
                      >✏️ Edit Election</button>
                    </div>
                  </div>
                );
              })
            )}

            {/* Election Edit Modal */}
            {showElectionModal && editElection && (
              <Modal title="✏️ Edit Election" onClose={() => setShowElectionModal(false)}>
                <form onSubmit={handleSaveElection}>
                  <div className="form-group">
                    <label className="form-label">Election Title</label>
                    <input
                      className="form-input"
                      value={editElection.title}
                      onChange={(e) => setEditElection({ ...editElection, title: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-input"
                      value={editElection.description}
                      onChange={(e) => setEditElection({ ...editElection, description: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={editElection.start_date?.slice(0, 16)}
                      onChange={(e) => setEditElection({ ...editElection, start_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date (Deadline)</label>
                    <input
                      type="datetime-local"
                      className="form-input"
                      value={editElection.end_date?.slice(0, 16)}
                      onChange={(e) => setEditElection({ ...editElection, end_date: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Active</label>
                    <select
                      className="form-input"
                      value={editElection.is_active ? '1' : '0'}
                      onChange={(e) => setEditElection({ ...editElection, is_active: e.target.value === '1' })}
                    >
                      <option value="1">Yes — Election is active</option>
                      <option value="0">No — Election is inactive</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <button type="button" className="btn btn-outline" onClick={() => setShowElectionModal(false)} style={{ flex: 1 }}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={actionLoading} style={{ flex: 1 }}>
                      {actionLoading ? 'Saving…' : '💾 Save Changes'}
                    </button>
                  </div>
                </form>
              </Modal>
            )}
          </>
        )}

      </div>
    </div>
  );
}
