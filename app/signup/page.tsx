'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import LoginIcon from '@mui/icons-material/Login';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onSubmit();
    }
  };

  async function onSubmit() {
    setErr('');
    if (!name || !email || !phoneNumber || !password) {
      setErr('Please fill all fields');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          mobile: phoneNumber, // API expects 'mobile' field
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErr(data.error || 'Registration failed');
        return;
      }

      if (data.created) {
        // Registration successful
        router.push('/login');
      } else {
        // Customer already exists
        setErr('An account with this email or phone number already exists');
      }
    } catch (e) {
      setErr('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="overflow-hidden flex items-center justify-center p-4 relative">
      {/* Background */}
      <div className="fixed inset-0 -z-10 bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-indigo-600/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-purple-400/20 to-blue-600/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-cyan-400/10 to-blue-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="w-full max-w-md relative z-10">
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-lg border border-white/20 p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#f09536]"></div>

          <div className="text-center mb-6">
            <div className="relative mx-auto mb-5">
              <div className="relative mx-auto h-14 w-14 bg-[#f09536] text-white rounded-2xl flex items-center justify-center shadow-lg">
                <HowToRegIcon sx={{ fontSize: 32 }} />
              </div>
            </div>

            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent mb-1">Create your account</h1>
            <p className="text-gray-600 text-sm">Sign up to get started</p>
          </div>

          <div className="space-y-5">
            <div className="relative">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Full Name</label>
              <input
                type="text"
                className="w-full px-4 py-3 bg-white/50 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f09536] transition-all duration-300 outline-none placeholder-gray-400 text-gray-900"
                placeholder="Enter your name"
                value={name}
                onChange={e => setName(e.target.value)}
                onKeyPress={handleKeyPress}
              />
            </div>

            <div className="relative">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email Address</label>
              <input
                type="email"
                className="w-full px-4 py-3 bg-white/50 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f09536] transition-all duration-300 outline-none placeholder-gray-400 text-gray-900"
                placeholder="Enter your email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyPress={handleKeyPress}
              />
            </div>

            <div className="relative">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Phone Number</label>
              <input
                type="tel"
                className="w-full px-4 py-3 bg-white/50 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#f09536] transition-all duration-300 outline-none placeholder-gray-400 text-gray-900"
                placeholder="+91 9876543210"
                value={phoneNumber}
                onChange={e => setPhoneNumber(e.target.value)}
                onKeyPress={handleKeyPress}
              />
            </div>

            <div className="relative">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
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
                    <svg xmlns="http://www.w3.org/2000/svg" width="2em" height="1em" viewBox="0 0 472 384"><path fill="#000000" d="M235 32q79 0 142.5 44.5T469 192q-28 71-91.5 115.5T235 352T92 307.5T0 192q28-71 92-115.5T235 32zm0 267q44 0 75-31.5t31-75.5t-31-75.5T235 85t-75.5 31.5T128 192t31.5 75.5T235 299zm-.5-171q26.5 0 45.5 18.5t19 45.5t-19 45.5t-45.5 18.5t-45-18.5T171 192t18.5-45.5t45-18.5z"/></svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="2em" height="1em" viewBox="0 0 472 408"><path fill="#000000" d="M235 85q-20 0-39 8l-46-46q41-15 84-15q79 0 143 44.5T469 192q-23 60-73 101l-62-62q7-19 7-39q0-44-31-75.5T235 85zM21 27L48 0l379 378l-27 27l-63-62l-9-9q-45 18-93 18q-79 0-143-44.5T0 192q25-64 80-106L70 76zm118 118q-11 23-11 47q0 44 31.5 75.5T235 299q24 0 47-12l-33-33q-8 2-14 2q-27 0-45.5-18.5T171 192q0-7 1-14zm92-17h4q26 0 45 19t19 45l-1 4z"/></svg>
                  )}
                </button>
              </div>
            </div>

            {err && (
              <div className="bg-red-50/80 backdrop-blur-sm border border-red-200 rounded-xl p-3.5 flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <span className="text-red-800 font-medium text-sm">{err}</span>
              </div>
            )}

            <button
              onClick={onSubmit}
              disabled={loading || !name || !email || !phoneNumber || !password}
              className="w-full bg-[#f09536] hover:bg-[#f09536]/80 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-300 flex items-center justify-center space-x-3 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none disabled:shadow-lg disabled:opacity-50"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  <span className="text-lg">Creating account...</span>
                </>
              ) : (
                <>
                  <LoginIcon sx={{ fontSize: 22 }} />
                  <span className="text-lg">Sign Up</span>
                </>
              )}
            </button>

            <div className="mt-4 text-center text-sm">
              <span className="text-gray-600">Already have an account? </span>
              <a href="/login" className="text-[#f09536] hover:opacity-80 font-medium">Sign in</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


