import api from "../api/axiosClient";

export function forgotPassword(email) {
    return api.post("/forgot-password", { email });
}

export function verifyOtp({ email, otp }) {
    return api.post("/verify-otp", { email, otp });
}

export function resetPassword({ email, otp, new_password }) {
    return api.post("/reset-password", {
        email,
        otp,
        new_password,
    });
}