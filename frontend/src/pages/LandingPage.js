import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import * as PhosphorIcons from '@phosphor-icons/react';
import { Navbar } from '../components/Navbar';

export const LandingPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (user) {
      if (user.role === 'municipal' || user.role === 'admin') {
        navigate('/municipal/dashboard');
      } else {
        navigate('/citizen/dashboard');
      }
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <Navbar />
      
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-7 flex flex-col justify-center">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl tracking-tight font-bold text-stone-900 mb-6">
                {t('welcome')}
              </h1>
              <p className="text-lg sm:text-xl leading-relaxed text-stone-800 mb-8">
                {t('tagline')}
              </p>
              <div className="flex flex-wrap gap-4">
                <Link
                  to="/register"
                  className="px-8 py-4 bg-green-800 text-white rounded-lg hover:bg-green-900 font-medium transition-all duration-200 hover:shadow-lg hover:-translate-y-1"
                  data-testid="get-started-btn"
                >
                  Get Started
                </Link>
                <Link
                  to="/login"
                  className="px-8 py-4 bg-white text-green-800 border border-stone-200 rounded-lg hover:bg-stone-100 font-medium transition-all duration-200"
                  data-testid="sign-in-btn"
                >
                  {t('signIn')}
                </Link>
              </div>
            </div>
            <div className="md:col-span-5">
              <img
                src="https://static.prod-images.emergentagent.com/jobs/a272f318-cdc0-49f7-846e-3b243bae3c5c/images/080181939239e1afc47fbe4d7394397d5ef47579b513f17586ef5bd79ca6963b.png"
                alt="Clean eco-friendly city"
                className="w-full h-auto rounded-xl"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl tracking-tight font-semibold text-stone-900 text-center mb-12">
            How It Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white border border-stone-200 p-8 rounded-lg hover:shadow-md hover:-translate-y-1 transition-all duration-200">
              <PhosphorIcons.Camera size={48} weight="duotone" className="text-green-800 mb-4" />
              <h3 className="text-xl font-semibold text-stone-900 mb-3">Report Issues</h3>
              <p className="text-base leading-relaxed text-stone-800">
                Snap a photo, record voice, or type details about civic issues in your area.
              </p>
            </div>
            <div className="bg-white border border-stone-200 p-8 rounded-lg hover:shadow-md hover:-translate-y-1 transition-all duration-200">
              <PhosphorIcons.MapTrifold size={48} weight="duotone" className="text-green-800 mb-4" />
              <h3 className="text-xl font-semibold text-stone-900 mb-3">Track Progress</h3>
              <p className="text-base leading-relaxed text-stone-800">
                Monitor real-time updates as your complaint moves from pending to resolved.
              </p>
            </div>
            <div className="bg-white border border-stone-200 p-8 rounded-lg hover:shadow-md hover:-translate-y-1 transition-all duration-200">
              <PhosphorIcons.Trophy size={48} weight="duotone" className="text-green-800 mb-4" />
              <h3 className="text-xl font-semibold text-stone-900 mb-3">Earn Rewards</h3>
              <p className="text-base leading-relaxed text-stone-800">
                Get points and badges for reporting issues and helping build a better community.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-green-800 rounded-2xl p-12 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Ready to Make a Difference?
            </h2>
            <p className="text-lg text-white/90 mb-8">
              Join thousands of citizens building better, safer neighborhoods.
            </p>
            <Link
              to="/register"
              className="inline-block px-8 py-4 bg-white text-green-800 rounded-lg hover:bg-stone-100 font-medium transition-all duration-200 hover:shadow-lg"
              data-testid="join-now-btn"
            >
              Join Now
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
