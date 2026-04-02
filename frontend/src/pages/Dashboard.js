import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getResults, checkVoteStatus } from '../api';

const ELECTION_ID = 1;

export default function Dashboard() {
  const { user } = useAuth();
  const [results, setResults] = useState(null);
  const [voteStatus, setVoteStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [rRes, vRes] = await Promise.all([
          getResults(ELECTION_ID),
          checkVoteStatus(ELECTION_ID),
        ]);
        setResults(rRes.data.results);
        setVoteStatus(vRes.data);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const isDeadlinePassed = () => {
    if (!results?.election) return false;
    return new Date() > new Date(results.election.end_date);
  };

  const daysLeft = () => {
    if (!results?.election) return null;
    const diff = new Date(results.election.end_date) - new Date();
    if (diff <= 0) return 'Ended';
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    if (days > 0) return `${days}d ${hours}h remaining`;
    return `${hours}h remaining`;
  };

  if (loading) return (
    <div className="page">
      <div className="loading"><div className="spinner" /><span>Loading dashboard…</span></div>
    </div>
  );

  const candidates = results?.candidates || [];
  const topCandidate = candidates[0];

  return (
    <div className="page">
      <div className="container page-inner">

        {/* Welcome Header */}
        <div style={{
          background: 'linear-gradient(135deg, var(--primary), var(--primary-light))',
          borderRadius: 'var(--radius-lg)', padding: '32px 36px', color: '#fff', marginBottom: 32,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20,
        }}>
          <div>
            <p style={{ opacity: 0.7, fontSize: '0.9rem', marginBottom: 6 }}>Welcome back,</p>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginBottom: 6 }}>
              {user?.full_name} 👋
            </h1>
            <p style={{ opacity: 0.75, fontSize: '0.9rem' }}>
              {user?.email} · {user?.role === 'admin' ? '⚙️ Administrator' : '🗳️ Voter'}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            {voteStatus?.has_voted ? (
              <div>
                <span style={{
                  background: 'rgba(255,255,255,0.15)', borderRadius: 99,
                  padding: '6px 16px', fontSize: '0.85rem', fontWeight: 600,
                }}>✅ Vote Cast</span>
                <p style={{ opacity: 0.7, fontSize: '0.82rem', marginTop: 6 }}>
                  Your vote has been recorded
                </p>
              </div>
            ) : !isDeadlinePassed() ? (
              <Link to="/vote" className="btn btn-accent btn-lg">
                🗳️ Cast Your Vote →
              </Link>
            ) : (
              <span style={{
                background: 'rgba(255,255,255,0.15)', borderRadius: 99,
                padding: '6px 16px', fontSize: '0.85rem',
              }}>🔒 Voting Ended</span>
            )}
          </div>
        </div>

        {/* Status Cards */}
        <div className="grid grid-4" style={{ marginBottom: 32 }}>
          {[
            {
              icon: '🗳️',
              label: 'Your Vote Status',
              value: voteStatus?.has_voted ? 'Voted' : 'Not Voted',
              bg: voteStatus?.has_voted ? '#d1fae5' : '#fee2e2',
              color: voteStatus?.has_voted ? '#065f46' : '#991b1b',
            },
            {
              icon: '⏱️',
              label: 'Election Deadline',
              value: daysLeft() || '—',
              bg: '#fef3c7', color: '#92400e',
            },
            {
              icon: '📊',
              label: 'Total Votes Cast',
              value: results?.total_votes || 0,
              bg: '#dbeafe', color: '#1e40af',
            },
            {
              icon: '📈',
              label: 'Voter Turnout',
              value: `${results?.turnout_percentage || 0}%`,
              bg: '#ede9fe', color: '#6d28d9',
            },
          ].map((s) => (
            <div key={s.label} className="stat-card">
              <div className="stat-icon" style={{ background: s.bg, color: s.color }}>{s.icon}</div>
              <div>
                <div className="stat-value" style={{ fontSize: '1.4rem', color: s.color }}>{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-2">
          {/* Vote Status Card */}
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 20 }}>
              🗳️ Your Voting Status
            </h3>
            {voteStatus?.has_voted ? (
              <div>
                <div className="alert alert-success">
                  ✅ You have successfully cast your vote in this election.
                </div>
                {voteStatus.vote_info && (
                  <div style={{
                    background: '#f8f7f4', borderRadius: 12, padding: 20, marginTop: 12,
                    border: '1px solid var(--border)',
                  }}>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 6 }}>You voted for:</p>
                    <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', color: 'var(--primary)' }}>
                      {voteStatus.vote_info.candidate_name}
                    </p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{voteStatus.vote_info.party}</p>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 8 }}>
                      Voted on: {new Date(voteStatus.vote_info.voted_at).toLocaleString()}
                    </p>
                  </div>
                )}
                <Link to="/results" className="btn btn-primary btn-full" style={{ marginTop: 16 }}>
                  View Live Results →
                </Link>
              </div>
            ) : (
              <div>
                <div className="alert alert-warning">
                  ⚠️ You have not voted yet in this election.
                </div>
                {!isDeadlinePassed() ? (
                  <>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 16 }}>
                      The election is open. Cast your vote before the deadline.
                    </p>
                    <Link to="/vote" className="btn btn-accent btn-full btn-lg">
                      🗳️ Go Vote Now →
                    </Link>
                  </>
                ) : (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 8 }}>
                    The voting deadline has passed.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Leading Candidate */}
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 20 }}>
              🏆 Current Standings
            </h3>
            {candidates.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No votes cast yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {candidates.slice(0, 4).map((c, i) => (
                  <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: '0.9rem', minWidth: 24 }}>
                      {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                    </span>
                    <span style={{ fontSize: '1.2rem' }}>{c.symbol_emoji}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{c.name}</span>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          {c.vote_count} ({c.percentage || 0}%)
                        </span>
                      </div>
                      <div className="progress-bar-wrap">
                        <div
                          className="progress-bar"
                          style={{
                            width: `${c.percentage || 0}%`,
                            background: i === 0 ? 'var(--accent)' : 'var(--primary)',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Link to="/results" className="btn btn-outline btn-full" style={{ marginTop: 20 }}>
              View Full Results →
            </Link>
          </div>
        </div>

        {/* Account Info */}
        <div className="card" style={{ marginTop: 24 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 20 }}>
            👤 Account Information
          </h3>
          <div className="grid grid-3">
            {[
              { label: 'Full Name', value: user?.full_name },
              { label: 'Email', value: user?.email },
              { label: 'Role', value: user?.role === 'admin' ? '⚙️ Administrator' : '🗳️ Voter' },
            ].map((info) => (
              <div key={info.label} style={{ background: '#f8f7f4', padding: '14px 18px', borderRadius: 10 }}>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>{info.label}</p>
                <p style={{ fontWeight: 600 }}>{info.value}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
