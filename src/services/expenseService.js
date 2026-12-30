import api from "../api/axiosClient";

const EXPENSE_ENDPOINT = "/expenses";

export const listExpenses = async (params = {}) => {
  try {
    const response = await api.get(EXPENSE_ENDPOINT, { params });
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការទាញយកទិន្នន័យចំណាយ",
      }
    );
  }
};

export const getExpenseById = async (id) => {
  try {
    const response = await api.get(`${EXPENSE_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការទាញយកព័ត៌មានចំណាយ",
      }
    );
  }
};

export const createExpense = async (payload) => {
  try {
    const response = await api.post(EXPENSE_ENDPOINT, payload);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការបន្ថែមចំណាយ",
      }
    );
  }
};

export const updateExpense = async (id, payload) => {
  try {
    const response = await api.put(`${EXPENSE_ENDPOINT}/${id}`, payload);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការកែសម្រួលចំណាយ",
      }
    );
  }
};

export const deleteExpense = async (id) => {
  try {
    const response = await api.delete(`${EXPENSE_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការលុបចំណាយ",
      }
    );
  }
};