import { toast } from 'react-toastify';

// Standardized toast notification configurations
export const toastConfig = {
  success: {
    position: "top-right",
    autoClose: 3000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
    className: "!bg-green-50 !text-green-800 !border-l-4 !border-green-400",
    progressClassName: "!bg-green-400",
  },
  error: {
    position: "top-right",
    autoClose: 5000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
    className: "!bg-red-50 !text-red-800 !border-l-4 !border-red-400",
    progressClassName: "!bg-red-400",
  },
  info: {
    position: "top-right",
    autoClose: 4000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
    className: "!bg-blue-50 !text-blue-800 !border-l-4 !border-blue-400",
    progressClassName: "!bg-blue-400",
  },
  warning: {
    position: "top-right",
    autoClose: 4000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
    className: "!bg-yellow-50 !text-yellow-800 !border-l-4 !border-yellow-400",
    progressClassName: "!bg-yellow-400",
  },
};

// Enhanced toast functions with consistent styling
export const showSuccessToast = (message, options = {}) => {
  return toast.success(message, { ...toastConfig.success, ...options });
};

export const showErrorToast = (message, options = {}) => {
  return toast.error(message, { ...toastConfig.error, ...options });
};

export const showInfoToast = (message, options = {}) => {
  return toast.info(message, { ...toastConfig.info, ...options });
};

export const showWarningToast = (message, options = {}) => {
  return toast.warning(message, { ...toastConfig.warning, ...options });
};

// Loading toast for async operations
export const showLoadingToast = (message, options = {}) => {
  return toast.loading(message, {
    position: "top-right",
    closeOnClick: false,
    pauseOnHover: false,
    draggable: false,
    className: "!bg-gray-50 !text-gray-800 !border-l-4 !border-gray-400",
    ...options
  });
};

// Update loading toast to success/error
export const updateToast = (toastId, type, message, options = {}) => {
  const config = toastConfig[type] || toastConfig.info;
  
  if (type === 'success') {
    toast.update(toastId, { 
      render: message, 
      type: "success", 
      isLoading: false,
      ...config,
      ...options
    });
  } else if (type === 'error') {
    toast.update(toastId, { 
      render: message, 
      type: "error", 
      isLoading: false,
      ...config,
      ...options
    });
  } else {
    toast.update(toastId, { 
      render: message, 
      type: type, 
      isLoading: false,
      ...config,
      ...options
    });
  }
};

// Post-specific toast messages
export const postToastMessages = {
  save: {
    loading: "Saving post...",
    success: "Post saved successfully!",
    error: "Failed to save post. Please try again.",
    alreadySaved: "Post already saved to your collection.",
  },
  unsave: {
    loading: "Removing from saved posts...",
    success: "Post removed from saved posts!",
    error: "Failed to remove post. Please try again.",
  },
  copyLink: {
    success: "Post link copied to clipboard!",
    error: "Failed to copy link. Please try again.",
  },
  share: {
    success: "Post shared successfully!",
    error: "Failed to share post. Please try again.",
  },
  embed: {
    success: "Embed code copied to clipboard!",
    error: "Failed to copy embed code. Please try again.",
  },
  report: {
    loading: "Submitting report...",
    success: "Post reported successfully. Thank you for helping keep our community safe.",
    error: "Failed to report post. Please try again.",
  },
  delete: {
    loading: "Deleting post...",
    success: "Post deleted successfully!",
    error: "Failed to delete post. Please try again.",
  },
  edit: {
    success: "Redirecting to edit post...",
    error: "Unable to edit post at this time.",
  },
  follow: {
    loading: "Updating follow status...",
    success: "Now following this user!",
    error: "Failed to follow user. Please try again.",
  },
  unfollow: {
    loading: "Updating follow status...",
    success: "Unfollowed user successfully!",
    error: "Failed to unfollow user. Please try again.",
  },
  hide: {
    loading: "Hiding post...",
    success: "Post hidden from your feed.",
    error: "Failed to hide post. Please try again.",
  },
  mute: {
    loading: "Muting user...",
    success: "User muted successfully.",
    error: "Failed to mute user. Please try again.",
  },
  block: {
    loading: "Blocking user...",
    success: "User blocked successfully.",
    error: "Failed to block user. Please try again.",
  }
};

// Utility function for async operations with toast feedback
export const handleAsyncWithToast = async (operation, messages, options = {}) => {
  const toastId = showLoadingToast(messages.loading);
  
  try {
    const result = await operation();
    updateToast(toastId, 'success', messages.success, options.success);
    return result;
  } catch (error) {
    console.error('Async operation failed:', error);
    updateToast(toastId, 'error', messages.error || 'Operation failed', options.error);
    throw error;
  }
};

// Custom toast for confirmations
export const showConfirmationToast = (message, onConfirm, onCancel, options = {}) => {
  const ConfirmationToast = ({ closeToast }) => (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium">{message}</p>
      <div className="flex gap-2 justify-end">
        <button
          onClick={() => {
            onCancel && onCancel();
            closeToast();
          }}
          className="px-3 py-1 text-xs bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={() => {
            onConfirm();
            closeToast();
          }}
          className="px-3 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
        >
          Confirm
        </button>
      </div>
    </div>
  );

  return toast(<ConfirmationToast />, {
    position: "top-center",
    autoClose: false,
    hideProgressBar: true,
    closeOnClick: false,
    pauseOnHover: true,
    draggable: false,
    className: "!bg-white !text-gray-800 !border !border-gray-200 !shadow-lg",
    ...options
  });
};

export default {
  showSuccessToast,
  showErrorToast,
  showInfoToast,
  showWarningToast,
  showLoadingToast,
  updateToast,
  handleAsyncWithToast,
  showConfirmationToast,
  postToastMessages,
};