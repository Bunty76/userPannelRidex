import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL as ENV_API_URL } from '@env';

// --- CONFIGURATION ---
// BASE_URL is now pulled from the .env file using react-native-dotenv
export const API_URL = ENV_API_URL || 'http://10.192.52.209:5000';
// ----------------------
const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 10000, // 10 second timeout so it doesn't hang forever
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async config => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  },
);

export const authService = {
  login: (email: string, password: string) =>
    api.post('/user/login', { email, password }),
  register: (name: string, email: string, password: string, phone: string) =>
    api.post('/user/register', { name, email, password, phone }),
  sendOtp: (phone: string) => api.post('/user/send-otp', { phone }),
  verifyOtp: (phone: string, otp: string) =>
    api.post('/user/verify-otp', { phone, otp }),
};

export const rideService = {
  getFareEstimates: (distance: number, duration: number) =>
    api.post('/rides/estimate', { distance, duration }),
  requestRide: (
    pickup: any,
    dropoff: any,
    vehicleType: string,
    distance: number,
    duration: number,
  ) =>
    api.post('/rides/request', {
      pickupLocation: pickup,
      dropoffLocation: dropoff,
      vehicleType,
      distance,
      duration,
    }),
  getRide: (id: string) => api.get(`/rides/${id}`),
};

export default api;
