import api from "../api/axiosClient";

const ENDPOINT = "/tenant-room-details";

export const listTenantRoomDetails = async (params = {}) => {
    try {
        const response = await api.get(ENDPOINT, { params });
        return response.data;
    } catch (error) {
        throw (
            error.response?.data || {
                message: "បរាជ័យក្នុងការទាញយកទិន្នន័យអ្នកជួល និងបន្ទប់",
            }
        );
    }
};

export const getDetailsByRoom = async (roomId) => {
    try {
        const response = await api.get(`${ENDPOINT}/room/${roomId}`);
        return response.data;
    } catch (error) {
        throw (
            error.response?.data || {
                message: "បរាជ័យក្នុងការទាញយកទិន្នន័យតាមបន្ទប់",
            }
        );
    }
};

export const getDetailsByTenant = async (tenantId) => {
    try {
        const response = await api.get(`${ENDPOINT}/tenant/${tenantId}`);
        return response.data;
    } catch (error) {
        throw (
            error.response?.data || {
                message: "បរាជ័យក្នុងការទាញយកទិន្នន័យតាមអ្នកជួល",
            }
        );
    }
};

export const getDetailByInvoice = async (invoiceId) => {
    try {
        const response = await api.get(`${ENDPOINT}/invoice/${invoiceId}`);
        return response.data;
    } catch (error) {
        throw (
            error.response?.data || {
                message: "បរាជ័យក្នុងការទាញយកព័ត៌មានវិក្កយបត្រ",
            }
        );
    }
};