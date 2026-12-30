import api from "../api/axiosClient";

const BASE = "/monthly-bills";

export const listMonthlyBills = (params) => api.get(BASE, { params });
export const getMonthlyBillSummary = (params) => api.get(`${BASE}/summary`, { params });
export const getMonthlyBillById = (id) => api.get(`${BASE}/${id}`);
export const createMonthlyBill = (data) => api.post(BASE, data);
export const updateMonthlyBill = (id, data) => api.put(`${BASE}/${id}`, data);
export const deleteMonthlyBill = (id) => api.delete(`${BASE}/${id}`);