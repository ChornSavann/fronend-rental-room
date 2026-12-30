import api from "../api/axiosClient";

const ROOM_ENDPOINT = "/room";

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== undefined && v !== null && String(v).trim() !== ""
    )
  );
}

export const listRooms = async (params = {}) => {
  try {
    const response = await api.get(ROOM_ENDPOINT, { params: cleanParams(params) });
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: error.message || "បរាជ័យក្នុងការទាញយកទិន្នន័យបន្ទប់",
      }
    );
  }
};

export const getRoomById = async (id) => {
  try {
    const response = await api.get(`${ROOM_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: error.message || "បរាជ័យក្នុងការទាញយកព័ត៌មានបន្ទប់",
      }
    );
  }
};

export const createRoom = async (payload) => {
  try {
    const response = await api.post(ROOM_ENDPOINT, payload);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: error.message || "បរាជ័យក្នុងការបន្ថែមបន្ទប់",
      }
    );
  }
};

export const updateRoom = async (id, payload) => {
  try {
    const response = await api.put(`${ROOM_ENDPOINT}/${id}`, payload);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: error.message || "បរាជ័យក្នុងការកែសម្រួលបន្ទប់",
      }
    );
  }
};

export const deleteRoom = async (id) => {
  try {
    const response = await api.delete(`${ROOM_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: error.message || "បរាជ័យក្នុងការលុបបន្ទប់",
      }
    );
  }
};