import api from '../api/axiosClient';

const ENDPOINT = '/roomtype';

export const getRoomtype = async (params = {}) => {
    const res = await api.get(ENDPOINT, { params });
    return res.data;
};

export const listRoomTypes = getRoomtype;

export const getRoomTypeById = async (id) => {
    const res = await api.get(`${ENDPOINT}/${id}`);
    return res.data;
};

export const createRoomType = async (data) => {
    const res = await api.post(ENDPOINT, data);
    return res.data;
};

export const updateRoomType = async (id, data) => {
    const res = await api.put(`${ENDPOINT}/${id}`, data);
    return res.data;
};

export const deleteRoomType = async (id) => {
    const res = await api.delete(`${ENDPOINT}/${id}`);
    return res.data;
};