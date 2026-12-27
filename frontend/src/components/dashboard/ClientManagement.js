import React, { useState, useEffect } from 'react';
import useAuthenticatedApi from '../../hooks/useAuthenticatedApi';

const ClientManagement = () => {
  const { apiService, isAuthenticated } = useAuthenticatedApi();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      fetchClientsData();
    }
  }, [isAuthenticated]);

  const fetchClientsData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiService.getTrainerClients();
      
      if (response.success) {
        const clientsData = response.data.map(client => ({
          id: client._id,
          name: client.name,
          email: client.email,
          phone: client.phone || 'Not provided',
          joinDate: new Date(client.joinDate).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          }),
          totalSessions: client.totalSessions,
          lastSession: new Date(client.lastSession).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          }),
          status: client.status,
          avatar: getClientAvatar(client.name)
        }));
        setClients(clientsData);
      } else {
        setError('Failed to load clients data');
        setClients([]);
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
      setError('Failed to load clients data');
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  const getClientAvatar = (name) => {
    const avatars = ['👨‍💼', '👩‍💼', '👨‍💻', '👩‍🎓', '👨‍🎨', '👩‍🚀'];
    if (!name) return avatars[0];
    return avatars[name.charCodeAt(0) % avatars.length];
  };

  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Client Management</h1>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Client Management</h1>
        </div>
        <div className="text-center py-12">
          <div className="text-red-500 text-lg mb-4">{error}</div>
          <button 
            onClick={fetchClientsData}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Client Management</h1>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl shadow-md">
        <input
          type="text"
          placeholder="Search clients by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Client Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">👥</span>
            <div>
              <h3 className="text-2xl font-bold text-gray-900">{clients.length}</h3>
              <p className="text-sm text-gray-600">Total Clients</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">✅</span>
            <div>
              <h3 className="text-2xl font-bold text-green-600">
                {clients.filter(c => c.status === 'active').length}
              </h3>
              <p className="text-sm text-gray-600">Active Clients</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">📊</span>
            <div>
              <h3 className="text-2xl font-bold text-blue-600">
                {clients.reduce((sum, c) => sum + c.totalSessions, 0)}
              </h3>
              <p className="text-sm text-gray-600">Total Sessions</p>
            </div>
          </div>
        </div>
      </div>

      {/* Client List */}
      <div className="bg-white rounded-2xl shadow-md overflow-hidden">
        <div className="p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">Client List</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Sessions</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Last Session</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Status</th>
                {/* <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th> */}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredClients.map((client) => (
                <tr key={client.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{client.avatar}</span>
                      <div>
                        <div className="font-medium text-gray-900">{client.name}</div>
                        <div className="text-sm text-gray-500">Joined {client.joinDate}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900">{client.email}</div>
                    <div className="text-sm text-gray-500">{client.phone}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium text-gray-900">{client.totalSessions}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-900">{client.lastSession}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      client.status === 'active' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {client.status}
                    </span>
                  </td>
                  {/* <td className="px-6 py-4">
                    <div className="flex space-x-2">
                      <button className="text-blue-600 hover:text-blue-800 text-sm">View</button>
                      <button className="text-green-600 hover:text-green-800 text-sm">Message</button>
                      <button className="text-purple-600 hover:text-purple-800 text-sm">Schedule</button>
                    </div>
                  </td> */}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ClientManagement;