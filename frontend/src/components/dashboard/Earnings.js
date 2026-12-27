import React, { useState, useEffect } from 'react';
import useAuthenticatedApi from '../../hooks/useAuthenticatedApi';

const Earnings = () => {
  const { apiService, isAuthenticated } = useAuthenticatedApi();
  const [selectedPeriod, setSelectedPeriod] = useState('thisMonth');
  const [earningsData, setEarningsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      fetchEarningsData();
    }
  }, [isAuthenticated, selectedPeriod]);

  const fetchEarningsData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiService.getTrainerEarnings({ period: selectedPeriod });
      
      if (response.success) {
        setEarningsData(response.data);
      } else {
        setError('Failed to load earnings data');
        setEarningsData(null);
      }
    } catch (error) {
      console.error('Error fetching earnings:', error);
      setError('Failed to load earnings data');
      setEarningsData(null);
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (e) => {
    setSelectedPeriod(e.target.value);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Earnings</h1>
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
          <h1 className="text-2xl font-bold text-gray-900">Earnings</h1>
        </div>
        <div className="text-center py-12">
          <div className="text-red-500 text-lg mb-4">{error}</div>
          <button 
            onClick={fetchEarningsData}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const currentData = earningsData?.earnings || {
    total: 0,
    sessions: 0,
    avgPerSession: 0,
    pending: 0,
    paid: 0,
    trainerEarningsTotal: 0,
    trainerPlatformFeeTotal: 0,
    trainerPaymentPending: 0,
    trainerPaymentPaid: 0,
    trainerPaymentProcessing: 0
  };

  const recentTransactions = earningsData?.recentTransactions || [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Earnings</h1>
        <select 
          value={selectedPeriod}
          onChange={handlePeriodChange}
          className="border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="thisMonth">This Month</option>
          <option value="lastMonth">Last Month</option>
        </select>
      </div>

      {/* Earnings Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">💰</span>
            <div>
              <h3 className="text-2xl font-bold text-gray-900">₹{currentData.total.toLocaleString()}</h3>
              <p className="text-sm text-gray-600">Total Earnings</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">📊</span>
            <div>
              <h3 className="text-2xl font-bold text-blue-600">{currentData.sessions}</h3>
              <p className="text-sm text-gray-600">Sessions Completed</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">💵</span>
            <div>
              <h3 className="text-2xl font-bold text-green-600">₹{currentData.avgPerSession}</h3>
              <p className="text-sm text-gray-600">Avg per Session</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-2xl shadow-md">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">⏳</span>
            <div>
              <h3 className="text-2xl font-bold text-orange-600">₹{currentData.pending.toLocaleString()}</h3>
              <p className="text-sm text-gray-600">Pending Payments</p>
            </div>
          </div>
        </div>
      </div>

  

      {/* Payment Status */}
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Payment Breakdown</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Paid Amount</span>
              <span className="font-semibold text-green-600">₹{currentData.paid.toLocaleString()}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-500 h-2 rounded-full" 
                style={{ width: `${(currentData.paid / currentData.total) * 100}%` }}
              ></div>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Pending Amount</span>
              <span className="font-semibold text-orange-600">₹{currentData.pending.toLocaleString()}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-orange-500 h-2 rounded-full" 
                style={{ width: `${(currentData.pending / currentData.total) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-2xl shadow-md overflow-hidden">
        <div className="p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">Recent Transactions</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Client</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Service</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Total Amount</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Your Earning</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Platform Fee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Payment Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Your Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {recentTransactions.map((transaction) => (
                <tr key={transaction.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{transaction.client}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-600">{transaction.service}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-medium text-gray-900">₹{transaction.amount}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-medium text-green-700">₹{(transaction.trainerEarning || 0).toLocaleString()}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-medium text-red-600">₹{(transaction.trainerPlatformFee || 0).toLocaleString()}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-600">{transaction.date}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      transaction.status === 'paid' 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-orange-100 text-orange-800'
                    }`}>
                      {transaction.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      transaction.trainerPaymentStatus === 'paid' 
                        ? 'bg-green-100 text-green-800' 
                        : transaction.trainerPaymentStatus === 'processing'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {transaction.trainerPaymentStatus || 'pending'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Actions removed */}
    </div>
  );
};

export default Earnings;