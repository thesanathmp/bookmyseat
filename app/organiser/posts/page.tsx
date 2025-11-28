"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { authenticatedFetch } from '@/lib/api-utils';
import OrganiserHeader from "@/components/OrganiserHeader";

export default function PostsPage() {
  const router = useRouter();
  const [allEvents, setAllEvents] = useState<any[]>([]);
  const [organiserId, setOrganiserId] = useState<string | null>(null);
  const [allEventsLoading, setAllEventsLoading] = useState(false);
  const [allEventsError, setAllEventsError] = useState<string | null>(null);
  const [selectedEventForPosts, setSelectedEventForPosts] = useState<string | null>(null);
  const [eventPosts, setEventPosts] = useState<any[]>([]);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);
  const [createPostLoading, setCreatePostLoading] = useState(false);
  const [postFormData, setPostFormData] = useState({
    description: '',
    image: null as File | null
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Load events for this organiser
  useEffect(() => {
    const loadEvents = async () => {
      try {
        setAllEventsLoading(true);
        setAllEventsError(null);
        const orgToken = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : null;
        const orgUser = typeof window !== 'undefined' ? sessionStorage.getItem('orgUser') : null;

        if (!orgToken || !orgUser) {
          router.push('/login');
          return;
        }

        let parsedOrganiserId: string | null = null;
        try {
          const userData = JSON.parse(orgUser);
          parsedOrganiserId = userData?._id || userData?.id || userData?.user_id || null;
        } catch (error) {
          console.error('Error parsing organiser data:', error);
        }

        if (!parsedOrganiserId) {
          router.push('/login');
          return;
        }

        setOrganiserId(parsedOrganiserId);

        // Call organiser profile API which returns events for this organiser
        const apiUrl = `/api/owner/organiser/${parsedOrganiserId}/profile`;
        const response = await authenticatedFetch(apiUrl);
        
        if (response.ok) {
          const data = await response.json();
          // Extract events from the response
          const allEvents = Array.isArray(data.events) ? data.events : [];

          // Filter events to only show approved ones
          const filteredEvents = allEvents.filter((event: any) => {
            return event?.isApproved;
          });

          setAllEvents(filteredEvents);

          if (
            selectedEventForPosts &&
            !filteredEvents.some(
              (event: any) => String(event._id || event.id) === selectedEventForPosts
            )
          ) {
            setSelectedEventForPosts(null);
            setEventPosts([]);
          }
        } else {
          setAllEventsError('Failed to load events');
        }
      } catch (error) {
        console.error('Error loading events:', error);
        setAllEventsError('Failed to load events');
      } finally {
        setAllEventsLoading(false);
      }
    };

    loadEvents();
  }, [router, selectedEventForPosts]);

  // Load posts for selected event
  const loadEventPosts = async (eventId: string) => {
    try {
      setPostsLoading(true);
      setPostsError(null);
      const orgToken = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : null;
      const response = await authenticatedFetch(`/api/events/${eventId}/posts`, {
        headers: orgToken ? { Authorization: `Bearer ${orgToken}` } : {}
      });
      
      if (response.ok) {
        const posts = await response.json();
        setEventPosts(Array.isArray(posts) ? posts : []);
      } else {
        setPostsError('Failed to load posts');
      }
    } catch (error) {
      console.error('Error loading posts:', error);
      setPostsError('Failed to load posts');
    } finally {
      setPostsLoading(false);
    }
  };

  const handleEventSelectForPosts = (eventId: string) => {
    setSelectedEventForPosts(eventId);
    if (eventId) {
      loadEventPosts(eventId);
    } else {
      setEventPosts([]);
    }
  };

  const createPost = async () => {
    if (!selectedEventForPosts || !postFormData.description || !postFormData.image) {
      alert('Please fill in all fields');
      return;
    }

    try {
      setCreatePostLoading(true);
      const orgToken = typeof window !== 'undefined' ? sessionStorage.getItem('orgToken') : null;
      
      const formData = new FormData();
      formData.append('description', postFormData.description);
      formData.append('image', postFormData.image);

      const response = await authenticatedFetch(`/api/events/${selectedEventForPosts}/posts`, {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        setShowCreatePostModal(false);
        setPostFormData({ description: '', image: null });
        setImagePreview(null);
        // Refresh posts
        await loadEventPosts(selectedEventForPosts);
        alert('Post created successfully!');
      } else {
        const error = await response.json().catch(() => ({}));
        alert(error.error || 'Failed to create post');
      }
    } catch (error) {
      console.error('Error creating post:', error);
      alert('Failed to create post');
    } finally {
      setCreatePostLoading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setPostFormData({ ...postFormData, image: file });
    
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <OrganiserHeader
        title="Posts Management"
        subtitle="Create and manage posts for your events to keep subscribers updated"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          {/* Event Selection */}
          <div className="mb-8">
            <label className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Select Event
            </label>
            {allEventsLoading ? (
              <div className="flex items-center justify-center py-6 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50">
                <div className="flex flex-col items-center gap-3">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#f09536]"></div>
                  <span className="text-gray-600 font-medium">Loading events...</span>
                </div>
              </div>
            ) : allEventsError ? (
              <div className="bg-red-50 border-2 border-red-200 text-red-800 rounded-xl p-4 flex items-center gap-3">
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {allEventsError}
              </div>
            ) : (
              <div className="relative">
                <select
                  value={selectedEventForPosts || ''}
                  onChange={(e) => handleEventSelectForPosts(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-[#f09536] focus:border-[#f09536] outline-none bg-white text-gray-900 font-medium shadow-sm hover:border-gray-400 transition-colors appearance-none cursor-pointer"
                >
                  <option value="">Choose an event...</option>
                  {allEvents.map((event) => (
                    <option key={event._id || event.id} value={event._id || event.id}>
                      {event.name} - {new Date(event.date).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}
                    </option>
                  ))}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            )}
            {!allEventsLoading && !allEventsError && allEvents.length === 0 && (
              <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50 mt-4">
                <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-gray-500 font-medium">No events available</p>
                <p className="text-gray-400 text-sm mt-1">Create an event first to manage posts</p>
              </div>
            )}
          </div>

          {/* Create Post Button */}
          {selectedEventForPosts && (
            <div className="mb-8">
              <button
                onClick={() => setShowCreatePostModal(true)}
                className="bg-[#f09536] text-white px-5 py-2.5 rounded-lg hover:bg-orange-600 transition-colors duration-200 flex items-center gap-2 font-semibold shadow-sm hover:shadow"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Create New Post
              </button>
            </div>
          )}

          {/* Posts List */}
          {selectedEventForPosts && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                  </svg>
                  Event Posts
                  {eventPosts.length > 0 && (
                    <span className="ml-2 px-2.5 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">
                      {eventPosts.length}
                    </span>
                  )}
                </h3>
              </div>
              {postsLoading ? (
                <div className="flex items-center justify-center py-16 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50">
                  <div className="flex flex-col items-center gap-3">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#f09536]"></div>
                    <span className="text-gray-600 font-medium">Loading posts...</span>
                  </div>
                </div>
              ) : postsError ? (
                <div className="bg-red-50 border-2 border-red-200 text-red-800 rounded-xl p-4 flex items-center gap-3">
                  <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {postsError}
                </div>
              ) : eventPosts.length > 0 ? (
                <div className="space-y-4">
                  {eventPosts.map((post, index) => (
                    <div key={post._id || index} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <div className="flex items-start gap-4">
                        <img 
                          src={post.image} 
                          alt="Post" 
                          className="w-16 h-16 object-cover rounded-lg flex-shrink-0" 
                        />
                        <div className="flex-1">
                          <p className="text-gray-800 mb-2">{post.description}</p>
                          <div className="flex items-center justify-between text-sm text-gray-500">
                            <span>Posted by {post.createdBy?.user_role || 'Organiser'}</span>
                            <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-16 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50">
                  <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                  </svg>
                  <p className="text-gray-500 font-medium mb-2">No posts available for this event yet</p>
                  <p className="text-gray-400 text-sm">Create your first post to keep subscribers updated</p>
                </div>
              )}
            </div>
          )}

          {!selectedEventForPosts && !allEventsLoading && allEvents.length > 0 && (
            <div className="text-center py-16 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50">
              <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-gray-500 font-medium">Select an event to manage posts</p>
            </div>
          )}
        </div>
      </div>

      {/* Create Post Modal */}
      {showCreatePostModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Create New Post</h3>
              <button
                onClick={() => {
                  setShowCreatePostModal(false);
                  setPostFormData({ description: '', image: null });
                  setImagePreview(null);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <form onSubmit={(e) => { e.preventDefault(); createPost(); }}>
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
                <textarea
                  value={postFormData.description}
                  onChange={(e) => setPostFormData({ ...postFormData, description: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-[#f09536] focus:border-[#f09536] outline-none resize-none"
                  rows={4}
                  placeholder="Write your post description..."
                  required
                />
              </div>
              
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Image</label>
                <div className="space-y-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="w-full px-4 py-2.5 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-[#f09536] focus:border-[#f09536] outline-none file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#f09536] file:text-white hover:file:bg-orange-600 file:cursor-pointer"
                    required
                  />
                  {imagePreview && (
                    <div className="relative">
                      <img 
                        src={imagePreview} 
                        alt="Preview" 
                        className="w-full h-48 object-cover rounded-xl border-2 border-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setImagePreview(null);
                          setPostFormData({ ...postFormData, image: null });
                        }}
                        className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreatePostModal(false);
                    setPostFormData({ description: '', image: null });
                    setImagePreview(null);
                  }}
                  className="flex-1 px-4 py-2.5 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPostLoading}
                  className="flex-1 px-4 py-2.5 bg-[#f09536] text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-colors shadow-sm hover:shadow"
                >
                  {createPostLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Creating...
                    </span>
                  ) : (
                    'Create Post'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

