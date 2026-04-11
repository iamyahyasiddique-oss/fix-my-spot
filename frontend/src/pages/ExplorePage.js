import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import * as PhosphorIcons from '@phosphor-icons/react';
import { Navbar } from '../components/Navbar';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';

const createCustomIcon = (color) => {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="background-color: ${color}; width: 30px; height: 30px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
};

const getMarkerColor = (status) => {
  if (status === 'pending') return '#D97706';
  if (status === 'in-progress') return '#0369A1';
  return '#166534';
};

export const ExplorePage = () => {
  const { t } = useTranslation();
  const [issues, setIssues] = useState([]);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    search: ''
  });
  const [viewMode, setViewMode] = useState('grid'); // grid or map
  const [loading, setLoading] = useState(true);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchIssues();
  }, [filters]);

  const fetchCategories = async () => {
    try {
      const { data } = await axios.get(`${BACKEND_URL}/api/categories`);
      setCategories(data);
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

  const fetchIssues = async () => {
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.category) params.category = filters.category;
      if (filters.search) params.search = filters.search;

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

  const fetchComments = async (issueId) => {
    try {
      const { data } = await axios.get(`${BACKEND_URL}/api/issues/${issueId}/comments`, {
        withCredentials: true
      });
      setComments(data);
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    }
  };

  const handleAddComment = async (issueId) => {
    if (!newComment.trim()) return;
    
    try {
      await axios.post(
        `${BACKEND_URL}/api/issues/${issueId}/comments`,
        { text: newComment },
        { withCredentials: true }
      );
      setNewComment('');
      await fetchComments(issueId);
    } catch (error) {
      console.error('Failed to add comment:', error);
    }
  };

  const handleIssueClick = async (issue) => {
    setSelectedIssue(issue);
    await fetchComments(issue.id);
  };

  const getStatusColor = (status) => {
    if (status === 'pending') return 'bg-amber-100 text-amber-800 border-amber-200';
    if (status === 'in-progress') return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-green-100 text-green-800 border-green-200';
  };

  const getCategoryIcon = (category) => {
    const iconMap = {
      pothole: <PhosphorIcons.RoadHorizon size={20} />,
      garbage: <PhosphorIcons.Trash size={20} />,
      streetlight: <PhosphorIcons.Lightbulb size={20} />,
      sewage: <PhosphorIcons.Drop size={20} />,
      water: <PhosphorIcons.Drop size={20} />,
      electrical: <PhosphorIcons.Lightning size={20} />,
      road: <PhosphorIcons.Warning size={20} />,
      park: <PhosphorIcons.Tree size={20} />,
      noise: <PhosphorIcons.SpeakerHigh size={20} />,
      other: <PhosphorIcons.DotsThree size={20} />
    };
    return iconMap[category] || <PhosphorIcons.MapPin size={20} />;
  };

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="explore-page">
        <div className="mb-6">
          <h1 className="text-3xl sm:text-4xl font-bold text-stone-900">Explore Issues</h1>
          <p className="text-stone-600 mt-1">View and track civic issues in your community</p>
        </div>

        <div className="bg-white border border-stone-200 rounded-lg p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Search</label>
              <div className="relative">
                <PhosphorIcons.MagnifyingGlass size={20} className="absolute left-3 top-3 text-stone-400" />
                <input
                  type="text"
                  placeholder="Search issues..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="w-full pl-10 pr-4 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-green-800 focus:border-transparent"
                  data-testid="search-input"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Status</label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="w-full px-4 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-green-800 focus:border-transparent"
                data-testid="status-filter"
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Category</label>
              <select
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                className="w-full px-4 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-green-800 focus:border-transparent"
                data-testid="category-filter"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">View Mode</label>
              <div className="flex space-x-2">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`flex-1 px-4 py-2 rounded-lg font-medium flex items-center justify-center space-x-2 ${
                    viewMode === 'grid'
                      ? 'bg-green-800 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                  data-testid="grid-view-btn"
                >
                  <PhosphorIcons.SquaresFour size={20} />
                  <span>Grid</span>
                </button>
                <button
                  onClick={() => setViewMode('map')}
                  className={`flex-1 px-4 py-2 rounded-lg font-medium flex items-center justify-center space-x-2 ${
                    viewMode === 'map'
                      ? 'bg-green-800 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                  data-testid="map-view-btn"
                >
                  <PhosphorIcons.MapTrifold size={20} />
                  <span>Map</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-stone-600">
              Showing {issues.length} {issues.length === 1 ? 'issue' : 'issues'}
            </p>
            {(filters.status || filters.category || filters.search) && (
              <button
                onClick={() => setFilters({ status: '', category: '', search: '' })}
                className="text-sm text-green-800 hover:text-green-900 font-medium"
                data-testid="clear-filters-btn"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-green-800 mx-auto"></div>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {issues.length === 0 ? (
              <div className="col-span-full text-center py-12">
                <PhosphorIcons.Folder size={64} className="text-stone-300 mx-auto mb-4" />
                <p className="text-stone-500">No issues found</p>
              </div>
            ) : (
              issues.map((issue) => (
                <div
                  key={issue.id}
                  className="bg-white border border-stone-200 rounded-lg overflow-hidden hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => setSelectedIssue(issue)}
                  data-testid="explore-issue-card"
                >
                  {issue.photos && issue.photos.length > 0 ? (
                    <img
                      src={issue.photos[0]}
                      alt={issue.title}
                      className="w-full h-48 object-cover"
                    />
                  ) : (
                    <div className="w-full h-48 bg-gradient-to-br from-stone-100 to-stone-200 flex items-center justify-center">
                      {getCategoryIcon(issue.category)}
                    </div>
                  )}
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-semibold text-stone-900 flex-1">{issue.title}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(issue.status)}`}>
                        {issue.status.replace('-', ' ')}
                      </span>
                    </div>
                    <p className="text-sm text-stone-600 mb-3 line-clamp-2">{issue.description}</p>
                    <div className="flex items-center justify-between text-xs text-stone-500">
                      <span className="flex items-center">
                        {getCategoryIcon(issue.category)}
                        <span className="ml-1 capitalize">{issue.category}</span>
                      </span>
                      <span>{new Date(issue.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="bg-white border border-stone-200 rounded-lg overflow-hidden" style={{ height: '600px' }}>
            <MapContainer
              center={[19.0760, 72.8777]}
              zoom={12}
              style={{ height: '100%', width: '100%' }}
              data-testid="explore-map"
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; OpenStreetMap'
              />
              {issues.map((issue) => (
                <Marker
                  key={issue.id}
                  position={[issue.location.lat, issue.location.lng]}
                  icon={createCustomIcon(getMarkerColor(issue.status))}
                >
                  <Popup>
                    <div className="p-2">
                      <h4 className="font-semibold text-stone-900 mb-1">{issue.title}</h4>
                      <p className="text-sm text-stone-600 mb-2">{issue.description}</p>
                      <div className="flex items-center justify-between text-xs">
                        <span className={`px-2 py-1 rounded-full ${getStatusColor(issue.status)}`}>
                          {issue.status}
                        </span>
                        <span className="text-stone-500 capitalize">{issue.category}</span>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        )}
      </div>

      {selectedIssue && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          onClick={() => setSelectedIssue(null)}
        >
          <div
            className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
            data-testid="issue-detail-modal"
          >
            <div className="sticky top-0 bg-white border-b border-stone-200 p-4 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-stone-900">{selectedIssue.title}</h2>
              <button
                onClick={() => setSelectedIssue(null)}
                className="text-stone-500 hover:text-stone-700"
                data-testid="close-modal-btn"
              >
                <PhosphorIcons.X size={24} />
              </button>
            </div>
            
            {selectedIssue.photos && selectedIssue.photos.length > 0 && (
              <div className="grid grid-cols-2 gap-2 p-4">
                {selectedIssue.photos.map((photo, idx) => (
                  <img
                    key={idx}
                    src={photo}
                    alt={`Issue photo ${idx + 1}`}
                    className="w-full h-48 object-cover rounded-lg"
                  />
                ))}
              </div>
            )}
            
            <div className="p-6">
              <p className="text-stone-700 mb-4">{selectedIssue.description}</p>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <span className="text-sm text-stone-500">Status:</span>
                  <span className={`ml-2 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(selectedIssue.status)}`}>
                    {selectedIssue.status.replace('-', ' ').toUpperCase()}
                  </span>
                </div>
                <div>
                  <span className="text-sm text-stone-500">Category:</span>
                  <span className="ml-2 font-medium text-stone-900 capitalize">{selectedIssue.category}</span>
                </div>
                <div>
                  <span className="text-sm text-stone-500">Reported by:</span>
                  <span className="ml-2 font-medium text-stone-900">{selectedIssue.created_by_name}</span>
                </div>
                <div>
                  <span className="text-sm text-stone-500">Date:</span>
                  <span className="ml-2 font-medium text-stone-900">
                    {new Date(selectedIssue.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
              
              <div className="mb-4">
                <span className="text-sm text-stone-500">Location:</span>
                <p className="text-sm font-medium text-stone-900 mt-1">{selectedIssue.address}</p>
              </div>

              {/* Comments Section */}
              <div className="border-t border-stone-200 pt-6">
                <h3 className="text-lg font-semibold text-stone-900 mb-4">Comments ({comments.length})</h3>
                
                <div className="space-y-4 mb-4 max-h-60 overflow-y-auto">
                  {comments.length === 0 ? (
                    <p className="text-sm text-stone-500 italic">No comments yet. Be the first to comment!</p>
                  ) : (
                    comments.map((comment) => (
                      <div key={comment.id} className="bg-stone-50 p-4 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-stone-900">{comment.user_name}</span>
                          <span className="text-xs text-stone-500">
                            {new Date(comment.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-sm text-stone-700">{comment.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a comment..."
                    className="flex-1 px-4 py-2 border border-stone-300 rounded-lg focus:ring-2 focus:ring-green-800 focus:border-transparent"
                    onKeyPress={(e) => e.key === 'Enter' && handleAddComment(selectedIssue.id)}
                    data-testid="comment-input"
                  />
                  <button
                    onClick={() => handleAddComment(selectedIssue.id)}
                    className="px-4 py-2 bg-green-800 text-white rounded-lg hover:bg-green-900 font-medium"
                    data-testid="add-comment-btn"
                  >
                    Post
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
