"use client"

import { useState, useEffect } from "react"
import { Bookmark, Plus, Check } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/hooks/use-toast"
import useProfileStore from "@/stores/profilesStore" 
import useAuthStore from "@/stores/authStore"
import { supabase } from "@/lib/supabase"
import { 
  handleAsyncWithToast,
  postToastMessages 
} from "@/lib/toast-utils"     

export default function SavePostModal({ isOpen, onClose, post }) {
  const [newCollectionName, setNewCollectionName] = useState("")
  const [showNewCollection, setShowNewCollection] = useState(false)
  const [selectedCollections, setSelectedCollections] = useState([])
  const [isSaving, setIsSaving] = useState(false)
  const { toast } = useToast()

  const { collections, loadCollections, createCollection, isLoading } = useProfileStore()
  const { user } = useAuthStore() 

  useEffect(() => {
    if (isOpen && user?.id) {
      loadCollections(user.id)
    }
  }, [isOpen, user?.id, loadCollections])

  const handleCollectionToggle = (collectionId) => {
    setSelectedCollections((prev) =>
      prev.includes(collectionId) ? prev.filter((id) => id !== collectionId) : [...prev, collectionId]
    )
  }

  const handleCreateCollection = async () => {
    if (!newCollectionName.trim() || !user?.id) return

    try {
      const result = await handleAsyncWithToast(
        async () => {
          const res = await createCollection(user.id, newCollectionName.trim())
          if (!res.success) {
            throw new Error(res.error || "Failed to create collection")
          }
          return res
        },
        {
          loading: "Creating collection...",
          success: `Collection "${newCollectionName.trim()}" created successfully!`,
          error: "Failed to create collection. Please try again."
        }
      )
      
      setSelectedCollections((prev) => [...prev, result.data.id])
      setNewCollectionName("")
      setShowNewCollection(false)
    } catch (error) {
      console.error("Create collection error:", error)
    }
  }

  const savePostDirectly = async (userId, postId, collectionNames) => {
    try {
      // Ensure collectionNames is an array
      const namesToSave = Array.isArray(collectionNames) ? collectionNames : [collectionNames];
      
      // Prepare all inserts
      const inserts = namesToSave.map(collectionName => ({
        user_id: userId,
        post_id: postId,
        collection_name: collectionName,
        created_at: new Date().toISOString()
      }));

      // Direct Supabase insert
      const { data, error } = await supabase
        .from('saved_posts')
        .insert(inserts)
        .select();

      if (error) {
        console.error('Supabase error:', error);
        return { 
          success: false, 
          error: error.message 
        };
      }

      return { 
        success: true, 
        data: data 
      };
    } catch (error) {
      console.error("Error saving post:", error);
      return { 
        success: false, 
        error: error.message || "Failed to save post" 
      };
    }
  };

  const handleSave = async () => {
    if (!user?.id || !post?.id) return

    setIsSaving(true)

    // Get collection names from selected collection IDs
    let collectionNamesToSave = []
    
    if (selectedCollections.length > 0) {
      // Map selected IDs to collection names
      collectionNamesToSave = selectedCollections.map(id => {
        const collection = collections.find(c => c.id === id)
        return collection?.name
      }).filter(Boolean) // Remove any undefined values
    } else {
      // Use default collection
      const defaultCollection = collections.find((c) => c.isDefault)
      collectionNamesToSave = defaultCollection ? [defaultCollection.name] : ['My items']
    }

    try {
      await handleAsyncWithToast(
        async () => {
          const res = await savePostDirectly(user.id, post.id, collectionNamesToSave)
          if (!res.success) {
            throw new Error(res.error || "Failed to save post")
          }
          return res
        },
        {
          loading: "Saving post...",
          success: `Post saved to ${collectionNamesToSave.length} collection${collectionNamesToSave.length !== 1 ? "s" : ""}!`,
          error: "Failed to save post. Please try again."
        }
      )
      
      handleClose()
    } catch (error) {
      console.error("Save post error:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleClose = () => {
    setSelectedCollections([])
    setNewCollectionName("")
    setShowNewCollection(false)
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Bookmark className="w-5 h-5 text-pink-600" />
            <span>Save to</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Collections List */}
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {collections.map((collection) => (
              <div
                key={collection.id}
                onClick={() => handleCollectionToggle(collection.id)}
                className="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      selectedCollections.includes(collection.id) ? "bg-pink-600 border-pink-600" : "border-gray-300"
                    }`}
                  >
                    {selectedCollections.includes(collection.id) && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{collection.name}</p>
                    <p className="text-xs text-gray-500">{collection.count} items</p>
                  </div>
                </div>
                {collection.isDefault && (
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">Default</span>
                )}
              </div>
            ))}
          </div>

          {/* Create New Collection */}
          {showNewCollection ? (
            <div className="space-y-3 p-3 border border-gray-200 rounded-lg">
              <Input
                placeholder="Collection name"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleCreateCollection()}
                autoFocus
              />
              <div className="flex justify-end space-x-2">
                <Button variant="outline" size="sm" onClick={() => setShowNewCollection(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleCreateCollection}
                  disabled={!newCollectionName.trim()}
                  className="bg-pink-600 hover:bg-pink-700"
                >
                  Create
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="outline"
              onClick={() => setShowNewCollection(true)}
              className="w-full flex items-center justify-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Create new collection</span>
            </Button>
          )}

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button variant="outline" onClick={handleClose} disabled={isSaving || isLoading}>
              Cancel
            </Button>
            <Button 
              onClick={handleSave} 
              disabled={isSaving || isLoading} 
              className="bg-pink-600 hover:bg-pink-700"
            >
              {isSaving ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}