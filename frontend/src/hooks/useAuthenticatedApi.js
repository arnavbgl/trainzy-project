import { useUser } from '../contexts/UserContext';
import ApiService from '../services/api';

const useAuthenticatedApi = () => {
  const { user, isSignedIn, loading } = useUser();

  return {
    isAuthenticated: isSignedIn && !!user,
    user,
    loading,
    apiService: ApiService
  };
};

export default useAuthenticatedApi;