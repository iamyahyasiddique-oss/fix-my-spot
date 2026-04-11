import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import * as PhosphorIcons from '@phosphor-icons/react';
import { Navbar } from '../components/Navbar';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export const CitizenDashboard = () => {
  const { user, refreshUser } = useAuth();
  const { t } = useTranslation();
  const [issues, setIssues] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [issuesRes, statsRes] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/issues`, { withCredentials: true }),
        axios.get(`${BACKEND_URL}/api/gamification/my-stats`, { withCredentials: true })
      ]);
      setIssues(issuesRes.data);
      setStats(statsRes.data);
      await refreshUser();
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    if (status === 'pending') return 'bg-amber-100 text-amber-800 border-amber-200';
    if (status === 'in-progress') return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-green-100 text-green-800 border-green-200';
  };

  const getStatusIcon = (status) => {
    if (status === 'pending') return <PhosphorIcons.Clock size={16} />;
    if (status === 'in-progress') return <PhosphorIcons.CircleNotch size={16} />;
    return <PhosphorIcons.CheckCircle size={16} />;
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="citizen-dashboard">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-stone-900">Welcome, {user?.name}!</h1>
            <p className="text-stone-600 mt-1">Track civic issues and earn rewards</p>
          </div>
          <Link
            to="/citizen/report"
            className="px-6 py-3 bg-green-800 text-white rounded-lg hover:bg-green-900 font-medium flex items-center space-x-2 transition-all duration-200 hover:shadow-lg"
            data-testid="report-issue-btn"
          >
            <PhosphorIcons.Plus size={20} weight="bold" />
            <span>{t('reportIssue')}</span>
          </Link>
        </div>

        {!loading && stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white border border-stone-200 p-6 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-stone-500 uppercase tracking-wider">Points</p>
                  <p className="text-3xl font-bold text-green-800 mt-1">{stats.points}</p>
                </div>
                <PhosphorIcons.Star size={48} weight="duotone" className="text-green-800" />
              </div>
            </div>
            <div className="bg-white border border-stone-200 p-6 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-stone-500 uppercase tracking-wider">Reported</p>
                  <p className="text-3xl font-bold text-stone-900 mt-1">{stats.issues_reported}</p>
                </div>
                <PhosphorIcons.Flag size={48} weight="duotone" className="text-amber-600" />
              </div>
            </div>
            <div className="bg-white border border-stone-200 p-6 rounded-lg">
              <div>
                <p className="text-sm text-stone-500 uppercase tracking-wider">Resolved</p>
                <p className="text-3xl font-bold text-stone-900 mt-1">{stats.issues_resolved}</p>
              </div>
              <PhosphorIcons.CheckCircle size={48} weight="duotone" className="text-green-600" />
            </div>
            <div className="bg-white border border-stone-200 p-6 rounded-lg">
              <div>
                <p className="text-sm text-stone-500 uppercase tracking-wider">Badges</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {stats.badges.length > 0 ? (
                    stats.badges.map((badge, idx) => (
                      <span key={idx} className="px-2 py-1 bg-amber-100 text-amber-800 text-xs rounded">
                        {badge}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-stone-400">No badges yet</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white border border-stone-200 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-stone-900 mb-4">Recent Issues</h2>
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-green-800 mx-auto"></div>
                </div>
              ) : issues.length === 0 ? (
                <div className="text-center py-12">
                  <PhosphorIcons.MapTrifold size={64} className="text-stone-300 mx-auto mb-4" />
                  <p className="text-stone-500">No issues reported yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {issues.slice(0, 5).map((issue) => (
                    <div key={issue.id} className="border border-stone-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow" data-testid="issue-card">
                      <div className="flex">
                        {issue.photos && issue.photos.length > 0 && (
                          <img
                            src={issue.photos[0]}
                            alt={issue.title}
                            className="w-32 h-32 object-cover"
                          />
                        )}
                        <div className="flex-1 p-4">
                          <div className="flex justify-between items-start mb-2">
                            <h3 className="font-semibold text-stone-900">{issue.title}</h3>
                            <span className={`px-3 py-1 rounded-full text-xs font-medium border flex items-center space-x-1 ${getStatusColor(issue.status)}`}>
                              {getStatusIcon(issue.status)}
                              <span className="capitalize">{issue.status.replace('-', ' ')}</span>
                            </span>
                          </div>
                          <p className="text-sm text-stone-600 mt-1 line-clamp-2">{issue.description}</p>
                          <div className="flex items-center space-x-3 mt-2">
                            <span className="text-xs text-stone-500">
                              <PhosphorIcons.MapPin size={14} className="inline mr-1" />
                              {issue.address}
                            </span>
                            <span className="text-xs text-stone-500">{new Date(issue.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Link
                to="/citizen/my-issues"
                className="block text-center mt-4 text-green-800 hover:text-green-900 font-medium"
                data-testid="view-all-issues"
              >
                View All Issues →
              </Link>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white border border-stone-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-stone-900 mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <Link
                  to="/citizen/report"
                  className="block px-4 py-3 bg-green-50 text-green-800 rounded-lg hover:bg-green-100 font-medium transition-colors"
                  data-testid="quick-report"
                >
                  <PhosphorIcons.Plus size={20} className="inline mr-2" />
                  Report New Issue
                </Link>
                <Link
                  to="/explore"
                  className="block px-4 py-3 bg-blue-50 text-blue-800 rounded-lg hover:bg-blue-100 font-medium transition-colors"
                  data-testid="quick-explore"
                >
                  <PhosphorIcons.MagnifyingGlass size={20} className="inline mr-2" />
                  Explore All Issues
                </Link>
                <Link
                  to="/citizen/leaderboard"
                  className="block px-4 py-3 bg-amber-50 text-amber-800 rounded-lg hover:bg-amber-100 font-medium transition-colors"
                  data-testid="quick-leaderboard"
                >
                  <PhosphorIcons.Trophy size={20} className="inline mr-2" />
                  View Leaderboard
                </Link>
                <Link
                  to="/analytics"
                  className="block px-4 py-3 bg-purple-50 text-purple-800 rounded-lg hover:bg-purple-100 font-medium transition-colors"
                  data-testid="quick-analytics"
                >
                  <PhosphorIcons.ChartBar size={20} className="inline mr-2" />
                  Analytics Dashboard
                </Link>
              </div>
            </div>

            <div className="bg-white border border-stone-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-stone-900 mb-4">Community Impact</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-stone-600">Total Issues</span>
                  <span className="font-semibold text-stone-900">{issues.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Pending</span>
                  <span className="font-semibold text-amber-600">
                    {issues.filter(i => i.status === 'pending').length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Resolved</span>
                  <span className="font-semibold text-green-600">
                    {issues.filter(i => i.status === 'resolved').length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
