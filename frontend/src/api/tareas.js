import { apiRequest } from './client.js';

export function getTasks(filters = {}) {
  const query = new URLSearchParams();
  for (const key of ['estado', 'vencidas', 'idUsuario', 'idContacto', 'idOperacion']) {
    const value = filters[key];
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  }
  const queryString = query.toString();
  return apiRequest(`/tareas${queryString ? `?${queryString}` : ''}`);
}

export function getTask(id) {
  return apiRequest(`/tareas/${encodeURIComponent(id)}`);
}

export function createTask(task) {
  return apiRequest('/tareas', { method: 'POST', body: task });
}

export function updateTask(id, task) {
  return apiRequest(`/tareas/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: task,
  });
}

export function completeTask(id) {
  return apiRequest(`/tareas/${encodeURIComponent(id)}/completar`, { method: 'PATCH' });
}

export function cancelTask(id) {
  return apiRequest(`/tareas/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
