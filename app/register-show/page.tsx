"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authenticatedFetch } from "@/lib/api-utils";

interface FormData {
  // Personal Information
  name: string;
  email: string;
  mobile: string;
  password: string;
  
  // Bank Details (as per backend)
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  
  // Legal Information (as per backend)
  panNumber: string;
  gstinNumber: string;
  address: string;
  
  // Files
  panCard: File | null;
  cancelledCheque: File | null;
}

const initialFormData: FormData = {
  name: "",
  email: "",
  mobile: "",
  password: "",
  bankName: "",
  accountNumber: "",
  ifscCode: "",
  panNumber: "",
  gstinNumber: "",
  address: "",
  panCard: null,
  cancelledCheque: null,
};

const bankNames = [
  "State Bank of India (SBI)",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Kotak Mahindra Bank",
  "Punjab National Bank (PNB)",
  "Bank of Baroda",
  "Canara Bank",
  "Union Bank of India",
  "Indian Bank",
  "IDFC FIRST Bank",
  "Yes Bank",
  "IndusInd Bank",
  "Federal Bank",
  "IDBI Bank",
  "Central Bank of India"
];


export default function RegisterShow() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Get user/organiser ID from localStorage
  const [userId, setUserId] = useState<string>("");
  const [isOrganiser, setIsOrganiser] = useState(false);

  useEffect(() => {
    // Check authentication and get user ID from localStorage
    // Supports both user and organiser tokens
    const orgToken = sessionStorage.getItem('orgToken');
    const userToken = sessionStorage.getItem('userToken');
    const orgUser = sessionStorage.getItem('orgUser');
    const userData = sessionStorage.getItem('user');
    
    if (!orgToken && !userToken) {
      setError("Authentication required. Please login first.");
      router.push('/login?redirect=/register-show');
      return;
    }
    
    // Determine if user is already an organiser and pre-fill form data
    if (orgToken && orgUser) {
      try {
        const user = JSON.parse(orgUser);
        setUserId(user._id || user.id);
        setIsOrganiser(true);
        // Pre-fill personal information from localStorage
        setFormData(prev => ({
          ...prev,
          name: user.name || "",
          email: user.email || "",
          mobile: user.mobile || "",
        }));
      } catch (error) {
        console.error('Error parsing orgUser:', error);
        setError("Invalid user data. Please login again.");
        router.push('/login');
      }
    } else if (userToken && userData) {
      try {
        const user = JSON.parse(userData);
        setUserId(user._id || user.id);
        setIsOrganiser(false);
        // Pre-fill personal information from localStorage
        setFormData(prev => ({
          ...prev,
          name: user.name || "",
          email: user.email || "",
          mobile: user.mobile || "",
        }));
      } catch (error) {
        console.error('Error parsing user data:', error);
        setError("Invalid user data. Please login again.");
        router.push('/login');
      }
    } else {
      setError("User data not found. Please login again.");
      router.push('/login');
    }
  }, [router]);

  const handleInputChange = (field: keyof FormData, value: string | File | null) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    setError("");
  };

  const validateStep1 = () => {
    // Validate personal information
    if (!formData.name || formData.name.trim() === '') {
      setError("Please enter your name");
      return false;
    }
    
    if (!formData.email || formData.email.trim() === '') {
      setError("Please enter your email");
      return false;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email address");
      return false;
    }
    
    if (!formData.mobile || formData.mobile.trim() === '') {
      setError("Please enter your mobile number");
      return false;
    }
    
    // Validate mobile number (10 digits)
    const mobileRegex = /^[0-9]{10}$/;
    if (!mobileRegex.test(formData.mobile.replace(/\D/g, ''))) {
      setError("Please enter a valid 10-digit mobile number");
      return false;
    }
    
    if (!formData.password || formData.password.trim() === '') {
      setError("Please enter a password");
      return false;
    }
    
    // Validate password length (minimum 6 characters)
    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters long");
      return false;
    }
    
    // Validate bank and legal information
    const required = ['bankName', 'accountNumber', 'ifscCode', 'panNumber', 'address'];
    for (const field of required) {
      if (!formData[field as keyof FormData]) {
        setError(`Please fill in ${field.replace(/([A-Z])/g, ' $1').toLowerCase()}`);
        return false;
      }
    }
    
    // Validate PAN format
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(formData.panNumber)) {
      setError("Please enter a valid PAN number (e.g., ABCDE1234F)");
      return false;
    }
    
    return true;
  };

  const validateStep2 = () => {
    if (!formData.panCard) {
      setError("Please upload PAN card document");
      return false;
    }
    if (!formData.cancelledCheque) {
      setError("Please upload cancelled cheque document");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (validateStep1()) {
        setCurrentStep(2);
      }
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleFileChange = (field: 'panCard' | 'cancelledCheque', file: File | null) => {
    if (file) {
      // Validate file type
      const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowedTypes.includes(file.type)) {
        setError("Please upload only PDF or DOCX files");
        return;
      }
      
      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        setError("File size should not exceed 5MB");
        return;
      }
    }
    
    handleInputChange(field, file);
  };

  const handleSubmit = async () => {
    if (!validateStep2()) return;
    
    // Check authentication before submitting
    const orgToken = sessionStorage.getItem('orgToken');
    const userToken = sessionStorage.getItem('userToken');
    
    if (!orgToken && !userToken) {
      setError("Authentication expired. Please login again.");
      router.push('/login?redirect=/register-show');
      return;
    }
    
    if (!userId) {
      setError("User ID not found. Please login again.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const formDataToSend = new FormData();
      
      // Get current user info from localStorage for status and orgId
      const orgUser = sessionStorage.getItem('orgUser');
      const userData = sessionStorage.getItem('user');
      let currentUser: any = null;
      
      if (orgUser) {
        currentUser = JSON.parse(orgUser);
      } else if (userData) {
        currentUser = JSON.parse(userData);
      }
      
      // Add bank data (bank and legal information)
      const bankDataToSend = {
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        ifscCode: formData.ifscCode,
        panNumber: formData.panNumber,
        gstinNumber: formData.gstinNumber || '',
        address: formData.address,
      };
      
      formDataToSend.append('bankdata', JSON.stringify(bankDataToSend));
      
      // Add personal data - use form values
      const personalDataToSend = {
        organiser: {
          name: formData.name.trim(),
          email: formData.email.trim(),
          mobile: formData.mobile.replace(/\D/g, ''), // Remove non-digits
          password: formData.password, // Password from form
          status: (currentUser?.status || 'ACTIVE').toUpperCase(),
          orgId: currentUser?.orgId || '',
          createdAt: currentUser?.createdAt || new Date().toISOString(),
        }
      };
      
      formDataToSend.append('personaldata', JSON.stringify(personalDataToSend));
      
      if (formData.panCard) {
        formDataToSend.append('panCard', formData.panCard);
      }
      
      if (formData.cancelledCheque) {
        formDataToSend.append('cancelledCheque', formData.cancelledCheque);
      }

      const response = await authenticatedFetch(`/api/owner/organiser/${userId}/profile`, {
        method: 'POST',
        body: formDataToSend,
      });

      const result = await response.json();

      if (response.ok) {
        setError(""); // Clear any previous errors
        setSuccess("Registration completed successfully! Verifying registration status...");
        
        // Wait a bit for database to update before checking
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Call the isregistered API to verify registration status
        try {
          const checkResponse = await authenticatedFetch(`/api/isregistered/${userId}`);
          
          if (checkResponse.ok) {
            const checkData = await checkResponse.json();
            const registerdata = checkData.registerdata || checkData;
            
            // If registration is complete, redirect to dashboard
            if (registerdata.organiser_registration) {
              setSuccess("Registration completed successfully! Redirecting to dashboard...");
              setTimeout(() => {
                router.push('/organiser/dashboard');
              }, 1500);
            } else {
              // Registration might still be processing, wait longer and check again
              setSuccess("Registration submitted. Please wait while we verify...");
              
              // Wait longer for database propagation
              await new Promise(resolve => setTimeout(resolve, 3000));
              
              const retryResponse = await authenticatedFetch(`/api/isregistered/${userId}`);
              
              if (retryResponse.ok) {
                const retryData = await retryResponse.json();
                const retryRegisterdata = retryData.registerdata || retryData;
                
                if (retryRegisterdata.organiser_registration) {
                  setSuccess("Registration verified! Redirecting to dashboard...");
                  setTimeout(() => {
                    router.push('/organiser/dashboard');
                  }, 1500);
                } else {
                  // If still not verified, redirect optimistically since registration API was successful
                  setError(""); // Clear any errors
                  setSuccess("Registration completed! Redirecting to dashboard...");
                  setTimeout(() => {
                    router.push('/organiser/dashboard');
                  }, 1500);
                }
              } else {
                // If API call fails, still redirect to dashboard (optimistic approach)
                setError(""); // Clear any errors
                setSuccess("Registration completed successfully! Redirecting to dashboard...");
                setTimeout(() => {
                  router.push('/organiser/dashboard');
                }, 1500);
              }
            }
          } else {
            // If API call fails, still redirect to dashboard (optimistic approach)
            setSuccess("Registration completed successfully! Redirecting to dashboard...");
            setTimeout(() => {
              router.push('/organiser/dashboard');
            }, 1500);
          }
        } catch (checkError) {
          console.error('Error checking registration status:', checkError);
          // If check fails, still redirect to dashboard (optimistic approach)
          setSuccess("Registration completed successfully! Redirecting to dashboard...");
          setTimeout(() => {
            router.push('/organiser/dashboard');
          }, 1500);
        }
      } else {
        setError(result.error || "Failed to save details");
      }
    } catch (error) {
      setError("Network error. Please try again.");
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">List Your Show</h1>
          <p className="text-gray-600">Complete your organiser profile to start creating events</p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            <div className={`flex items-center ${currentStep >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                currentStep >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                1
              </div>
              <span className="ml-2 text-sm font-medium">General Information</span>
            </div>
            
            <div className={`w-16 h-0.5 ${currentStep >= 2 ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
            
            <div className={`flex items-center ${currentStep >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                currentStep >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                2
              </div>
              <span className="ml-2 text-sm font-medium">Upload Documents</span>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-600">{error}</p>
            </div>
          )}
          
          {success && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-md">
              <p className="text-green-600">{success}</p>
            </div>
          )}

          {/* Step 1: General Information */}
          {currentStep === 1 && (
            <div className="space-y-8">
              {/* Personal Information */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleInputChange('name', e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value.toLowerCase())}
                      placeholder="Enter your email address"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      value={formData.mobile}
                      onChange={(e) => {
                        // Only allow numbers and limit to 10 digits
                        const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                        handleInputChange('mobile', value);
                      }}
                      placeholder="Enter 10-digit mobile number"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      maxLength={10}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Password *
                    </label>
                    <input
                      type="password"
                      value={formData.password}
                      onChange={(e) => handleInputChange('password', e.target.value)}
                      placeholder="Enter password (min 6 characters)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="mt-1 text-xs text-gray-500">Minimum 6 characters required</p>
                  </div>
                </div>
              </div>

              {/* Legal Information */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Legal Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      PAN Number *
                    </label>
                    <input
                      type="text"
                      value={formData.panNumber}
                      onChange={(e) => handleInputChange('panNumber', e.target.value.toUpperCase())}
                      placeholder="Enter PAN number (e.g., ABCDE1234F)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      maxLength={10}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      GSTIN Number
                    </label>
                    <input
                      type="text"
                      value={formData.gstinNumber}
                      onChange={(e) => handleInputChange('gstinNumber', e.target.value.toUpperCase())}
                      placeholder="Enter GSTIN number (optional)"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address *
                    </label>
                    <textarea
                      value={formData.address}
                      onChange={(e) => handleInputChange('address', e.target.value)}
                      placeholder="Enter your address"
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Bank Details */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Bank Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bank Name *
                    </label>
                    <select
                      value={formData.bankName}
                      onChange={(e) => handleInputChange('bankName', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select bank name</option>
                      {bankNames.map(bank => (
                        <option key={bank} value={bank}>{bank}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Account Number *
                    </label>
                    <input
                      type="text"
                      value={formData.accountNumber}
                      onChange={(e) => handleInputChange('accountNumber', e.target.value)}
                      placeholder="Enter account number"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bank IFSC *
                    </label>
                    <input
                      type="text"
                      value={formData.ifscCode}
                      onChange={(e) => handleInputChange('ifscCode', e.target.value.toUpperCase())}
                      placeholder="Enter Bank IFSC"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Upload Documents */}
          {currentStep === 2 && (
            <div className="space-y-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload Documents</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* PAN Card Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    PAN Card Document *
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <input
                      type="file"
                      accept=".pdf,.docx"
                      onChange={(e) => handleFileChange('panCard', e.target.files?.[0] || null)}
                      className="hidden"
                      id="panCard"
                    />
                    <label htmlFor="panCard" className="cursor-pointer">
                      <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                        <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <div className="mt-2">
                        <p className="text-sm text-gray-600">
                          {formData.panCard ? formData.panCard.name : 'Click to upload PAN card (PDF/DOCX)'}
                        </p>
                        <p className="text-xs text-gray-500">Maximum file size: 5MB</p>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Cancelled Cheque Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Cancelled Cheque Document *
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <input
                      type="file"
                      accept=".pdf,.docx"
                      onChange={(e) => handleFileChange('cancelledCheque', e.target.files?.[0] || null)}
                      className="hidden"
                      id="cancelledCheque"
                    />
                    <label htmlFor="cancelledCheque" className="cursor-pointer">
                      <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                        <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <div className="mt-2">
                        <p className="text-sm text-gray-600">
                          {formData.cancelledCheque ? formData.cancelledCheque.name : 'Click to upload cancelled cheque (PDF/DOCX)'}
                        </p>
                        <p className="text-xs text-gray-500">Maximum file size: 5MB</p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            <button
              type="button"
              onClick={handlePrevious}
              disabled={currentStep === 1}
              className={`px-6 py-2 rounded-md font-medium ${
                currentStep === 1
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Previous
            </button>

            {currentStep === 1 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2 bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className={`px-6 py-2 rounded-md font-medium ${
                  loading
                    ? 'bg-gray-400 text-white cursor-not-allowed'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
              >
                {loading ? 'Saving...' : 'Complete Registration'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
