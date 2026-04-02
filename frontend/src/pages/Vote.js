import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCandidates, castVote, checkVoteStatus, getResults } from '../api';
import { useAuth } from '../context/AuthContext';

const ELECTION_ID = 1;

export default function Vote() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [candidates, setCandidates] = useState([]);
  const [selected, setSelected] = useState(null);
  const [voteStatus, setVoteStatus] = useState(null); // { has_voted, vote_info }
  const [election, setElection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [confirmMode, setConfirmMode] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cRes, vRes, rRes] = await Promise.all([
          getCandidates(),
          checkVoteStatus(ELECTION_ID),
          getResults(ELECTION_ID),
        ]);
        setCandidates(cRes.data.candidates || []);
        setVoteStatus(vRes.data);
        setElection(rRes.data.results?.election || null);
      } catch (err) {
        setError('Failed to load voting data. Please refresh.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const isDeadlinePassed = () => {
    if (!election) return false;
    return new Date() > new Date(election.end_date);
  };

  const isNotStarted = () => {
    if (!election) return false;
    return new Date() < new Date(election.start_date);
  };

  const handleVoteClick = () => {
    if (!selected) { setError('Please select a candidate first.'); return; }
    setError('');
    setConfirmMode(true);
  };

  const handleConfirmVote = async () => {
    setSubmitting(true);
    setError('');
    try {
      await castVote({ candidate_id: selected, election_id: ELECTION_ID });
      setSuccess('🎉 Your vote has been recorded successfully!');
      updateUser({ has_voted: true });
      setVoteStatus({ has_voted: true, vote_info: { candidate_name: candidates.find(c => c.id === selected)?.name } });
      setConfirmMode(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cast vote. Please try again.');
      setConfirmMode(false);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCandidate = candidates.find(c => c.id === selected);

  if (loading) return (
    <div className="page">
      <div className="loading"><div className="spinner" /><span>Loading voting booth…</span></div>
    </div>
  );

  return (
    <div className="page">
      <div className="container page-inner">

        {/* Page Header */}
        <div className="page-header">
          <h1 className="page-title">🗳️ Voting Booth</h1>
          <p className="page-subtitle">
            {election ? `${election.title} — Deadline: ${new Date(election.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'General Election 2025'}
          </p>
        </div>

        {/* Deadline Warning */}
        {isDeadlinePassed() && (
          <div className="alert alert-error" style={{ marginBottom: 28 }}>
            🚫 <strong>Voting has ended.</strong> The deadline has passed. You can still view the results.
          </div>
        )}
        {isNotStarted() && (
          <div className="alert alert-warning" style={{ marginBottom: 28 }}>
            ⏳ <strong>Voting has not started yet.</strong> Please check back on {new Date(election.start_date).toLocaleDateString()}.
          </div>
        )}

        {/* Already Voted Banner */}
        {voteStatus?.has_voted && (
          <div className="alert alert-success" style={{ marginBottom: 28, fontSize: '1rem' }}>
            ✅ <strong>You have already voted!</strong>
            {voteStatus.vote_info?.candidate_name && (
              <> You voted for <strong>{voteStatus.vote_info.candidate_name}</strong> ({voteStatus.vote_info.party}).</>
            )}
            <button
              onClick={() => navigate('/results')}
              className="btn btn-success btn-sm"
              style={{ marginLeft: 16 }}
            >
              View Live Results →
            </button>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="alert alert-success" style={{ marginBottom: 28, fontSize: '1rem' }}>
            {success}
            <button onClick={() => navigate('/results')} className="btn btn-success btn-sm" style={{ marginLeft: 16 }}>
              View Results →
            </button>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="alert alert-error" style={{ marginBottom: 20 }}>⚠️ {error}</div>
        )}

        {/* Confirm Modal Overlay */}
        {confirmMode && selectedCandidate && (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000, padding: 24,
          }}>
            <div className="card" style={{ maxWidth: 420, width: '100%', textAlign: 'center', padding: 40 }}>
              <div style={{ fontSize: '3rem', marginBottom: 12 }}>{selectedCandidate.symbol_emoji}</div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', marginBottom: 8 }}>
                Confirm Your Vote
              </h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>
                You are about to vote for:
              </p>
              <div style={{
                background: '#f8f7f4', borderRadius: 12, padding: '18px 24px', marginBottom: 24,
                border: '2px solid var(--accent)',
              }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem', color: 'var(--primary)' }}>
                  {selectedCandidate.name}
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{selectedCandidate.party}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', fontStyle: 'italic' }}>
                  Symbol: {selectedCandidate.symbol}
                </div>
              </div>
              <div className="alert alert-warning" style={{ marginBottom: 20, fontSize: '0.85rem' }}>
                ⚠️ <strong>This action cannot be undone.</strong> You can only vote once.
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <button
                  onClick={() => setConfirmMode(false)}
                  className="btn btn-outline"
                  style={{ flex: 1 }}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmVote}
                  className="btn btn-accent"
                  style={{ flex: 1 }}
                  disabled={submitting}
                >
                  {submitting
                    ? <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Submitting…</>
                    : '✅ Confirm Vote'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Candidate Selection Grid */}
        {!voteStatus?.has_voted && !success && (
          <>
            <div style={{ marginBottom: 24 }}>
              <div className="alert alert-info">
                🔒 Your vote is anonymous and secure. Each voter can only vote once using their registered account.
              </div>
            </div>

            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', marginBottom: 20, color: 'var(--primary)' }}>
              Select Your Candidate
            </h2>

            <div className="grid grid-4" style={{ marginBottom: 32 }}>
              {candidates.map((c) => (
                <div
                  key={c.id}
                  className={`candidate-card ${selected === c.id ? 'selected' : ''}`}
                  onClick={() => {
                    if (!isDeadlinePassed() && !isNotStarted()) {
                      setSelected(c.id);
                      setError('');
                    }
                  }}
                  style={{ opacity: (isDeadlinePassed() || isNotStarted()) ? 0.6 : 1 }}
                >
                  {selected === c.id && (
                    <div style={{
                      position: 'absolute', top: 12, right: 12,
                      background: 'var(--accent)', color: '#fff',
                      borderRadius: '50%', width: 26, height: 26,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.85rem', fontWeight: 700,
                    }}>✓</div>
                  )}
                  <span className="candidate-emoji">{c.symbol_emoji}</span>
                  <div className="candidate-name">{c.name}</div>
                  <div className="candidate-party">{c.party}</div>
                  <div className="candidate-symbol">Symbol: {c.symbol}</div>
                  <p className="candidate-bio">{c.bio}</p>
                </div>
              ))}
            </div>

            {/* Vote Button */}
            {!isDeadlinePassed() && !isNotStarted() && (
              <div style={{ textAlign: 'center' }}>
                <button
                  className="btn btn-accent btn-lg"
                  onClick={handleVoteClick}
                  disabled={!selected}
                  style={{ minWidth: 240 }}
                >
                  🗳️ Cast My Vote
                </button>
                {selected && (
                  <p style={{ marginTop: 10, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    Selected: <strong>{selectedCandidate?.name}</strong> — {selectedCandidate?.party}
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
