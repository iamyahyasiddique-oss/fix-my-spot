import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import * as PhosphorIcons from '@phosphor-icons/react';
import { Navbar } from '../components/Navbar';

export const RegisterPage = () => {
  const { t } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    role: 'citizen'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await register(formData.email, formData.password, formData.name, formData.role);
    setLoading(false);

    if (result.success) {
      navigate('/citizen/dashboard');
    } else {
      setError(result.error);
    }
  };

  const handleGoogleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + '/citizen/dashboard';
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <Navbar />
      <div className="flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full">
          <div className="bg-white border border-stone-200 rounded-xl p-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-stone-900 mb-2">{t('signUp')}</h2>
              <p className="text-stone-600">Create your account to get started</p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm" data-testid="error-message">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('name')}</label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-stone-300 rounded-lg focus:ring-2 focus:ring-green-800 focus:border-transparent"
                  placeholder="Your full name"
                  data-testid="name-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('email')}</label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-stone-300 rounded-lg focus:ring-2 focus:ring-green-800 focus:border-transparent"
                  placeholder="your@email.com"
                  data-testid="email-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('password')}</label>
                <input
                  type="password"
                  name="password"
                  required
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-stone-300 rounded-lg focus:ring-2 focus:ring-green-800 focus:border-transparent"
                  placeholder="••••••••"
                  data-testid="password-input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('role')}</label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-stone-300 rounded-lg focus:ring-2 focus:ring-green-800 focus:border-transparent"
                  data-testid="role-select"
                >
                  <option value="citizen">{t('citizen')}</option>
                  <option value="municipal">{t('municipal')}</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full px-6 py-3 bg-green-800 text-white rounded-lg hover:bg-green-900 font-medium transition-all duration-200 disabled:opacity-50"
                data-testid="register-submit-button"
              >
                {loading ? 'Creating Account...' : t('signUp')}
              </button>
            </form>

            <div className="my-6 flex items-center">
              <div className="flex-1 border-t border-stone-300"></div>
              <span className="px-4 text-sm text-stone-500">{t('or')}</span>
              <div className="flex-1 border-t border-stone-300"></div>
            </div>

            <button
              onClick={handleGoogleLogin}
              className="w-full px-6 py-3 bg-white border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-50 font-medium transition-all duration-200 flex items-center justify-center space-x-2"
              data-testid="google-signup-button"
            >
              <PhosphorIcons.GoogleLogo size={20} />
              <span>{t('signInWith')} Google</span>
            </button>

            <p className="mt-6 text-center text-sm text-stone-600">
              {t('alreadyHaveAccount')}{' '}
              <Link to="/login" className="text-green-800 hover:text-green-900 font-medium" data-testid="login-link">
                {t('signIn')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
