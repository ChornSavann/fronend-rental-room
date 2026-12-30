import api from "../api/axiosClient";

const endpoint = "/reminders";

export function listReminderLogs(params = {}) {
  return api.get(`${endpoint}/logs`, { params });
}

export function getReminderLog(id) {
  return api.get(`${endpoint}/logs/${id}`);
}

export function createReminderLog(data) {
  return api.post(`${endpoint}/logs`, data);
}

export function deleteReminderLog(id) {
  return api.delete(`${endpoint}/logs/${id}`);
}

export function runRemindersNow() {
  return api.post(`${endpoint}/run-now`);
}