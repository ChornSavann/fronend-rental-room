import api from "../api/axiosClient";

const ENDPOINT = "/deposits";
const DEPOSIT_APPS_ENDPOINT = "/deposit-applications";

export function listDeposits(params = {}) {
    return api.get(ENDPOINT, { params });
}

export function getDeposit(depositId) {
    return api.get(`${ENDPOINT}/${depositId}`);
}

export function createDeposit(payload) {
    return api.post(ENDPOINT, payload);
}

export function settleDeposit(depositId, payload) {
    return api.post(`${ENDPOINT}/${depositId}/settle`, payload);
}

export function getDepositReceipt(depositId) {
    return api.get(`${ENDPOINT}/${depositId}/receipt`);
}

export function deleteDeposit(depositId) {
    return api.delete(`${ENDPOINT}/${depositId}`);
}

// --- Deposit Offset / Applications ---
export function listDepositApplications(params = {}) {
    return api.get(DEPOSIT_APPS_ENDPOINT, { params });
}

export function getDepositApplication(applicationId) {
    return api.get(`${DEPOSIT_APPS_ENDPOINT}/${applicationId}`);
}

export function applyDepositToInvoice(payload) {
    return api.post(DEPOSIT_APPS_ENDPOINT, payload);
}

export function deleteDepositApplication(applicationId) {
    return api.delete(`${DEPOSIT_APPS_ENDPOINT}/${applicationId}`);
}