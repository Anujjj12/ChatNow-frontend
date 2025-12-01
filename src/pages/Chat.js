import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { FiSend, FiPlus, FiUsers, FiPaperclip } from 'react-icons/fi';

const Chat = () => {
  const { chatId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [users, setUsers] = useState([]);
  const [showUserList, setShowUserList] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  // Group chat state
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedGroupUserIds, setSelectedGroupUserIds] = useState([]);

  const fetchChats = useCallback(async () => {
    try {
      const response = await axios.get('/api/chat');
      setChats(response.data);
      if (chatId) {
        const chat = response.data.find(c => c._id === chatId);
        if (chat) setSelectedChat(chat);
      }
    } catch (error) {
      console.error('Error fetching chats:', error);
    }
  }, [chatId]);

  useEffect(() => {
    fetchChats();
    fetchUsers();
  }, [fetchChats]);

  // Listen for new messages globally to update chat list
  useEffect(() => {
    if (socket && chatId) {
      const handleGlobalMessage = (message) => {
        console.log('Received new_message event:', message);
        
        // Update chat list when any new message arrives
        fetchChats();
        
        // If message is for current chat, add it to messages
        const messageChatId = typeof message.chat === 'string' 
          ? message.chat 
          : message.chat?._id || message.chat?.toString();
        
        const currentChatId = chatId?.toString();
        
        console.log('Comparing message chat:', messageChatId, 'with current chat:', currentChatId, 'Match:', messageChatId === currentChatId);
        
        if (messageChatId === currentChatId || messageChatId === chatId) {
          console.log('Message belongs to current chat, adding to messages');
          setMessages((prev) => {
            // Remove any temporary messages with same content
            const filteredPrev = prev.filter(m => !(m._id?.startsWith('temp_') && m.content === message.content));
            
            if (filteredPrev.some(m => m._id === message._id)) {
              console.log('Message already exists, skipping');
              return filteredPrev;
            }
            return [...filteredPrev, message];
          });
          scrollToBottom();
        } else {
          console.log('Message is for different chat, ignoring');
        }
      };

      const handleNotification = (notification) => {
        console.log('Received notification:', notification);
        // Refresh chats when notification arrives
        fetchChats();
      };

      socket.on('new_message', handleGlobalMessage);
      socket.on('new_notification', handleNotification);

      return () => {
        socket.off('new_message', handleGlobalMessage);
        socket.off('new_notification', handleNotification);
      };
    }
  }, [socket, chatId, fetchChats]);

  useEffect(() => {
    if (chatId) {
      fetchChatDetails(chatId);
      fetchMessages(chatId);
      if (socket && connected) {
        console.log('Joining chat room:', chatId);
        socket.emit('join_chat', chatId);
      }
    }
  }, [chatId, socket, connected, fetchChats]);

  // Polling fallback - check for new messages every 2 seconds if socket not connected
  useEffect(() => {
    if (chatId && (!socket || !connected)) {
      const interval = setInterval(() => {
        fetchMessages(chatId);
        fetchChats();
      }, 2000);
      
      return () => clearInterval(interval);
    }
  }, [chatId, socket, connected, fetchChats]);

  useEffect(() => {
    if (socket && chatId && connected) {
      // Listen for typing indicator
      const handleTyping = (data) => {
        console.log('User typing:', data);
        // TODO: Show typing indicator in UI
      };

      // Listen for message sent confirmation
      const handleMessageSent = (data) => {
        console.log('Message sent confirmation:', data);
        // Replace optimistic message with real one
        if (data.messageId && chatId) {
          // Small delay to ensure message is saved in DB
          setTimeout(() => {
            fetchMessages(chatId);
          }, 500);
          fetchChats();
        }
      };

      // Listen for connection confirmation
      socket.on('joined_chat', (joinedChatId) => {
        console.log('Successfully joined chat:', joinedChatId);
        if (joinedChatId === chatId) {
          fetchMessages(chatId);
        }
      });

      socket.on('user_typing', handleTyping);
      socket.on('message_sent', handleMessageSent);

      return () => {
        socket.off('joined_chat');
        socket.off('user_typing', handleTyping);
        socket.off('message_sent', handleMessageSent);
      };
    }
  }, [socket, chatId, connected, fetchChats]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Mark messages as read on view
    if (messages?.length && chatId) {
      const unread = messages.filter(m => !m.readBy?.some(r => (r.user?._id || r.user) === (user?._id)));
      unread.slice(-20).forEach(m => {
        axios.put(`/api/messages/${m._id}/read`).catch(() => {});
      });
    }
  }, [messages, chatId, user]);

  const fetchChatDetails = async (id) => {
    try {
      const response = await axios.get(`/api/chat/${id}`);
      setSelectedChat(response.data);
    } catch (error) {
      console.error('Error fetching chat details:', error);
    }
  };

  const fetchMessages = async (id) => {
    try {
      const response = await axios.get(`/api/messages/${id}`);
      setMessages(response.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get('/api/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const handleCreateChat = async (userId) => {
    try {
      const response = await axios.post('/api/chat', { userId });
      navigate(`/chat/${response.data._id}`);
      setShowUserList(false);
      fetchChats();
    } catch (error) {
      console.error('Error creating chat:', error);
    }
  };

  const handleCreateGroupChat = async () => {
    if (!groupName.trim() || selectedGroupUserIds.length < 2) {
      alert('Group needs a name and at least 2 participants');
      return;
    }
    try {
      const payload = {
        name: groupName.trim(),
        participants: selectedGroupUserIds,
        chatType: 'group'
      };
      const res = await axios.post('/api/chat/group', payload);
      setShowGroupModal(false);
      setGroupName('');
      setSelectedGroupUserIds([]);
      fetchChats();
      navigate(`/chat/${res.data._id}`);
    } catch (err) {
      console.error('Create group error:', err);
      alert(err.response?.data?.message || 'Failed to create group');
    }
  };

  const handleFileUpload = async (file) => {
    if (!chatId || !file) return;
    
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', file.name);
      formData.append('type', 'file');
      formData.append('description', `File shared in chat`);
      formData.append('category', 'other');
      formData.append('isPublic', 'false');
      
      // Upload file to resources endpoint
      const resourceResponse = await axios.post('/api/resources', formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const resource = resourceResponse.data;
      
      // Send message with file link (use filename only, no emoji prefix)
      const messageContent = newMessage.trim() || `📎 ${resource.fileName || resource.title}`;
      const fileUrl = resource.url || resource.fileUrl || `/uploads/${resource.fileName}`;
      const fileName = resource.fileName || resource.title;
      
      if (socket && connected) {
        socket.emit('send_message', {
          chatId,
          content: messageContent,
          messageType: 'file',
          fileUrl: fileUrl,
          fileName: fileName
        });
        // Optimistically add message
        const optimisticMessage = {
          _id: 'temp_file_' + Date.now(),
          sender: { _id: user?._id, name: user?.name, email: user?.email, role: user?.role },
          chat: chatId,
          content: messageContent,
          messageType: 'file',
          fileUrl: fileUrl,
          fileName: fileName,
          createdAt: new Date().toISOString()
        };
        setMessages((prev) => [...prev, optimisticMessage]);
        scrollToBottom();
      } else {
        const response = await axios.post('/api/messages', {
          chatId,
          content: messageContent,
          messageType: 'file',
          fileUrl: fileUrl,
          fileName: fileName
        });
        setMessages((prev) => {
          if (prev.some(m => m._id === response.data._id)) {
            return prev;
          }
          return [...prev, response.data];
        });
        scrollToBottom();
        fetchChats();
      }
      
      // Clear file selection and text input
      setSelectedFile(null);
      setNewMessage(''); // Clear text input too
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Error uploading file:', error);
      console.error('Error details:', error.response?.data || error.message);
      alert(`Failed to upload file: ${error.response?.data?.message || error.message}. Please try again.`);
    } finally {
      setUploading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if ((!newMessage.trim() && !selectedFile) || !chatId) return;

    // Handle file upload first if file is selected
    if (selectedFile) {
      await handleFileUpload(selectedFile);
      // Continue to send text message if there's text, otherwise return
      if (!newMessage.trim()) return;
    }

    const messageContent = newMessage.trim();
    if (!messageContent) return;

    setNewMessage(''); // Clear input immediately for better UX

    try {
      if (socket && connected) {
        // Send via Socket.IO
        socket.emit('send_message', {
          chatId,
          content: messageContent,
          messageType: 'text'
        });
        // Optimistically add message to UI
        const optimisticMessage = {
          _id: 'temp_' + Date.now(),
          sender: { _id: user?._id, name: user?.name, email: user?.email, role: user?.role },
          chat: chatId,
          content: messageContent,
          messageType: 'text',
          createdAt: new Date().toISOString()
        };
        setMessages((prev) => [...prev, optimisticMessage]);
        scrollToBottom();
      } else {
        // Fallback to HTTP
        const response = await axios.post('/api/messages', {
          chatId,
          content: messageContent,
          messageType: 'text'
        });
        // Add the new message to the list
        setMessages((prev) => {
          if (prev.some(m => m._id === response.data._id)) {
            return prev;
          }
          return [...prev, response.data];
        });
        scrollToBottom();
        fetchChats(); // Update chat list
      }
    } catch (error) {
      console.error('Error sending message:', error);
      // Restore message on error
      setNewMessage(messageContent);
      alert('Failed to send message. Please try again.');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getChatName = (chat) => {
    if (chat.isGroupChat) return chat.name;
    const otherUser = chat.participants?.find(p => p._id !== user?._id);
    return otherUser?.name || 'Chat';
  };

  return (
    <>
      <Navbar />
      <div className="flex h-[calc(100vh-64px)]">
        {/* Sidebar - Chat List */}
        <div className="w-1/4 border-r border-gray-200 bg-white overflow-y-auto">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Chats</h2>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowGroupModal(true)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                  title="New Group"
                >
                  <FiUsers className="h-5 w-5" />
                </button>
                <button
                  onClick={() => setShowUserList(!showUserList)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                  title="New Chat"
                >
                  <FiPlus className="h-5 w-5" />
                </button>
              </div>
            </div>
            {showUserList && (
              <div className="mb-4 space-y-2 max-h-60 overflow-y-auto">
                {users.map((u) => (
                  <button
                    key={u._id}
                    onClick={() => handleCreateChat(u._id)}
                    className="w-full text-left p-2 hover:bg-gray-100 rounded-lg flex items-center space-x-2"
                  >
                    <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-white text-sm">
                      {u.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{u.name}</p>
                      <p className="text-xs text-gray-500">{u.role}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="divide-y divide-gray-200">
            {chats.map((chat) => {
              const lastMsg = chat.lastMessage;
              const isUnread = lastMsg && !lastMsg.readBy?.some(r => (r.user?._id || r.user) === (user?._id));
              return (
              <button
                key={chat._id}
                onClick={() => navigate(`/chat/${chat._id}`)}
                className={`w-full text-left p-4 hover:bg-gray-50 ${
                  chat._id === chatId ? 'bg-primary-50 border-l-4 border-primary-600' : ''
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center text-white relative">
                    {chat.isGroupChat ? <FiUsers /> : getChatName(chat).charAt(0).toUpperCase()}
                    {isUnread && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></span>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate flex items-center gap-2">
                      {getChatName(chat)}
                      {isUnread && <span className="text-xs text-red-600">new</span>}
                    </p>
                    <p className="text-sm text-gray-500 truncate">
                      {lastMsg?.content || 'No messages'}
                    </p>
                  </div>
                </div>
              </button>
            )})}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col">
          {selectedChat ? (
            <>
              {/* Chat Header */}
              <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {getChatName(selectedChat)}
                  </h3>
                  {selectedChat.isGroupChat && (
                    <p className="text-sm text-gray-600">
                      {selectedChat.participants?.length} participants
                    </p>
                  )}
                </div>
                {selectedChat.isGroupChat && (selectedChat.createdBy?._id === (user?._id)) && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const name = prompt('Enter new group name', selectedChat.name || '') || '';
                        if (!name.trim()) return;
                        try {
                          const res = await axios.put(`/api/chat/group/${selectedChat._id}`, { name: name.trim() });
                          setSelectedChat(res.data);
                          fetchChats();
                        } catch (e) {
                          alert(e.response?.data?.message || 'Failed to rename group');
                        }
                      }}
                      className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const addId = prompt('Enter user ID to add');
                        if (addId) {
                          try {
                            await axios.post(`/api/chat/${selectedChat._id}/participants`, { userId: addId });
                            fetchChatDetails(selectedChat._id);
                            fetchChats();
                          } catch (e) {
                            alert(e.response?.data?.message || 'Failed to add user');
                          }
                        }
                      }}
                      className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
                    >
                      Add user
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const removeId = prompt('Enter user ID to remove');
                        if (removeId) {
                          try {
                            await axios.delete(`/api/chat/${selectedChat._id}/participants/${removeId}`);
                            fetchChatDetails(selectedChat._id);
                            fetchChats();
                          } catch (e) {
                            alert(e.response?.data?.message || 'Failed to remove user');
                          }
                        }
                      }}
                      className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
                    >
                      Remove user
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm('Delete this group?')) return;
                        try {
                          await axios.delete(`/api/chat/${selectedChat._id}`);
                          navigate('/chat');
                          fetchChats();
                        } catch (e) {
                          alert(e.response?.data?.message || 'Failed to delete group');
                        }
                      }}
                      className="px-3 py-1 text-sm border border-red-300 text-red-700 rounded hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                {messages.map((message) => (
                  <div
                    key={message._id}
                    className={`flex ${
                      message.sender?._id === user?._id ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        message.sender?._id === user?._id
                          ? 'bg-primary-600 text-white'
                          : 'bg-white text-gray-900 border border-gray-200'
                      }`}
                    >
                      {message.sender?._id !== user?._id && (
                        <p className="text-xs font-semibold mb-1">
                          {message.sender?.name}
                        </p>
                      )}
                      {message.messageType === 'file' ? (
                        <div className="space-y-2">
                          <div className="flex items-center space-x-2">
                            <FiPaperclip className="h-4 w-4" />
                            <span className="text-sm font-medium">
                              {message.fileName || 'File'}
                            </span>
                          </div>
                          <a
                            href={`http://localhost:5000${message.fileUrl}`}
                            download={message.fileName || 'file'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-block px-3 py-1.5 rounded text-xs font-medium underline ${
                              message.sender?._id === user?._id
                                ? 'bg-white bg-opacity-20 hover:bg-opacity-30 text-white'
                                : 'bg-primary-100 hover:bg-primary-200 text-primary-700'
                            }`}
                            onClick={async (e) => {
                              e.stopPropagation();
                              // Try to download via API if needed for auth
                              try {
                                const fileUrl = message.fileUrl;
                                if (fileUrl.includes('/uploads/')) {
                                  // Download via axios with auth token
                                  const response = await axios.get(`http://localhost:5000${fileUrl}`, {
                                    responseType: 'blob',
                                    headers: {
                                      'Authorization': `Bearer ${localStorage.getItem('token')}`
                                    }
                                  });
                                  const url = window.URL.createObjectURL(new Blob([response.data]));
                                  const link = document.createElement('a');
                                  link.href = url;
                                  link.setAttribute('download', message.fileName || 'file');
                                  document.body.appendChild(link);
                                  link.click();
                                  link.remove();
                                  window.URL.revokeObjectURL(url);
                                }
                              } catch (err) {
                                console.error('Download error:', err);
                                // Fallback to direct link
                              }
                            }}
                          >
                            📥 Download File
                          </a>
                          {message.content && !message.content.includes('📎') && (
                            <p className="text-sm mt-1">{message.content}</p>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm">{message.content}</p>
                      )}
                      <p className="text-xs mt-1 opacity-70">
                        {new Date(message.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form onSubmit={handleSendMessage} className="bg-white border-t border-gray-200 p-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setSelectedFile(file);
                      // Don't auto-upload, just select the file
                    }
                  }}
                  accept="image/*,application/pdf,.doc,.docx,.txt"
                />
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Attach File"
                  >
                    <FiPaperclip className="h-5 w-5 text-gray-600" />
                  </button>
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage(e);
                      }
                    }}
                    placeholder={selectedFile ? `File selected: ${selectedFile.name} - Type message or press Send` : "Type a message..."}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                  <button
                    type="submit"
                    disabled={(!newMessage.trim() && !selectedFile) || uploading}
                    className="p-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    title={selectedFile ? `Send ${selectedFile.name}` : 'Send message'}
                  >
                    {uploading ? (
                      <span className="text-xs">Uploading...</span>
                    ) : (
                      <FiSend className="h-5 w-5" />
                    )}
                  </button>
                </div>
                {selectedFile && (
                  <div className="mt-2 flex items-center justify-between bg-blue-50 p-2 rounded">
                    <span className="text-xs text-blue-700 flex items-center">
                      <FiPaperclip className="h-4 w-4 mr-1" />
                      {selectedFile.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = '';
                        }
                      }}
                      className="text-xs text-blue-700 hover:text-blue-900"
                    >
                      Remove
                    </button>
                  </div>
                )}
                {!connected && socket && (
                  <p className="text-xs text-yellow-600 mt-2 flex items-center">
                    <span className="w-2 h-2 bg-yellow-500 rounded-full mr-2 animate-pulse"></span>
                    Connecting... Messages will be sent via HTTP until connected.
                  </p>
                )}
                {connected && (
                  <p className="text-xs text-green-600 mt-2 flex items-center">
                    <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                    Connected - Real-time messaging active
                  </p>
                )}
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
              <div className="text-center">
                <FiUsers className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Select a chat to start messaging</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Group Modal */}
      {showGroupModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg mx-4">
            <h3 className="text-xl font-semibold mb-4">Create Group</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Group name</label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="e.g., Project Team A"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select participants</label>
                <div className="max-h-64 overflow-y-auto border rounded-lg divide-y">
                  {users
                    .filter(u => u._id !== user?._id)
                    .map(u => {
                      const checked = selectedGroupUserIds.includes(u._id);
                      return (
                        <label key={u._id} className="flex items-center p-2 cursor-pointer hover:bg-gray-50">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedGroupUserIds(prev => [...prev, u._id]);
                              } else {
                                setSelectedGroupUserIds(prev => prev.filter(id => id !== u._id));
                              }
                            }}
                            className="mr-3"
                          />
                          <div className="flex items-center space-x-2">
                            <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-white text-sm">
                              {u.name?.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-sm">{u.name}</p>
                              <p className="text-xs text-gray-500">{u.role}</p>
                            </div>
                          </div>
                        </label>
                      );
                    })}
                </div>
                <p className="text-xs text-gray-500 mt-1">Pick at least two users</p>
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => { setShowGroupModal(false); setGroupName(''); setSelectedGroupUserIds([]); }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateGroupChat}
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  Create Group
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Chat;

