'use client';
import React, { useState, useRef, useEffect } from 'react';
import { supabase } from "@/lib/supabase";
import { 
  FiSearch, 
  FiMoreVertical, 
  FiImage, 
  FiLink, 
  FiSettings, 
  FiLogOut, 
  FiX,
  FiUser,
  FiCamera,
  FiCheck,
  FiXCircle
} from 'react-icons/fi';
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import Link from 'next/link';

const LinkedInGroups = () => {
  const router = useRouter();
  const [groups, setGroups] = useState([]);
  const [allGroups, setAllGroups] = useState([]);
  const [user, setUser] = useState(null);
  const [userConnections, setUserConnections] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('your-groups');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [imageUploadModal, setImageUploadModal] = useState({
    show: false,
    type: null,
    groupId: null,
    currentImage: null
  });
  
  const [groupForm, setGroupForm] = useState({
    name: '',
    description: '',
    industries: [],
    location: '',
    rules: '',
    groupType: 'public',
    allowInvites: true,
    requirePostReview: false,
    avatarFile: null,
    coverFile: null,
    avatarPreview: null,
    coverPreview: null
  });
  
  const [currentIndustry, setCurrentIndustry] = useState('');
  const [uploading, setUploading] = useState(false);
  const dropdownRefs = useRef([]);
  const modalRef = useRef();
  const imageModalRef = useRef();
  const fileInputRef = useRef();

  // Fetch user and groups
  useEffect(() => {
    fetchUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchAllGroups();
      fetchUserConnections();
    }
  }, [user]);

  const fetchUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
    } catch (error) {
      console.error('Error fetching user:', error);
    }
  };

  const fetchAllGroups = async () => {
    try {
      if (!user) return;

      const { data: groupsData, error: groupsError } = await supabase
        .from('groups')
        .select(`
          *,
          group_members (
            user_id,
            role,
            status
          )
        `)
        .order('created_at', { ascending: false });

      if (groupsError) throw groupsError;

      const transformedGroups = groupsData.map(group => {
        const isMember = group.group_members?.some(
          member => member.user_id === user?.id && member.status === 'approved'
        );
        const isOwner = group.created_by === user?.id;
        const isPending = group.group_members?.some(
          member => member.user_id === user?.id && member.status === 'pending'
        );

        return {
          id: group.id,
          name: group.name.substring(0, 2),
          title: group.title,
          members: `${group.members_count?.toLocaleString() || '0'} members`,
          joined: isMember,
          pending: isPending,
          dropdownOpen: false,
          avatar_url: group.avatar_url,
          cover_url: group.cover_url,
          isOwner: isOwner,
          description: group.description,
          group_type: group.group_type,
          created_by: group.created_by,
          industries: group.industries || [],
          location: group.location
        };
      });

      setAllGroups(transformedGroups);
      
      const userGroups = transformedGroups.filter(group => 
        group.joined || group.isOwner || group.pending
      );
      setGroups(userGroups);
    } catch (error) {
      console.error('Error fetching groups:', error);
    }
  };

  const fetchUserConnections = async () => {
    try {
      if (!user) return;

      // Get current user's profile
      const { data: currentProfile, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .single();

      if (profileError) {
        console.error('Error fetching profile:', profileError);
        setUserConnections([]);
        return;
      }

      // Fetch connections where current user is either sender or receiver and status is accepted
      const { data, error } = await supabase
        .from('connections')
        .select('sender_id, receiver_id')
        .or(`sender_id.eq.${currentProfile.id},receiver_id.eq.${currentProfile.id}`)
        .eq('status', 'accepted');

      if (error) {
        console.error('Connections fetch error:', error);
        setUserConnections([]);
        return;
      }

      // Extract all connected profile IDs
      const connectedProfileIds = data ? data.map(conn => {
        return conn.sender_id === currentProfile.id ? conn.receiver_id : conn.sender_id;
      }) : [];

      // Convert profile IDs to user IDs (since profiles.id = auth.users.id)
      setUserConnections(connectedProfileIds);
    } catch (error) {
      console.error('Error fetching connections:', error);
      setUserConnections([]);
    }
  };

  // Get pending requests for groups where user is owner
  const getPendingRequests = () => {
    return allGroups
      .filter(group => group.isOwner)
      .flatMap(group => {
        // This would need additional API call to get actual pending members
        // For now, return groups that have pending members
        return group.pending ? [{
          ...group,
          requestInfo: "1 pending request" // Placeholder
        }] : [];
      });
  };

 useEffect(() => {
    const handleClickOutside = (event) => {
      // close dropdowns on outside click
      groups.forEach((group, index) => {
        if (dropdownRefs.current[index] && !dropdownRefs.current[index].contains(event.target)) {
          closeDropdown(group.id);
        }
      });

      // if image-upload modal is open, only handle clicks for the image modal
      // do NOT close the Create modal while image modal is open
      if (imageUploadModal.show) {
        if (imageModalRef.current && !imageModalRef.current.contains(event.target)) {
          setImageUploadModal({ show: false, type: null, groupId: null, currentImage: null });
        }
        return;
      }

      // otherwise allow outside clicks to close the Create modal
      if (showCreateModal && modalRef.current && !modalRef.current.contains(event.target)) {
        setShowCreateModal(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [groups, showCreateModal, imageUploadModal.show]);

  // Filter user's groups for left panel
  const filteredGroups = groups.filter(group => 
    group.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    group.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Get pending requests for admin
  const pendingRequests = getPendingRequests();

  // Get suggested groups for right panel
  const getSuggestedGroups = () => {
    const availableGroups = allGroups.filter(group => 
      !group.joined && 
      !group.isOwner && 
      !group.pending &&
      group.created_by !== user?.id
    );

    // Prioritize groups created by connections
    const connectionGroups = availableGroups.filter(group => 
      userConnections.includes(group.created_by)
    );

    // Combine and remove duplicates
    const suggestedGroups = [...connectionGroups];
    const uniqueGroups = suggestedGroups.filter((group, index, self) => 
      index === self.findIndex(g => g.id === group.id)
    );

    // If not enough groups, add random ones
    if (uniqueGroups.length < 4) {
      const remainingGroups = availableGroups.filter(group => 
        !uniqueGroups.some(ug => ug.id === group.id)
      ).slice(0, 4 - uniqueGroups.length);
      
      return [...uniqueGroups, ...remainingGroups].slice(0, 4);
    }

    return uniqueGroups.slice(0, 4);
  };

  const suggestedGroups = getSuggestedGroups();

  const toggleDropdown = (groupId) => {
    setGroups(groups.map(group => 
      group.id === groupId 
        ? { ...group, dropdownOpen: !group.dropdownOpen } 
        : { ...group, dropdownOpen: false }
    ));
  };

  const closeDropdown = (groupId) => {
    setGroups(groups.map(group => 
      group.id === groupId 
        ? { ...group, dropdownOpen: false } 
        : group
    ));
  };

  // Image Upload Handlers
  const openImageUploadModal = (type, groupId = null, currentImage = null) => {
    setImageUploadModal({
      show: true,
      type,
      groupId,
      currentImage
    });
  };

  const handleImageSelect = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    
    if (imageUploadModal.groupId) {
      updateGroupImage(file, imageUploadModal.type, imageUploadModal.groupId, previewUrl);
    } else {
      if (imageUploadModal.type === 'avatar') {
        setGroupForm(prev => ({
          ...prev,
          avatarFile: file,
          avatarPreview: previewUrl
        }));
      } else {
        setGroupForm(prev => ({
          ...prev,
          coverFile: file,
          coverPreview: previewUrl
        }));
      }
      setImageUploadModal({ show: false, type: null, groupId: null, currentImage: null });
    }
  };

  const updateGroupImage = async (file, type, groupId, previewUrl) => {
    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${type}-${groupId}-${Math.random()}.${fileExt}`;
      const filePath = `group-${type}s/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('group-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('group-images')
        .getPublicUrl(filePath);

      const updateData = type === 'avatar' 
        ? { avatar_url: publicUrl } 
        : { cover_url: publicUrl };

      const { error: updateError } = await supabase
        .from('groups')
        .update(updateData)
        .eq('id', groupId);

      if (updateError) throw updateError;

      setGroups(groups.map(group => 
        group.id === groupId 
          ? { ...group, [type === 'avatar' ? 'avatar_url' : 'cover_url']: publicUrl } 
          : group
      ));

      setAllGroups(allGroups.map(group => 
        group.id === groupId 
          ? { ...group, [type === 'avatar' ? 'avatar_url' : 'cover_url']: publicUrl } 
          : group
      ));

      setImageUploadModal({ show: false, type: null, groupId: null, currentImage: null });
      toast.success(`${type === 'avatar' ? 'Avatar' : 'Cover'} updated successfully!`);
    } catch (error) {
      console.error('Error updating image:', error);
      toast.error('Error updating image. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const removeImage = () => {
    if (imageUploadModal.groupId) {
      removeGroupImage(imageUploadModal.type, imageUploadModal.groupId);
    } else {
      if (imageUploadModal.type === 'avatar') {
        setGroupForm(prev => ({
          ...prev,
          avatarFile: null,
          avatarPreview: null
        }));
      } else {
        setGroupForm(prev => ({
          ...prev,
          coverFile: null,
          coverPreview: null
        }));
      }
      setImageUploadModal({ show: false, type: null, groupId: null, currentImage: null });
    }
  };

  const removeGroupImage = async (type, groupId) => {
    setUploading(true);
    try {
      const updateData = type === 'avatar' 
        ? { avatar_url: null } 
        : { cover_url: null };

      const { error: updateError } = await supabase
        .from('groups')
        .update(updateData)
        .eq('id', groupId);

      if (updateError) throw updateError;

      setGroups(groups.map(group => 
        group.id === groupId 
          ? { ...group, [type === 'avatar' ? 'avatar_url' : 'cover_url']: null } 
          : group
      ));

      setAllGroups(allGroups.map(group => 
        group.id === groupId 
          ? { ...group, [type === 'avatar' ? 'avatar_url' : 'cover_url']: null } 
          : group
      ));

      setImageUploadModal({ show: false, type: null, groupId: null, currentImage: null });
      toast.success(`${type === 'avatar' ? 'Avatar' : 'Cover'} removed successfully!`);
    } catch (error) {
      console.error('Error removing image:', error);
      toast.error('Error removing image. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleLeaveGroup = async (groupId) => {
    try {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', user.id);

      if (error) throw error;

      await supabase.rpc('decrement_members_count', { group_id: groupId });

      setGroups(groups.map(group => 
        group.id === groupId ? { ...group, joined: false, dropdownOpen: false } : group
      ));
      
      setAllGroups(allGroups.map(group => 
        group.id === groupId ? { ...group, joined: false } : group
      ));
      
      toast.success('You have left the group');
    } catch (error) {
      console.error('Error leaving group:', error);
      toast.error('Error leaving group. Please try again.');
    }
  };

  const handleJoinGroup = async (groupId) => {
    try {
      const group = allGroups.find(g => g.id === groupId);
      
      if (group.group_type === 'private') {
        // Private group - koi bhi request bhej sakta hai, approval chahiye
        const { error } = await supabase
          .from('group_members')
          .insert({
            group_id: groupId,
            user_id: user.id,
            role: 'member',
            status: 'pending' // Request pending status
          });

        if (error) throw error;

        // Update local state - show "Requested" status
        setGroups(groups.map(g => 
          g.id === groupId ? { ...g, pending: true } : g
        ));
        
        setAllGroups(allGroups.map(g => 
          g.id === groupId ? { ...g, pending: true } : g
        ));
        
        toast.success('Join request sent! Waiting for admin approval.');
      } else {
        // Public group - koi bhi direct join kar sakta hai
        const { error } = await supabase
          .from('group_members')
          .insert({
            group_id: groupId,
            user_id: user.id,
            role: 'member',
            status: 'approved' // Direct approved
          });

        if (error) throw error;

        await supabase.rpc('increment_members_count', { group_id: groupId });

        // Update local state - show "Joined" status
        setGroups(groups.map(g => 
          g.id === groupId ? { ...g, joined: true } : g
        ));
        
        setAllGroups(allGroups.map(g => 
          g.id === groupId ? { ...g, joined: true } : g
        ));
        
        toast.success('You have joined the group!');
      }
    } catch (error) {
      console.error('Error joining group:', error);
      toast.error('Error joining group. Please try again.');
    }
  };

  // Admin functions to manage requests
  const handleApproveRequest = async (groupId, userId) => {
    try {
      const { error } = await supabase
        .from('group_members')
        .update({ status: 'approved' })
        .eq('group_id', groupId)
        .eq('user_id', userId);

      if (error) throw error;

      await supabase.rpc('increment_members_count', { group_id: groupId });

      toast.success('Request approved!');
      fetchAllGroups(); // Refresh data
    } catch (error) {
      console.error('Error approving request:', error);
      toast.error('Error approving request.');
    }
  };

  const handleRejectRequest = async (groupId, userId) => {
    try {
      const { error } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)
        .eq('user_id', userId);

      if (error) throw error;

      toast.success('Request rejected!');
      fetchAllGroups(); // Refresh data
    } catch (error) {
      console.error('Error rejecting request:', error);
      toast.error('Error rejecting request.');
    }
  };

  const handleCopyLink = (groupId) => {
    const group = groups.find(g => g.id === groupId);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    navigator.clipboard.writeText(`${origin}/community/all-groups/${groupId}`)
      .then(() => {
        toast.success(`Link for ${group.title} copied to clipboard!`);
        closeDropdown(groupId);
      })
      .catch(err => {
        console.error('Failed to copy: ', err);
        toast.error('Failed to copy link');
      });
  };

  const handleUpdateSettings = (groupId) => {
    toast.info(`Settings for group ${groupId} would open here`);
    closeDropdown(groupId);
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setGroupForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const addIndustry = () => {
    if (currentIndustry && groupForm.industries.length < 3) {
      setGroupForm(prev => ({
        ...prev,
        industries: [...prev.industries, currentIndustry]
      }));
      setCurrentIndustry('');
    }
  };

  const removeIndustry = (index) => {
    setGroupForm(prev => ({
      ...prev,
      industries: prev.industries.filter((_, i) => i !== index)
    }));
  };

  const uploadGroupImage = async (file, folder) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${folder}-${Math.random()}.${fileExt}`;
    const filePath = `group-${folder}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('group-images')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('group-images')
      .getPublicUrl(filePath);

    return publicUrl;
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setUploading(true);

    try {
      let avatarUrl = null;
      let coverUrl = null;

      if (groupForm.avatarFile) {
        avatarUrl = await uploadGroupImage(groupForm.avatarFile, 'avatars');
      }

      if (groupForm.coverFile) {
        coverUrl = await uploadGroupImage(groupForm.coverFile, 'covers');
      }

      const { data, error } = await supabase
        .from('groups')
        .insert({
          name: groupForm.name,
          title: groupForm.name,
          description: groupForm.description,
          industries: groupForm.industries,
          location: groupForm.location,
          rules: groupForm.rules,
          group_type: groupForm.groupType,
          allow_invites: groupForm.allowInvites,
          require_post_review: groupForm.requirePostReview,
          avatar_url: avatarUrl,
          cover_url: coverUrl,
          members_count: 1,
          created_by: user.id
        })
        .select()
        .single();

      if (error) throw error;

      await supabase
        .from('group_members')
        .insert({
          group_id: data.id,
          user_id: user.id,
          role: 'admin',
          status: 'approved'
        });

      toast.success(`Group "${groupForm.name}" created successfully!`);
      setShowCreateModal(false);
      
      setGroupForm({
        name: '',
        description: '',
        industries: [],
        location: '',
        rules: '',
        groupType: 'public',
        allowInvites: true,
        requirePostReview: false,
        avatarFile: null,
        coverFile: null,
        avatarPreview: null,
        coverPreview: null
      });
      
      fetchAllGroups();
    } catch (error) {
      console.error('Error creating group:', error);
      toast.error('Error creating group. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Side - User's Groups */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold text-gray-800">Your groups</h1>
            <button 
              onClick={() => setShowCreateModal(true)}
              className="bg-pink-600 hover:bg-pink-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
            >
              Create group
            </button>
          </div>

          <div className="mb-6">
            <div className="flex space-x-4 border-b">
              <button 
                className={`py-2 px-4 font-medium ${activeTab === 'your-groups' ? 'text-pink-600 border-b-2 border-pink-600' : 'text-gray-500 hover:text-gray-700'}`}
                onClick={() => setActiveTab('your-groups')}
              >
                Your groups
              </button>
              <button 
                className={`py-2 px-4 font-medium ${activeTab === 'requested' ? 'text-pink-600 border-b-2 border-pink-600' : 'text-gray-500 hover:text-gray-700'}`}
                onClick={() => setActiveTab('requested')}
              >
                Your requests
              </button>
            </div>
          </div>

          <div className="mb-6">
            <div className="relative">
              <input
                type="text"
                placeholder="Search other trusted communities that share and support your goals."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full border border-gray-300 rounded-md py-2 px-4 pl-10 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <FiSearch className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
            </div>
          </div>

          {/* Your Groups Tab Content */}
          {activeTab === 'your-groups' && (
            <div className="space-y-4">
              {filteredGroups.map((group, index) => (
                <div key={group.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0 relative">
                      <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center overflow-hidden">
                        {group.avatar_url ? (
                          <img 
                            src={group.avatar_url} 
                            alt={group.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-blue-600 font-bold text-lg">
                            {group.name.substring(0, 2)}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        {/* For joined groups - navigate to /community/all-groups/[id] */}
                        <Link 
                          href={`/community/all-groups/${group.id}`}
                          className="text-lg font-semibold text-gray-800 truncate hover:text-blue-600 hover:underline transition-colors"
                        >
                          {group.title}
                        </Link>
                        {group.isOwner && (
                          <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full border border-gray-300">
                            Owner
                          </span>
                        )}
                        {group.pending && (
                          <span className="bg-yellow-100 text-yellow-600 text-xs px-2 py-1 rounded-full border border-yellow-300">
                            Pending
                          </span>
                        )}
                      </div>
                      <p className="text-gray-500 text-sm">
                        {group.members}
                      </p>
                      {group.industries && group.industries.length > 0 && (
                        <p className="text-gray-500 text-sm">
                          {group.industries.join(', ')}
                        </p>
                      )}
                    </div>
                    
                    <div className="flex-shrink-0 flex space-x-2">
                      {!group.isOwner && (
                        group.joined ? (
                          <button
                            onClick={() => handleLeaveGroup(group.id)}
                            className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium py-2 px-4 rounded-md transition-colors"
                          >
                            Leave
                          </button>
                        ) : group.pending ? (
                          <button
                            disabled
                            className="bg-yellow-100 text-yellow-700 font-medium py-2 px-4 rounded-md transition-colors"
                          >
                            Requested
                          </button>
                        ) : (
                          <button
                            onClick={() => handleJoinGroup(group.id)}
                            className="bg-pink-600 hover:bg-pink-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
                          >
                            Join
                          </button>
                        )
                      )}
          
                      <div className="relative" ref={el => dropdownRefs.current[index] = el}>
                        <button
                          onClick={() => toggleDropdown(group.id)}
                          className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-gray-200 transition-colors"
                        >
                          <FiMoreVertical className="w-5 h-5 text-gray-600" />
                        </button>
                        
                        {group.dropdownOpen && (
                          <div className="absolute right-0 mt-1 w-56 bg-white rounded-md shadow-lg py-1 z-10 border border-gray-200">
                            <button
                              onClick={() => handleCopyLink(group.id)}
                              className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                            >
                              <FiLink className="w-4 h-4 mr-2" />
                              Copy link to group
                            </button>
                            
                            {group.isOwner && (
                              <button
                                onClick={() => handleUpdateSettings(group.id)}
                                className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                              >
                                <FiSettings className="w-4 h-4 mr-2" />
                                Update your settings
                              </button>
                            )}
                            
                            {group.joined && (
                              <button
                                onClick={() => handleLeaveGroup(group.id)}
                                className="flex items-center w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                              >
                                <FiLogOut className="w-4 h-4 mr-2" />
                                Leave this group
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {filteredGroups.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-gray-500">No groups found matching your search.</p>
                </div>
              )}
            </div>
          )}

          {/* Your Requests Tab Content */}
          {activeTab === 'requested' && (
            <div className="space-y-4">
              {pendingRequests.length > 0 ? (
                pendingRequests.map((group) => (
                  <div key={group.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start space-x-4">
                      <div className="flex-shrink-0">
                        <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center overflow-hidden">
                          {group.avatar_url ? (
                            <img 
                              src={group.avatar_url} 
                              alt={group.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-blue-600 font-bold text-lg">
                              {group.name.substring(0, 2)}
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          {/* For pending approval groups - navigate to /community/all-groups/[id] */}
                          <Link 
                            href={`/community/all-groups/${group.id}`}
                            className="text-lg font-semibold text-gray-800 truncate hover:text-blue-600 hover:underline transition-colors"
                          >
                            {group.title}
                          </Link>
                          <span className="bg-yellow-100 text-yellow-600 text-xs px-2 py-1 rounded-full border border-yellow-300">
                            Pending Approval
                          </span>
                        </div>
                        <p className="text-gray-500 text-sm">
                          {group.members}
                        </p>
                        <p className="text-gray-500 text-sm mt-1">
                          Waiting for admin approval to join this group
                        </p>
                      </div>
                      
                      <div className="flex-shrink-0">
                        <button
                          disabled
                          className="bg-yellow-100 text-yellow-700 font-medium py-2 px-4 rounded-md transition-colors"
                        >
                          Requested
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500">No pending requests found.</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Side - Groups You Might Be Interested In */}
        <div className="bg-white rounded-lg shadow-md p-6 h-fit">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Groups you might be interested in</h2>
          
          <div className="space-y-4">
            {suggestedGroups.map((group) => (
              <div key={group.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center overflow-hidden">
                      {group.avatar_url ? (
                        <img 
                          src={group.avatar_url} 
                          alt={group.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-blue-600 font-bold text-lg">
                          {group.name.substring(0, 2)}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 mb-1">
                      {/* For suggested groups (not joined) - also navigate to /community/all-groups/[id] */}
                      <Link 
                        href={`/community/all-groups/${group.id}`}
                        className="text-lg font-semibold text-gray-800 truncate hover:text-blue-600 hover:underline transition-colors"
                      >
                        {group.title}
                      </Link>
                      {userConnections.includes(group.created_by) && (
                        <span className="bg-green-100 text-green-600 text-xs px-2 py-1 rounded-full border border-green-300">
                          Connection's Group
                        </span>
                      )}
                    </div>
                    <p className="text-gray-500 text-sm">
                      {group.members}
                    </p>
                    {group.industries && group.industries.length > 0 && (
                      <p className="text-gray-500 text-sm">
                        {group.industries.join(', ')}
                      </p>
                    )}
                    {group.location && (
                      <p className="text-gray-500 text-sm">
                        {group.location}
                      </p>
                    )}
                  </div>
                  
                  <div className="flex-shrink-0">
                    <button 
                      onClick={() => handleJoinGroup(group.id)}
                      className="bg-pink-600 hover:bg-pink-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
                    >
                      {group.group_type === 'private' ? 'Request to Join' : 'Join'}
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {suggestedGroups.length === 0 && (
              <div className="text-center py-4">
                <p className="text-gray-500">No suggested groups at the moment.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Group Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div ref={modalRef} className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-800">Create group</h2>
                <button 
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>
            </div>
            
            <form onSubmit={handleCreateGroup} className="p-6 space-y-6">
              {/* Avatar Upload Section */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Group Avatar
                </label>
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
                      {groupForm.avatarPreview ? (
                        <img 
                          src={groupForm.avatarPreview} 
                          alt="Avatar preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FiUser className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                    <button 
                      type="button"
                      onClick={() => openImageUploadModal('avatar')}
                      className="absolute -bottom-1 -right-1 bg-blue-600 text-white rounded-full p-1 hover:bg-blue-700"
                    >
                      <FiCamera className="w-3 h-3" />
                    </button>
                  </div>
                  <div>
                    <button 
                      type="button"
                      onClick={() => openImageUploadModal('avatar')}
                      className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                      Upload avatar image
                    </button>
                    <p className="text-xs text-gray-500 mt-1">JPG, PNG or GIF, 5MB max</p>
                  </div>
                </div>
              </div>

              {/* Cover Upload Section */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Group Cover Image
                </label>
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <div className="w-24 h-16 bg-gray-200 rounded-md flex items-center justify-center overflow-hidden">
                      {groupForm.coverPreview ? (
                        <img 
                          src={groupForm.coverPreview} 
                          alt="Cover preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FiImage className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                    <button 
                      type="button"
                      onClick={() => openImageUploadModal('cover')}
                      className="absolute -bottom-1 -right-1 bg-blue-600 text-white rounded-full p-1 hover:bg-blue-700"
                    >
                      <FiCamera className="w-3 h-3" />
                    </button>
                  </div>
                  <div>
                    <button 
                      type="button"
                      onClick={() => openImageUploadModal('cover')}
                      className="text-blue-600 hover:text-blue-800 font-medium"
                    >
                      Upload cover image
                    </button>
                    <p className="text-xs text-gray-500 mt-1">JPG, PNG or GIF, 5MB max</p>
                  </div>
                </div>
              </div>

              {/* Group Name Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Group name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={groupForm.name}
                  onChange={handleFormChange}
                  placeholder="Inspiring Entrepreneurs in DC"
                  className="w-full border border-gray-300 rounded-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  maxLength={100}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  {groupForm.name.length}/100 maximum characters allowed.
                </p>
              </div>
              
              {/* Description Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="description"
                  value={groupForm.description}
                  onChange={handleFormChange}
                  placeholder="What is the purpose of your group?"
                  rows={4}
                  className="w-full border border-gray-300 rounded-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  maxLength={2000}
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  {groupForm.description.length}/2000 maximum characters allowed.
                </p>
              </div>
              
              {/* Industry Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Industry (up to 3)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {groupForm.industries.map((industry, index) => (
                    <div key={index} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full flex items-center">
                      {industry}
                      <button 
                        type="button"
                        onClick={() => removeIndustry(index)}
                        className="ml-2 text-blue-600 hover:text-blue-800"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex">
                  <input
                    type="text"
                    value={currentIndustry}
                    onChange={(e) => setCurrentIndustry(e.target.value)}
                    placeholder="Add industry"
                    className="flex-1 border border-gray-300 rounded-l-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={addIndustry}
                    disabled={!currentIndustry || groupForm.industries.length >= 3}
                    className="bg-gray-100 text-gray-700 px-4 rounded-r-md border border-l-0 border-gray-300 disabled:opacity-50"
                  >
                    Add
                  </button>
                </div>
              </div>
              
              {/* Location Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  name="location"
                  value={groupForm.location}
                  onChange={handleFormChange}
                  placeholder="Add a location to your group"
                  className="w-full border border-gray-300 rounded-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              {/* Rules Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Rules
                </label>
                <textarea
                  name="rules"
                  value={groupForm.rules}
                  onChange={handleFormChange}
                  placeholder="Set the tone and expectations of your group"
                  rows={4}
                  className="w-full border border-gray-300 rounded-md py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  maxLength={4000}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {groupForm.rules.length}/4000 maximum characters allowed.
                </p>
              </div>
              
              {/* Group Type Field */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Group type
                </label>
                <div className="space-y-4">
                  <label className="flex items-start">
                    <input
                      type="radio"
                      name="groupType"
                      value="public"
                      checked={groupForm.groupType === 'public'}
                      onChange={handleFormChange}
                      className="mt-1 mr-3"
                    />
                    <div>
                      <span className="font-medium">Public</span>
                      <p className="text-sm text-gray-500 mt-1">
                        Anyone, on or off LinkedIn can see posts in the group. The group appears in search results and is visible to others on members' profiles.
                      </p>
                    </div>
                  </label>
                  
                  <label className="flex items-start">
                    <input
                      type="radio"
                      name="groupType"
                      value="private"
                      checked={groupForm.groupType === 'private'}
                      onChange={handleFormChange}
                      className="mt-1 mr-3"
                    />
                    <div>
                      <span className="font-medium">Private</span>
                      <p className="text-sm text-gray-500 mt-1">
                        Only group members can see posts in the group.
                      </p>
                    </div>
                  </label>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Group type can't be changed once it's created. <a href="#" className="text-blue-600 hover:underline">Learn more</a>
                </p>
              </div>
              
              {/* Permissions Section */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">Permissions</h3>
                
                <label className="flex items-start mb-4">
                  <input
                    type="checkbox"
                    name="allowInvites"
                    checked={groupForm.allowInvites}
                    onChange={handleFormChange}
                    className="mt-1 mr-3"
                  />
                  <div>
                    <span className="font-medium">Allow members to invite their connections</span>
                    <p className="text-sm text-gray-500 mt-1">
                      Group members can invite 1st degree connections to the group. All requests to join will still require admin approval.
                    </p>
                  </div>
                </label>
                
                <label className="flex items-start">
                  <input
                    type="checkbox"
                    name="requirePostReview"
                    checked={groupForm.requirePostReview}
                    onChange={handleFormChange}
                    className="mt-1 mr-3"
                  />
                  <div>
                    <span className="font-medium">Require new posts to be reviewed by admins</span>
                    <p className="text-sm text-gray-500 mt-1">
                      Members' posts will require admin approval within 14 days before they become visible to others.
                    </p>
                  </div>
                </label>
              </div>
              
              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {uploading ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Upload Modal */}
      {imageUploadModal.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div ref={imageModalRef} className="bg-white rounded-lg w-full max-w-md">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-800">
                  {imageUploadModal.type === 'avatar' ? 'Update Avatar' : 'Update Cover Image'}
                </h2>
                <button 
                  onClick={() => setImageUploadModal({ show: false, type: null, groupId: null, currentImage: null })}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>
            </div>
            
            <div className="p-6">
              <div className="flex justify-center mb-6">
                <div className={`${imageUploadModal.type === 'avatar' ? 'w-32 h-32 rounded-full' : 'w-64 h-32 rounded-md'} bg-gray-200 flex items-center justify-center overflow-hidden`}>
                  {imageUploadModal.currentImage ? (
                    <img 
                      src={imageUploadModal.currentImage} 
                      alt="Current"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    imageUploadModal.type === 'avatar' ? (
                      <FiUser className="w-12 h-12 text-gray-400" />
                    ) : (
                      <FiImage className="w-12 h-12 text-gray-400" />
                    )
                  )}
                </div>
              </div>
              
              <div className="space-y-4">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageSelect}
                  accept="image/*"
                  className="hidden"
                />
                
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
                  disabled={uploading}
                >
                  {uploading ? 'Uploading...' : 'Choose Photo'}
                </button>
                
                {imageUploadModal.currentImage && (
                  <button
                    onClick={removeImage}
                    className="w-full bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 transition-colors"
                    disabled={uploading}
                  >
                    {uploading ? 'Removing...' : 'Remove Photo'}
                  </button>
                )}
                
                <button
                  onClick={() => setImageUploadModal({ show: false, type: null, groupId: null, currentImage: null })}
                  className="w-full bg-gray-200 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LinkedInGroups;