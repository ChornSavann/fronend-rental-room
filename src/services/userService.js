import api from "../api/axiosClient";

const USER_ENDPOINT = "/users";

// Helper បម្លែង payload ទៅជា FormData ពេលមាន File រូបភាព
const buildUserPayload = (payload) => {
  if (payload instanceof FormData) return payload;

  const hasFile = payload?.image instanceof File || payload?.image instanceof Blob;
  if (!hasFile) return payload;

  const formData = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value);
    }
  });
  return formData;
};

// 1. ទាញយកបញ្ជីអ្នកប្រើប្រាស់ទាំងអស់
export const listUsers = async (params = {}) => {
  try {
    const response = await api.get(USER_ENDPOINT, { params });
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការទាញយកទិន្នន័យអ្នកប្រើប្រាស់",
      }
    );
  }
};

// 2. ទាញយកព័ត៌មានអ្នកប្រើប្រាស់តាម ID
export const getUserById = async (id) => {
  try {
    const response = await api.get(`${USER_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការទាញយកព័ត៌មានអ្នកប្រើប្រាស់",
      }
    );
  }
};

// 3. ចូលប្រព័ន្ធ (Login)
export const loginUser = async (credentials) => {
  try {
    const response = await api.post(`${USER_ENDPOINT}/login`, credentials);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការចូលប្រព័ន្ធ",
      }
    );
  }
};

// 4. បង្កើតអ្នកប្រើប្រាស់ថ្មី (គាំទ្រ JSON និង FormData/Image)
export const createUser = async (payload) => {
  try {
    const body = buildUserPayload(payload);
    const config =
      body instanceof FormData
        ? { headers: { "Content-Type": "multipart/form-data" } }
        : {};
    const response = await api.post(USER_ENDPOINT, body, config);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការបង្កើតគណនីអ្នកប្រើប្រាស់",
      }
    );
  }
};

// 5. កែសម្រួលអ្នកប្រើប្រាស់ (គាំទ្រ JSON និង FormData/Image)
export const updateUser = async (id, payload) => {
  try {
    const body = buildUserPayload(payload);
    const config =
      body instanceof FormData
        ? { headers: { "Content-Type": "multipart/form-data" } }
        : {};
    const response = await api.put(`${USER_ENDPOINT}/${id}`, body, config);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការកែសម្រួលអ្នកប្រើប្រាស់",
      }
    );
  }
};

// 6. ប្ដូរពាក្យសម្ងាត់ (ប្រើ PUT /users/:id ដូច updateUser)
export const resetUserPassword = async (id, newPassword) => {
  try {
    const response = await api.put(`${USER_ENDPOINT}/${id}`, {
      password_hash: newPassword,
    });
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការប្ដូរពាក្យសម្ងាត់",
      }
    );
  }
};

// 7. លុបអ្នកប្រើប្រាស់
export const deleteUser = async (id) => {
  try {
    const response = await api.delete(`${USER_ENDPOINT}/${id}`);
    return response.data;
  } catch (error) {
    throw (
      error.response?.data || {
        message: "បរាជ័យក្នុងការលុបអ្នកប្រើប្រាស់",
      }
    );
  }
};