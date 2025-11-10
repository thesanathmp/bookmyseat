"use client";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import OrganiserHeader from "@/components/OrganiserHeader";
import { authenticatedFetch } from "@/lib/api-utils";

interface FormData {
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  panNumber: string;
  gstinNumber: string;
  address: string;
  panCard: File | null;
  cancelledCheque: File | null;
}

interface PersonalData {
  name: string;
  email: string;
  mobile: string;
  password: string;
}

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

export default function OrganiserProfile() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [organiserId, setOrganiserId] = useState<string>("");
  
  const [formData, setFormData] = useState<FormData>({
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    panNumber: "",
    gstinNumber: "",
    address: "",
    panCard: null,
    cancelledCheque: null,
  });

  const [personalData, setPersonalData] = useState<PersonalData>({
    name: "",
    email: "",
    mobile: "",
    password: "",
  });

  const [existingFiles, setExistingFiles] = useState({
    panCard: "",
    cancelledCheque: [] as string[],
  });

  useEffect(() => {
    const orgToken = sessionStorage.getItem('orgToken');
    const orgUser = sessionStorage.getItem('orgUser');
    
    if (!orgToken) {
      setError("Authentication required. Please login first.");
      router.push('/login');
      return;
    }
    
    if (orgUser) {
      try {
        const user = JSON.parse(orgUser);
        setOrganiserId(user._id || user.id);
        setPersonalData({
          name: user.name || "",
          email: user.email || "",
          mobile: user.mobile || "",
          password: "",
        });
        loadProfileData(user._id || user.id);
      } catch (error) {
        console.error('Error parsing orgUser:', error);
        setError("Invalid user data. Please login again.");
      }
    } else {
      setError("User data not found. Please login again.");
    }
  }, [router]);

  const loadProfileData = async (id: string) => {
    try {
      setLoading(true);
      const response = await authenticatedFetch(`/api/owner/organiser/${id}/profile`);
      
      if (response.ok) {
        const data = await response.json();
        
        // Set organiser basic info
        if (data.organiser) {
          setPersonalData({
            name: data.organiser.name || "",
            email: data.organiser.email || "",
            mobile: data.organiser.mobile || "",
            password: "",
          });
        }
        
        // Set profile details if available
        if (data.details && data.details.length > 0) {
          const details = data.details[0];
          
          if (details.organiserInfo) {
            setFormData(prev => ({
              ...prev,
              panNumber: details.organiserInfo.panNumber || "",
              gstinNumber: details.organiserInfo.gstinNumber || "",
              address: details.organiserInfo.address || "",
            }));
          }
          
          if (details.bankDetails) {
            setFormData(prev => ({
              ...prev,
              bankName: details.bankDetails.bankName || "",
              accountNumber: details.bankDetails.accountNumber || "",
              ifscCode: details.bankDetails.ifscCode || "",
            }));
          }
          
          if (details.documents) {
            setExistingFiles({
              panCard: details.documents.panCard || "",
              cancelledCheque: details.documents.cancelledCheque?.map((c: any) => c.fileUrl || c) || [],
            });
          }
        }
      } else {
        setError("Failed to load profile data");
      }
    } catch (error) {
      console.error("Error loading profile:", error);
      setError("Failed to load profile data");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof FormData, value: string | File | null) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    setError("");
  };

  const handlePersonalDataChange = (field: keyof PersonalData, value: string) => {
    setPersonalData(prev => ({
      ...prev,
      [field]: value
    }));
    setError("");
  };

  const handleFileChange = (field: 'panCard' | 'cancelledCheque', file: File | null) => {
    setFormData(prev => ({
      ...prev,
      [field]: file
    }));
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!organiserId) {
      setError("Organiser ID not found. Please login again.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const formDataToSend = new FormData();
      
      // Prepare bank data
      const bankdata = {
        bankName: formData.bankName,
        accountNumber: formData.accountNumber,
        ifscCode: formData.ifscCode,
        panNumber: formData.panNumber,
        gstinNumber: formData.gstinNumber,
        address: formData.address,
      };
      
      // Prepare personal data
      const personaldata = {
        organiser: {
          name: personalData.name,
          email: personalData.email,
          mobile: personalData.mobile,
          password: personalData.password || "existing", // Use existing if not changed
          status: "active",
          orgId: "",
          createdAt: new Date(),
        }
      };
      
      formDataToSend.append('bankdata', JSON.stringify(bankdata));
      formDataToSend.append('personaldata', JSON.stringify(personaldata));
      
      if (formData.panCard) {
        formDataToSend.append('panCard', formData.panCard);
      }
      
      if (formData.cancelledCheque) {
        formDataToSend.append('cancelledCheque', formData.cancelledCheque);
      }

      const response = await authenticatedFetch(`/api/owner/organiser/${organiserId}/profile`, {
        method: 'POST',
        body: formDataToSend,
      });

      const result = await response.json();

      if (response.ok) {
        setSuccess("Profile updated successfully!");
        setTimeout(() => {
          router.push('/organiser/dashboard');
        }, 2000);
      } else {
        setError(result.error || "Failed to update profile");
      }
    } catch (error) {
      setError("Network error. Please try again.");
      console.error("Error:", error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <OrganiserHeader title="Manage Profile" subtitle="Update your personal and bank details" />
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#f09536]"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <OrganiserHeader title="Manage Profile" subtitle="Update your personal and bank details" />
      <div className="py-8">
        <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 md:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Manage Profile</h1>
            <p className="text-sm text-gray-600">Update your personal and bank details</p>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 text-green-800 rounded-lg">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal Information Section */}
            <div className="border-b border-gray-200 pb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={personalData.name}
                    onChange={(e) => handlePersonalDataChange('name', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={personalData.email}
                    onChange={(e) => handlePersonalDataChange('email', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mobile <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={personalData.mobile}
                    onChange={(e) => handlePersonalDataChange('mobile', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Password (leave blank to keep current)
                  </label>
                  <input
                    type="password"
                    value={personalData.password}
                    onChange={(e) => handlePersonalDataChange('password', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                    placeholder="Enter new password or leave blank"
                  />
                </div>
              </div>
            </div>

            {/* Bank Details Section */}
            <div className="border-b border-gray-200 pb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Bank Details</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Bank Name <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.bankName}
                    onChange={(e) => handleInputChange('bankName', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                    required
                  >
                    <option value="">Select Bank</option>
                    {bankNames.map((bank) => (
                      <option key={bank} value={bank}>
                        {bank}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Account Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.accountNumber}
                    onChange={(e) => handleInputChange('accountNumber', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    IFSC Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.ifscCode}
                    onChange={(e) => handleInputChange('ifscCode', e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Legal Information Section */}
            <div className="border-b border-gray-200 pb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Legal Information</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    PAN Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.panNumber}
                    onChange={(e) => handleInputChange('panNumber', e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    GSTIN Number
                  </label>
                  <input
                    type="text"
                    value={formData.gstinNumber}
                    onChange={(e) => handleInputChange('gstinNumber', e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                    rows={3}
                    required
                  />
                </div>
              </div>
            </div>

            {/* Documents Section */}
            <div className="pb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Documents</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    PAN Card (PDF/DOCX)
                  </label>
                  {existingFiles.panCard && (
                    <div className="mb-2">
                      <a
                        href={existingFiles.panCard}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-blue-600 hover:underline"
                      >
                        View existing PAN Card
                      </a>
                    </div>
                  )}
                  <input
                    type="file"
                    accept=".pdf,.docx"
                    onChange={(e) => handleFileChange('panCard', e.target.files?.[0] || null)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">Leave blank to keep existing file</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cancelled Cheque (PDF/DOCX)
                  </label>
                  {existingFiles.cancelledCheque.length > 0 && (
                    <div className="mb-2">
                      <p className="text-sm text-gray-600 mb-1">Existing files:</p>
                      {existingFiles.cancelledCheque.map((url, idx) => (
                        <a
                          key={idx}
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 hover:underline block"
                        >
                          View Cheque {idx + 1}
                        </a>
                      ))}
                    </div>
                  )}
                  <input
                    type="file"
                    accept=".pdf,.docx"
                    onChange={(e) => handleFileChange('cancelledCheque', e.target.files?.[0] || null)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f09536] focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">Leave blank to keep existing file</p>
                </div>
              </div>
            </div>

            {/* Submit Buttons */}
            <div className="flex gap-4 pt-4">
              <button
                type="button"
                onClick={() => router.push('/organiser/dashboard')}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-[#f09536] text-white rounded-lg hover:bg-[#e08526] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
        </div>
      </div>
    </div>
  );
}

