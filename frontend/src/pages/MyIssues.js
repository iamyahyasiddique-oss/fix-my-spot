import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import * as PhosphorIcons from '@phosphor-icons/react';
import { Navbar } from '../components/Navbar';

export const MyIssues = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [issues, setIssues] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    fetchMyIssues();
  }, [filter]);

  const fetchMyIssues = async () => {
    try {
      const params = { my_issues: true };
      if (filter !== 'all') params.status = filter;

      const { data } = await axios.get(`${BACKEND_URL}/api/issues`, {
        params,
        withCredentials: true
      });
      setIssues(data);
    } catch (error) {
      console.error('Failed to fetch issues:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    if (status === 'pending') return 'bg-amber-100 text-amber-800 border-amber-200';
    if (status === 'in-progress') return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-green-100 text-green-800 border-green-200';
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="my-issues-page">
        <div className="mb-6">
          <h1 className="text-3xl sm:text-4xl font-bold text-stone-900">{t('myIssues')}</h1>
          <p className="text-stone-600 mt-1">Track the status of your reported issues</p>
        </div>

        <div className="bg-white border border-stone-200 rounded-lg p-6">
          <div className="flex flex-wrap gap-3 mb-6">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'all'
                  ? 'bg-green-800 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
              data-testid="filter-all"
            >
              All Issues
            </button>
            <button
              onClick={() => setFilter('pending')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'pending'
                  ? 'bg-amber-600 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
              data-testid="filter-pending"
            >
              Pending
            </button>
            <button
              onClick={() => setFilter('in-progress')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'in-progress'
                  ? 'bg-blue-600 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
              data-testid="filter-in-progress"
            >
              In Progress
            </button>
            <button
              onClick={() => setFilter('resolved')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'resolved'
                  ? 'bg-green-600 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
              data-testid="filter-resolved"
            >
              Resolved
            </button>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-green-800 mx-auto"></div>
            </div>
          ) : issues.length === 0 ? (
            <div className="text-center py-12">
              <PhosphorIcons.Folder size={64} className="text-stone-300 mx-auto mb-4" />
              <p className="text-stone-500">No issues found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {issues.map((issue) => (
                <div key={issue.id} className="border border-stone-200 rounded-lg p-6 hover:shadow-md transition-shadow" data-testid="my-issue-card">
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="text-xl font-semibold text-stone-900">{issue.title}</h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(issue.status)}`}>
                      {issue.status.replace('-', ' ').toUpperCase()}
                    </span>
                  </div>
                  <p className="text-stone-700 mb-4">{issue.description}</p>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-stone-500">Category:</span>
                      <span className="ml-2 font-medium text-stone-900 capitalize">{issue.category}</span>
                    </div>
                    <div>
                      <span className="text-stone-500">Reported:</span>
                      <span className="ml-2 font-medium text-stone-900">
                        {new Date(issue.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-stone-500">Location:</span>
                      <span className="ml-2 font-medium text-stone-900">{issue.address}</span>
                    </div>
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
