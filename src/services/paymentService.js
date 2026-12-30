import api from '../api/axiosClient';

const ENDPOINT = '/payments';
const DEPOSIT_APPS_ENDPOINT = '/deposit-applications';

export const listPayments = (params) =>
  api.get(ENDPOINT, { params });

export const getPaymentById = (id) =>
  api.get(`${ENDPOINT}/${id}`);

export const createPayment = (payload) =>
  api.post(ENDPOINT, payload);

export const updatePayment = (id, payload) =>
  api.put(`${ENDPOINT}/${id}`, payload);

export const deletePayment = (id) =>
  api.delete(`${ENDPOINT}/${id}`);

// --- Deposit Offset / Applications ---
export const listDepositApplications = (params) =>
  api.get(DEPOSIT_APPS_ENDPOINT, { params });

export const getDepositApplicationById = (id) =>
  api.get(`${DEPOSIT_APPS_ENDPOINT}/${id}`);

export const applyDepositToInvoice = (payload) =>
  api.post(DEPOSIT_APPS_ENDPOINT, payload);

export const deleteDepositApplication = (id) =>
  api.delete(`${DEPOSIT_APPS_ENDPOINT}/${id}`);