import React, { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import ApiService from '../services/api';

const BookingModal = ({ trainer, onClose, onSubmit }) => {
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [selectedTimeSlots, setSelectedTimeSlots] = useState([]);
  const numberOfSessions = 1; // Always 1 session per booking
  const [location, setLocation] = useState('');
  const [selectedService, setSelectedService] = useState('');
  const [selectedServicePrice, setSelectedServicePrice] = useState('');
  const [availableTimeSlots, setAvailableTimeSlots] = useState([]);
  const [bookedTimeSlots, setBookedTimeSlots] = useState([]);
  const [allTimeSlots, setAllTimeSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [trainerAvailability, setTrainerAvailability] = useState(null);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  
  // Generate dates for the next 14 days, filtering out blocked days
  const availableDates = useMemo(() => {
    const dates = [];
    const today = new Date();
    

    
    for (let i = 0; i <= 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      
      const dateString = date.toISOString().split('T')[0];
      
      // Check if this date is available based on trainer availability
      let isAvailable = true;
      let reason = '';
      
      if (trainerAvailability && trainerAvailability.data) {
        const availableDate = trainerAvailability.data.availableDates.find(
          avail => avail.date === dateString
        );
        const blockedDate = trainerAvailability.data.blockedDates.find(
          blocked => blocked.date === dateString
        );
        
        if (blockedDate) {
          isAvailable = false;
          reason = blockedDate.reason || 'Not available';
        } else if (!availableDate) {
          isAvailable = false;
          reason = 'Not available';
        }
        

      }
      
      // If we don't have availability data yet, show all dates (will be filtered once data loads)
      // If we have availability data, only show available dates
      if (!trainerAvailability || isAvailable) {
        const formattedDate = date.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric'
        });
        
        dates.push({
          value: dateString,
          label: formattedDate
        });
      }
    }
    

    return dates;
  }, [trainerAvailability]);
  
  // Fetch trainer availability when modal opens
  useEffect(() => {
    const fetchTrainerAvailability = async () => {
      if (!trainer.id && !trainer._id) return;
      
      try {
        setLoadingAvailability(true);
        const trainerId = trainer.id || trainer._id;
        const today = new Date().toISOString().split('T')[0];
        const endDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        
        const response = await ApiService.getTrainerAvailability(trainerId, today, endDate);
        
        if (response.success) {
          setTrainerAvailability(response);
        } else {

          // Continue without availability filtering if API fails
          setTrainerAvailability(null);
        }
      } catch (error) {

        // Continue without availability filtering if API fails
        setTrainerAvailability(null);
      } finally {
        setLoadingAvailability(false);
      }
    };

    fetchTrainerAvailability();
  }, [trainer.id, trainer._id]);
  
  // Fetch available time slots for selected date
  const fetchAvailableTimeSlots = async (selectedDate) => {
    if (!selectedDate || !trainer.id && !trainer._id) return;
    
    try {
      setLoadingSlots(true);
      const trainerId = trainer.id || trainer._id;
      
      const response = await ApiService.getAvailableTimeSlots(trainerId, selectedDate);
      
      if (response.success) {
        setAllTimeSlots(response.data.allTimeSlots || []);
        setAvailableTimeSlots(response.data.availableSlots);
        setBookedTimeSlots(response.data.bookedSlots);

      } else {

        toast.error('Failed to load available time slots');
        // Reset to default - all slots available if API fails
        const defaultSlots = [
          '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM',
          '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM',
          '5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM'
        ];
        setAllTimeSlots(defaultSlots);
        setAvailableTimeSlots(defaultSlots);
        setBookedTimeSlots([]);
      }
    } catch (error) {

      toast.error('Could not check slot availability. All slots will be shown as available.');
      // Reset to default - all slots available if API fails
      const defaultSlots = [
        '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM',
        '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM',
        '5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM', '9:00 PM'
      ];
      setAllTimeSlots(defaultSlots);
      setAvailableTimeSlots(defaultSlots);
      setBookedTimeSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  // Fetch time slots when date changes
  useEffect(() => {
    if (date) {
      fetchAvailableTimeSlots(date);
      // Clear selected time slots when date changes
      setTimeSlot('');
      setSelectedTimeSlots([]);
    }
  }, [date, trainer.id, trainer._id]);


  

  
  const getLocationOptions = () => {

    
    const trainerLocations = trainer.trainingLocations || {};
    const locations = [];
    
    // Add trainer's gym if they offer it
    if (trainerLocations.myGym) {
      locations.push({
        id: 'my-gym',
        name: trainer.gymInfo?.name || 'Trainer\'s Gym',
        address: trainer.gymInfo?.address || '',
        isGym: true,
        membershipRequired: trainer.gymInfo?.membershipRequired || false,
        description: 'Train at the trainer\'s gym/studio'
      });
    }
    
    // Add client's home if trainer offers it
    if (trainerLocations.clientHome) {
      locations.push({
        id: 'client-home',
        name: 'Your Home',
        address: '',
        isGym: false,
        description: 'Trainer comes to your home'
      });
    }
    
    // Fallback: if no locations are set, show both options
    if (locations.length === 0) {
      return [
        {
          id: 'my-gym',
          name: trainer.gymInfo?.name || 'Trainer\'s Gym',
          address: trainer.gymInfo?.address || '',
          isGym: true,
          membershipRequired: trainer.gymInfo?.membershipRequired || false,
          description: 'Train at the trainer\'s gym/studio'
        },
        {
          id: 'client-home',
          name: 'Your Home',
          address: '',
          isGym: false,
          description: 'Trainer comes to your home'
        }
      ];
    }
    

    return locations;
  };

  const locations = getLocationOptions();
  
  // Auto-select location if only one option is available
  useEffect(() => {
    if (locations.length === 1 && !location) {
      setLocation(locations[0].id);
    }
  }, [locations, location]);
  
  // Get available services for the trainer
  const getAvailableServices = () => {
    if (!trainer.services) return [];
    
    return Object.entries(trainer.services)
      .filter(([, service]) => service.enabled)
      .map(([serviceId, service]) => ({
        id: serviceId,
        name: serviceId === 'personal' ? 'Personal Training' : 
              serviceId === 'group' ? 'Group Training' : 
              serviceId === 'online' ? 'Online Training' : serviceId,
        price: service.price,
        isOnline: serviceId === 'online'
      }));
  };
  
  const availableServices = getAvailableServices();
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const selectedServiceData = availableServices.find(s => s.id === selectedService);
    const isOnlineService = selectedServiceData?.isOnline;
    
    // Validation for single session
    const slotsToUse = [timeSlot];
    
    if (!date || !selectedService || !timeSlot || (!isOnlineService && !location)) {
      toast.error('Please fill in all required fields', {
        duration: 4000,
        position: 'top-right',
      });
      return;
    }
    
    try {
      // Calculate price for single session
      const sessionPrice = parseFloat(selectedServicePrice);
      const totalPrice = sessionPrice;
      
      await onSubmit({
        date,
        timeSlot: slotsToUse[0], // Primary time slot for backward compatibility
        timeSlots: slotsToUse, // All selected time slots
        numberOfSessions,
        location: isOnlineService ? 'Online Session' : (typeof location === 'string' ? location : location.name),
        service: selectedService,
        servicePrice: selectedServicePrice,
        trainerId: trainer.id || trainer._id,
        price: totalPrice // Total price for all sessions
      });
      
      // Note: Success message will be shown after successful payment
      onClose();
    } catch (error) {
      console.error('Error submitting booking:', error);
      toast.error('Failed to submit booking. Please try again.', {
        duration: 4000,
        position: 'top-right',
      });
    }
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-gray-100">
        <div className="p-8">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900">
              Book a Session
            </h2>
            <button 
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <div className="mb-8 p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-xl border border-green-100">
            <div className="flex items-center space-x-4">
              <img 
                src={trainer.photo || trainer.profilePicture || 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80'} 
                alt={trainer.name}
                className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-lg"
              />
              <div>
                <h3 className="text-xl font-semibold text-gray-900">{trainer.name}</h3>
                <p className="text-gray-600">{trainer.specialization || 'Personal Trainer'}</p>
                <div className="flex items-center mt-1">
                  <svg className="w-4 h-4 text-yellow-400 mr-1" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  <span className="text-sm font-medium text-gray-700">{trainer.rating > 0 ? trainer.rating.toFixed(1) : '4.2'}</span>
                </div>
              </div>
            </div>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-gray-900 font-semibold mb-3">Select Service</label>
              <div className="grid gap-3">
                {availableServices.map((service) => (
                  <div 
                    key={service.id}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                      selectedService === service.id 
                        ? 'border-green-500 bg-green-50' 
                        : 'border-gray-200 hover:border-green-300 hover:bg-green-50'
                    }`}
                    onClick={() => {
                      setSelectedService(service.id);
                      setSelectedServicePrice(service.price);
                    }}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-semibold text-gray-900">{service.name}</h4>
                        <p className="text-sm text-gray-600">
                          {service.isOnline ? 'Online session via video call' : 'In-person training session'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-green-600">
                          ₹{service.price}
                        </p>
                        <p className="text-sm text-gray-500">
                          per session
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            

            
            <div>
              <label className="block text-gray-900 font-semibold mb-3">
                Select Date {trainer.bookingfull ? '(Booking Full)' : '(Available)'}
                {loadingAvailability && (
                  <span className="ml-2 text-xs text-blue-600">(Loading availability...)</span>
                )}
              </label>
              
              {/* Booking Full Notification */}
              {trainer.bookingfull ? (
                <div className="bg-orange-50 border-2 border-orange-200 rounded-xl p-6 text-center">
                  <div className="flex items-center justify-center mb-3">
                    <svg className="w-8 h-8 text-orange-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h3 className="text-lg font-semibold text-orange-800">Booking Full</h3>
                  </div>
                  <p className="text-orange-700 mb-2">
                    All slots are booked for the next 10 days.
                  </p>
                  <p className="text-sm text-orange-600">
                    Please try again after some time or contact the trainer directly.
                  </p>
                </div>
              ) : (
                <>
                  <select 
                    className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-green-500 focus:outline-none text-gray-900 bg-white"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    disabled={loadingAvailability}
                  >
                    <option value="">
                      {loadingAvailability ? 'Loading available dates...' : 'Choose a date'}
                    </option>
                    {availableDates.map((date) => (
                      <option key={date.value} value={date.value}>
                        {date.label}
                      </option>
                    ))}
                  </select>
                  {trainerAvailability && availableDates.length === 0 && (
                    <p className="mt-2 text-sm text-red-600">
                      No available dates in the next 14 days. Please contact the trainer directly.
                    </p>
                  )}
                </>
              )}
            </div>
            
            {!trainer.bookingfull && (
              <div>
                <label className="block text-gray-900 font-semibold mb-3">
                  Select Time Slot
                  {loadingSlots && <span className="text-sm text-gray-500 ml-2">(Loading...)</span>}
                </label>
              {!date ? (
                <p className="text-gray-500 text-sm">Please select a date first</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {allTimeSlots.map((slot) => {
                    const isBooked = bookedTimeSlots.includes(slot);
                    const isAvailable = availableTimeSlots.includes(slot);
                    const isSelected = timeSlot === slot;
                    
                    // Debug logging
                    if (date && (isBooked || !isAvailable)) {

                    }
                    
                    // When date is selected, a slot is either available OR booked, not both
                    const isActuallyBooked = date && isBooked;
                    const isActuallyAvailable = date && isAvailable && !isBooked;
                    
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          if (isActuallyBooked) {
                            toast.error('This time slot is already booked by another client');
                            return;
                          }
                          if (isActuallyAvailable || !date) {
                            // Single session - replace selection
                            setTimeSlot(slot);
                            setSelectedTimeSlots([slot]);
                          }
                        }}
                        disabled={isActuallyBooked || loadingSlots}
                        className={`px-4 py-3 rounded-xl border-2 font-medium transition-all duration-200 ${
                          isSelected
                            ? 'bg-green-700 border-green-700 text-white shadow-lg transform scale-105'
                            : isActuallyBooked
                            ? 'bg-red-50 border-red-500 cursor-not-allowed opacity-75'
                            : isActuallyAvailable || !date
                            ? 'bg-white border-gray-300 hover:bg-green-700 hover:border-green-700 hover:text-white hover:scale-102'
                            : 'bg-gray-100 border-gray-200 text-gray-400'
                        }`}
                        style={{
                          ...(isSelected ? {} : 
                            isActuallyBooked ? { 
                              color: '#dc2626',
                              borderColor: '#dc2626',
                              backgroundColor: '#fef2f2'
                            } : 
                            (isActuallyAvailable || !date) ? { 
                              color: '#16a34a',
                              borderColor: '#16a34a' 
                            } : {})
                        }}
                      >
                        {slot}
                        {isActuallyBooked && <span className="block text-xs mt-1 text-red-500">Booked</span>}
                      </button>
                    );
                  })}
                </div>
              )}
              {((numberOfSessions === 1 && !timeSlot) || (numberOfSessions > 1 && selectedTimeSlots.length === 0)) && (
                <p className="text-gray-500 text-sm mt-2 italic">
                  Choose {numberOfSessions === 1 ? 'a time slot' : `${numberOfSessions} time slots`}
                </p>
              )}
              {numberOfSessions > 1 && selectedTimeSlots.length > 0 && selectedTimeSlots.length < numberOfSessions && (
                <p className="text-orange-600 text-sm mt-2 italic">
                  Please select {numberOfSessions - selectedTimeSlots.length} more time slot{numberOfSessions - selectedTimeSlots.length === 1 ? '' : 's'}
                </p>
              )}
              </div>
            )}
            
            {!trainer.bookingfull && selectedService && !availableServices.find(s => s.id === selectedService)?.isOnline && (
              <div>
                <label className="block text-gray-900 font-semibold mb-3">
                  Select Location
                  {locations.length === 1 && (
                    <span className="ml-2 text-sm text-green-600 font-normal">(Auto-selected)</span>
                  )}
                </label>
                
                {locations.length === 0 ? (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                    <p className="text-red-700 text-sm">
                      <span className="font-semibold">⚠️ No training locations available</span><br />
                      This trainer hasn't configured their training locations yet. Please contact them directly.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {locations.map((loc) => {
                      const isSelected = location === loc.id;
                      return (
                        <div key={loc.id}>
                          <button
                            type="button"
                            onClick={() => setLocation(loc.id)}
                            className={`w-full px-4 py-3 rounded-xl border-2 font-medium transition-all duration-200 text-left ${
                              isSelected
                                ? 'bg-green-500 border-green-500 text-white shadow-lg'
                                : 'bg-white border-gray-200 text-gray-700 hover:border-green-300 hover:bg-green-50'
                            }`}
                          >
                          <div className="flex items-start">
                            <div className={`w-3 h-3 rounded-full mr-3 mt-1 ${
                              isSelected ? 'bg-white' : 'bg-gray-300'
                            }`}></div>
                            <div className="flex-1">
                              <div className="font-semibold">{loc.name}</div>
                              <div className={`text-sm mt-1 ${isSelected ? 'text-green-100' : 'text-gray-500'}`}>
                                {loc.description}
                              </div>
                              {loc.isGym && loc.address && (
                                <div className={`text-sm mt-1 ${isSelected ? 'text-green-100' : 'text-gray-500'}`}>
                                  📍 {loc.address}
                                </div>
                              )}
                            </div>
                          </div>
                        </button>
                        
                        {/* Gym Membership Disclaimer */}
                        {loc.isGym && isSelected && (
                          <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <div className="flex items-start">
                              <div className="text-yellow-400 mr-2">⚠️</div>
                              <div className="text-sm text-yellow-800">
                                <div className="font-medium mb-1">Important Notice:</div>
                                <div>
                                  Trainzy is not responsible for gym entry. You must have a valid gym membership or trial access to train at this location.
                                  {loc.membershipRequired && (
                                    <span className="block mt-1 font-medium">
                                      🏋️ This gym requires membership for entry.
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                        </div>
                      );
                    })}
                  </div>
                )}
                {!location && locations.length > 0 && (
                  <p className="text-gray-500 text-sm mt-2 italic">Choose a location</p>
                )}
              </div>
            )}
            
            {!trainer.bookingfull && (
              <div className="pt-6 border-t border-gray-200">
                <div className="bg-gray-50 rounded-xl p-4 mb-6">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-700">Session Price:</span>
                    <span className="text-2xl font-bold text-green-600">₹{selectedServicePrice || '0'}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm text-gray-600">
                    <span>Service:</span>
                    <span>{availableServices.find(s => s.id === selectedService)?.name || 'Select a service'}</span>
                  </div>
                  {selectedService && availableServices.find(s => s.id === selectedService)?.isOnline && (
                    <div className="flex justify-between items-center text-sm text-gray-600 mt-1">
                      <span>Location:</span>
                      <span className="text-blue-600">Online Session</span>
                    </div>
                  )}
                </div>
                
                <button 
                  type="submit"
                  className="w-full bg-green-600 hover:bg-green-700 text-white py-4 rounded-xl font-semibold text-lg transition-colors duration-200 shadow-lg hover:shadow-xl"
                >
                  Place Booking
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};

export default BookingModal;
