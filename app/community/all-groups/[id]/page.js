'use client';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from "@/lib/supabase";
import { useParams, useRouter } from 'next/navigation';
import { FiInfo, FiShare2, FiBell, FiEdit3, FiMoreHorizontal, FiMenu, FiX, FiUserPlus, FiLock, FiUserCheck, FiChevronDown, FiChevronUp } from "react-icons/fi";
import InviteConnectionsModal from '@/components/Community/GoupData/invite-connections-modal';
import { 
  FiSearch, 
  FiMoreVertical, 
  FiFlag,
  FiImage, 
  FiLink, 
  FiSettings, 
  FiLogOut, 
  FiRefreshCw,
  FiMessageSquare,
  FiCheck,
  FiUser,
  FiCamera
} from 'react-icons/fi';
import SHEconomyPostComposerTrigger from "@/components/Community/post-composer/sheconomy-post-composer-trigger";
import { toast } from 'sonner';
import MessageModal from "@/components/Community/profile/MessageModal";
import EditGroupModal from '@/components/Community/GoupData/EditGroupModal';
import LeaveGroupModal from '@/components/Community/GoupData/LeaveGroupModal';
import ActiveGroupBadgeModal from '@/components/Community/GoupData/ActiveGroupBadgeModal';
import EnhancedSHEconomyPostModal from "@/components/Community/post-composer/enhanced-sheconomy-post-modal";
import SHEconomyPostCard from "@/components/Community/feed/sheconomy-post-card";

const GroupDetailPage = () => {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id;
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const menuRef = useRef(null);
  const mobileSidebarRef = useRef(null);
  const [notificationModalOpen, setNotificationModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false); 
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [badgeModalOpen, setBadgeModalOpen] = useState(false);
  const [postComposerOpen, setPostComposerOpen] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [isMember, setIsMember] = useState(false);
  const [joining, setJoining] = useState(false);
  const [memberDetails, setMemberDetails] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [currentUserProfile, setCurrentUserProfile] = useState(null);
  const [userRecentGroups, setUserRecentGroups] = useState([]);
  const [showAllGroups, setShowAllGroups] = useState(false);
  
  // Analytics data state
  const [analyticsData, setAnalyticsData] = useState({
    active_members: 0,
    new_members: 0,
    posts: 0,
    post_views: 0
  });

  // Function to open invite modal
  const handleOpenInviteModal = useCallback(() => {
    if (!group || !group.id) {
      toast.error('Group information is missing');
      return;
    }
    
    setSelectedGroup({
      id: group.id,
      title: group.title
    });
    setShowInviteModal(true);
  }, [group]);

  // Fetch user's recent groups
  const fetchUserRecentGroups = useCallback(async (userId) => {
    try {
      // Fetch groups the user has joined (excluding current group)
      const { data: memberships, error } = await supabase
        .from('group_members')
        .select(`
          group_id,
          joined_at,
          groups!inner (
            id,
            title,
            avatar_url,
            members_count,
            group_type
          )
        `)
        .eq('user_id', userId)
        .eq('status', 'approved')
        .neq('group_id', groupId)
        .order('joined_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      const getImageUrl = (path, bucket) => {
        if (!path) return null;
        if (path.startsWith('http')) return path;
        return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
      };

      const groups = memberships?.map(membership => ({
        ...membership.groups,
        avatar_url: getImageUrl(membership.groups.avatar_url, 'group-avatars'),
        joined_at: membership.joined_at
      })) || [];

      setUserRecentGroups(groups);
    } catch (error) {
      console.error('Error fetching user groups:', error);
    }
  }, [groupId]);

  // Fetch current user profile
  const fetchCurrentUserProfile = useCallback(async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;

      const getImageUrl = (path, bucket) => {
        if (!path) return null;
        if (path.startsWith('http')) return path;
        return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
      };

      setCurrentUserProfile({
        ...data,
        avatar_url: getImageUrl(data.avatar_url, 'avatars'),
        cover_url: getImageUrl(data.cover_url, 'covers'),
      });
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  }, []);

  // Check if current user is a member of the group
  const checkMembership = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setIsMember(false);
        return false;
      }

      setCurrentUser(user);
      
      // Fetch user profile
      await fetchCurrentUserProfile(user.id);
      
      // Fetch user's recent groups
      await fetchUserRecentGroups(user.id);

      // Check if user is in group_members table
      const { data: membership, error } = await supabase
        .from('group_members')
        .select('*')
        .eq('group_id', groupId)
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error checking membership:', error);
      }

      const isUserMember = !!membership;
      setIsMember(isUserMember);
      
      if (isUserMember) {
        setMemberDetails(membership);
      }
      
      return isUserMember;
    } catch (error) {
      console.error('Error checking membership:', error);
      setIsMember(false);
      return false;
    }
  }, [groupId, fetchCurrentUserProfile, fetchUserRecentGroups]);

  // Handle join group
  const handleJoinGroup = async () => {
    setJoining(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error('Please login to join this group');
        router.push('/login');
        return;
      }

      // Check if already a member
      const { data: existingMember } = await supabase
        .from('group_members')
        .select('id')
        .eq('group_id', groupId)
        .eq('user_id', user.id)
        .single();

      if (existingMember) {
        toast.info('You are already a member of this group');
        setIsMember(true);
        return;
      }

      // Add user to group_members
      const { error: joinError } = await supabase
        .from('group_members')
        .insert({
          group_id: groupId,
          user_id: user.id,
          role: 'member',
          status: 'approved'
        });

      if (joinError) throw joinError;

      // Increment members count
      const { error: updateError } = await supabase
        .rpc('increment_members_count', { group_id: groupId });

      if (updateError) {
        console.error('Error updating members count:', updateError);
      }

      // Fetch member details
      const { data: newMembership } = await supabase
        .from('group_members')
        .select('*')
        .eq('group_id', groupId)
        .eq('user_id', user.id)
        .single();

      setMemberDetails(newMembership);
      setIsMember(true);
      
      // Refresh user's recent groups
      await fetchUserRecentGroups(user.id);
      
      toast.success(`You have joined "${group.title}"`);
      
      // Refresh group details to get updated member count
      fetchGroupDetails();
      
    } catch (error) {
      console.error('Error joining group:', error);
      toast.error('Error joining group. Please try again.');
    } finally {
      setJoining(false);
    }
  };

  // Handle leave group
  const handleConfirmLeave = async () => {
    setLeaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error('You must be logged in to leave a group');
        return;
      }

      const { error: deleteError } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', user.id);

      if (deleteError) throw deleteError;

      const { error: rpcError } = await supabase
        .rpc('decrement_members_count', { group_id: groupId });

      if (rpcError) {
        console.error('Error decrementing members count:', rpcError);
      }

      setIsMember(false);
      setMemberDetails(null);
      
      // Refresh user's recent groups
      await fetchUserRecentGroups(user.id);
      
      toast.success(`You have left "${group.title}"`);
      router.push('/community/groups');
      
    } catch (error) {
      console.error('Error leaving group:', error);
      toast.error('Error leaving group. Please try again.');
    } finally {
      setLeaving(false);
      setLeaveModalOpen(false);
    }
  };

  // Memoized fetch function to prevent infinite re-renders
  const fetchGroupDetails = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('groups')
        .select(`
          *,
          creator:profiles!groups_created_by_fkey (
            id,
            full_name,
            username,
            avatar_url,
            cover_url,
            email,
            headline,
            industry,
            location
          )
        `)
        .eq('id', groupId)
        .single();

      if (error) throw error;

      // Fetch posts count for this group
      const { count: postsCount, error: postsError } = await supabase
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('group_id', groupId);

      if (postsError) {
        console.error('Error fetching posts count:', postsError);
      }

      // Fetch post views count
      let postViewsCount = 0;
      try {
        const { count: viewsCount, error: viewsError } = await supabase
          .from('post_views')
          .select('*', { count: 'exact', head: true })
          .eq('group_id', groupId);

        if (!viewsError) {
          postViewsCount = viewsCount || 0;
        }
      } catch (viewsError) {
        console.error('Error fetching post views count:', viewsError);
      }

      const getImageUrl = (path, bucket) => {
        if (!path) return null;
        if (path.startsWith('http')) return path;
        return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
      };

      // Check if current user is the owner
      const { data: { user } } = await supabase.auth.getUser();
      const isOwner = user?.id === data.created_by;

      const groupWithImages = {
        ...data,
        avatar_url: getImageUrl(data.avatar_url, 'group-avatars'),
        cover_url: getImageUrl(data.cover_url, 'group-covers'),
        owner_name: data.creator?.full_name || data.creator?.username || 'Unknown User',
        owner_avatar: getImageUrl(data.creator?.avatar_url, 'avatars'),
        owner_cover: getImageUrl(data.creator?.cover_url, 'covers'),
        owner_headline: data.creator?.headline,
        owner_industry: data.creator?.industry,
        owner_location: data.creator?.location,
        owner_email: data.creator?.email,
        isOwner: isOwner,
        posts_count: postsCount || 0,
        post_views_count: postViewsCount || 0,
        active_members_count: data.members_count || 1,
        members_count: data.members_count || 1
      };
      
      setGroup(groupWithImages);
      
      setAnalyticsData({
        active_members: data.members_count || 1,
        new_members: data.members_count || 1,
        posts: postsCount || 0,
        post_views: postViewsCount || 0
      });

    } catch (error) {
      console.error('Error fetching group details:', error);
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    if (groupId) {
      const init = async () => {
        await fetchGroupDetails();
        await checkMembership();
      };
      init();
    }
  }, [groupId, fetchGroupDetails, checkMembership]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (mobileSidebarRef.current && !mobileSidebarRef.current.contains(e.target) && mobileSidebarOpen) {
        setMobileSidebarOpen(false);
      }
    };
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [mobileSidebarOpen]);

  useEffect(() => {
    const handleOpenPostComposer = () => {
      setPostComposerOpen(true);
    };

    window.addEventListener('openPostComposer', handleOpenPostComposer);
    
    return () => {
      window.removeEventListener('openPostComposer', handleOpenPostComposer);
    };
  }, []);

  const handleEditClick = () => {
    setEditModalOpen(true);
    setMenuOpen(false);
  };

  const handleLeaveClick = () => {
    setLeaveModalOpen(true);
    setMenuOpen(false);
  };

  const handleStartPostFromBadge = () => {
    setPostComposerOpen(true);
  };

  const handleGroupUpdated = () => {
    fetchGroupDetails();
  };

  const handleBadgeClick = () => {
    setBadgeModalOpen(true);
  };

  const copyGroupLink = async () => {
    try {
      const groupLink = `/community/groups/${groupId}`;
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      await navigator.clipboard.writeText(
        `${origin}${groupLink}`
      );
      toast.success("Group link copied to clipboard!");
      setShareModalOpen(false);
    } catch (error) {
      toast.error("Failed to copy link!");
      console.error(error);
    }
  };

  const handlePostCreated = () => {
    fetchGroupDetails();
    
    setAnalyticsData(prev => ({
      ...prev,
      posts: prev.posts + 1
    }));
    
    setGroup(prev => prev ? {
      ...prev,
      posts_count: (prev.posts_count || 0) + 1
    } : null);

    window.dispatchEvent(new CustomEvent('refreshPosts'));
  };

  // Format join date
  const formatJoinDate = (date) => {
    if (!date) return '';
    const joinDate = new Date(date);
    return joinDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  // Format full date
  const formatFullDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  // Get displayed groups (show 3 initially, then all if showAllGroups is true)
  const displayedGroups = showAllGroups ? userRecentGroups : userRecentGroups.slice(0, 3);

  // Mobile sidebar component
  const MobileSidebar = () => (
    <div className="lg:hidden">
      {mobileSidebarOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden" />
      )}
      
      <div 
        ref={mobileSidebarRef}
        className={`fixed top-0 left-0 h-full w-80 bg-white z-50 transform transition-transform duration-300 ease-in-out lg:hidden ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Group Menu</h2>
          <button 
            onClick={() => setMobileSidebarOpen(false)}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <FiX size={20} />
          </button>
        </div>
        
        <div className="h-full overflow-y-auto pb-20">
          <div className="p-4 space-y-4">
            {/* Current Member Profile Card in Mobile Sidebar */}
            {isMember && currentUserProfile && (
              <div className="bg-white rounded-lg shadow-sm overflow-hidden">
                <div className="h-16 bg-gradient-to-r from-blue-500 to-purple-600">
                  {currentUserProfile.cover_url ? (
                    <img 
                      src={currentUserProfile.cover_url} 
                      alt="Cover" 
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                </div>
                
                <div className="px-4 pb-4">
                  <div className="flex justify-center -mt-8 mb-3">
                    <div className="w-16 h-16 bg-white rounded-full border-4 border-white shadow-sm flex items-center justify-center overflow-hidden">
                      {currentUserProfile.avatar_url ? (
                        <img 
                          src={currentUserProfile.avatar_url} 
                          alt="Profile" 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-blue-500 rounded-full flex items-center justify-center">
                          <span className="text-white font-semibold text-lg">
                            {currentUserProfile.full_name ? currentUserProfile.full_name.substring(0, 1).toUpperCase() : 
                             currentUserProfile.username?.substring(0, 1).toUpperCase() || 'U'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-center">
                    <h3 className="font-semibold text-gray-900 text-sm leading-tight">
                      {currentUserProfile.full_name || currentUserProfile.username || 'Member'}
                    </h3>
                    {memberDetails && (
                      <p className="text-xs text-gray-500 mt-1 flex items-center justify-center gap-1">
                        <FiUserCheck size={10} />
                        Joined {formatJoinDate(memberDetails.joined_at)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white rounded-lg shadow-sm p-4">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Manage group</h4>
              <div className="space-y-2">
                <button 
                  onClick={handleEditClick}
                  className="w-full text-left text-sm text-blue-600 hover:text-blue-800 font-medium py-2 px-3 rounded-md hover:bg-blue-50 transition-colors"
                >
                  Edit group
                </button>
                {group && !group.isOwner && isMember && (
                  <button 
                    onClick={handleLeaveClick}
                    className="w-full text-left text-sm text-red-600 hover:text-red-800 font-medium py-2 px-3 rounded-md hover:bg-red-50 transition-colors"
                  >
                    Leave group
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Group not found</div>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-gray-50">
        {/* Mobile Header */}
        <div className="lg:hidden bg-white border-b border-gray-200 sticky top-0 z-30">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center space-x-3">
              <button 
                onClick={() => setMobileSidebarOpen(true)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <FiMenu size={20} />
              </button>
              <h1 className="text-lg font-semibold text-gray-900 truncate max-w-[200px]">
                {group.title}
              </h1>
            </div>
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => setShareModalOpen(true)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <FiShare2 size={18} />
              </button>
              {group.isOwner && (
                <button 
                  onClick={handleEditClick}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <FiEdit3 size={18} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto py-4 lg:py-8 px-3 sm:px-4 lg:px-6">
          <div className="flex gap-4 lg:gap-6">
            {/* LEFT SIDEBAR - Desktop - Show Current Member Info */}
            <div className="hidden lg:block w-64 flex-shrink-0 space-y-4">
              {/* Current Member Profile Card - Not Group Owner */}
              {isMember && currentUserProfile && (
                <div className="bg-white rounded-lg shadow-sm overflow-hidden">
                  <div className="h-16 bg-gradient-to-r from-blue-500 to-purple-600">
                    {currentUserProfile.cover_url ? (
                      <img 
                        src={currentUserProfile.cover_url} 
                        alt="Cover" 
                        className="w-full h-full object-cover"
                      />
                    ) : null}
                  </div>
                  
                  <div className="px-4 pb-4">
                    <div className="flex justify-center -mt-8 mb-3">
                      <div className="w-16 h-16 bg-white rounded-full border-4 border-white shadow-sm flex items-center justify-center overflow-hidden">
                        {currentUserProfile.avatar_url ? (
                          <img 
                            src={currentUserProfile.avatar_url} 
                            alt="Profile" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-blue-500 rounded-full flex items-center justify-center">
                            <span className="text-white font-semibold text-lg">
                              {currentUserProfile.full_name ? currentUserProfile.full_name.substring(0, 1).toUpperCase() : 
                               currentUserProfile.username?.substring(0, 1).toUpperCase() || 'U'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-center">
                      <h3 className="font-semibold text-gray-900 text-sm leading-tight">
                        {currentUserProfile.full_name || currentUserProfile.username || 'Member'}
                      </h3>
                      {memberDetails && (
                        <p className="text-xs text-gray-500 mt-1 flex items-center justify-center gap-1">
                          <FiUserCheck size={10} />
                          Joined {formatJoinDate(memberDetails.joined_at)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-lg shadow-sm p-4">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Manage group</h4>
                <div className="space-y-2">
                  {group.isOwner && (
                    <button 
                      onClick={handleEditClick}
                      className="w-full text-left text-sm text-blue-600 hover:text-blue-800 font-medium py-2 px-3 rounded-md hover:bg-blue-50 transition-colors"
                    >
                      Edit group
                    </button>
                  )}
                  {!group.isOwner && isMember && (
                    <button 
                      onClick={handleLeaveClick}
                      className="w-full text-left text-sm text-red-600 hover:text-red-800 font-medium py-2 px-3 rounded-md hover:bg-red-50 transition-colors"
                    >
                      Leave group
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* MAIN CONTENT */}
            <div className="flex-1 min-w-0">
              {/* GROUP HEADER */}
              <div className="bg-white rounded-lg shadow-sm overflow-hidden mb-4 lg:mb-6 relative">
                {/* COVER SECTION */}
                <div className="relative h-32 sm:h-36 lg:h-44 bg-[#e6def1] flex items-center justify-center overflow-hidden">
                  {group.cover_url ? (
                    <img 
                      src={group.cover_url} 
                      alt="Group Cover" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <div className="absolute left-[15%] top-1/2 -translate-y-1/2 w-48 h-48 lg:w-64 lg:h-64 bg-[#cbbce6] rounded-full opacity-70" />
                      <div className="absolute right-[10%] top-1/2 -translate-y-1/2 w-40 h-40 lg:w-52 lg:h-52 bg-[#cbbce6] rounded-full opacity-70" />
                    </>
                  )}
                </div>

                {/* AVATAR */}
                <div className="absolute left-4 lg:left-8 top-20 lg:top-28">
                  <div className="w-16 h-16 lg:w-24 lg:h-24 bg-[#a2b0c3] rounded-md border-4 border-white shadow-md overflow-hidden">
                    {group.avatar_url ? (
                      <img 
                        src={group.avatar_url} 
                        alt="Group" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex items-center justify-center w-full h-full bg-gradient-to-br from-gray-500 to-gray-700 text-white font-semibold text-lg lg:text-2xl">
                        {group.title ? group.title.substring(0, 1).toUpperCase() : 'T'}
                      </div>
                    )}
                  </div>
                </div>

                {/* GROUP INFO */}
                <div className="px-4 lg:px-6 pt-16 lg:pt-20 pb-4 flex items-start justify-between">
                  <div className="flex items-start space-x-3 lg:space-x-4 ml-20 lg:ml-28 min-w-0">
                    <div className="min-w-0 flex-1">
                      <h1 className="text-lg lg:text-xl font-semibold text-gray-900 truncate">
                        {group.title}
                      </h1>
                      <p className="flex items-center text-gray-600 text-sm mt-1">
                        <span className="mr-2">👥</span> 
                        {group.group_type === 'private' ? 'Private' : 'Public'} Group • 
                        {group.members_count || 1} member{group.members_count !== 1 ? 's' : ''}
                      </p>
                      <p className="text-gray-600 text-sm mt-1">
                        Created by: {group.owner_name}
                      </p>
                      
                      <button 
                        onClick={handleBadgeClick}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium mt-1 inline-block transition-colors"
                      >
                        Earn an Active Group badge
                      </button>
                    </div>
                  </div>

                  {/* RIGHT SIDE ICONS + DROPDOWN - Only show for members */}
                  {isMember && (
                    <div className="hidden lg:flex relative items-center space-x-4 text-gray-600" ref={menuRef}>
                      <button onClick={() => setAboutModalOpen(true)} className="hover:text-gray-800">
                        <FiInfo size={18} />
                      </button>
                      <button onClick={() => setShareModalOpen(true)} className="hover:text-gray-800">
                        <FiShare2 size={18} />
                      </button>
                      <button onClick={() => setNotificationModalOpen(!notificationModalOpen)} className="hover:text-gray-800 relative">
                        <FiBell size={18} />
                      </button>
                      {group.isOwner && (
                        <button onClick={handleEditClick} className="hover:text-gray-800">
                          <FiEdit3 size={18} />
                        </button>
                      )}
                      <button onClick={() => setMenuOpen(!menuOpen)} className="hover:text-gray-800 relative">
                        <FiMoreHorizontal size={18} />
                      </button>

                      {menuOpen && (
                        <div className="absolute right-0 top-full mt-1 w-48 bg-white shadow-lg rounded-lg border border-gray-200 py-2 z-50">
                          <button className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                            <FiFlag className="w-4 h-4 mr-2" />
                            Manage Notification
                          </button>
                          <button className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                            <FiLink className="w-4 h-4 mr-2" />
                            Update Your Settings
                          </button>
                          {!group.isOwner && (
                            <button 
                              onClick={handleLeaveClick}
                              className="flex items-center w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <FiLogOut className="w-4 h-4 mr-2" />
                              Leave group
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Mobile Action Buttons */}
                <div className="lg:hidden px-4 pb-4 flex space-x-2">
                  <button 
                    onClick={() => setAboutModalOpen(true)}
                    className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2 px-3 rounded-md text-sm transition-colors"
                  >
                    About
                  </button>
                  {isMember ? (
                    <button 
                      onClick={handleOpenInviteModal}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-3 rounded-md text-sm transition-colors flex items-center justify-center gap-2"
                    >
                      <FiUserPlus size={16} />
                      Invite
                    </button>
                  ) : (
                    <button 
                      onClick={handleJoinGroup}
                      disabled={joining}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-3 rounded-md text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {joining ? 'Joining...' : 'Join Group'}
                    </button>
                  )}
                </div>
              </div>

              {/* Show content based on membership status */}
              {isMember ? (
                <>
                  {/* SUCCESS SECTION - Only visible to members */}
                  <div className="bg-white rounded-lg shadow-sm p-4 lg:p-6 mb-4 lg:mb-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base lg:text-lg font-bold text-gray-900">Set your group up for success</h2>
                      <div className="flex space-x-2">
                        <button className="text-gray-500 hover:text-gray-700 p-1 lg:p-2 rounded-md border border-gray-300 text-sm">
                          Previous
                        </button>
                        <button className="text-gray-500 hover:text-gray-700 p-1 lg:p-2 rounded-md border border-gray-300 text-sm">
                          Next
                        </button>
                      </div>
                    </div>

                    <div className="bg-blue-50 rounded-lg p-3 lg:p-4 border border-blue-200">
                      <div className="flex items-start space-x-3">
                        <div className="flex-shrink-0 w-5 h-5 lg:w-6 lg:h-6 bg-blue-500 rounded-full flex items-center justify-center mt-0.5 lg:mt-1">
                          <span className="text-white text-xs lg:text-sm font-bold">✓</span>
                        </div>
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900 text-sm lg:text-base">Save time with automatic member approval</h3>
                          <p className="text-xs lg:text-sm text-gray-600 mt-1">
                            Eligible members can join this group without admin approval.
                          </p>
                          <button className="text-blue-600 hover:text-blue-800 font-medium text-xs lg:text-sm mt-2 lg:mt-3 inline-flex items-center">
                            Set up automatic approval <span className="ml-1">→</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* POST COMPOSER - Only visible to members */}
                  <div className="bg-white rounded-lg shadow-sm p-4 lg:p-6 mb-4 lg:mb-6">
                    <SHEconomyPostComposerTrigger 
                      onPostCreated={handlePostCreated}
                      groupContext={group ? { id: group.id, name: group.title } : null}
                    />
                  </div>

                  {/* GROUP POSTS SECTION - Only visible to members */}
                  <div className="bg-white rounded-lg shadow-sm p-4 lg:p-6">
                    <SHEconomyPostCard 
                      groupId={groupId}
                      showOnlyGroupPosts={true}
                      groupData={group}
                      onPostUpdate={(count) => {
                        setAnalyticsData(prev => ({ ...prev, posts: count }))
                        setGroup(prev => prev ? { ...prev, posts_count: count } : null)
                      }}
                    />
                  </div>
                </>
              ) : (
                /* Join Group Message - Shown to non-members */
                <div className="bg-white rounded-lg shadow-sm p-8 lg:p-12 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                      <FiLock size={32} className="text-gray-400" />
                    </div>
                    <h2 className="text-xl font-semibold text-gray-900 mb-2">
                      You're not a member of this group
                    </h2>
                    <p className="text-gray-600 mb-6 max-w-md">
                      Join this group to see posts, engage with members, and participate in discussions.
                    </p>
                    <button 
                      onClick={handleJoinGroup}
                      disabled={joining}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-8 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {joining ? 'Joining...' : 'Join Group'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT SIDEBAR - Desktop */}
            <div className="hidden lg:block w-80 flex-shrink-0">
              {/* Members count card */}
              <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-gray-900 text-lg">
                    {group.members_count || 1} member{group.members_count !== 1 ? 's' : ''}
                  </h3>
                  {isMember && (
                    <button className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center">
                      Show all <span className="ml-1">→</span>
                    </button>
                  )}
                </div>

                {isMember ? (
                  <button 
                    onClick={handleOpenInviteModal}
                    className="w-full bg-white border border-blue-600 text-blue-600 hover:bg-blue-50 font-medium py-3 px-4 rounded-md transition-colors text-sm flex items-center justify-center gap-2"
                  >
                    <FiUserPlus size={16} />
                    Invite connections
                  </button>
                ) : (
                  <button 
                    onClick={handleJoinGroup}
                    disabled={joining}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-md transition-colors text-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {joining ? 'Joining...' : 'Join Group'}
                  </button>
                )}
              </div>

              {/* ANALYTICS - Only visible to members */}
              {isMember && (
                <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                  <h3 className="font-bold text-gray-900 text-lg mb-4">Analytics</h3>
                  <div className="text-sm text-gray-600 mb-6">Last 15 days activity</div>

                  <div className="space-y-6">
                    {[
                      { label: "Active members", color: "bg-blue-600", value: analyticsData.active_members },
                      { label: "New members", color: "bg-green-600", value: analyticsData.new_members },
                      { label: "Posts", color: "bg-purple-600", value: analyticsData.posts },
                      { label: "Post views", color: "bg-orange-600", value: analyticsData.post_views },
                    ].map((item, i) => (
                      <div key={i}>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm text-gray-700 font-medium">{item.label}</span>
                          <span className="font-bold text-gray-900">{item.value}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`${item.color} h-2 rounded-full transition-all duration-300`}
                            style={{ width: `${Math.min((item.value / Math.max(analyticsData.active_members, 1)) * 100, 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
        

              {/* Recent Groups Section - Only show group names */}
              {isMember && userRecentGroups.length > 0 && (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                  <div className="p-4 border-b border-gray-200">
                    <h3 className="font-semibold text-gray-900">Recent Groups</h3>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {displayedGroups.map((userGroup) => (
                      <div 
                        key={userGroup.id} 
                        className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => router.push(`/community/all-groups/${userGroup.id}`)}
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-gray-200 rounded-md flex-shrink-0 overflow-hidden">
                            {userGroup.avatar_url ? (
                              <img 
                                src={userGroup.avatar_url} 
                                alt={userGroup.title} 
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-gray-400 to-gray-600 flex items-center justify-center">
                                <span className="text-white font-medium text-xs">
                                  {userGroup.title?.substring(0, 2).toUpperCase() || 'G'}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-gray-900 text-sm truncate">
                              {userGroup.title}
                            </h4>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {userRecentGroups.length > 3 && (
                    <button
                      onClick={() => setShowAllGroups(!showAllGroups)}
                      className="w-full p-3 text-center text-sm text-blue-600 hover:text-blue-800 font-medium border-t border-gray-200 hover:bg-gray-50 transition-colors flex items-center justify-center gap-1"
                    >
                      {showAllGroups ? (
                        <>
                          Show less <FiChevronUp size={14} />
                        </>
                      ) : (
                        <>
                          Show more <FiChevronDown size={14} />
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sidebar */}
      <MobileSidebar />

      {/* Modals */}
      <EditGroupModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        group={group}
        onGroupUpdated={handleGroupUpdated}
      />
      <ActiveGroupBadgeModal
        isOpen={badgeModalOpen}
        onClose={() => setBadgeModalOpen(false)}
        groupName={group.title}
        onStartPost={handleStartPostFromBadge}
      />
      <LeaveGroupModal
        isOpen={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        onConfirm={handleConfirmLeave}
        groupName={group.title}
        loading={leaving}
      />

      <MessageModal
        isOpen={isMessageModalOpen}
        onClose={() => setIsMessageModalOpen(false)}
        receiverName={group.owner_name}
        receiverId={group.created_by}
      />

      {/* Invite Connections Modal */}
      {showInviteModal && selectedGroup && (
        <InviteConnectionsModal
          isOpen={showInviteModal}
          onClose={() => {
            setShowInviteModal(false);
            setSelectedGroup(null);
          }}
          groupTitle={selectedGroup.title}
          groupId={selectedGroup.id}
          onInviteSent={(invitedUsers) => {
            console.log('Invited users:', invitedUsers);
            toast.success(`Invitations sent to ${invitedUsers.length} people!`);
          }}
        />
      )}

      <EnhancedSHEconomyPostModal
        isOpen={postComposerOpen}
        onClose={() => setPostComposerOpen(false)}
        onPost={handlePostCreated}
        groupContext={group ? { id: group.id, name: group.title } : null}
      />

      {/* Share Modal */}
      {shareModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Share on LinkedIn</h3>
              <button onClick={() => setShareModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <FiX size={20} />
              </button>
            </div>
            <div className="p-4">
              <button className="flex items-center w-full text-left p-3 hover:bg-gray-50 rounded-lg transition-colors mb-2">
                <FiRefreshCw className="w-5 h-5 text-gray-700 mr-3" />
                <div>
                  <div className="font-medium text-gray-900">Repost to Feed</div>
                  <div className="text-sm text-gray-600">Share this group on your feed</div>
                </div>
              </button>
              <button className="flex items-center w-full text-left p-3 hover:bg-gray-50 rounded-lg transition-colors mb-4">
                <FiMessageSquare className="w-5 h-5 text-gray-700 mr-3" />
                <div>
                  <div className="font-medium text-gray-900 cursor-pointer hover:text-blue-600" onClick={() => setIsMessageModalOpen(true)}>
                    Send in a message
                  </div>
                  <div className="text-sm text-gray-600">Share via direct message</div>
                </div>
              </button>
              <div className="border-t border-gray-200 my-4"></div>
              <div className="px-3 mb-3">
                <h4 className="text-sm font-medium text-gray-700">Other options</h4>
              </div>
              <button onClick={copyGroupLink} className="flex items-center w-full text-left p-3 hover:bg-gray-50 rounded-lg transition-colors">
                <FiLink className="w-5 h-5 text-gray-700 mr-3" />
                <div>
                  <div className="font-medium text-gray-900">Copy link</div>
                  <div className="text-sm text-gray-600">Copy group link to clipboard</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* About Group Modal */}
      {aboutModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-xl font-semibold text-gray-900">About this group</h3>
              <button onClick={() => setAboutModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <FiX size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="mb-8">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Description</h4>
                <p className="text-gray-700 whitespace-pre-line">{group.description || "No description provided."}</p>
              </div>
              <div className="mb-8">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Details</h4>
                <div className="mb-4">
                  <div className="flex items-center mb-2">
                    <span className="font-medium text-gray-900">{group.group_type}</span>
                  </div>
                  <p className="text-gray-600 text-sm">
                    {group.group_type === 'private' ? "Only members can see posts in this group." : "Everyone can see posts in this group."}
                  </p>
                </div>
              </div>
              <div className="flex justify-end p-6 border-t border-gray-200">
                <button onClick={() => setAboutModalOpen(false)} className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-md">
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notification Settings Modal */}
      {notificationModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Notification settings disabled</h3>
              <button onClick={() => setNotificationModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <FiX size={20} />
              </button>
            </div>
            <div className="p-6">
              <p className="text-gray-600 mb-6">Since all posts in this group require admin review, group admins will receive all group notifications.</p>
              <div className="flex justify-end">
                <button onClick={() => setNotificationModalOpen(false)} className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-md">
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default GroupDetailPage;