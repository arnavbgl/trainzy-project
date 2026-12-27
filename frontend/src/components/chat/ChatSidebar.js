import React, { useState } from 'react';

const ChatSidebar = ({ chat, otherParticipant, onClose }) => {
  const [activeTab, setActiveTab] = useState('attachments');

  if (!chat || !otherParticipant) {
    return null;
  }

  const getDisplayName = (participant) => {
    return participant?.name || 'Unknown User';
  };

  const getDisplayImage = (participant) => {
    return participant?.imageUrl || participant?.profileImageUrl || generateDefaultAvatar(participant);
  };

  const generateDefaultAvatar = (participant) => {
    const name = getDisplayName(participant) || 'Unknown User';
    const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    
    const colors = [
      '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
      '#F97316', '#06B6D4', '#84CC16', '#EC4899', '#6366F1'
    ];
    const colorIndex = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
    const backgroundColor = colors[colorIndex];
    
    const svg = `
      <svg width="120" height="120" xmlns="http://www.w3.org/2000/svg">
        <circle cx="60" cy="60" r="60" fill="${backgroundColor}"/>
        <text x="60" y="75" text-anchor="middle" fill="white" font-family="Arial, sans-serif" font-size="36" font-weight="bold">
          ${initials}
        </text>
      </svg>
    `;
    
    return `data:image/svg+xml;base64,${btoa(svg)}`;
  };

  const mockAttachments = [
    {
      id: 1,
      name: 'Interesting file.doc',
      size: '7.5 MB',
      type: 'document',
      timestamp: '11:15 AM',
      version: '3.2.2.22'
    },
    {
      id: 2,
      name: 'Frame to frame.pdf',
      size: '7.5 MB',
      type: 'pdf',
      timestamp: '11:15 AM',
      version: '3.2.2.22'
    },
    {
      id: 3,
      name: 'Project of wall.ppt',
      size: '7.5 MB',
      type: 'presentation',
      timestamp: '11:15 AM',
      version: '3.2.2.22'
    },
    {
      id: 4,
      name: 'Catch you later.xls',
      size: '7.5 MB',
      type: 'spreadsheet',
      timestamp: '11:15 AM',
      version: '3.2.2.22'
    }
  ];

  const mockMembers = [
    {
      id: 1,
      name: 'Joe MD',
      avatar: generateDefaultAvatar({name: 'Joe MD'}),
      isOnline: true
    },
    {
      id: 2,
      name: 'Riya',
      avatar: generateDefaultAvatar({name: 'Riya'}),
      isOnline: false
    },
    {
      id: 3,
      name: 'Rayan',
      avatar: generateDefaultAvatar({name: 'Rayan'}),
      isOnline: true
    },
    {
      id: 4,
      name: 'Dhakshan',
      avatar: generateDefaultAvatar({name: 'Dhakshan'}),
      isOnline: false
    }
  ];

  const getFileIcon = (type) => {
    switch (type) {
      case 'document':
        return (
          <div className="w-8 h-8 bg-blue-100 rounded flex items-center justify-center">
            <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
            </svg>
          </div>
        );
      case 'pdf':
        return (
          <div className="w-8 h-8 bg-red-100 rounded flex items-center justify-center">
            <svg className="w-4 h-4 text-red-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
            </svg>
          </div>
        );
      case 'presentation':
        return (
          <div className="w-8 h-8 bg-orange-100 rounded flex items-center justify-center">
            <svg className="w-4 h-4 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" clipRule="evenodd" />
            </svg>
          </div>
        );
      case 'spreadsheet':
        return (
          <div className="w-8 h-8 bg-green-100 rounded flex items-center justify-center">
            <svg className="w-4 h-4 text-green-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" clipRule="evenodd" />
            </svg>
          </div>
        );
      default:
        return (
          <div className="w-8 h-8 bg-gray-100 rounded flex items-center justify-center">
            <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
            </svg>
          </div>
        );
    }
  };

  return (
    <div className="w-80 bg-white border-l border-gray-200 h-full flex flex-col">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="text-center">
          <img
            src={getDisplayImage(otherParticipant)}
            alt={getDisplayName(otherParticipant)}
            className="w-24 h-24 rounded-full mx-auto mb-4 object-cover"
            onError={(e) => {
              if (!e.target.src.startsWith('data:')) {
                e.target.src = generateDefaultAvatar(otherParticipant);
              }
            }}
          />
          <h2 className="text-xl font-semibold text-gray-900 mb-1">
            {getDisplayName(otherParticipant)}
          </h2>
          <p className="text-sm text-gray-500">
            @{getDisplayName(otherParticipant).toLowerCase().replace(' ', '')}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('attachments')}
          className={`flex-1 py-3 px-4 text-sm font-medium ${
            activeTab === 'attachments'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Attachments
          <span className="ml-2 bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
            {mockAttachments.length}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('members')}
          className={`flex-1 py-3 px-4 text-sm font-medium ${
            activeTab === 'members'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Members
          <span className="ml-2 bg-gray-100 text-gray-600 px-2 py-1 rounded-full text-xs">
            {mockMembers.length}
          </span>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'attachments' && (
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm text-gray-600">View all</span>
            </div>
            <div className="space-y-3">
              {mockAttachments.map((attachment) => (
                <div key={attachment.id} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg">
                  {getFileIcon(attachment.type)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {attachment.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {attachment.size} {attachment.version}, {attachment.timestamp}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'members' && (
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <button className="flex items-center space-x-2 text-blue-600 text-sm font-medium">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                <span>Add Member</span>
              </button>
            </div>
            <div className="space-y-3">
              {mockMembers.map((member) => (
                <div key={member.id} className="flex items-center space-x-3">
                  <div className="relative">
                    <img
                      src={member.avatar}
                      alt={member.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    {member.isOnline && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{member.name}</p>
                    <p className="text-xs text-gray-500">
                      {member.isOnline ? 'Online' : 'Offline'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatSidebar;