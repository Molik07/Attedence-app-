const API_BASE = '/api';

function getHeaders() {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
}

async function handleResponse(res) {
  const data = await res.json();
  if (!res.ok) {
    throw { status: res.status, ...data };
  }
  return data;
}

export const api = {
  // Auth
  login: (email, password, deviceId) =>
    fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, deviceId }),
    }).then(handleResponse),

  getMe: () =>
    fetch(`${API_BASE}/auth/me`, { headers: getHeaders() }).then(handleResponse),

  // Classes
  getProfessorClasses: () =>
    fetch(`${API_BASE}/classes/professor/today`, { headers: getHeaders() }).then(handleResponse),

  getStudentClasses: () =>
    fetch(`${API_BASE}/classes/student/today`, { headers: getHeaders() }).then(handleResponse),

  // QR
  generateQR: (timetableId, lat, lng) =>
    fetch(`${API_BASE}/qr/generate`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ timetableId, lat, lng }),
    }).then(handleResponse),

  closeSession: (sessionId) =>
    fetch(`${API_BASE}/qr/close/${sessionId}`, {
      method: 'POST',
      headers: getHeaders(),
    }).then(handleResponse),

  // Attendance
  markAttendance: (qrToken, studentLat, studentLng) =>
    fetch(`${API_BASE}/attendance/mark`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ qrToken, studentLat, studentLng }),
    }).then(handleResponse),

  getSessionAttendance: (sessionId) =>
    fetch(`${API_BASE}/attendance/session/${sessionId}`, { headers: getHeaders() }).then(handleResponse),

  getStudentStats: () =>
    fetch(`${API_BASE}/attendance/student/stats`, { headers: getHeaders() }).then(handleResponse),

  exportCSV: (sessionId) => {
    const token = localStorage.getItem('token');
    return fetch(`${API_BASE}/attendance/export/${sessionId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  updateRecord: (recordId, status) =>
    fetch(`${API_BASE}/attendance/record/${recordId}`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ status }),
    }).then(handleResponse),
};
