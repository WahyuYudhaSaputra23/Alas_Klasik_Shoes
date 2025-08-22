import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const ProtectedRoute = ({ children, isLoggedIn }) => {
  const navigate = useNavigate();

  useEffect(() => {
    // Check both props and localStorage for authentication
    const storedLoginStatus = localStorage.getItem('isLoggedIn');
    const isAuthenticated = isLoggedIn && storedLoginStatus === 'true';
    
    if (!isAuthenticated) {
      navigate('/login');
    }
  }, [isLoggedIn, navigate]);

  // Only render children if authenticated
  const storedLoginStatus = localStorage.getItem('isLoggedIn');
  const isAuthenticated = isLoggedIn && storedLoginStatus === 'true';
  
  return isAuthenticated ? children : null;
};

export default ProtectedRoute;
