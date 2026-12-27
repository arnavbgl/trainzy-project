import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useClerk, useUser } from '@clerk/clerk-react';
import ApiService from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import analyticsService from '../services/analytics';

const PaymentPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useUser();
  const clerk = useClerk();
  const { trainer, booking } = location.state || {};
  
  const [loading, setLoading] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('online');
  const [paymentConfig, setPaymentConfig] = useState({
    platformFeePercent: 0,
    gstPercent: 18
  });
  


  // Fetch payment configuration
  useEffect(() => {
    const fetchPaymentConfig = async () => {
      try {
        const response = await ApiService.getPaymentConfig();
        if (response.success) {
          setPaymentConfig(response.data);
        }
      } catch (error) {
        console.error('Error fetching payment config:', error);
        // Use default values if fetch fails
      }
    };

    fetchPaymentConfig();
  }, []);

  useEffect(() => {
    if (!user) {
      toast.error('Please login to continue with payment', {
        duration: 4000,
        position: 'top-right',
      });
      navigate('/login');
    }
  }, [user, navigate]);

  // If there's no booking data, redirect to trainers page
  if (!trainer || !booking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-gray-600 mb-4">No booking information found</p>
          <button 
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            onClick={() => navigate('/trainers')}
          >
            Go to Trainers
          </button>
        </div>
      </div>
    );
  }

  // Calculate amounts using dynamic config
  const rawSessionFee = booking?.servicePrice || booking?.price || trainer?.price || 1500;
  const sessionFee = parseFloat(rawSessionFee) || 1500;
  const platformFee = Math.round(sessionFee * (paymentConfig.platformFeePercent / 100));
  const gst = Math.round(platformFee * (paymentConfig.gstPercent / 100)); // GST is on platform fee
  const totalAmount = sessionFee + platformFee + gst;

  const handlePayment = async () => {
    if (!user || !clerk) {
      toast.error('Please login to continue with payment', {
        duration: 4000,
        position: 'top-right',
      });
      navigate('/login');
      return;
    }



    try {
      setLoading(true);
      
      // Track payment initiation
      analyticsService.trackEvent('payment_initiated', {
        trainer_id: trainer._id || trainer.id,
        amount: sessionFee,
        payment_method: selectedPaymentMethod,
        service_type: booking.service || 'personal',
        category: 'conversion'
      });
      
      // Token getter is already set in UserContext - no need to override it

      // Handle cash payment - create booking directly without payment processing
      // COMMENTED OUT: Cash payment method temporarily disabled
      /*
      if (selectedPaymentMethod === 'cash') {
          trainer: trainer,
          trainerKeys: Object.keys(trainer || {}),
          trainerId: booking.trainerId || trainer._id || trainer.id,
          booking: booking,
          sessionFee: sessionFee,
          sessionFeeType: typeof sessionFee
        });
        
        // Extract trainerId from multiple possible sources
        const trainerId = booking.trainerId || 
                          trainer._id || 
                          trainer.id ||
                          trainer.trainerId;
                          
        if (!trainerId) {
          toast.error('Trainer information is missing. Please try again.', {
            duration: 4000,
            position: 'top-right',
          });
          setLoading(false);
          return;
        }

        const bookingData = {
          trainerId: trainerId,
          sessionDate: booking.date,
          timeSlot: booking.timeSlot,
          location: booking.location || 'Online',
          service: booking.service || 'personal',
          sessionType: booking.sessionType || 'Individual',
          amount: sessionFee,
          paymentMethod: 'cash',
          paymentStatus: 'pending'
        };
        

        const bookingResponse = await ApiService.createBooking(bookingData);

        if (bookingResponse.success) {
          // Track successful booking completion
          analyticsService.trackBookingComplete(
            trainerId,
            booking.service || 'personal',
            sessionFee
          );
          
          toast.success('Booking confirmed! You can pay in cash during your session.', {
            duration: 4000,
            position: 'top-right',
          });
          navigate('/profile/sessions');
        } else {
          throw new Error(bookingResponse.message || 'Failed to create booking');
        }
        return;
      }
      */
      // Create order on backend for online payments
      const orderData = {
        trainerId: trainer.trainerId || trainer.id,
        sessionDate: booking.date,
        timeSlot: booking.timeSlot,
        location: booking.location || 'Online',
        service: booking.service || 'personal',
        sessionType: booking.sessionType || 'Individual',
        amount: sessionFee
      };

      const orderResponse = await ApiService.createPaymentOrder(orderData);

      if (!orderResponse.success) {
        throw new Error(orderResponse.message || 'Failed to create order');
      }

      const { orderId, amount, currency, key, bookingData } = orderResponse.data;

      // Configure Razorpay options
      const options = {
        key: key,
        amount: amount * 100, // Amount in paise
        currency: currency,
        name: 'Trainzy',
        description: `Training Session with ${trainer.name}`,
        order_id: orderId,
        handler: async function (response) {
          try {
            // Verify payment on backend
            const verifyData = {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              bookingData: bookingData
            };

            const verifyResponse = await ApiService.verifyPayment(verifyData);

            if (verifyResponse.success) {
              // Track successful booking completion
              analyticsService.trackBookingComplete(
                trainer._id || trainer.id,
                booking.service || 'personal',
                sessionFee
              );
              
              toast.success('Payment successful! Your session has been booked.', {
                duration: 4000,
                position: 'top-right',
              });
              navigate('/profile/sessions');
            } else {
              throw new Error('Payment verification failed');
            }
          } catch (error) {
            console.error('Payment verification error:', error);
            
            // Track payment failure
            analyticsService.trackEvent('payment_failed', {
              trainer_id: trainer._id || trainer.id,
              amount: sessionFee,
              error: error.message,
              category: 'conversion'
            });
            
            toast.error('Payment verification failed. Please contact support.', {
              duration: 4000,
              position: 'top-right',
            });
          }
        },
        prefill: {
          name: `${user.firstName} ${user.lastName}`,
          email: user.emailAddresses[0]?.emailAddress || user.email,
          contact: user.phone || '8888888888' // Only use phone from database
        },
        notes: {
          trainer_id: trainer._id || trainer.id,
          session_date: booking.date,
          time_slot: booking.timeSlot
        },
        theme: {
          color: '#2563eb'
        },
        method: {
          card: true,
          upi: true,
          netbanking: true,
          wallet: true
        },
        modal: {
          ondismiss: function() {
            setLoading(false);
          }
        }
      };

      // Open Razorpay checkout
      const rzp = new window.Razorpay(options);
      rzp.open();

    } catch (error) {
      console.error('Payment error:', error);
      
      // Handle authentication errors specifically
      if (error.message && error.message.includes('Authentication failed')) {
        toast.error('Session expired. Please refresh the page and try again.', {
          duration: 6000,
          position: 'top-right',
        });
        // Optionally force a page refresh after a short delay
        setTimeout(() => {
          window.location.reload();
        }, 3000);
      } else if (error.message && error.message.includes('token')) {
        toast.error('Authentication issue. Please refresh and try again.', {
          duration: 6000,
          position: 'top-right',
        });
      } else {
        toast.error(error.message || 'Payment failed. Please try again.', {
          duration: 4000,
          position: 'top-right',
        });
      }
      
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <Toaster />
      <div className="container mx-auto px-4 max-w-3xl">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100">
          {/* Header */}
          <div className="bg-gradient-to-r from-green-600 to-blue-600 text-white p-8">
            <h1 className="text-3xl font-bold mb-2">Complete Your Payment</h1>
            <p className="text-green-100 text-lg">Secure payment powered by Razorpay</p>
          </div>
          
          {/* Booking Summary */}
          <div className="p-8 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Booking Summary</h2>
            
            <div className="flex items-center mb-8 p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-xl border border-green-100">
              <div className="w-20 h-20 rounded-full overflow-hidden mr-6 border-2 border-white shadow-lg">
                <img 
                  src={trainer.photo || trainer.profilePicture || 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'} 
                  alt={trainer.name} 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900">{trainer.name}</h3>
                <p className="text-gray-600 mb-2">{trainer.specialization || 'Personal Trainer'}</p>
                <div className="flex items-center">
                  <svg className="w-4 h-4 text-yellow-400 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  <span className="text-sm font-medium text-gray-700">{trainer.rating > 0 ? trainer.rating.toFixed(1) : '4.2'}</span>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <p className="text-gray-500 text-sm font-medium mb-1">Service</p>
                <p className="font-semibold text-gray-900">
                  {booking.service === 'personal' ? 'Personal Training' : 
                   booking.service === 'group' ? 'Group Training' : 
                   booking.service === 'online' ? 'Online Training' : 'Personal Training'}
                </p>
              </div>
              
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <p className="text-gray-500 text-sm font-medium mb-1">Date</p>
                <p className="font-semibold text-gray-900">
                  {new Date(booking.date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric'
                  })}
                </p>
              </div>
              
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <p className="text-gray-500 text-sm font-medium mb-1">Time</p>
                <p className="font-semibold text-gray-900">{booking.timeSlot}</p>
              </div>
              
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <p className="text-gray-500 text-sm font-medium mb-1">Location</p>
                <p className="font-semibold text-gray-900">{booking.location}</p>
                {booking.service === 'online' && (
                  <p className="text-xs text-blue-600 mt-1">Video call session</p>
                )}
              </div>
            </div>
          </div>
          
          {/* Payment Details */}
          <div className="p-8 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Payment Details</h2>
            
            <div className="bg-gray-50 rounded-xl p-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-700 font-medium">Session Fee</span>
                  <span className="font-semibold text-gray-900 text-lg">₹{sessionFee}</span>
                </div>
                
                {/* Only show Platform Fee if > 0% */}
                {paymentConfig.platformFeePercent > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 font-medium">
                      Platform Fee ({paymentConfig.platformFeePercent}%)
                    </span>
                    <span className="font-semibold text-gray-900 text-lg">₹{platformFee}</span>
                  </div>
                )}
                
                {/* Only show GST if Platform Fee > 0% */}
                {paymentConfig.platformFeePercent > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700 font-medium">GST ({paymentConfig.gstPercent}% of Platform Fee)</span>
                    <span className="font-semibold text-gray-900 text-lg">₹{gst}</span>
                  </div>
                )}
                
                <div className="pt-4 border-t-2 border-gray-300 flex justify-between items-center">
                  <span className="font-bold text-gray-900 text-lg">Total Amount</span>
                  <span className="font-bold text-2xl text-green-600">
                    ₹{totalAmount}
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Payment Method */}
          <div className="p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Select Payment Method</h2>
            
            <div className="space-y-4">
              <div className="border-2 border-green-300 rounded-xl p-5 flex items-center cursor-pointer bg-green-50 hover:bg-green-100 transition-colors">
                <input 
                  type="radio" 
                  id="online" 
                  name="paymentMethod" 
                  className="mr-4 w-5 h-5 text-green-600"
                  defaultChecked
                  onChange={(e) => setSelectedPaymentMethod('online')}
                />
                <div className="flex items-center flex-1">
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center mr-4">
                    <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                      <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <label htmlFor="online" className="flex-1 cursor-pointer">
                    <div className="font-semibold text-gray-900 text-lg">Online Payment</div>
                    <div className="text-sm text-gray-600">UPI, Credit/Debit Cards, Net Banking, Wallets</div>
                  </label>
                </div>
              </div>

              {/* COMMENTED OUT: Cash payment option temporarily disabled */}
              {/*
              <div className="border-2 border-gray-200 rounded-xl p-5 flex items-center cursor-pointer hover:border-green-300 hover:bg-green-50 transition-colors">
                <input 
                  type="radio" 
                  id="cash" 
                  name="paymentMethod" 
                  className="mr-4 w-5 h-5 text-green-600"
                  onChange={(e) => setSelectedPaymentMethod('cash')}
                />
                <div className="flex items-center flex-1">
                  <div className="w-10 h-10 bg-orange-600 rounded-full flex items-center justify-center mr-4">
                    <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 4a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2H4zm6 10a2 2 0 100-4 2 2 0 000 4z" />
                    </svg>
                  </div>
                  <label htmlFor="cash" className="flex-1 cursor-pointer">
                    <div className="font-semibold text-gray-900 text-lg">Cash</div>
                    <div className="text-sm text-gray-600">Pay in cash during your session</div>
                  </label>
                </div>
              </div>
              */}
            </div>
            

            
            <div className="mt-8">
              <button 
                className={`w-full py-4 text-xl rounded-xl font-bold transition-all duration-200 shadow-lg hover:shadow-xl ${
                  loading 
                    ? 'bg-gray-400 cursor-not-allowed text-white' 
                    : 'bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white transform hover:scale-105'
                }`}
                onClick={handlePayment}
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white mr-3"></div>
                    Processing...
                  </div>
                ) : (
                  // selectedPaymentMethod === 'cash' ? 'Confirm Booking' : // COMMENTED OUT: Cash payment disabled
                  `Pay ₹${totalAmount}`
                )}
              </button>
              <p className="text-center text-gray-500 text-sm mt-6">
                🔒 Secure payment • By proceeding, you agree to our Terms of Service and Privacy Policy
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;
