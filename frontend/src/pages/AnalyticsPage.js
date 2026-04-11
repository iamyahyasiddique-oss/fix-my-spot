import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import * as PhosphorIcons from '@phosphor-icons/react';
import { Navbar } from '../components/Navbar';
import { BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { toast } from 'sonner';

const COLORS = ['#D97706', '#0369A1', '#166534', '#C53030', '#7C3AED', '#059669'];

export const AnalyticsPage = () => {
  const { t } = useTranslation();
  const [issues, setIssues] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);

  const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [issuesRes, leaderboardRes] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/issues`, { withCredentials: true }),
        axios.get(`${BACKEND_URL}/api/gamification/leaderboard`, { withCredentials: true })
      ]);
      
      setIssues(issuesRes.data);
      setUsers(leaderboardRes.data);
      calculateAnalytics(issuesRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  const calculateAnalytics = (issuesData) => {
    // Status distribution
    const statusDist = {
      pending: issuesData.filter(i => i.status === 'pending').length,
      'in-progress': issuesData.filter(i => i.status === 'in-progress').length,
      resolved: issuesData.filter(i => i.status === 'resolved').length
    };

    // Category distribution
    const categoryMap = {};
    issuesData.forEach(issue => {
      categoryMap[issue.category] = (categoryMap[issue.category] || 0) + 1;
    });

    // Timeline data (last 7 days)
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const count = issuesData.filter(issue => {
        const issueDate = new Date(issue.created_at).toISOString().split('T')[0];
        return issueDate === dateStr;
      }).length;
      
      last7Days.push({
        date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        issues: count
      });
    }

    // Average resolution time
    const resolvedIssues = issuesData.filter(i => i.status === 'resolved');
    let avgResolutionTime = 0;
    if (resolvedIssues.length > 0) {
      const totalTime = resolvedIssues.reduce((sum, issue) => {
        const created = new Date(issue.created_at);
        const updated = new Date(issue.updated_at);
        return sum + (updated - created);
      }, 0);
      avgResolutionTime = Math.round(totalTime / resolvedIssues.length / (1000 * 60 * 60 * 24)); // days
    }

    setAnalytics({
      statusData: [
        { name: 'Pending', value: statusDist.pending, color: '#D97706' },
        { name: 'In Progress', value: statusDist['in-progress'], color: '#0369A1' },
        { name: 'Resolved', value: statusDist.resolved, color: '#166534' }
      ],
      categoryData: Object.entries(categoryMap).map(([name, value]) => ({ name, value })),
      timelineData: last7Days,
      avgResolutionTime,
      totalIssues: issuesData.length,
      totalUsers: users.length,
      resolutionRate: issuesData.length > 0 ? ((statusDist.resolved / issuesData.length) * 100).toFixed(1) : 0
    });
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(20);
    doc.text('FIX MY SPOT - Analytics Report', 14, 20);
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28);
    
    // Summary stats
    doc.setFontSize(14);
    doc.text('Summary Statistics', 14, 40);
    doc.setFontSize(10);
    doc.text(`Total Issues: ${analytics.totalIssues}`, 14, 48);
    doc.text(`Resolution Rate: ${analytics.resolutionRate}%`, 14, 54);
    doc.text(`Avg Resolution Time: ${analytics.avgResolutionTime} days`, 14, 60);
    doc.text(`Active Users: ${analytics.totalUsers}`, 14, 66);
    
    // Issues table
    doc.autoTable({
      startY: 75,
      head: [['Title', 'Category', 'Status', 'Created', 'Reporter']],
      body: issues.slice(0, 50).map(issue => [
        issue.title,
        issue.category,
        issue.status,
        new Date(issue.created_at).toLocaleDateString(),
        issue.created_by_name
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [22, 101, 52] }
    });
    
    doc.save('fix-my-spot-report.pdf');
    toast.success('PDF exported successfully!');
  };

  const exportToCSV = () => {
    const headers = ['Title', 'Category', 'Status', 'Description', 'Address', 'Created At', 'Reporter'];
    const rows = issues.map(issue => [
      issue.title,
      issue.category,
      issue.status,
      issue.description.replace(/,/g, ';'),
      issue.address.replace(/,/g, ';'),
      new Date(issue.created_at).toLocaleString(),
      issue.created_by_name
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'fix-my-spot-issues.csv';
    link.click();
    toast.success('CSV exported successfully!');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAF9]">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-green-800"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" data-testid="analytics-page">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-stone-900">Analytics Dashboard</h1>
            <p className="text-stone-600 mt-1">Insights and trends from civic engagement data</p>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={exportToPDF}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium flex items-center space-x-2"
              data-testid="export-pdf-btn"
            >
              <PhosphorIcons.FilePdf size={20} />
              <span>Export PDF</span>
            </button>
            <button
              onClick={exportToCSV}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium flex items-center space-x-2"
              data-testid="export-csv-btn"
            >
              <PhosphorIcons.FileCsv size={20} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white border border-stone-200 p-6 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-stone-500 uppercase tracking-wider">Total Issues</p>
                <p className="text-3xl font-bold text-stone-900 mt-1">{analytics.totalIssues}</p>
              </div>
              <PhosphorIcons.ChartBar size={48} weight="duotone" className="text-blue-600" />
            </div>
          </div>
          <div className="bg-white border border-stone-200 p-6 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-stone-500 uppercase tracking-wider">Resolution Rate</p>
                <p className="text-3xl font-bold text-green-600 mt-1">{analytics.resolutionRate}%</p>
              </div>
              <PhosphorIcons.TrendUp size={48} weight="duotone" className="text-green-600" />
            </div>
          </div>
          <div className="bg-white border border-stone-200 p-6 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-stone-500 uppercase tracking-wider">Avg Resolution</p>
                <p className="text-3xl font-bold text-amber-600 mt-1">{analytics.avgResolutionTime}d</p>
              </div>
              <PhosphorIcons.Timer size={48} weight="duotone" className="text-amber-600" />
            </div>
          </div>
          <div className="bg-white border border-stone-200 p-6 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-stone-500 uppercase tracking-wider">Active Users</p>
                <p className="text-3xl font-bold text-stone-900 mt-1">{analytics.totalUsers}</p>
              </div>
              <PhosphorIcons.Users size={48} weight="duotone" className="text-stone-600" />
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Status Distribution */}
          <div className="bg-white border border-stone-200 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-stone-900 mb-4">Status Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analytics.statusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {analytics.statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Category Distribution */}
          <div className="bg-white border border-stone-200 p-6 rounded-lg">
            <h3 className="text-lg font-semibold text-stone-900 mb-4">Issues by Category</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.categoryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#166534" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Timeline */}
        <div className="bg-white border border-stone-200 p-6 rounded-lg">
          <h3 className="text-lg font-semibold text-stone-900 mb-4">Issues Timeline (Last 7 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analytics.timelineData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="issues" stroke="#166534" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
