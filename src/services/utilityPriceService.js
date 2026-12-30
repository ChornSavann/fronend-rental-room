import axiosClient from '../api/axiosClient';

const ENDPOINT = '/utility-prices';

export const listUtilityPrices = (params) =>
    axiosClient.get(ENDPOINT, { params });

export const getCurrentUtilityPrice = () =>
    axiosClient.get(`${ENDPOINT}/current`);

export const getUtilityPriceById = (id) =>
    axiosClient.get(`${ENDPOINT}/${id}`);

export const createUtilityPrice = (payload) =>
    axiosClient.post(ENDPOINT, payload);

export const updateUtilityPrice = (id, payload) =>
    axiosClient.put(`${ENDPOINT}/${id}`, payload);

export const activateUtilityPrice = (id) =>
    axiosClient.patch(`${ENDPOINT}/${id}/activate`);

export const deleteUtilityPrice = (id) =>
    axiosClient.delete(`${ENDPOINT}/${id}`);