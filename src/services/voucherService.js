import axiosClient from '../api/axiosClient';

const ENDPOINT = '/vouchers';

export const listVouchers = (params) =>
    axiosClient.get(ENDPOINT, { params });

export const getVoucherById = (id) =>
    axiosClient.get(`${ENDPOINT}/${id}`);

export const createVoucher = (payload) =>
    axiosClient.post(ENDPOINT, payload);

export const updateVoucher = (id, payload) =>
    axiosClient.put(`${ENDPOINT}/${id}`, payload);

export const deleteVoucher = (id) =>
    axiosClient.delete(`${ENDPOINT}/${id}`);