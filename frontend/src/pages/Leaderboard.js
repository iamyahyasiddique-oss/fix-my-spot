import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import * as PhosphorIcons from '@phosphor-icons/react';
import { Navbar } from '../components/Navbar';

export const Leaderboard = () => {
  const { t } = useTranslation();
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const { data } = await axios.get(`${BACKEND_URL}/api/gamification/leaderboard`, {
        withCredentials: true
      });
      setLeaderboard(data);
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getMedalIcon = (rank) => {
    if (rank === 1) return <PhosphorIcons.Medal size={32} weight="fill" className="text-yellow-500" />;
    if (rank === 2) return <PhosphorIcons.Medal size={32} weight="fill" className="text-gray-400" />;
    if (rank === 3) return <PhosphorIcons.Medal size={32} weight="fill" className="text-amber-600" />;
    return <span className="text-2xl font-bold text-stone-400">#{rank}</span>;
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <Navbar />
      
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="leaderboard-page">
        <div className="mb-6">
          <h1 className="text-3xl sm:text-4xl font-bold text-stone-900">{t('leaderboard')}</h1>
          <p className="text-stone-600 mt-1">Top contributors making a difference</p>
        </div>

        <div className="bg-white border border-stone-200 rounded-lg p-6">
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-green-800 mx-auto"></div>
            </div>
          ) : leaderboard.length === 0 ? (
            <div className="text-center py-12">
              <PhosphorIcons.Trophy size={64} className="text-stone-300 mx-auto mb-4" />
              <p className="text-stone-500">No entries yet. Be the first!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {leaderboard.map((entry, index) => (
                <div
                  key={entry.user_id}
                  className={`flex items-center justify-between p-6 rounded-lg border ${
                    index < 3 ? 'bg-gradient-to-r from-stone-50 to-white border-green-200' : 'border-stone-200'
                  } hover:shadow-md transition-shadow`}
                  data-testid="leaderboard-entry"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-16 flex justify-center">
                      {getMedalIcon(index + 1)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg text-stone-900">{entry.name}</h3>
                      <div className="flex flex-wrap gap-2 mt-1">
                        {entry.badges.map((badge, idx) => (
                          <span key={idx} className="px-2 py-1 bg-amber-100 text-amber-800 text-xs rounded">
                            {badge}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center space-x-2 mb-1">
                      <PhosphorIcons.Star size={20} weight="fill" className="text-green-800" />
                      <span className="text-2xl font-bold text-green-800">{entry.points}</span>
                    </div>
                    <p className="text-sm text-stone-500">{entry.issues_reported} issues reported</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
