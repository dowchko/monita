import axios from "axios";

const API_BASE_URL = process.env.NEXTAUTH_URL || "";

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  validateStatus: () => true,
});

export default axiosInstance;
