import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import * as PhosphorIcons from '@phosphor-icons/react';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [langOpen, setLangOpen] = useState(false);

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
    setLangOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-2" data-testid="logo-link">
            <PhosphorIcons.MapPin size={32} weight="duotone" className="text-green-800" />
            <span className="text-xl font-bold text-stone-900">Fix My Spot</span>
          </Link>

          <div className="flex items-center space-x-6">
            <div className="relative">
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center space-x-1 text-stone-700 hover:text-stone-900"
                data-testid="language-selector"
              >
                <PhosphorIcons.Translate size={20} />
                <span className="text-sm uppercase">{i18n.language}</span>
              </button>
              {langOpen && (
                <div className="absolute right-0 mt-2 w-32 bg-white border border-stone-200 rounded-lg shadow-lg">
                  <button
                    onClick={() => changeLanguage('en')}
                    className="block w-full text-left px-4 py-2 text-sm hover:bg-stone-100"
                    data-testid="lang-en"
                  >
                    English
                  </button>
                  <button
                    onClick={() => changeLanguage('hi')}
                    className="block w-full text-left px-4 py-2 text-sm hover:bg-stone-100"
                    data-testid="lang-hi"
                  >
                    हिंदी
                  </button>
                  <button
                    onClick={() => changeLanguage('mr')}
                    className="block w-full text-left px-4 py-2 text-sm hover:bg-stone-100"
                    data-testid="lang-mr"
                  >
                    मराठी
                  </button>
                </div>
              )}
            </div>

            {user ? (
              <>
                <Link
                  to="/explore"
                  className="text-stone-700 hover:text-stone-900 font-medium"
                  data-testid="nav-explore"
                >
                  Explore
                </Link>
                <Link
                  to="/analytics"
                  className="text-stone-700 hover:text-stone-900 font-medium"
                  data-testid="nav-analytics"
                >
                  Analytics
                </Link>
                <Link
                  to={user.role === 'municipal' || user.role === 'admin' ? '/municipal/dashboard' : '/citizen/dashboard'}
                  className="text-stone-700 hover:text-stone-900 font-medium"
                  data-testid="nav-dashboard"
                >
                  {t('dashboard')}
                </Link>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 bg-green-800 text-white rounded-lg hover:bg-green-900 font-medium"
                  data-testid="logout-button"
                >
                  {t('logout')}
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 bg-green-800 text-white rounded-lg hover:bg-green-900 font-medium"
                data-testid="login-button"
              >
                {t('login')}
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
