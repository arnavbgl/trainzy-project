import React, { useState, useEffect } from 'react';
import ApiService from '../../services/api';
import toast from 'react-hot-toast';

const KYC = ({ kycData, onUpdate }) => {
  // Handle different data structures - API might return nested data
  const actualKycData = kycData?.data || kycData;
  
  const [formData, setFormData] = useState({
    aadhaarNumber: actualKycData?.aadhaarNumber || '',
    aadhaarName: actualKycData?.aadhaarName || '',
    panNumber: actualKycData?.panNumber || '',
    panName: actualKycData?.panName || '',
    upiId: actualKycData?.upiId || '',
    bankAccountName: actualKycData?.bankAccountName || '',
    bankAccountNumber: actualKycData?.bankAccountNumber || '',
    bankIFSC: actualKycData?.bankIFSC || '',
    bankName: actualKycData?.bankName || '',
    bankBranch: actualKycData?.bankBranch || ''
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState({
    aadhaarFront: false,
    aadhaarBack: false,
    pan: false
  });
  const [uploadedFiles, setUploadedFiles] = useState({
    aadhaarFront: actualKycData?.aadhaarFrontImage || null,
    aadhaarBack: actualKycData?.aadhaarBackImage || null,
    pan: actualKycData?.panImage || null
  });

  useEffect(() => {
    if (kycData) {
      const actualKycData = kycData?.data || kycData;
      setFormData({
        aadhaarNumber: actualKycData.aadhaarNumber || '',
        aadhaarName: actualKycData.aadhaarName || '',
        panNumber: actualKycData.panNumber || '',
        panName: actualKycData.panName || '',
        upiId: actualKycData.upiId || '',
        bankAccountName: actualKycData.bankAccountName || '',
        bankAccountNumber: actualKycData.bankAccountNumber || '',
        bankIFSC: actualKycData.bankIFSC || '',
        bankName: actualKycData.bankName || '',
        bankBranch: actualKycData.bankBranch || ''
      });
      setUploadedFiles({
        aadhaarFront: actualKycData.aadhaarFrontImage || null,
        aadhaarBack: actualKycData.aadhaarBackImage || null,
        pan: actualKycData.panImage || null
      });
    }
  }, [kycData]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileUpload = async (file, fieldName) => {
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    try {
      setUploading(prev => ({ ...prev, [fieldName]: true }));
      
      // Step 1: Get signed URL from backend using ApiService
      const { uploadUrl, fileUrl } = await ApiService.getUploadUrl(file.type, fieldName);
      
      // Step 2: Upload directly to S3
      await ApiService.uploadToS3(uploadUrl, file);
      
      // Step 3: Update the UI with the new image URL
      setUploadedFiles(prev => ({ ...prev, [fieldName]: fileUrl }));
      
      toast.success('Document uploaded successfully!');
      
      return fileUrl;
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload document. Please try again.');
      throw error;
    } finally {
      setUploading(prev => ({ ...prev, [fieldName]: false }));
    }
  };

  const handleFileInputChange = async (e, fieldName) => {
    const file = e.target.files[0];
    if (file) {
      try {
        await handleFileUpload(file, fieldName);
      } catch (error) {
        // Error already handled in handleFileUpload
      }
    }
    // Clear the input (like in ImageUploadField)
    e.target.value = '';
  };

  const isEditable = () => {
    const actualKycData = kycData?.data || kycData;
    const kycStatus = actualKycData?.kycStatus;
    return !kycStatus || kycStatus === 'pending' || kycStatus === 'rejected';
  };

  const getKYCStatusInfo = () => {
    // Handle different data structures - API might return nested data
    const actualKycData = kycData?.data || kycData;
    const kycStatus = actualKycData?.kycStatus;
    
    // Debug: Log the actual kycStatus value
    console.log({
      originalKycData: kycData,
      actualKycData: actualKycData,
      kycStatus: kycStatus,
      type: typeof kycStatus
    });
    
    switch (kycStatus) {
      case 'completed':
        return {
          label: 'KYC VERIFIED ✓',
          message: 'Your identity verification is complete and approved. You can now receive payments for your training sessions.',
          color: 'text-green-600 bg-green-100',
          showSubmit: false,
          showForm: false,
          icon: '✅'
        };
      case 'partial':
        return {
          label: 'VERIFICATION IN PROGRESS',
          message: 'Your documents are being reviewed by our team. This typically takes 1-2 business days. You\'ll be notified once verification is complete.',
          color: 'text-blue-600 bg-blue-100',
          showSubmit: false,
          showForm: false,
          icon: '⏳'
        };
      case 'rejected':
        return {
          label: 'VERIFICATION FAILED',
          message: 'Your documents could not be verified. Please check the reason below, update your details, and resubmit for review.',
          color: 'text-red-600 bg-red-100',
          showSubmit: true,
          showForm: true,
          icon: '❌'
        };
      case 'pending':
      default:
        return {
          label: 'IDENTITY VERIFICATION REQUIRED',
          message: 'Complete your identity verification to start receiving payments. You\'ll need your Aadhaar card, PAN card, and bank details.',
          color: 'text-orange-600 bg-orange-100',
          showSubmit: true,
          showForm: true,
          icon: '📋'
        };
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const kycDataToSave = {
        ...formData,
        aadhaarFrontImage: uploadedFiles.aadhaarFront,
        aadhaarBackImage: uploadedFiles.aadhaarBack,
        panImage: uploadedFiles.pan
      };
      
      const response = await ApiService.updateTrainerKYC(kycDataToSave);
      if (response.success) {
        onUpdate(response.data);
        const actualKycData = kycData?.data || kycData;
        const isResubmission = actualKycData?.kycStatus === 'rejected';
        toast.success(isResubmission ? 'KYC details resubmitted successfully!' : 'KYC details submitted successfully! Your submission is now under review.', {
          duration: 4000,
          position: 'top-right',
        });
      }
    } catch (error) {
      console.error('Error updating KYC:', error);
      toast.error('Failed to update KYC details. Please try again.', {
        duration: 4000,
        position: 'top-right',
      });
    } finally {
      setSaving(false);
    }
  };

  const statusInfo = getKYCStatusInfo();
  
  // Also define these in main scope for use in JSX (reuse from component top)
  const kycStatus = actualKycData?.kycStatus;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Identity Verification</h1>
          <p className="text-sm text-gray-600 mt-1">Required for payment processing and account security</p>
        </div>
        <div className={`px-3 py-1 rounded-full text-sm font-medium ${statusInfo.color} flex items-center space-x-1`}>
          <span>{statusInfo.icon}</span>
          <span>{statusInfo.label}</span>
        </div>
      </div>

      {/* Status Message */}
      <div className={`p-4 rounded-xl border-l-4 ${statusInfo.color.replace('text-', 'border-l-').replace('bg-', 'bg-opacity-10 bg-')} bg-opacity-50`}>
        <div className="flex items-start space-x-3">
          <div className="text-2xl">{statusInfo.icon}</div>
          <div>
            <p className={`text-sm font-medium ${statusInfo.color.split(' ')[0]} mb-1`}>
              {statusInfo.message}
            </p>
            {actualKycData?.kycRejectionReason && actualKycData?.kycStatus === 'rejected' && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-800 font-medium">Rejection Reason:</p>
                <p className="text-sm text-red-700 mt-1">{actualKycData.kycRejectionReason}</p>
              </div>
            )}
            {(actualKycData?.kycStatus === 'pending' || !actualKycData?.kycStatus) && (
              <div className="mt-3 text-xs text-gray-600">
                <p><strong>Required Documents:</strong></p>
                <ul className="list-disc list-inside mt-1 space-y-1">
                  <li>Aadhaar Card (Front & Back photos)</li>
                  <li>PAN Card (Clear photo)</li>
                  <li>Bank Account Details</li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {!statusInfo.showForm ? (
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 p-8 rounded-xl text-center border">
          <div className="mb-4 text-4xl">
            {statusInfo.icon}
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {kycStatus === 'completed' ? 'Identity Verified Successfully' : 'Verification In Progress'}
          </h3>
          <p className="text-gray-600 mb-4">
            {statusInfo.message}
          </p>
          {kycStatus === 'completed' && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3 inline-block">
              <p className="text-sm text-green-800">
                ✓ You can now receive payments for your training sessions
              </p>
            </div>
          )}
          {kycStatus === 'partial' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 inline-block">
              <p className="text-sm text-blue-800">
                📧 We'll notify you via email once verification is complete
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* KYC Form - Only show when form should be visible */}

      {/* Aadhaar Details */}
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Aadhaar Details</h3>
          {actualKycData?.aadhaarVerified && (
            <span className="text-green-600 text-sm font-medium">✓ Verified</span>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Aadhaar Number</label>
            <input
              type="text"
              name="aadhaarNumber"
              value={formData.aadhaarNumber}
              onChange={handleInputChange}
              disabled={!isEditable()}
              className={`w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 ${
                !isEditable() ? 'bg-gray-100 cursor-not-allowed' : ''
              }`}
              placeholder="Enter 12-digit Aadhaar number"
              maxLength="12"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name on Aadhaar</label>
            <input
              type="text"
              name="aadhaarName"
              value={formData.aadhaarName}
              onChange={handleInputChange}
              disabled={!isEditable()}
              className={`w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 ${
                !isEditable() ? 'bg-gray-100 cursor-not-allowed' : ''
              }`}
              placeholder="Name as per Aadhaar"
            />
          </div>
        </div>
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">Aadhaar Document Upload</label>
          <div className="space-y-3">
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-700">Front Side</p>
                  <p className="text-xs text-gray-500">JPG, PNG (Max 5MB)</p>
                </div>
                <div className="flex items-center space-x-2">
                  {uploadedFiles.aadhaarFront && (
                    <div className="flex items-center space-x-2">
                      <img 
                        src={uploadedFiles.aadhaarFront} 
                        alt="Aadhaar Front" 
                        className="w-10 h-10 object-cover rounded border"
                      />
                      <a href={uploadedFiles.aadhaarFront} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline">
                        View
                      </a>
                    </div>
                  )}
                  {isEditable() && (
                    <>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileInputChange(e, 'aadhaarFront')}
                        className="hidden"
                        id="aadhaarFront"
                      />
                      <label
                        htmlFor="aadhaarFront"
                        className={`px-3 py-1 rounded-lg text-sm cursor-pointer ${
                          uploading.aadhaarFront
                            ? 'bg-gray-400 text-white cursor-not-allowed'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        {uploading.aadhaarFront ? 'Uploading...' : uploadedFiles.aadhaarFront ? 'Replace' : 'Upload'}
                      </label>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-700">Back Side</p>
                  <p className="text-xs text-gray-500">JPG, PNG (Max 5MB)</p>
                </div>
                <div className="flex items-center space-x-2">
                  {uploadedFiles.aadhaarBack && (
                    <div className="flex items-center space-x-2">
                      <img 
                        src={uploadedFiles.aadhaarBack} 
                        alt="Aadhaar Back" 
                        className="w-10 h-10 object-cover rounded border"
                      />
                      <a href={uploadedFiles.aadhaarBack} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline">
                        View
                      </a>
                    </div>
                  )}
                  {isEditable() && (
                    <>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleFileInputChange(e, 'aadhaarBack')}
                        className="hidden"
                        id="aadhaarBack"
                      />
                      <label
                        htmlFor="aadhaarBack"
                        className={`px-3 py-1 rounded-lg text-sm cursor-pointer ${
                          uploading.aadhaarBack
                            ? 'bg-gray-400 text-white cursor-not-allowed'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        {uploading.aadhaarBack ? 'Uploading...' : uploadedFiles.aadhaarBack ? 'Replace' : 'Upload'}
                      </label>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PAN Details */}
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">PAN Details</h3>
          {actualKycData?.panVerified && (
            <span className="text-green-600 text-sm font-medium">✓ Verified</span>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">PAN Number</label>
            <input
              type="text"
              name="panNumber"
              value={formData.panNumber}
              onChange={handleInputChange}
              disabled={!isEditable()}
              className={`w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 ${
                !isEditable() ? 'bg-gray-100 cursor-not-allowed' : ''
              }`}
              placeholder="Enter PAN number"
              maxLength="10"
              style={{ textTransform: 'uppercase' }}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name on PAN</label>
            <input
              type="text"
              name="panName"
              value={formData.panName}
              onChange={handleInputChange}
              disabled={!isEditable()}
              className={`w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 ${
                !isEditable() ? 'bg-gray-100 cursor-not-allowed' : ''
              }`}
              placeholder="Name as per PAN"
            />
          </div>
        </div>
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">PAN Document Upload</label>
          <div className="border-2 border-dashed border-gray-300 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700">PAN Card</p>
                <p className="text-xs text-gray-500">JPG, PNG (Max 5MB)</p>
              </div>
              <div className="flex items-center space-x-2">
                {uploadedFiles.pan && (
                  <div className="flex items-center space-x-2">
                    <img 
                      src={uploadedFiles.pan} 
                      alt="PAN Card" 
                      className="w-10 h-10 object-cover rounded border"
                    />
                    <a href={uploadedFiles.pan} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline">
                      View
                    </a>
                  </div>
                )}
                {isEditable() && (
                  <>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileInputChange(e, 'pan')}
                      className="hidden"
                      id="pan"
                    />
                    <label
                      htmlFor="pan"
                      className={`px-3 py-1 rounded-lg text-sm cursor-pointer ${
                        uploading.pan
                          ? 'bg-gray-400 text-white cursor-not-allowed'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      {uploading.pan ? 'Uploading...' : uploadedFiles.pan ? 'Replace' : 'Upload'}
                    </label>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Details */}
      <div className="bg-white p-6 rounded-2xl shadow-md">
        <h3 className="text-lg font-semibold mb-4">Payment Details</h3>
        
        {/* UPI Details */}
        <div className="mb-6">
          <h4 className="font-medium mb-3">UPI Payment (Recommended)</h4>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">UPI ID</label>
            <input
              type="text"
              name="upiId"
              value={formData.upiId}
              onChange={handleInputChange}
              disabled={!isEditable()}
              className={`w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 ${
                !isEditable() ? 'bg-gray-100 cursor-not-allowed' : ''
              }`}
              placeholder="your-name@paytm / your-name@phonepe"
            />
          </div>
        </div>

        {/* Bank Details */}
        <div>
          <h4 className="font-medium mb-3">Bank Account Details (Alternative)</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Account Holder Name</label>
              <input
                type="text"
                name="bankAccountName"
                value={formData.bankAccountName}
                onChange={handleInputChange}
                disabled={!isEditable()}
                className={`w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 ${
                  !isEditable() ? 'bg-gray-100 cursor-not-allowed' : ''
                }`}
                placeholder="Account holder name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Account Number</label>
              <input
                type="text"
                name="bankAccountNumber"
                value={formData.bankAccountNumber}
                onChange={handleInputChange}
                disabled={!isEditable()}
                className={`w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 ${
                  !isEditable() ? 'bg-gray-100 cursor-not-allowed' : ''
                }`}
                placeholder="Bank account number"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">IFSC Code</label>
              <input
                type="text"
                name="bankIFSC"
                value={formData.bankIFSC}
                onChange={handleInputChange}
                disabled={!isEditable()}
                className={`w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 ${
                  !isEditable() ? 'bg-gray-100 cursor-not-allowed' : ''
                }`}
                placeholder="IFSC code"
                style={{ textTransform: 'uppercase' }}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name</label>
              <input
                type="text"
                name="bankName"
                value={formData.bankName}
                onChange={handleInputChange}
                disabled={!isEditable()}
                className={`w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 ${
                  !isEditable() ? 'bg-gray-100 cursor-not-allowed' : ''
                }`}
                placeholder="Bank name"
              />
            </div>
          </div>
        </div>
      </div>

          {/* Submit Button - Only show when submit should be visible */}
          {statusInfo.showSubmit && (
            <button 
              onClick={handleSave}
              disabled={saving}
              className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {saving ? 'Submitting...' : kycStatus === 'rejected' ? 'Resubmit KYC Details' : 'Submit KYC Details'}
            </button>
          )}
        </>
      )}
    </div>
  );
};

export default KYC;