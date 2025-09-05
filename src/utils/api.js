// API configuration for Driver Portal
const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:3001";

export const apiFetch = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultOptions = {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  };

  const response = await fetch(url, { ...defaultOptions, ...options });
  return response;
};

export default apiFetch;
