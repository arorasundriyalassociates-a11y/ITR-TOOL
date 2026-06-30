import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

export const listClients = () => api.get('/clients').then(r => r.data);
export const createClient = (payload) => api.post('/clients', payload).then(r => r.data);
export const getClient = (id) => api.get(`/clients/${id}`).then(r => r.data);
export const deleteClient = (id) => api.delete(`/clients/${id}`).then(r => r.data);

export const createITR = (payload) => api.post('/itr', payload).then(r => r.data);
export const getITR = (id) => api.get(`/itr/${id}`).then(r => r.data);
export const updateITR = (id, data) => api.put(`/itr/${id}`, { data }).then(r => r.data);
export const listITRsByClient = (cid) => api.get(`/itr/by-client/${cid}`).then(r => r.data);

export const extractForm16 = (file) => {
  const fd = new FormData();
  fd.append('file', file);
  return api.post('/form16/extract', fd, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data);
};

export const extractAIS = (file) => {
  const fd = new FormData();
  fd.append('file', file);
  return api.post('/ais/extract', fd, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(r => r.data);
};

export const exportITRJson = (id) => api.get(`/itr/${id}/export-json`).then(r => r.data);
export const getShareSummary = (id) => api.get(`/itr/${id}/share-summary`).then(r => r.data);
