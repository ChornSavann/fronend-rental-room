import api from "../api/axiosClient";

const CONTRACT_ENDPOINT = "/contract";

const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== "" && value !== null && value !== undefined
    )
  );

export const listContracts = async (params = {}) => {
  try {
    const response = await api.get(CONTRACT_ENDPOINT, {
      params: cleanParams(params),
    });
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការទាញយកទិន្នន័យកិច្ចសន្យា",
      }
    );
  }
};

export const getContractById = async (id) => {
  try {
    const response = await api.get(`${CONTRACT_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការទាញយកព័ត៌មានកិច្ចសន្យា",
      }
    );
  }
};

export const createContract = async (payload) => {
  try {
    const response = await api.post(CONTRACT_ENDPOINT, payload);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការបង្កើតកិច្ចសន្យា",
      }
    );
  }
};

export const updateContract = async (id, payload) => {
  try {
    const response = await api.put(`${CONTRACT_ENDPOINT}/${id}`, payload);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការកែសម្រួលកិច្ចសន្យា",
      }
    );
  }
};

export const deleteContract = async (id) => {
  try {
    const response = await api.delete(`${CONTRACT_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការលុបកិច្ចសន្យា",
      }
    );
  }
};