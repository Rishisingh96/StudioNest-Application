export class ApiError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}

const getAuthHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {};
  const userJson = localStorage.getItem('user');
  if (userJson) {
    try {
      const user = JSON.parse(userJson);
      if (user?.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }
    } catch {
      // Ignore JSON parse error
    }
  }
  return headers;
};

export const apiClient = {
  async get<T = unknown>(url: string): Promise<T> {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new ApiError(errorData.message || `Request failed with status ${response.status}`, response.status);
    }

    return response.json();
  },

  async post<T = unknown>(url: string, data?: unknown): Promise<T> {
    const isFormData = data instanceof FormData;
    const headers: Record<string, string> = {
      ...getAuthHeaders(),
    };

    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: isFormData ? data : JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new ApiError(errorData.message || `Request failed with status ${response.status}`, response.status);
    }

    return response.json();
  },

  async put<T = unknown>(url: string, data?: unknown): Promise<T> {
    const isFormData = data instanceof FormData;
    const headers: Record<string, string> = {
      ...getAuthHeaders(),
    };

    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body: isFormData ? data : JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new ApiError(errorData.message || `Request failed with status ${response.status}`, response.status);
    }

    return response.json();
  },

  async delete<T = unknown>(url: string): Promise<T> {
    const response = await fetch(url, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new ApiError(errorData.message || `Request failed with status ${response.status}`, response.status);
    }

    return response.json();
  },
};
