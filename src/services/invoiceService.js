import api from "../api/axiosClient";

const ENDPOINT = "/invoices";

export const listInvoices = (params) => api.get(ENDPOINT, { params });

export const getInvoiceById = (id) => api.get(`${ENDPOINT}/${id}`);

export const createInvoice = (payload) => api.post(ENDPOINT, payload);

export const updateInvoice = (id, payload) =>
  api.put(`${ENDPOINT}/${id}`, payload);

export const deleteInvoice = (id) => api.delete(`${ENDPOINT}/${id}`);

export const sendInvoiceTelegram = (invoiceId, payload = {}) =>
  api.post(`${ENDPOINT}/${invoiceId}/send-telegram`, payload);