"use client"
import { useState } from "react"
import { Button } from "../ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import ShopSEOSection from "@/components/admin/shops/ShopSEOSection"
import { supabase } from "@/lib/supabase"
import { Upload, X, Loader2, Image as ImageIcon } from "lucide-react"
import { Label } from "../ui/label"
import { toast } from "sonner"

export default function CreateShopModal({
  open,
  onClose,
  selectedUser,
  onSubmit,
}) {
  const [form, setForm] = useState({
    shop_name: "",
    shop_description: "",
    website_url: "",
    shop_email: "",
    shop_phone_number: "",
    shop_categories: "",
    // SEO fields with defaults
    seo_title: "",
    seo_description: "",
    seo_keywords: [],
    meta_title: "",
    meta_description: "",
    open_graph_title: "",
    open_graph_description: "",
    open_graph_image: "",
    twitter_card_type: "summary_large_image",
    twitter_title: "",
    twitter_description: "",
    twitter_image: "",
    canonical_url: "",
    robots_index: true,
    robots_follow: true,
    seo_priority: 0.5,
  })

  const [files, setFiles] = useState({
    logo: null,
    og_image: null,
    twitter_image: null,
  })

  const [previews, setPreviews] = useState({
    logo: null,
    og_image: null,
    twitter_image: null,
  })

  const [uploading, setUploading] = useState({
    logo: false,
    og_image: false,
    twitter_image: false,
  })

  if (!open) return null

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleFileChange = (type, e) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast.error("Please select an image file")
        return
      }
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image size should be less than 5MB")
        return
      }
      setFiles((prev) => ({ ...prev, [type]: file }))
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setPreviews((prev) => ({ ...prev, [type]: reader.result }))
      }
      reader.readAsDataURL(file)
    }
  }

  const handleFileRemove = (type) => {
    setFiles((prev) => ({ ...prev, [type]: null }))
    setPreviews((prev) => ({ ...prev, [type]: null }))
    // Also clear the URL from form
    if (type === "logo") {
      setForm((prev) => ({ ...prev, logo_url: "" }))
    } else if (type === "og_image") {
      setForm((prev) => ({ ...prev, open_graph_image: "" }))
    } else if (type === "twitter_image") {
      setForm((prev) => ({ ...prev, twitter_image: "" }))
    }
  }

  const uploadFile = async (file, folder) => {
    const fileExt = file.name.split(".").pop()
    const fileName = `${folder}/${Date.now()}-${Math.random()
      .toString(36)
      .substring(7)}.${fileExt}`

    const { data, error } = await supabase.storage
      .from("shop-images")
      .upload(fileName, file)

    if (error) throw error

    const {
      data: { publicUrl },
    } = supabase.storage.from("shop-images").getPublicUrl(fileName)

    return publicUrl
  }

  const handleSubmit = async () => {
    try {
      // Upload files if selected
      let logoUrl = form.logo_url
      let ogImageUrl = form.open_graph_image
      let twitterImageUrl = form.twitter_image

      if (files.logo) {
        setUploading((prev) => ({ ...prev, logo: true }))
        toast.info("Uploading shop logo...")
        logoUrl = await uploadFile(files.logo, "logos")
        setUploading((prev) => ({ ...prev, logo: false }))
        toast.success("Logo uploaded")
      }

      if (files.og_image) {
        setUploading((prev) => ({ ...prev, og_image: true }))
        toast.info("Uploading OG image...")
        ogImageUrl = await uploadFile(files.og_image, "og-images")
        setUploading((prev) => ({ ...prev, og_image: false }))
        toast.success("OG image uploaded")
      }

      if (files.twitter_image) {
        setUploading((prev) => ({ ...prev, twitter_image: true }))
        toast.info("Uploading Twitter image...")
        twitterImageUrl = await uploadFile(files.twitter_image, "twitter-images")
        setUploading((prev) => ({ ...prev, twitter_image: false }))
        toast.success("Twitter image uploaded")
      }

      onSubmit({
        ...form,
        logo_url: logoUrl,
        open_graph_image: ogImageUrl,
        twitter_image: twitterImageUrl,
        shop_categories: form.shop_categories
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean),
      })
    } catch (error) {
      console.error("Upload error:", error)
      toast.error("Failed to upload files")
      setUploading({ logo: false, og_image: false, twitter_image: false })
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl rounded-2xl max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="p-6 pb-4 border-b">
          <h2 className="text-lg font-semibold">Create New Shop</h2>
          <p className="text-sm text-muted-foreground">
            Creating shop for{" "}
            <span className="font-medium">
              {selectedUser?.username || "—"}
            </span>
          </p>
        </div>

        {/* Scrollable Content */}
        <ScrollArea className="flex-1 p-6">
          <div className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-base font-semibold border-b pb-2">Basic Information</h3>
              
              {/* Shop Name */}
              <div>
                <label className="text-sm font-medium">Shop Name *</label>
                <input
                  name="shop_name"
                  value={form.shop_name}
                  onChange={handleChange}
                  placeholder="Enter shop name"
                  className="w-full mt-1 border rounded-md px-3 py-2"
                />
              </div>

              {/* Description */}
              <div>
                <label className="text-sm font-medium">Description</label>
                <textarea
                  name="shop_description"
                  value={form.shop_description}
                  onChange={handleChange}
                  placeholder="Brief description of the shop"
                  className="w-full mt-1 border rounded-md px-3 py-2 min-h-[80px]"
                />
              </div>

              {/* Contact */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Email</label>
                  <input
                    name="shop_email"
                    value={form.shop_email}
                    onChange={handleChange}
                    placeholder="shop@email.com"
                    className="w-full mt-1 border rounded-md px-3 py-2"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Phone</label>
                  <input
                    name="shop_phone_number"
                    value={form.shop_phone_number}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                    className="w-full mt-1 border rounded-md px-3 py-2"
                  />
                </div>
              </div>

              {/* Categories */}
              <div>
                <label className="text-sm font-medium">Categories</label>
                <input
                  name="shop_categories"
                  value={form.shop_categories}
                  onChange={handleChange}
                  placeholder="handmade, gifts, fashion"
                  className="w-full mt-1 border rounded-md px-3 py-2"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Separate categories with commas
                </p>
              </div>

              {/* Logo Upload */}
              <div className="space-y-2">
                <Label>Shop Logo</Label>
                {previews.logo ? (
                  <div className="relative">
                    <img
                      src={previews.logo}
                      alt="Shop Logo Preview"
                      className="w-full h-48 object-cover rounded border"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={() => handleFileRemove("logo")}
                      disabled={uploading.logo}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-purple-500 transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <Upload className="w-8 h-8 text-gray-400 mb-2" />
                      <p className="text-sm text-gray-500">
                        <span className="font-semibold">Click to upload</span> or drag and drop
                      </p>
                      <p className="text-xs text-gray-400">PNG, JPG, WebP (max 5MB)</p>
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileChange("logo", e)}
                      disabled={uploading.logo}
                    />
                  </label>
                )}
                {uploading.logo && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uploading logo...
                  </div>
                )}
              </div>
            </div>

            {/* SEO Section */}
            <div className="border-t pt-6">
              <h3 className="text-base font-semibold mb-4">Search Engine Optimization (SEO)</h3>
              <p className="text-sm text-muted-foreground mb-4">
                All SEO fields are optional and will be auto-generated if left empty
              </p>
              <ShopSEOSection 
                formData={form} 
                onChange={setForm}
                files={files}
                previews={previews}
                onFileChange={handleFileChange}
                onFileRemove={handleFileRemove}
                uploading={uploading}
              />
            </div>
          </div>
        </ScrollArea>

        {/* Footer Actions */}
        <div className="flex gap-2 p-6 pt-4 border-t">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onClose}
          >
            Cancel
          </Button>

          <Button
            className="flex-1"
            onClick={handleSubmit}
            disabled={!form.shop_name || !selectedUser}
          >
            Create Shop
          </Button>
        </div>
      </div>
    </div>
  )
}
