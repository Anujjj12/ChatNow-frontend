import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { FiMessageSquare, FiFileText, FiUsers, FiPlus, FiSearch } from 'react-icons/fi';

const Dashboard = () => {
  const { user, isFaculty, isStudent, isSenior } = useAuth();
  const [chats, setChats] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [chatsRes, resourcesRes] = await Promise.all([
        axios.get('/api/chat'),
        axios.get('/api/resources')
      ]);
      setChats(chatsRes.data.slice(0, 5));
      setResources(resourcesRes.data.slice(0, 5));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    try {
      const response = await axios.get('/api/search', {
        params: { q: searchQuery }
      });
      // Handle search results (could redirect to search results page)
      console.log('Search results:', response.data);
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.name}!
          </h1>
          <p className="text-gray-600 mt-2">
            {isFaculty && 'Manage your courses and interact with students.'}
            {isStudent && 'Connect with faculty, seniors, and peers.'}
            {isSenior && 'Help guide and mentor junior students.'}
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-8">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Search messages, resources, users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <button
              onClick={handleSearch}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center space-x-2"
            >
              <FiSearch className="h-5 w-5" />
              <span>Search</span>
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Link
            to="/chat"
            className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow border border-gray-200"
          >
            <FiMessageSquare className="h-8 w-8 text-primary-600 mb-3" />
            <h3 className="font-semibold text-gray-900">Start Chat</h3>
            <p className="text-sm text-gray-600 mt-1">Send a message</p>
          </Link>

          <Link
            to="/resources"
            className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow border border-gray-200"
          >
            <FiFileText className="h-8 w-8 text-green-600 mb-3" />
            <h3 className="font-semibold text-gray-900">Resources</h3>
            <p className="text-sm text-gray-600 mt-1">View shared files</p>
          </Link>

          {(isStudent || isSenior) && (
            <Link
              to="/mentorship"
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow border border-gray-200"
            >
              <FiUsers className="h-8 w-8 text-purple-600 mb-3" />
              <h3 className="font-semibold text-gray-900">Mentorship</h3>
              <p className="text-sm text-gray-600 mt-1">Find mentors</p>
            </Link>
          )}

          <Link
            to="/resources"
            className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow border border-gray-200"
          >
            <FiPlus className="h-8 w-8 text-blue-600 mb-3" />
            <h3 className="font-semibold text-gray-900">Upload</h3>
            <p className="text-sm text-gray-600 mt-1">Share a resource</p>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Chats */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Recent Chats</h2>
              <Link to="/chat" className="text-primary-600 hover:text-primary-700 text-sm">
                View all
              </Link>
            </div>
            {chats.length > 0 ? (
              <div className="space-y-3">
                {chats.map((chat) => (
                  <Link
                    key={chat._id}
                    to={`/chat/${chat._id}`}
                    className="block p-3 rounded-lg hover:bg-gray-50 border border-gray-100"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">
                          {chat.isGroupChat ? chat.name : 
                            chat.participants?.find(p => p._id !== user?._id)?.name || 'Chat'}
                        </h3>
                        <p className="text-sm text-gray-600 truncate">
                          {chat.lastMessage?.content || 'No messages yet'}
                        </p>
                      </div>
                      <span className="text-xs text-gray-500 ml-4">
                        {new Date(chat.lastMessageTime).toLocaleDateString()}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">No chats yet</p>
            )}
          </div>

          {/* Recent Resources */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Recent Resources</h2>
              <Link to="/resources" className="text-primary-600 hover:text-primary-700 text-sm">
                View all
              </Link>
            </div>
            {resources.length > 0 ? (
              <div className="space-y-3">
                {resources.map((resource) => (
                  <div
                    key={resource._id}
                    className="p-3 rounded-lg border border-gray-100 hover:bg-gray-50"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">{resource.title}</h3>
                        <p className="text-sm text-gray-600 truncate">
                          {resource.description || 'No description'}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          By {resource.uploadedBy?.name || 'Unknown'}
                        </p>
                      </div>
                      <span className="text-xs text-gray-500 ml-4">
                        {resource.type}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">No resources yet</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default Dashboard;

