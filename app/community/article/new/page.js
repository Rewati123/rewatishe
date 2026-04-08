"use client"

import { useState, useRef } from "react"
import { Editor } from "@tinymce/tinymce-react"
import Link from "next/link"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { MoreHorizontal, Edit2, Trash2, CheckCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import useAuthStore from "@/stores/authStore"

const ArticalPage = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isNewsletterOpen, setIsNewsletterOpen] = useState(false)
const [isPublishedOpen, setIsPublishedOpen] = useState(false);

  // Settings modal state
  const [articleTitle, setArticleTitle] = useState("")
  const [seoTitle, setSeoTitle] = useState("")
  const [seoDescription, setSeoDescription] = useState("")

  // Newsletter modal state
  const [newsletterTitle, setNewsletterTitle] = useState("")
  const [newsletterFrequency, setNewsletterFrequency] = useState("")
  const [newsletterDescription, setNewsletterDescription] = useState("")
  const [newsletterImage, setNewsletterImage] = useState(null)
  const fileInputRef = useRef(null)
  const newsletterFileRef = useRef(null)

  const { profile } = useAuthStore()

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => setSelectedImage(reader.result)
      reader.readAsDataURL(file)
    }
  }

  const handleNewsletterImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => setNewsletterImage(reader.result)
      reader.readAsDataURL(file)
    }
  }

  return (
    <div className="max-w-4xl mx-auto my-8 p-4">
      {/* ---------------- Header Section ---------------- */}
      <div className="flex flex-col sm:flex-row items-center justify-between mt-6 gap-4 border-t border-b border-gray-300 py-4">
        <div className="flex items-center">
          <Avatar className="w-12 h-12">
            <AvatarImage
              src={profile?.avatar_url || "/placeholder.svg"}
              alt={profile?.full_name || "User"}
            />
            <AvatarFallback>
              {profile?.full_name
                ? profile.full_name.charAt(0).toUpperCase()
                : "U"}
            </AvatarFallback>
          </Avatar>
          <div className="ml-4 flex items-center">
            <p className="text-sm font-medium text-gray-900">
              {profile?.full_name || "User"}
            </p>
          </div>
        </div>

        <div className="flex flex-row items-center gap-4 w-full justify-end">
          <div className="flex items-center gap-4 relative">
            <div className="relative">
              <button
                className="px-6 py-2 border border-gray-600 text-gray-600 rounded-lg hover:text-black hover:border-black focus:outline-none focus:ring-2 focus:ring-gray-600 flex items-center"
                onClick={() => setIsOpen(!isOpen)}
              >
                Manage <span className="ml-2">▼</span>
              </button>

              {isOpen && (
                <div className="absolute z-10 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg">
                  <ul>
                    <li>
                      <Link
                        href="/preview"
                        className="w-full block text-left px-4 py-2 hover:bg-gray-100"
                      >
                        Preview
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/duplicate-draft"
                        className="w-full block text-left px-4 py-2 hover:bg-gray-100"
                      >
                        Duplicate as draft
                      </Link>
                    </li>
                    <li>
                      <button
                        onClick={() => setIsSettingsOpen(true)}
                        className="w-full text-left px-4 py-2 hover:bg-gray-100"
                      >
                        Settings
                      </button>
                    </li>
                    <li>
                      <button
                        onClick={() => setIsNewsletterOpen(true)}
                        className="w-full text-left px-4 py-2 hover:bg-gray-100"
                      >
                        Create Newsletter
                      </button>
                    </li>
                    <li>
                      <Link
                        href="/drafts"
                        className="w-full block text-left px-4 py-2 hover:bg-gray-100"
                      >
                        Drafts
                      </Link>
                    </li>

   <li>
                      <Link
                        href="/community/article/new"
                        className="w-full block text-left px-4 py-2 hover:bg-gray-100"
                      >
                       New Drafts
                      </Link>
                    </li>



                    <li>
                      <Link
                        href="/scheduled"
                        className="w-full block text-left px-4 py-2 hover:bg-gray-100"
                      >
                        Scheduled
                      </Link>
                    </li>
                   <li>
  <button
    onClick={() => setIsPublishedOpen(true)}
    className="w-full text-left px-4 py-2 hover:bg-gray-100"
  >
    Published
  </button>
</li>

                  </ul>
                </div>
              )}
            </div>

            <button className="px-6 py-2 border border-gray-600 text-gray-600 rounded-lg hover:text-black bg-blue-500 text-white hover:border-black focus:outline-none focus:ring-2 focus:ring-gray-600">
              Next
            </button>
          </div>
        </div>
      </div>

      {/* ---------------- Upload Section ---------------- */}
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center bg-gray-50 mt-6 relative">
        {selectedImage ? (
          <div className="relative">
            <img
              src={selectedImage}
              alt="Uploaded Preview"
              className="mx-auto max-h-64 rounded-lg object-contain"
            />
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-2 right-2 bg-red-500 text-white px-2 py-1 rounded text-xs"
            >
              Remove
            </button>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <img
                src="https://via.placeholder.com/80"
                alt="Upload Placeholder"
                className="mx-auto"
              />
            </div>
            <p className="text-gray-600 mb-4">
              We recommend uploading an image of <strong>1920x1080 pixels</strong>
            </p>
            <div className="flex justify-center gap-4">
              <input
                type="file"
                accept="image/*"
                ref={fileInputRef}
                className="hidden"
                onChange={handleImageChange}
              />
              <button
                onClick={() => fileInputRef.current.click()}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Upload from computer
              </button>
              <button className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300">
                Create a design
              </button>
            </div>
          </>
        )}
      </div>

      {/* ---------------- Editor Section ---------------- */}
      <div className="flex-1 mt-6">
        <Editor
          apiKey="6wz3v4fv8i2iqw5o4syf1rc9chbtdte8ogy61b5reuq857gy"
          init={{
            plugins: [
              "anchor",
              "autolink",
              "charmap",
              "codesample",
              "emoticons",
              "image",
              "link",
              "lists",
              "media",
              "searchreplace",
              "table",
              "visualblocks",
              "wordcount",
            ],
            toolbar:
              "undo redo | blocks fontfamily fontsize | bold italic underline strikethrough | link image media table | align lineheight | checklist numlist bullist indent outdent | emoticons charmap | removeformat",
          }}
          initialValue="Welcome to TinyMCE!"
        />
      </div>

      {/* ---------------- Draft Save Button ---------------- */}
      <div className="flex justify-end mt-6">
        <button
          className="px-6 py-2 border border-gray-600 text-gray-600 rounded-lg hover:bg-gray-200 hover:border-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-600"
          onClick={() => console.log("Draft saved")}
        >
          Draft - Saved
        </button>
      </div>
{isPublishedOpen && (
  <Dialog open={isPublishedOpen} onOpenChange={setIsPublishedOpen}>
    <DialogContent className="w-full max-w-2xl mx-4 sm:mx-auto max-h-[80vh] flex flex-col overflow-hidden p-6">
      <DialogHeader>
        <DialogTitle>Published Articles</DialogTitle>
      </DialogHeader>

      {/* Tabs (optional) */}
      <div className="flex border-b border-gray-300 mt-2">
        {[ "Drafts", "Scheduled", "Published"].map((tab) => (
          <button
            key={tab}
            className={`px-4 py-2 -mb-px text-sm font-medium border-b-2 ${
              tab === "Drafts" ? "border-blue-600 text-blue-600" : "border-transparent text-gray-600"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Scrollable list of published articles */}
      <div className="flex-1 overflow-y-auto mt-4 space-y-2 pr-2">
        {[
          { id: 1, title: "Published Article 1", lastModified: "Sep 26, 2025" },
          { id: 2, title: "Published Article 2", lastModified: "Aug 17, 2025" },
        ].map((item) => (
          <div
            key={item.id}
            className="flex justify-between items-center border border-gray-200 rounded p-3 hover:bg-gray-50"
          >
            <div>
              <p className="text-sm font-medium">{item.title}</p>
              <p className="text-xs text-gray-500">Published on {item.lastModified}</p>
            </div>

            <div className="relative group">
              <button className="p-2 hover:bg-gray-100 rounded-full">
                <MoreHorizontal size={16} />
              </button>
              <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 rounded shadow-lg opacity-0 group-hover:opacity-100 invisible group-hover:visible transition-all">
                <button className="flex items-center gap-2 px-4 py-2 text-sm w-full hover:bg-gray-100">
                  <Edit2 size={16} /> Edit
                </button>
                <button className="flex items-center gap-2 px-4 py-2 text-sm w-full hover:bg-gray-100 text-red-600">
                  <Trash2 size={16} /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <DialogFooter className="flex-shrink-0 flex flex-col sm:flex-row justify-end mt-4 gap-3 pt-4 border-t border-gray-200">
        <Button variant="outline" onClick={() => setIsPublishedOpen(false)} className="w-full sm:w-auto">
          Close
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
)}

      {/* ---------------- Settings Modal ---------------- */}
      {isSettingsOpen && (
        <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
          <DialogContent className="w-full max-w-lg mx-4 sm:mx-auto max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Settings</DialogTitle>
            </DialogHeader>

            {/* General Section */}
            <div className="mt-4">
              <h3 className="font-semibold text-sm mb-2">General</h3>
              <p className="text-xs text-gray-600 mb-2">
                Article URL will be created using your article’s current title. This URL cannot be changed once it is created.
              </p>
              <p className="text-xs text-red-500 mb-2">
                {articleTitle ? "" : "You need to add a title before you can create a URL for your article."}
              </p>
              <Input
                type="text"
                placeholder="Title"
                value={articleTitle}
                onChange={(e) => setArticleTitle(e.target.value)}
                className="mb-2 w-full"
              />
              <Button
                disabled={!articleTitle}
                variant="secondary"
                className="w-full sm:w-fit opacity-60"
              >
                Create URL
              </Button>
            </div>

            {/* SEO Section */}
            <div className="mt-6">
              <h3 className="font-semibold text-sm mb-2">SEO</h3>
              <p className="text-xs text-gray-600 mb-2">
                We’ll use your added SEO title in place of your article title for search engine result pages, such as Google search.
              </p>
              <label className="text-xs text-gray-600">Title</label>
              <Input
                type="text"
                placeholder="Ex: My article"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="mt-1 mb-4 w-full"
              />

              <p className="text-xs text-gray-600 mb-2">
                We’ll use the SEO description in place of the first few lines of your article on search engine result pages. We suggest utilizing keywords, summarizing your writing, and aiming to write between 140-160 characters.
              </p>
              <label className="text-xs text-gray-600">Description</label>
              <Textarea
                placeholder="Ex: A recap about what the article is about"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                maxLength={160}
                className="mt-1 w-full"
              />
              <div className="text-xs text-gray-500 text-right">
                {seoDescription.length}/160
              </div>
            </div>

            {/* Footer */}
            <DialogFooter className="flex flex-col sm:flex-row justify-end mt-6 gap-3">
              <Button
                variant="outline"
                onClick={() => setIsSettingsOpen(false)}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                className="bg-blue-600 text-white hover:bg-blue-700 w-full sm:w-auto"
                onClick={() => {
                  console.log("Settings saved:", { articleTitle, seoTitle, seoDescription })
                  setIsSettingsOpen(false)
                }}
              >
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* ---------------- Newsletter Modal ---------------- */}
{isNewsletterOpen && (
  <Dialog open={isNewsletterOpen} onOpenChange={setIsNewsletterOpen}>
    <DialogContent className="w-full max-w-2xl mx-4 sm:mx-auto max-h-[85vh] flex flex-col overflow-hidden p-6">
      {/* Header */}
      <DialogHeader className="flex-shrink-0">
        <DialogTitle>Create a Newsletter</DialogTitle>
      </DialogHeader>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto pr-2 mt-2 space-y-4">
        <p className="text-sm text-gray-600">
          Newsletters on LinkedIn allow you to share your perspective regularly by publishing articles at the cadence you choose. Your subscribers will receive a push notification and email after each new edition of your newsletter. Limit 5 newsletters per member. <span className="text-blue-600 underline cursor-pointer">Learn More</span>
        </p>

        {/* Newsletter Details */}
        <div className="space-y-4">
          {/* Title */}
          <div>
            <label className="text-xs font-semibold text-gray-700">Newsletter title</label>
            <Input
              type="text"
              placeholder="Add a title to your newsletter"
              value={newsletterTitle}
              onChange={(e) => setNewsletterTitle(e.target.value)}
              maxLength={30}
              className="mt-1 w-full"
            />
            <div className="text-xs text-gray-500 flex justify-between mt-1">
              <span>{newsletterTitle ? "" : "Newsletter title is required."}</span>
              <span>{newsletterTitle.length}/30</span>
            </div>
          </div>

          {/* Publishing Frequency */}
          <div>
            <label className="text-xs font-semibold text-gray-700">How often do you want to publish?</label>
            <select
              value={newsletterFrequency}
              onChange={(e) => setNewsletterFrequency(e.target.value)}
              className="mt-1 w-full border border-gray-300 rounded px-3 py-2"
            >
              <option value="">Select one</option>
              <option value="weekly">Weekly</option>
              <option value="biweekly">Biweekly</option>
              <option value="monthly">Monthly</option>
            </select>
            {!newsletterFrequency && <div className="text-xs text-red-500 mt-1">Publishing frequency is required.</div>}
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-semibold text-gray-700">Newsletter description</label>
            <Textarea
              placeholder="Add a description to your newsletter"
              value={newsletterDescription}
              onChange={(e) => setNewsletterDescription(e.target.value)}
              maxLength={120}
              className="mt-1 w-full"
            />
            <div className="text-xs text-gray-500 flex justify-between mt-1">
              <span>{newsletterDescription ? "" : "Newsletter description is required."}</span>
              <span>{newsletterDescription.length}/120</span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              This description appears alongside your newsletter title
            </p>
          </div>

          {/* Image Upload */}
          <div>
            <label className="text-xs font-semibold text-gray-700">Add an image or logo for your newsletter</label>
            <p className="text-xs text-gray-500 mb-2">The recommended image size is 300x300 pixels.</p>
            <div className="flex items-center gap-4">
              <input
                type="file"
                accept="image/*"
                ref={newsletterFileRef}
                className="hidden"
                onChange={handleNewsletterImageChange}
              />
              <Button onClick={() => newsletterFileRef.current.click()}>
                Upload image
              </Button>
              {newsletterImage && <img src={newsletterImage} alt="Preview" className="w-16 h-16 object-cover rounded" />}
            </div>
          </div>

          {/* Info Sections */}
          <div className="space-y-2 mt-4">
            <div className="flex items-start gap-2">
              <CheckCircle className="text-blue-600 mt-1" size={16} />
              <p className="text-xs text-gray-600">
                Your connections and followers will be invited to subscribe. We’ll notify your network when you publish the first edition of your newsletter and invite new followers to subscribe.
              </p>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="text-blue-600 mt-1" size={16} />
              <p className="text-xs text-gray-600">
                You will be subscribed to your newsletter. We’ll send you a copy of the notification and email that we send to your subscribers.
              </p>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="text-blue-600 mt-1" size={16} />
              <p className="text-xs text-gray-600">
                Your newsletter will be featured on your profile. We’ll add your newsletter to the Featured section on your profile when you publish your first edition. You can always remove it from the Featured section at any time. <span className="text-blue-600 underline cursor-pointer">Learn More</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer (fixed at bottom) */}
      <DialogFooter className="flex-shrink-0 flex flex-col sm:flex-row justify-end mt-4 gap-3 pt-4 border-t border-gray-200">
        <Button variant="outline" onClick={() => setIsNewsletterOpen(false)} className="w-full sm:w-auto">
          Cancel
        </Button>
        <Button
          className="bg-blue-600 text-white hover:bg-blue-700 w-full sm:w-auto"
          onClick={() => {
            console.log("Newsletter created:", { newsletterTitle, newsletterFrequency, newsletterDescription, newsletterImage })
            setIsNewsletterOpen(false)
          }}
        >
          Create
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
)}

    </div>
  )
}

export default ArticalPage
