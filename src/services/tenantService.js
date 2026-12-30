import api from "../api/axiosClient";

const TENANT_ENDPOINT = "/tenant";

export const listTenants = async (params = {}) => {
  try {
    const response = await api.get(TENANT_ENDPOINT, { params });
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការទាញយកទិន្នន័យអ្នកជួល",
      }
    );
  }
};

export const getTenantById = async (id) => {
  try {
    const response = await api.get(`${TENANT_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការទាញយកព័ត៌មានអ្នកជួល",
      }
    );
  }
};

export const createTenant = async (payload) => {
  try {
    const response = await api.post(TENANT_ENDPOINT, payload);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការបន្ថែមអ្នកជួល",
      }
    );
  }
};

export const updateTenant = async (id, payload) => {
  try {
    const response = await api.put(`${TENANT_ENDPOINT}/${id}`, payload);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការកែសម្រួលអ្នកជួល",
      }
    );
  }
};

export const deleteTenant = async (id) => {
  try {
    const response = await api.delete(`${TENANT_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការលុបអ្នកជួល",
      }
    );
  }
};