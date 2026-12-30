import axiosClient from '../api/axiosClient';

const ENDPOINT = '/maintenance-requests';

export const listMaintenanceRequests = (params) =>
    axiosClient.get(ENDPOINT, { params });

export const getMaintenanceRequestById = (id) =>
    axiosClient.get(`${ENDPOINT}/${id}`);

export const createMaintenanceRequest = (payload) =>
    axiosClient.post(ENDPOINT, payload);

export const updateMaintenanceRequest = (id, payload) =>
    axiosClient.put(`${ENDPOINT}/${id}`, payload);

export const deleteMaintenanceRequest = (id) =>
    axiosClient.delete(`${ENDPOINT}/${id}`);