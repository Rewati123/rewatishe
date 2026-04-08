'use client';
import React, { useState, useRef, useEffect } from 'react';
import { supabase } from "@/lib/supabase";
import { 
  FiX, 
  FiUser, 
  FiCamera, 
  FiImage,
  FiCheck,
  FiXCircle
} from 'react-icons/fi';
import { toast } from "sonner";

const EditGroupModal = ({ isOpen, onClose, group, onGroupUpdated }) => {
  const [uploading, setUploading] = useState(false);
  const [imageUploadModal, setImageUploadModal] = useState({
    show: false,
    type: null,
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
  const modalRef = useRef();
  const imageModalRef = useRef();
  const fileInputRef = useRef();

  // Initialize form with group data when modal opens or group changes
  useEffect(() => {
    if (group && isOpen) {
      setGroupForm({
        name: group.title || '',
        description: group.description || '',
        industries: group.industries || [],
        location: group.location || '',
        rules: group.rules || '',
        groupType: group.group_type || 'public',
        allowInvites: group.allow_invites !== false,
        requirePostReview: group.require_post_review || false,
        avatarFile: null,
        coverFile: null,
        avatarPreview: group.avatar_url || null,
        coverPreview: group.cover_url || null
      });
    }
  }, [group, isOpen]);

  // Close modals on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (imageUploadModal.show) {
        if (imageModalRef.current && !imageModalRef.current.contains(event.target)) {
          setImageUploadModal({ show: false, type: null, currentImage: null });
        }
        return;
      }

      if (isOpen && modalRef.current && !modalRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, imageUploadModal.show, onClose]);

  // Image Upload Handlers
  const openImageUploadModal = (type, currentImage = null) => {
    setImageUploadModal({
      show: true,
      type,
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
    setImageUploadModal({ show: false, type: null, currentImage: null });
  };

  const removeImage = (type) => {
    if (type === 'avatar') {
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
    setImageUploadModal({ show: false, type: null, currentImage: null });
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
    const fileName = `${folder}-${group.id}-${Math.random()}.${fileExt}`;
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

  const handleUpdateGroup = async (e) => {
    e.preventDefault();
    if (!group) return;

    setUploading(true);

    try {
      let avatarUrl = groupForm.avatarPreview;
      let coverUrl = groupForm.coverPreview;

      // Upload new avatar if selected
      if (groupForm.avatarFile) {
        avatarUrl = await uploadGroupImage(groupForm.avatarFile, 'avatars');
      }

      // Upload new cover if selected
      if (groupForm.coverFile) {
        coverUrl = await uploadGroupImage(groupForm.coverFile, 'covers');
      }

      const { error } = await supabase
        .from('groups')
        .update({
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
          updated_at: new Date().toISOString()
        })
        .eq('id', group.id);

      if (error) throw error;

      toast.success(`Group "${groupForm.name}" updated successfully!`);
      onGroupUpdated(); // Refresh group data in parent
      onClose();
      
    } catch (error) {
      console.error('Error updating group:', error);
      toast.error('Error updating group. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Edit Group Modal */}
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div ref={modalRef} className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold text-gray-800">Edit group</h2>
              <button 
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>
          </div>
          
          <form onSubmit={handleUpdateGroup} className="p-6 space-y-6">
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
                    onClick={() => openImageUploadModal('avatar', groupForm.avatarPreview)}
                    className="absolute -bottom-1 -right-1 bg-blue-600 text-white rounded-full p-1 hover:bg-blue-700"
                  >
                    <FiCamera className="w-3 h-3" />
                  </button>
                </div>
                <div>
                  <button 
                    type="button"
                    onClick={() => openImageUploadModal('avatar', groupForm.avatarPreview)}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    {groupForm.avatarPreview ? 'Change avatar' : 'Upload avatar image'}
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
                    onClick={() => openImageUploadModal('cover', groupForm.coverPreview)}
                    className="absolute -bottom-1 -right-1 bg-blue-600 text-white rounded-full p-1 hover:bg-blue-700"
                  >
                    <FiCamera className="w-3 h-3" />
                  </button>
                </div>
                <div>
                  <button 
                    type="button"
                    onClick={() => openImageUploadModal('cover', groupForm.coverPreview)}
                    className="text-blue-600 hover:text-blue-800 font-medium"
                  >
                    {groupForm.coverPreview ? 'Change cover' : 'Upload cover image'}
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
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {uploading ? 'Updating...' : 'Update Group'}
              </button>
            </div>
          </form>
        </div>
      </div>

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
                  onClick={() => setImageUploadModal({ show: false, type: null, currentImage: null })}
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
                    onClick={() => removeImage(imageUploadModal.type)}
                    className="w-full bg-red-600 text-white py-2 px-4 rounded-md hover:bg-red-700 transition-colors"
                    disabled={uploading}
                  >
                    {uploading ? 'Removing...' : 'Remove Photo'}
                  </button>
                )}
                
                <button
                  onClick={() => setImageUploadModal({ show: false, type: null, currentImage: null })}
                  className="w-full bg-gray-200 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default EditGroupModal;