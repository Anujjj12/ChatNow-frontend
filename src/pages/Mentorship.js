import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { FiUsers, FiMessageSquare, FiUser, FiMail } from 'react-icons/fi';

const Mentorship = () => {
  const { user, isStudent } = useAuth();
  const navigate = useNavigate();
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, faculty, senior

  useEffect(() => {
    fetchMentors();
  }, [filter]);

  const fetchMentors = async () => {
    try {
      let response;
      if (filter === 'all') {
        response = await axios.get('/api/users');
      } else {
        response = await axios.get(`/api/users/role/${filter}`);
      }

      // Filter out current user and only show faculty/seniors as mentors
      const filtered = response.data.filter(
        u => u._id !== user?._id && (u.role === 'faculty' || u.role === 'senior')
      );
      setMentors(filtered);
    } catch (error) {
      console.error('Error fetching mentors:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStartChat = async (mentorId) => {
    try {
      const response = await axios.post('/api/chat', { userId: mentorId });
      navigate(`/chat/${response.data._id}`);
    } catch (error) {
      console.error('Error starting chat:', error);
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Mentorship</h1>
          <p className="text-gray-600">
            {isStudent
              ? 'Connect with faculty and senior students for guidance and support.'
              : 'Help mentor and guide junior students.'}
          </p>
        </div>

        {/* Filter */}
        <div className="mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg ${
                filter === 'all'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              All Mentors
            </button>
            <button
              onClick={() => setFilter('faculty')}
              className={`px-4 py-2 rounded-lg ${
                filter === 'faculty'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Faculty
            </button>
            <button
              onClick={() => setFilter('senior')}
              className={`px-4 py-2 rounded-lg ${
                filter === 'senior'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Seniors
            </button>
          </div>
        </div>

        {/* Mentors Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mentors.map((mentor) => (
            <div
              key={mentor._id}
              className="bg-white rounded-lg shadow-md p-6 border border-gray-200 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-16 h-16 bg-primary-600 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                  {mentor.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-gray-900">{mentor.name}</h3>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      mentor.role === 'faculty'
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {mentor.role.toUpperCase()}
                  </span>
                </div>
              </div>

              {mentor.department && (
                <p className="text-sm text-gray-600 mb-2">
                  <strong>Department:</strong> {mentor.department}
                </p>
              )}

              {mentor.year && (
                <p className="text-sm text-gray-600 mb-2">
                  <strong>Year:</strong> {mentor.year}
                </p>
              )}

              {mentor.email && (
                <p className="text-sm text-gray-600 mb-4 flex items-center">
                  <FiMail className="h-4 w-4 mr-2" />
                  {mentor.email}
                </p>
              )}

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleStartChat(mentor._id)}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center justify-center space-x-2"
                >
                  <FiMessageSquare className="h-4 w-4" />
                  <span>Start Chat</span>
                </button>
              </div>

              {mentor.isOnline && (
                <div className="mt-2 flex items-center text-sm text-green-600">
                  <div className="w-2 h-2 bg-green-600 rounded-full mr-2"></div>
                  Online
                </div>
              )}
            </div>
          ))}
        </div>

        {mentors.length === 0 && (
          <div className="text-center py-12">
            <FiUsers className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">No mentors found</p>
          </div>
        )}
      </div>
    </>
  );
};

export default Mentorship;

