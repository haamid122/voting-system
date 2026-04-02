import React, { useEffect, useState, useCallback } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import { getResults } from '../api';

const ELECTION_ID = 1;
const COLORS = ['#1a1f36', '#e63946', '#f4a261', '#52b788', '#6366f1', '#f59e0b'];

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: '#fff', border: '1px solid var(--border)',
        borderRadius: 10, padding: '12px 16px', boxShadow: 'var(--shadow)',
      }}>
        <p style={{ fontWeight: 700 }}>{payload[0].payload.name}</p>
        <p style={{ color: 'var(--accent)' }}>Votes: <strong>{payload[0].value}</strong></p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          {payload[0].payload.percentage}% of total
        </p>
      </div>
    );
  }
  return null;
};

export default function Results() {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [tab, setTab] = useState('bar'); // 'bar' | 'pie' | 'table'

  const fetchResults = useCallback(async () => {
    try {
      const res = await getResults(ELECTION_ID);
      setResults(res.data.results);
      setLastUpdated(new Date());
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResults();
    // Auto-refresh every 15 seconds
    const interval = setInterval(fetchResults, 15000);
    return () => clearInterval(interval);
  }, [fetchResults]);

  if (loading) return (
    <div className="page">
      <div className="loading"><div className="spinner" /><span>Loading results…</span></div>
    </div>
  );

  const candidates = results?.candidates || [];
  const winner = candidates[0]; // sorted by vote_count DESC
  const totalVotes = results?.total_votes || 0;
  const isElectionEnded = results?.election ? new Date() > new Date(results.election.end_date) : false;

  return (
    <div className="page">
      <div className="container page-inner">

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 32 }}>
          <div className="page-header" style={{ marginBottom: 0 }}>
            <h1 className="page-title">📊 Election Results</h1>
            <p className="page-subtitle">
              {results?.election?.title || 'General Election 2025'}
              {!isElectionEnded && <span className="badge badge-success" style={{ marginLeft: 10 }}>🟢 Live</span>}
              {isElectionEnded && <span className="badge badge-gray" style={{ marginLeft: 10 }}>Ended</span>}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <button onClick={fetchResults} className="btn btn-outline btn-sm">🔄 Refresh</button>
            {lastUpdated && (
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                Updated: {lastUpdated.toLocaleTimeString()}
              </p>
            )}
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-4" style={{ marginBottom: 32 }}>
          {[
            { icon: '🗳️', label: 'Total Votes', value: totalVotes, bg: '#dbeafe', color: '#1e40af' },
            { icon: '👥', label: 'Registered Voters', value: results?.total_voters || 0, bg: '#d1fae5', color: '#065f46' },
            { icon: '📈', label: 'Voter Turnout', value: `${results?.turnout_percentage || 0}%`, bg: '#fef3c7', color: '#92400e' },
            { icon: '🏆', label: 'Leading Candidate', value: winner?.name?.split(' ')[0] || '—', bg: '#ede9fe', color: '#6d28d9' },
          ].map((s) => (
            <div key={s.label} className="stat-card">
              <div className="stat-icon" style={{ background: s.bg, color: s.color, fontSize: '1.4rem' }}>
                {s.icon}
              </div>
              <div>
                <div className="stat-value" style={{ fontSize: '1.5rem' }}>{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Winner Banner */}
        {isElectionEnded && winner && totalVotes > 0 && (
          <div style={{
            background: 'linear-gradient(135deg, var(--primary), var(--primary-light))',
            color: '#fff', borderRadius: 'var(--radius-lg)', padding: '28px 36px',
            marginBottom: 32, display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap',
          }}>
            <div style={{ fontSize: '3rem' }}>{winner.symbol_emoji}</div>
            <div>
              <p style={{ fontSize: '0.82rem', opacity: 0.7, letterSpacing: 1, textTransform: 'uppercase' }}>🏆 Election Winner</p>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', margin: '4px 0' }}>{winner.name}</h2>
              <p style={{ opacity: 0.8 }}>{winner.party} · {winner.vote_count} votes · {winner.percentage}%</p>
            </div>
          </div>
        )}

        {/* Tab Switcher */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {['bar', 'pie', 'table'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-outline'}`}
            >
              {t === 'bar' ? '📊 Bar Chart' : t === 'pie' ? '🥧 Pie Chart' : '📋 Table'}
            </button>
          ))}
        </div>

        {candidates.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
            No votes have been cast yet.
          </div>
        ) : (
          <>
            {/* BAR CHART */}
            {tab === 'bar' && (
              <div className="card">
                <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 24 }}>Vote Distribution</h3>
                <ResponsiveContainer width="100%" height={340}>
                  <BarChart data={candidates} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="vote_count" radius={[8, 8, 0, 0]} maxBarSize={80}>
                      {candidates.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* PIE CHART */}
            {tab === 'pie' && (
              <div className="card">
                <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 24 }}>Vote Share</h3>
                <ResponsiveContainer width="100%" height={340}>
                  <PieChart>
                    <Pie
                      data={candidates}
                      dataKey="vote_count"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={120}
                      label={({ name, percentage }) => `${name.split(' ')[0]}: ${percentage}%`}
                    >
                      {candidates.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value} votes`]} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* TABLE VIEW */}
            {tab === 'table' && (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Symbol</th>
                      <th>Candidate</th>
                      <th>Party</th>
                      <th>Votes</th>
                      <th>Percentage</th>
                      <th>Progress</th>
                    </tr>
                  </thead>
                  <tbody>
                    {candidates.map((c, i) => (
                      <tr key={c.id}>
                        <td>
                          {i === 0 && totalVotes > 0
                            ? <span style={{ fontSize: '1.2rem' }}>🥇</span>
                            : i === 1 ? <span style={{ fontSize: '1.2rem' }}>🥈</span>
                            : i === 2 ? <span style={{ fontSize: '1.2rem' }}>🥉</span>
                            : <span style={{ color: 'var(--text-muted)' }}>#{i + 1}</span>}
                        </td>
                        <td style={{ fontSize: '1.4rem' }}>{c.symbol_emoji}</td>
                        <td>
                          <strong>{c.name}</strong>
                        </td>
                        <td style={{ color: 'var(--text-muted)' }}>{c.party}</td>
                        <td><strong>{c.vote_count}</strong></td>
                        <td>
                          <span className="badge badge-primary">{c.percentage || 0}%</span>
                        </td>
                        <td style={{ minWidth: 160 }}>
                          <div className="progress-bar-wrap">
                            <div
                              className="progress-bar"
                              style={{
                                width: `${c.percentage || 0}%`,
                                background: COLORS[i % COLORS.length],
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* Candidate Cards with Progress */}
        <div style={{ marginTop: 32 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 20 }}>Detailed Standings</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {candidates.map((c, i) => (
              <div key={c.id} className="card" style={{ padding: '20px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12 }}>
                  <span style={{ fontSize: '2rem' }}>{c.symbol_emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                      <div>
                        <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.1rem' }}>{c.name}</strong>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginLeft: 10 }}>{c.party}</span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>{c.vote_count} votes</span>
                        <span style={{ color: 'var(--text-muted)', marginLeft: 8, fontSize: '0.9rem' }}>({c.percentage || 0}%)</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="progress-bar-wrap">
                  <div
                    className="progress-bar"
                    style={{ width: `${c.percentage || 0}%`, background: COLORS[i % COLORS.length] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', textAlign: 'center', marginTop: 24 }}>
          Results auto-refresh every 15 seconds. Last updated: {lastUpdated?.toLocaleTimeString()}
        </p>
      </div>
    </div>
  );
}
