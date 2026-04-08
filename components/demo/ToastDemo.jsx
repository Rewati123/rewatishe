"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { 
  showSuccessToast, 
  showErrorToast, 
  showInfoToast,
  showWarningToast,
  showLoadingToast,
  updateToast,
  handleAsyncWithToast,
  showConfirmationToast,
  postToastMessages 
} from "@/lib/toast-utils"

/**
 * ToastDemo Component
 * Demo component to showcase all toastify implementations
 * This can be temporarily added to any page for testing
 */
export default function ToastDemo() {
  const [loadingToastId, setLoadingToastId] = useState(null)

  const simulateAsyncOperation = () => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        Math.random() > 0.5 ? resolve("Success!") : reject(new Error("Something went wrong"))
      }, 2000)
    })
  }

  const handleLoadingDemo = () => {
    const toastId = showLoadingToast("Processing your request...")
    setLoadingToastId(toastId)
    
    setTimeout(() => {
      updateToast(toastId, 'success', "Operation completed successfully!")
    }, 3000)
  }

  const handleAsyncDemo = async () => {
    try {
      await handleAsyncWithToast(
        simulateAsyncOperation,
        {
          loading: "Working on your request...",
          success: "All done! 🎉",
          error: "Oops! Something went wrong 😅"
        }
      )
    } catch (error) {
      console.log("Demo async operation failed:", error)
    }
  }

  const handleConfirmationDemo = () => {
    showConfirmationToast(
      "Are you sure you want to delete this item?",
      () => showSuccessToast("Item deleted successfully!"),
      () => showInfoToast("Delete cancelled")
    )
  }

  const handlePostActionDemo = () => {
    showSuccessToast(postToastMessages.save.success)
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg max-w-md mx-auto mt-8">
      <h2 className="text-lg font-semibold mb-4 text-center">Toast Demo</h2>
      
      <div className="space-y-3">
        <Button 
          onClick={() => showSuccessToast("This is a success message!")} 
          className="w-full bg-green-600 hover:bg-green-700"
        >
          Success Toast
        </Button>

        <Button 
          onClick={() => showErrorToast("This is an error message!")} 
          className="w-full bg-red-600 hover:bg-red-700"
        >
          Error Toast
        </Button>

        <Button 
          onClick={() => showInfoToast("This is an info message!")} 
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          Info Toast
        </Button>

        <Button 
          onClick={() => showWarningToast("This is a warning message!")} 
          className="w-full bg-yellow-600 hover:bg-yellow-700"
        >
          Warning Toast
        </Button>

        <Button 
          onClick={handleLoadingDemo} 
          className="w-full bg-gray-600 hover:bg-gray-700"
        >
          Loading → Success Toast
        </Button>

        <Button 
          onClick={handleAsyncDemo} 
          className="w-full bg-purple-600 hover:bg-purple-700"
        >
          Async Operation Demo
        </Button>

        <Button 
          onClick={handleConfirmationDemo} 
          className="w-full bg-orange-600 hover:bg-orange-700"
        >
          Confirmation Toast
        </Button>

        <Button 
          onClick={handlePostActionDemo} 
          className="w-full bg-pink-600 hover:bg-pink-700"
        >
          Post Action Toast
        </Button>
      </div>

      <p className="text-xs text-gray-500 mt-4 text-center">
        This demo shows all toastify implementations working
      </p>
    </div>
  )
}