import axios from 'axios';

const API_BASE = 'http://127.0.0.1:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 60000,
});

export const searchSteamGames    = (query) => api.get(`/search`, { params: { q: query } });
export const fetchSteamReviews   = (data) => api.post('/fetch_reviews', data);
export const getGames            = ()     => api.get('/games');
export const getReviews          = (params) => api.get('/reviews', { params });
export const getDashboard        = (params) => api.get('/dashboard', { params });
export const getAnalytics        = (params) => api.get('/analytics', { params });
export const deleteReview        = (id)   => api.delete(`/reviews/${id}`);
export const deleteGame          = (appid) => api.delete(`/games/${appid}`);

export default api;
