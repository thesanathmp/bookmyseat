'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import LoginIcon from '@mui/icons-material/Login';

export default function UnifiedLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginMethod, setLoginMethod] = useState<'email' | 'otp'>('email');
  const router = useRouter();

  async function submitEmailLogin() { 
    setErr(''); 
    setLoading(true);
    try {
      // Use existing unified owner login API
      const response = await fetch('/api/login', {
        method: 'POST', 
        headers: {'Content-Type': 'application/json'}, 
        body: JSON.stringify({email, password})
      }); 
      
      if (!response.ok) {
        const errorData = await response.json();
        setErr(errorData.error || 'Invalid credentials');
      } else { 
        const data = await response.json(); 
        // Determine role from response (fallback to USER if not present)
        const role = data?.user?.role || data?.role || 'USER';

        // Store token based on role and redirect
        if (role === 'OWNER') {
          localStorage.setItem('ownerToken', data.token);
          if (data.user) localStorage.setItem('ownerUser', JSON.stringify(data.user));
          router.push('/owner/dashboard');
        } else if (role === 'ORGANISER') {
          localStorage.setItem('orgToken', data.token);
          if (data.user) localStorage.setItem('orgUser', JSON.stringify(data.user));
          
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
        } else if (role === 'GATEKEEPER') {
          localStorage.setItem('gatekeeper_token', data.token);
          if (data.gateKeeper || data.event) {
            localStorage.setItem('gatekeeper_data', JSON.stringify({
              gateKeeper: data.gateKeeper,
              event: data.event
            }));
          }
          router.push('/gatekeeper/dashboard');
        } else if (role === 'USER') {
          // Regular users go to home page
          localStorage.setItem('userToken', data.token);
          if (data.user) localStorage.setItem('user', JSON.stringify(data.user));
          router.push('/home');
        } else {
          // Default fallback for regular users
          localStorage.setItem('userToken', data.token);
          router.push('/home');
        }
      } 
    } catch (error) {
      setErr('Connection failed');
    } finally {
      setLoading(false);
    }
  }

  async function submitOtpLogin() {
    setErr('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({phoneNumber})
      });

      if (!response.ok) {
        const errorData = await response.json();
        setErr(errorData.error || 'Failed to send OTP');
      } else {
        // Redirect to OTP verification page
        router.push(`/login/verify-otp?phone=${encodeURIComponent(phoneNumber)}`);
      }
    } catch (error) {
      setErr('Connection failed');
    } finally {
      setLoading(false);
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (loginMethod === 'email') {
        submitEmailLogin();
      } else {
        submitOtpLogin();
      }
    }
  };

  return (
    <div className="overflow-hidden flex items-center justify-center p-4 relative">
      {/* Full-viewport Background (escapes outer layout constraints) */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-indigo-600/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-purple-400/20 to-blue-600/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-cyan-400/10 to-blue-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        
        {/* Glass morphism card */}
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-lg border border-white/20 p-6 relative overflow-hidden">
          {/* Decorative gradient */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#f09536]"></div>
          
          {/* Header */}
          <div className="text-center mb-6">
            <div className="relative mx-auto mb-5">
              {/* Animated icon background */}
              <div className="absolute inset-0 rounded-2xl opacity-30"></div>
              <div className="relative mx-auto h-14 w-14 bg-[#f09536] rounded-2xl flex items-center justify-center shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" width="1.75em" height="1.75em" viewBox="0 0 344 384">
                  <path fill="#fff" d="M170.5 192q-35.5 0-60.5-25t-25-60.5T110 46t60.5-25T231 46t25 60.5t-25 60.5t-60.5 25zm0 43q31.5 0 69.5 9t69.5 29.5T341 320v43H0v-43q0-26 31.5-46.5T101 244t69.5-9z"></path>
                </svg>
              </div>
            </div>
            
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent mb-1">
              Welcome Back
            </h1>
            <p className="text-gray-600 text-sm">Sign in to your account</p>
          </div>

          {/* Login Method Toggle */}
          <div className="mb-6">
            <div className="flex bg-gray-100/50 rounded-xl p-1">
              <button
                onClick={() => setLoginMethod('email')}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
                  loginMethod === 'email'
                    ? 'bg-white text-black-500 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Email & Password
              </button>
              <button
                onClick={() => setLoginMethod('otp')}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
                  loginMethod === 'otp'
                    ? 'bg-white text-black-500 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Sign in with OTP
              </button>
            </div>
          </div>

          {/* Form */}
          <div className="space-y-5">
            {loginMethod === 'email' ? (
              <>
                <div className="relative">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <input 
                      type="email"
                      className="w-full px-4 py-3 bg-white/50 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f09536] transition-all duration-300 outline-none placeholder-gray-400 text-gray-900"
                      placeholder="Enter your email"
                      value={email} 
                      onChange={e => setEmail(e.target.value)}
                      onKeyPress={handleKeyPress}
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                      <svg xmlns="http://www.w3.org/2000/svg" width="2em" height="1em" viewBox="0 0 432 384">
                        <path fill="#000000" d="M384 21q18 0 30.5 12.5T427 64v256q0 18-12.5 30.5T384 363H43q-18 0-30.5-12.5T0 320V64q0-18 12.5-30.5T43 21h341zm0 86V64L213 171L43 64v43l170 106z"></path>
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input 
                      type={showPassword ? "text" : "password"}
                      className="w-full px-4 py-3 bg-white/50 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f09536] transition-all duration-300 outline-none placeholder-gray-400 text-gray-900 pr-12"
                      placeholder="••••••••"
                      value={password} 
                      onChange={e => setPassword(e.target.value)}
                      onKeyPress={handleKeyPress}
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 transition-colors"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <svg xmlns="http://www.w3.org/2000/svg" width="2em" height="1em" viewBox="0 0 472 384 " className='mb-6'>
                          <path fill="#000000" d="M235 32q79 0 142.5 44.5T469 192q-28 71-91.5 115.5T235 352T92 307.5T0 192q28-71 92-115.5T235 32zm0 267q44 0 75-31.5t31-75.5t-31-75.5T235 85t-75.5 31.5T128 192t31.5 75.5T235 299zm-.5-171q26.5 0 45.5 18.5t19 45.5t-19 45.5t-45.5 18.5t-45-18.5T171 192t18.5-45.5t45-18.5z"></path>
                        </svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" width="2em" height="1em" viewBox="0 0 472 408" className='mb-6'>
                          <path fill="#000000" d="M235 85q-20 0-39 8l-46-46q41-15 84-15q79 0 143 44.5T469 192q-23 60-73 101l-62-62q7-19 7-39q0-44-31-75.5T235 85zM21 27L48 0l379 378l-27 27l-63-62l-9-9q-45 18-93 18q-79 0-143-44.5T0 192q25-64 80-106L70 76zm118 118q-11 23-11 47q0 44 31.5 75.5T235 299q24 0 47-12l-33-33q-8 2-14 2q-27 0-45.5-18.5T171 192q0-7 1-14zm92-17h4q26 0 45 19t19 45l-1 4z"></path>
                        </svg>
                      )}
                    </button>
                                <div className="flex items-center justify-end text-sm mt-2">
              <a href="/forgot-password" className="text-[#f09536] hover:opacity-80 font-medium">Forgot password?</a>
            </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="relative">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Phone Number
                </label>
                <div className="relative">
                  <input 
                    type="tel"
                    className="w-full px-4 py-3 bg-white/50 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all duration-300 outline-none placeholder-gray-400 text-gray-900"
                    placeholder="+91 9876543210"
                    value={phoneNumber} 
                    onChange={e => setPhoneNumber(e.target.value)}
                    onKeyPress={handleKeyPress}
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                    <svg xmlns="http://www.w3.org/2000/svg" width="2em" height="1em" viewBox="0 0 384 512">
                      <path fill="#000000" d="M16 64C16 28.7 44.7 0 80 0H304c35.3 0 64 28.7 64 64V448c0 35.3-28.7 64-64 64H80c-35.3 0-64-28.7-64-64V64zm80 80c-8.8 0-16 7.2-16 16s7.2 16 16 16H288c8.8 0 16-7.2 16-16s-7.2-16-16-16H96zm0 80c-8.8 0-16 7.2-16 16s7.2 16 16 16H288c8.8 0 16-7.2 16-16s-7.2-16-16-16H96zm0 80c-8.8 0-16 7.2-16 16s7.2 16 16 16H288c8.8 0 16-7.2 16-16s-7.2-16-16-16H96z"></path>
                    </svg>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-1">We'll send you a 6-digit verification code</p>
              </div>
            )}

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
              onClick={loginMethod === 'email' ? submitEmailLogin : submitOtpLogin}
              disabled={loading || (loginMethod === 'email' ? (!email || !password) : !phoneNumber)}
              className="w-full bg-[#f09536] hover:bg-[#f09536]/80 disabled:from-gray-400 disabled:to-gray-500 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-300 flex items-center justify-center space-x-3 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none disabled:shadow-lg"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span className="text-lg">
                    {loginMethod === 'email' ? 'Signing in...' : 'Sending OTP...'}
                  </span>
                </>
              ) : (
                <>
                  <LoginIcon sx={{ fontSize: 22 }} />
                  <span className="text-lg">
                    {loginMethod === 'email' ? 'Sign In' : 'Send OTP'}
                  </span>
                </>
              )}
            </button>
            <div className="mt-4 text-center text-sm">
              <span className="text-gray-600">Don't have an account? </span>
              <a href="/signup" className="text-[#f09536] hover:opacity-80 font-medium">Sign up</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
