import api from "../api/axiosClient";

const METER_READING_ENDPOINT = "/meter-reading";

export const listMeterReadings = async (params = {}) => {
  try {
    const response = await api.get(METER_READING_ENDPOINT, { params });
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការទាញយកទិន្នន័យកុងទ័រ",
      }
    );
  }
};

export const getMeterReadingById = async (id) => {
  try {
    const response = await api.get(`${METER_READING_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការទាញយកព័ត៌មានកុងទ័រ",
      }
    );
  }
};

export const createMeterReading = async (payload) => {
  try {
    const response = await api.post(METER_READING_ENDPOINT, payload);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការកត់ត្រាកុងទ័រ",
      }
    );
  }
};

export const updateMeterReading = async (id, payload) => {
  try {
    const response = await api.put(`${METER_READING_ENDPOINT}/${id}`, payload);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការកែសម្រួលកុងទ័រ",
      }
    );
  }
};

export const deleteMeterReading = async (id) => {
  try {
    const response = await api.delete(`${METER_READING_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការលុបកំណត់ត្រាកុងទ័រ",
      }
    );
  }
};