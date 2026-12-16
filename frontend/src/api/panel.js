import { apiRequest } from './client.js';

export function getPanel() {
  return apiRequest('/panel');
}
