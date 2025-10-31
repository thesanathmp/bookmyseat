"use client";

import React from 'react';

interface InterestCardProps {
  interestCount: number;
  isInterested: boolean;
  onInterestToggle: () => void;
  loading?: boolean;
}

export default function InterestCard({ 
  interestCount, 
  isInterested, 
  onInterestToggle, 
  loading = false 
}: InterestCardProps) {
  const formatCount = (count: number) => {
    if (count >= 1000) {
      return `${(count / 1000).toFixed(0)}K+`;
    }
    return count.toString();
  };

  return (
    <div className=" bg-white/95 backdrop-blur-sm rounded-xl p-6 shadow-md ring-1 ring-slate-200/50 overflow-hidden">
      {/* Background blur effect */}
      <div className="absolute inset-0 bg-white shadow-md backdrop-blur-sm"></div>
      
      {/* Content */}
      <div className="relative z-10 flex items-center justify-between">
        {/* Left side - Icon and text */}
        <div className="flex items-center gap-4">
          {/* Thumbs up icon */}
          <div className="p-2 bg-orange-500 rounded-lg shadow-lg">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
            </svg>
          </div>
          
          {/* Text content */}
          <div>
            <div className="text-black font-semibold text-lg">
              {formatCount(interestCount)} are interested
            </div>
          </div>
        </div>

        {/* Right side - Action button */}
        <button
          onClick={onInterestToggle}
          disabled={loading}
          className={`
            px-6 py-3 rounded-lg font-semibold text-sm transition-all duration-200 
            border border-gray-300 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95
            disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
            ${isInterested 
              ? 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200' 
              : 'bg-white text-gray-800 hover:bg-gray-50'
            }
          `}
        >
          {loading ? (
            <div className="flex items-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-600 border-t-transparent"></div>
              <span>Loading...</span>
            </div>
          ) : (
            isInterested ? "I'm interested ✓" : "I'm interested"
          )}
        </button>
      </div>
    </div>
  );
}
