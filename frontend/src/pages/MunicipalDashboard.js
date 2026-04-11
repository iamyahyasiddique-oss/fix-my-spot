import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import * as PhosphorIcons from '@phosphor-icons/react';
import { Navbar } from '../components/Navbar';
import { toast } from 'sonner';

export const MunicipalDashboard = () => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [issues, setIssues] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    fetchIssues();
  }, [filter]);

  const fetchIssues = async () => {
    try {
      const params = {};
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

  const updateStatus = async (issueId, newStatus) => {
    try {
      await axios.patch(
        `${BACKEND_URL}/api/issues/${issueId}`,
        { status: newStatus },
        { withCredentials: true }
      );
      toast.success('Issue status updated');
      fetchIssues();
    } catch (error) {
      toast.error('Failed to update issue');
      console.error('Update error:', error);
    }
  };

  const getStatusColor = (status) => {
    if (status === 'pending') return 'bg-amber-100 text-amber-800 border-amber-200';
    if (status === 'in-progress') return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-green-100 text-green-800 border-green-200';
  };

  const stats = {
    total: issues.length,
    pending: issues.filter(i => i.status === 'pending').length,
    inProgress: issues.filter(i => i.status === 'in-progress').length,
    resolved: issues.filter(i => i.status === 'resolved').length
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="municipal-dashboard">
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-stone-900">Municipal Dashboard</h1>
          <p className="text-stone-600 mt-1">Manage and resolve civic issues efficiently</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white border border-stone-200 p-6 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-stone-500 uppercase tracking-wider">Total Issues</p>
                <p className="text-3xl font-bold text-stone-900 mt-1">{stats.total}</p>
              </div>
              <PhosphorIcons.Files size={48} weight="duotone" className="text-stone-400" />
            </div>
          </div>
          <div className="bg-white border border-stone-200 p-6 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-stone-500 uppercase tracking-wider">Pending</p>
                <p className="text-3xl font-bold text-amber-600 mt-1">{stats.pending}</p>
              </div>
              <PhosphorIcons.Clock size={48} weight="duotone" className="text-amber-600" />
            </div>
          </div>
          <div className="bg-white border border-stone-200 p-6 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-stone-500 uppercase tracking-wider">In Progress</p>
                <p className="text-3xl font-bold text-blue-600 mt-1">{stats.inProgress}</p>
              </div>
              <PhosphorIcons.CircleNotch size={48} weight="duotone" className="text-blue-600" />
            </div>
          </div>
          <div className="bg-white border border-stone-200 p-6 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-stone-500 uppercase tracking-wider">Resolved</p>
                <p className="text-3xl font-bold text-green-600 mt-1">{stats.resolved}</p>
              </div>
              <PhosphorIcons.CheckCircle size={48} weight="duotone" className="text-green-600" />
            </div>
          </div>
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
              data-testid="filter-all-municipal"
            >
              All
            </button>
            <button
              onClick={() => setFilter('pending')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'pending'
                  ? 'bg-amber-600 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
              data-testid="filter-pending-municipal"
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
              data-testid="filter-in-progress-municipal"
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
              data-testid="filter-resolved-municipal"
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
                <div key={issue.id} className="border border-stone-200 rounded-lg p-6 hover:shadow-md transition-shadow" data-testid="municipal-issue-card">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <h3 className="text-xl font-semibold text-stone-900">{issue.title}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(issue.status)}`}>
                          {issue.status.replace('-', ' ').toUpperCase()}
                        </span>
                      </div>
                      <p className="text-stone-700 mt-2">{issue.description}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-4">
                    <div>
                      <span className="text-stone-500">Category:</span>
                      <span className="ml-2 font-medium text-stone-900 capitalize">{issue.category}</span>
                    </div>
                    <div>
                      <span className="text-stone-500">Reported by:</span>
                      <span className="ml-2 font-medium text-stone-900">{issue.created_by_name}</span>
                    </div>
                    <div>
                      <span className="text-stone-500">Date:</span>
                      <span className="ml-2 font-medium text-stone-900">
                        {new Date(issue.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="col-span-2 md:col-span-4">
                      <span className="text-stone-500">Location:</span>
                      <span className="ml-2 font-medium text-stone-900">{issue.address}</span>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    {issue.status !== 'in-progress' && (
                      <button
                        onClick={() => updateStatus(issue.id, 'in-progress')}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium text-sm"
                        data-testid="mark-in-progress-btn"
                      >
                        Mark In Progress
                      </button>
                    )}
                    {issue.status !== 'resolved' && (
                      <button
                        onClick={() => updateStatus(issue.id, 'resolved')}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium text-sm"
                        data-testid="mark-resolved-btn"
                      >
                        Mark Resolved
                      </button>
                    )}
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
