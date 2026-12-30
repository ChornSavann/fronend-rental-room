import api from "../api/axiosClient";

const ENDPOINT = "/reports";

export function getInvoiceReport(params = {}) {
    return api.get(`${ENDPOINT}/invoices`, { params });
}

export function getPaymentReport(params = {}) {
    return api.get(`${ENDPOINT}/payments`, { params });
}

export function getDepositReport(params = {}) {
    return api.get(`${ENDPOINT}/deposits`, { params });
}

export function getDepositApplicationsReport(params = {}) {
    return api.get(`${ENDPOINT}/deposit-applications`, { params });
}

export function getReconciliationReport(params = {}) {
    return api.get(`${ENDPOINT}/reconciliation`, { params });
}

export function getAnalyticsChartsReport(params = {}) {
    return api.get(`${ENDPOINT}/analytics-charts`, { params });
}

export function getProfitLossReport(params = {}) {
    return api.get(`${ENDPOINT}/profit-lose`, { params });
}