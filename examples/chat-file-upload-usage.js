// Example usage of updated chat store with file upload and RLS
// This demonstrates how to use the enhanced chat functionality

import useChatStore from "../stores/chat-store.js";

// Example: Upload a file and send it as a message
async function uploadAndSendFile(file, conversationId, senderId, content = "") {
  const chatStore = useChatStore.getState();

  try {
    // Upload file with conversation ID for RLS
    const mediaData = await chatStore.uploadFile(file, conversationId);

    if (!mediaData) {
      throw new Error("Failed to upload file");
    }

    // Send message with media data
    await chatStore.sendMessage(
      content || `Shared a ${mediaData.type}`, // Message content
      conversationId,
      senderId,
      mediaData.type, // message_type
      mediaData // media data including signed URL and file path
    );

    console.log("File uploaded and message sent successfully");
    return mediaData;
  } catch (error) {
    console.error("Error uploading file and sending message:", error);
    throw error;
  }
}

// Example: Refresh expired media URLs
async function refreshConversationMediaUrls(conversationId) {
  const chatStore = useChatStore.getState();

  try {
    // Fetch fresh messages (this will automatically refresh signed URLs)
    await chatStore.fetchMessages(conversationId);
    console.log("Media URLs refreshed successfully");
  } catch (error) {
    console.error("Error refreshing media URLs:", error);
  }
}

// Example: Get a new signed URL for a specific file
async function getNewSignedUrl(filePath, expiresInSeconds = 86400) {
  const chatStore = useChatStore.getState();

  try {
    const signedUrl = await chatStore.getFileSignedUrl(
      filePath,
      expiresInSeconds
    );
    if (signedUrl) {
      console.log("New signed URL generated:", signedUrl);
      return signedUrl;
    } else {
      throw new Error("Failed to generate signed URL");
    }
  } catch (error) {
    console.error("Error generating signed URL:", error);
    throw error;
  }
}

// Example: Delete a file from storage
async function deleteFileFromChat(filePath) {
  const chatStore = useChatStore.getState();

  try {
    const success = await chatStore.deleteFile(filePath);
    if (success) {
      console.log("File deleted successfully");
    } else {
      throw new Error("Failed to delete file");
    }
  } catch (error) {
    console.error("Error deleting file:", error);
    throw error;
  }
}

// Example: Usage in a React component
/*
import React, { useState } from 'react';
import useChatStore from '../stores/chat-store.js';

function ChatFileUpload({ conversationId, senderId }) {
  const [uploading, setUploading] = useState(false);
  const uploadFile = useChatStore(state => state.uploadFile);
  const sendMessage = useChatStore(state => state.sendMessage);

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      await uploadAndSendFile(file, conversationId, senderId);
    } catch (error) {
      alert('Failed to upload file: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <input 
        type="file" 
        onChange={handleFileUpload} 
        disabled={uploading}
        accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
      />
      {uploading && <span>Uploading...</span>}
    </div>
  );
}
*/

export {
  uploadAndSendFile,
  refreshConversationMediaUrls,
  getNewSignedUrl,
  deleteFileFromChat,
};
