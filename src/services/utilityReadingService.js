import axiosClient from '../api/axiosClient';

const ENDPOINT = '/utility-readings';

export const listUtilityReadings = (params) =>
    axiosClient.get(ENDPOINT, { params });

export const getLatestReadingByRoom = (roomId) =>
    axiosClient.get(`${ENDPOINT}/latest/${roomId}`);

export const getUtilityReadingById = (id) =>
    axiosClient.get(`${ENDPOINT}/${id}`);

export const createUtilityReading = (payload) =>
    axiosClient.post(ENDPOINT, payload);

export const updateUtilityReading = (id, payload) =>
    axiosClient.put(`${ENDPOINT}/${id}`, payload);

export const deleteUtilityReading = (id) =>
    axiosClient.delete(`${ENDPOINT}/${id}`);