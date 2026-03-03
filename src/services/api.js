import axios from 'axios';
import toast from 'react-hot-toast';

// Configuration de base de l'API
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Création de l'instance axios
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token aux requêtes
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Intercepteur pour gérer les erreurs
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Erreurs du serveur
      switch (error.response.status) {
        case 401:
          // Non authentifié
          localStorage.removeItem('user');
          localStorage.removeItem('token');
          window.location.href = '/login';
          toast.error('Session expirée. Veuillez vous reconnecter.');
          break;
        
        case 403:
          // Non autorisé
          toast.error('Accès non autorisé');
          break;
        
        case 404:
          // Ressource non trouvée
          toast.error('Ressource non trouvée');
          break;
        
        case 422:
          // Erreur de validation
          const validationErrors = error.response.data.errors;
          if (validationErrors) {
            Object.values(validationErrors).forEach(err => {
              toast.error(err[0]);
            });
          }
          break;
        
        case 500:
          // Erreur serveur
          toast.error('Erreur serveur. Veuillez réessayer plus tard.');
          break;
        
        default:
          toast.error('Une erreur est survenue');
      }
    } else if (error.request) {
      // Pas de réponse du serveur
      toast.error('Impossible de contacter le serveur. Vérifiez votre connexion.');
    }
    
    return Promise.reject(error);
  }
);

// Services d'authentification
export const authService = {
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  },

  getCurrentUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },
};

// Services des offres de stage
export const offerService = {
  getAllOffers: async (params = {}) => {
    const response = await api.get('/offers', { params });
    return response.data;
  },

  getOfferById: async (id) => {
    const response = await api.get(`/offers/${id}`);
    return response.data;
  },

  createOffer: async (offerData) => {
    const response = await api.post('/offers', offerData);
    return response.data;
  },

  updateOffer: async (id, offerData) => {
    const response = await api.put(`/offers/${id}`, offerData);
    return response.data;
  },

  deleteOffer: async (id) => {
    const response = await api.delete(`/offers/${id}`);
    return response.data;
  },

  applyToOffer: async (offerId, applicationData) => {
    const response = await api.post(`/offers/${offerId}/apply`, applicationData);
    return response.data;
  },
};

// Services des candidatures
export const applicationService = {
  getMyApplications: async () => {
    const response = await api.get('/applications/my');
    return response.data;
  },

  getApplicationById: async (id) => {
    const response = await api.get(`/applications/${id}`);
    return response.data;
  },

  updateApplicationStatus: async (id, status) => {
    const response = await api.patch(`/applications/${id}/status`, { status });
    return response.data;
  },

  cancelApplication: async (id) => {
    const response = await api.delete(`/applications/${id}`);
    return response.data;
  },
};

// Services des stages
export const internshipService = {
  getMyInternships: async () => {
    const response = await api.get('/internships/my');
    return response.data;
  },

  createInternship: async (internshipData) => {
    const response = await api.post('/internships', internshipData);
    return response.data;
  },

  updateInternship: async (id, internshipData) => {
    const response = await api.put(`/internships/${id}`, internshipData);
    return response.data;
  },

  submitReport: async (internshipId, reportData) => {
    const formData = new FormData();
    formData.append('file', reportData.file);
    formData.append('description', reportData.description);
    
    const response = await api.post(`/internships/${internshipId}/report`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};

// Services des évaluations
export const evaluationService = {
  submitEvaluation: async (internshipId, evaluationData) => {
    const response = await api.post(`/evaluations/${internshipId}`, evaluationData);
    return response.data;
  },

  getEvaluations: async (internshipId) => {
    const response = await api.get(`/evaluations/${internshipId}`);
    return response.data;
  },
};

// Services statistiques
export const statisticsService = {
  getDashboardStats: async () => {
    const response = await api.get('/statistics/dashboard');
    return response.data;
  },

  getOfferStats: async (offerId) => {
    const response = await api.get(`/statistics/offers/${offerId}`);
    return response.data;
  },
};

// Services utilisateurs
export const userService = {
  getProfile: async () => {
    const response = await api.get('/users/profile');
    return response.data;
  },

  updateProfile: async (userData) => {
    const response = await api.put('/users/profile', userData);
    return response.data;
  },

  uploadCV: async (file) => {
    const formData = new FormData();
    formData.append('cv', file);
    
    const response = await api.post('/users/upload-cv', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },
};

export default api;