import api from "../api/axiosClient"; 

const BUILDING_ENDPOINT = "/building";

export const listBuildings = async (params = {}) => {
    try {
        const response = await api.get(BUILDING_ENDPOINT, { params });
        return response.data;
    } catch (error) {
        throw (
            error.response?.data || {
                message: "បរាជ័យក្នុងការទាញយកទិន្នន័យអគារ",
            }
        );
    }
};

export const getBuildingById = async (id) => {
    try {
        const response = await api.get(`${BUILDING_ENDPOINT}/${id}`);
        return response.data;
    } catch (error) {
        throw (
            error.response?.data || {
                message: "បរាជ័យក្នុងការទាញយកព័ត៌មានអគារ",
            }
        );
    }
};

export const createBuilding = async (payload) => {
    try {
        const response = await api.post(BUILDING_ENDPOINT, payload);
        return response.data;
    } catch (error) {
        throw (
            error.response?.data || {
                message: "បរាជ័យក្នុងការបន្ថែមអគារ",
            }
        );
    }
};

export const updateBuilding = async (id, payload) => {
    try {
        const response = await api.put(`${BUILDING_ENDPOINT}/${id}`, payload);
        return response.data;
    } catch (error) {
        throw (
            error.response?.data || {
                message: "បរាជ័យក្នុងការកែសម្រួលអគារ",
            }
        );
    }
};

export const deleteBuilding = async (id) => {
    try {
        const response = await api.delete(`${BUILDING_ENDPOINT}/${id}`);
        return response.data;
    } catch (error) {
        throw (
            error.response?.data || {
                message: "បរាជ័យក្នុងការលុបអគារ",
            }
        );
    }
};