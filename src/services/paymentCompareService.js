import api from "../api/axiosClient";

const ENDPOINT = "/invoices/payment-compare";

export const getPaymentCompare = (month) => {
    return api.get(ENDPOINT, {
        params: month ? { month } : undefined,
    });
};

export const getInvoiceDetail = (invoiceId) => {
    return api.get(`/invoices/${invoiceId}`);
};