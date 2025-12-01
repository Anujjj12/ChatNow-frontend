import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FiHome,
  FiMessageSquare,
  FiFileText,
  FiUsers,
  FiUser,
  FiLogOut,
  FiBell,
  FiSearch,
  FiMenu,
  FiX
} from 'react-icons/fi';

const Navbar = () => {
  const { user, logout, isFaculty, isStudent, isSenior } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleBadgeColor = () => {
    if (isFaculty) return 'bg-purple-100 text-purple-800';
    if (isSenior) return 'bg-green-100 text-green-800';
    return 'bg-blue-100 text-blue-800';
  };

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <FiMessageSquare className="h-6 w-6 text-primary-600" />
              <span className="text-xl font-bold text-gray-800">EduChat</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-4">
            <Link
              to="/"
              className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-primary-600 flex items-center space-x-1"
            >
              <FiHome className="h-4 w-4" />
              <span>Dashboard</span>
            </Link>
            
            <Link
              to="/chat"
              className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-primary-600 flex items-center space-x-1"
            >
              <FiMessageSquare className="h-4 w-4" />
              <span>Chats</span>
            </Link>

            <Link
              to="/resources"
              className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-primary-600 flex items-center space-x-1"
            >
              <FiFileText className="h-4 w-4" />
              <span>Resources</span>
            </Link>

            {(isStudent || isSenior) && (
              <Link
                to="/mentorship"
                className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-primary-600 flex items-center space-x-1"
              >
                <FiUsers className="h-4 w-4" />
                <span>Mentorship</span>
              </Link>
            )}

            <Link
              to="/profile"
              className="px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-primary-600 flex items-center space-x-1"
            >
              <FiUser className="h-4 w-4" />
              <span>{user?.name || 'Profile'}</span>
            </Link>

            <button
              onClick={handleLogout}
              className="px-3 py-2 rounded-md text-sm font-medium text-red-600 hover:bg-red-50 flex items-center space-x-1"
            >
              <FiLogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>

            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getRoleBadgeColor()}`}>
              {user?.role?.toUpperCase()}
            </span>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md text-gray-700 hover:bg-gray-100"
            >
              {mobileMenuOpen ? <FiX className="h-6 w-6" /> : <FiMenu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-gray-200">
          <div className="px-2 pt-2 pb-3 space-y-1">
            <Link
              to="/"
              className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              Dashboard
            </Link>
            <Link
              to="/chat"
              className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              Chats
            </Link>
            <Link
              to="/resources"
              className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              Resources
            </Link>
            {(isStudent || isSenior) && (
              <Link
                to="/mentorship"
                className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-100"
                onClick={() => setMobileMenuOpen(false)}
              >
                Mentorship
              </Link>
            )}
            <Link
              to="/profile"
              className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:bg-gray-100"
              onClick={() => setMobileMenuOpen(false)}
            >
              Profile
            </Link>
            <button
              onClick={() => {
                handleLogout();
                setMobileMenuOpen(false);
              }}
              className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-red-600 hover:bg-red-50"
            >
              Logout
            </button>
            <div className="px-3 py-2">
              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getRoleBadgeColor()}`}>
                {user?.role?.toUpperCase()}
              </span>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;

