import api from "../api/axiosClient";

const endpoint = "/documents";

export function listDocuments(params = {}) {
    return api.get(endpoint, { params });
}

export function createDocument(formData) {
    return api.post(endpoint, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
}

export function updateDocument(id, formData) {
    return api.put(`${endpoint}/${id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
}

export function deleteDocument(id) {
    return api.delete(`${endpoint}/${id}`);
}