'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function VerifyOtp() {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const phoneNumber = searchParams.get('phone') || '';
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!phoneNumber) {
      router.push('/login');
      return;
    }

    // Start countdown timer
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phoneNumber, router]);

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) return; // Only allow single digit
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setErr('');

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const newOtp = [...otp];
    
    for (let i = 0; i < 6; i++) {
      newOtp[i] = pastedData[i] || '';
    }
    
    setOtp(newOtp);
    setErr('');
    
    // Focus the last filled input or the first empty one
    const lastFilledIndex = Math.min(pastedData.length - 1, 5);
    inputRefs.current[lastFilledIndex]?.focus();
  };

  async function verifyOtp() {
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      setErr('Please enter the complete 6-digit OTP');
      return;
    }

    setErr('');
    setLoading(true);
    
    try {
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({phoneNumber, otp: otpString})
      });

      if (!response.ok) {
        const errorData = await response.json();
        setErr(errorData.error || 'Invalid OTP');
        // Clear OTP on error
        setOtp(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      } else {
        const data = await response.json();
        
        // Store token based on role and redirect (using sessionStorage for session-based auth)
        if (data.role === 'OWNER') {
          sessionStorage.setItem('ownerToken', data.token);
          router.push('/owner/dashboard');
        } else if (data.role === 'ORGANISER') {
          sessionStorage.setItem('orgToken', data.token);
          if (data.user) {
            sessionStorage.setItem('orgUser', JSON.stringify(data.user));
          }
          
          // Check if organiser registration is complete
          const userId = data.user?.id || data.user?._id;
          if (userId) {
            try {
              const checkResponse = await fetch(`/api/isregistered/${userId}`, {
                headers: {
                  'Authorization': `Bearer ${data.token}`
                }
              });
              
              if (checkResponse.ok) {
                const checkData = await checkResponse.json();
                const registerdata = checkData.registerdata || checkData;
                
                // If registration is not complete, redirect to register-show page
                if (!registerdata.organiser_registration) {
                  router.push('/register-show');
                  return;
                }
              }
            } catch (error) {
              console.error('Error checking registration status:', error);
              // On error, proceed to dashboard
            }
          }
          
          router.push('/organiser/dashboard');
        } else if (data.role === 'GATEKEEPER') {
          sessionStorage.setItem('gatekeeper_token', data.token);
          sessionStorage.setItem('gatekeeper_data', JSON.stringify({
            gateKeeper: data.gateKeeper,
            event: data.event
          }));
          router.push('/gatekeeper/dashboard');
        }
      }
    } catch (error) {
      setErr('Connection failed');
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    setResendLoading(true);
    setErr('');
    
    try {
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({phoneNumber})
      });

      if (!response.ok) {
        const errorData = await response.json();
        setErr(errorData.error || 'Failed to resend OTP');
      } else {
        // Reset countdown
        setCountdown(60);
        setCanResend(false);
        setOtp(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch (error) {
      setErr('Connection failed');
    } finally {
      setResendLoading(false);
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      verifyOtp();
    }
  };

  return (
    <div className="overflow-hidden flex items-center justify-center p-4 relative min-h-screen">
      {/* Full-viewport Background */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-indigo-600/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-purple-400/20 to-blue-600/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-cyan-400/10 to-blue-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        
        {/* Glass morphism card */}
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-lg border border-white/20 p-6 relative overflow-hidden">
          {/* Decorative gradient */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500"></div>
          
          {/* Header */}
          <div className="text-center mb-6">
            <div className="relative mx-auto mb-5">
              {/* Animated icon background */}
              <div className="absolute inset-0 bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl blur-lg opacity-30 animate-pulse"></div>
              <div className="relative mx-auto h-14 w-14 bg-gradient-to-r from-green-600 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" width="1.75em" height="1.75em" viewBox="0 0 384 512">
                  <path fill="#fff" d="M16 64C16 28.7 44.7 0 80 0H304c35.3 0 64 28.7 64 64V448c0 35.3-28.7 64-64 64H80c-35.3 0-64-28.7-64-64V64zm80 80c-8.8 0-16 7.2-16 16s7.2 16 16 16H288c8.8 0 16-7.2 16-16s-7.2-16-16-16H96zm0 80c-8.8 0-16 7.2-16 16s7.2 16 16 16H288c8.8 0 16-7.2 16-16s-7.2-16-16-16H96zm0 80c-8.8 0-16 7.2-16 16s7.2 16 16 16H288c8.8 0 16-7.2 16-16s-7.2-16-16-16H96z"></path>
                </svg>
              </div>
            </div>
            
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent mb-1">
              Verify OTP
            </h1>
            <p className="text-gray-600 text-sm">
              Enter the 6-digit code sent to
            </p>
            <p className="text-blue-600 font-semibold text-sm">
              {phoneNumber}
            </p>
          </div>

          {/* OTP Input */}
          <div className="space-y-5">
            <div className="flex justify-center space-x-3 mb-6">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => (inputRefs.current[index] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  className="w-12 h-12 text-center text-xl font-bold bg-white/50 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500/50 focus:border-green-500 transition-all duration-300 outline-none text-gray-900"
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  onKeyPress={handleKeyPress}
                />
              ))}
            </div>

            {err && (
              <div className="bg-red-50/80 backdrop-blur-sm border border-red-200 rounded-xl p-3.5 flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <span className="text-red-800 font-medium text-sm">{err}</span>
              </div>
            )}

            <button 
              onClick={verifyOtp}
              disabled={loading || otp.join('').length !== 6}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-300 flex items-center justify-center space-x-3 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none disabled:shadow-lg"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="text-lg">Verifying...</span>
                </>
              ) : (
                <>
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="text-lg">Verify OTP</span>
                </>
              )}
            </button>

            {/* Resend OTP */}
            <div className="text-center">
              {canResend ? (
                <button
                  onClick={resendOtp}
                  disabled={resendLoading}
                  className="text-green-600 hover:text-green-500 font-medium text-sm disabled:opacity-50"
                >
                  {resendLoading ? 'Sending...' : 'Resend OTP'}
                </button>
              ) : (
                <p className="text-gray-500 text-sm">
                  Resend OTP in {countdown}s
                </p>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="mt-6 text-center">
            <div className="flex justify-center text-sm">
              <button
                onClick={() => router.push('/login')}
                className="text-blue-600 hover:text-blue-500 font-medium"
              >
                ← Back to Login
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
