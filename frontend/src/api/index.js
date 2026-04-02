import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ─── AUTH ──────────────────────────────────────────────────────────────────────
export const register = (data) => API.post('/auth/register', data);
export const login = (data) => API.post('/auth/login', data);
export const getMe = () => API.get('/auth/me');

// ─── CANDIDATES ────────────────────────────────────────────────────────────────
export const getCandidates = () => API.get('/candidates');
export const getCandidate = (id) => API.get(`/candidates/${id}`);
export const createCandidate = (data) => API.post('/candidates', data);
export const updateCandidate = (id, data) => API.put(`/candidates/${id}`, data);
export const deleteCandidate = (id) => API.delete(`/candidates/${id}`);

// ─── VOTES ─────────────────────────────────────────────────────────────────────
export const castVote = (data) => API.post('/votes', data);
export const getResults = (electionId) => API.get(`/votes/results/${electionId}`);
export const checkVoteStatus = (electionId) => API.get(`/votes/status/${electionId}`);

// ─── ADMIN ─────────────────────────────────────────────────────────────────────
export const getAdminStats = () => API.get('/admin/stats');
export const getAdminUsers = () => API.get('/admin/users');
export const getAdminVotes = () => API.get('/admin/votes');
export const toggleUserStatus = (id) => API.patch(`/admin/users/${id}/toggle`);
export const getElections = () => API.get('/admin/elections');
export const updateElection = (id, data) => API.put(`/admin/elections/${id}`, data);

export default API;
