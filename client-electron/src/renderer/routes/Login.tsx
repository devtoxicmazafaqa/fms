import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function Login() {
  const navigate = useNavigate();

  return (
    <div>
      <h2>Login</h2>
      <p>This page should not be visible. You should be redirected to the main application.</p>
      <button onClick={() => navigate('/')}>Back to Main App</button>
    </div>
  );
}
