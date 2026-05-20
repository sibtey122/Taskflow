const BASE = '/api';

const getToken = () => localStorage.getItem('tf_token');

const req = async (method, path, body) => {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  const token = getToken();
  if (token) opts.headers['Authorization'] = `Bearer ${token}`;
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || data.errors?.[0]?.msg || 'Request failed');
  return data;
};

export const api = {
  // Auth
  signup: (data) => req('POST', '/auth/signup', data),
  login: (data) => req('POST', '/auth/login', data),
  me: () => req('GET', '/auth/me'),

  // Projects
  getProjects: () => req('GET', '/projects'),
  createProject: (data) => req('POST', '/projects', data),
  getProject: (id) => req('GET', `/projects/${id}`),
  updateProject: (id, data) => req('PUT', `/projects/${id}`, data),
  deleteProject: (id) => req('DELETE', `/projects/${id}`),
  getProjectMembers: (id) => req('GET', `/projects/${id}/members`),
  addProjectMember: (id, data) => req('POST', `/projects/${id}/members`, data),
  removeProjectMember: (projectId, userId) => req('DELETE', `/projects/${projectId}/members/${userId}`),

  // Tasks
  getTasks: () => req('GET', '/tasks'),
  getDashboard: () => req('GET', '/tasks/dashboard'),
  getProjectTasks: (projectId) => req('GET', `/tasks/project/${projectId}`),
  createTask: (data) => req('POST', '/tasks', data),
  getTask: (id) => req('GET', `/tasks/${id}`),
  updateTask: (id, data) => req('PUT', `/tasks/${id}`, data),
  deleteTask: (id) => req('DELETE', `/tasks/${id}`),
  addComment: (id, data) => req('POST', `/tasks/${id}/comments`, data),

  // Users
  getUsers: () => req('GET', '/users'),
  searchUsers: (q) => req('GET', `/users/search?q=${encodeURIComponent(q)}`),
  updateUserRole: (id, role) => req('PUT', `/users/${id}/role`, { role }),
};
