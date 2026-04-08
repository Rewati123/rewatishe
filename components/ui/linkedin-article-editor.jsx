"use client"

import React, { useState, useRef, useCallback, useEffect } from 'react'
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Quote,
  Link,
  Image,
  Video,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Plus,
  X,
  Upload,
  FileText,
  Camera,
  Film
} from 'lucide-react'
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const FORMATTING_TOOLS = [
  { name: 'bold', icon: Bold, command: 'bold', tooltip: 'Bold' },
  { name: 'italic', icon: Italic, command: 'italic', tooltip: 'Italic' },
  { name: 'underline', icon: Underline, command: 'underline', tooltip: 'Underline' },
  { type: 'separator' },
  { name: 'h1', icon: Heading1, command: 'formatBlock', value: 'h1', tooltip: 'Heading 1' },
  { name: 'h2', icon: Heading2, command: 'formatBlock', value: 'h2', tooltip: 'Heading 2' },
  { name: 'h3', icon: Heading3, command: 'formatBlock', value: 'h3', tooltip: 'Heading 3' },
  { type: 'separator' },
  { name: 'ul', icon: List, command: 'insertUnorderedList', tooltip: 'Bullet List' },
  { name: 'ol', icon: ListOrdered, command: 'insertOrderedList', tooltip: 'Numbered List' },
  { name: 'quote', icon: Quote, command: 'formatBlock', value: 'blockquote', tooltip: 'Quote' },
  { type: 'separator' },
  { name: 'left', icon: AlignLeft, command: 'justifyLeft', tooltip: 'Align Left' },
  { name: 'center', icon: AlignCenter, command: 'justifyCenter', tooltip: 'Align Center' },
  { name: 'right', icon: AlignRight, command: 'justifyRight', tooltip: 'Align Right' },
  { type: 'separator' },
  { name: 'link', icon: Link, tooltip: 'Insert Link' },
  { name: 'code', icon: Code, command: 'formatBlock', value: 'pre', tooltip: 'Code Block' }
]

export default function LinkedInArticleEditor({ 
  content = '', 
  onChange, 
  placeholder = "Write your article...",
  onMediaUpload,
  className = ""
}) {
  const editorRef = useRef(null)
  const fileInputRef = useRef(null)
  const [showLinkDialog, setShowLinkDialog] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [linkText, setLinkText] = useState('')
  const [showMediaUpload, setShowMediaUpload] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [activeFormats, setActiveFormats] = useState(new Set())

  // Initialize editor content
  useEffect(() => {
    if (editorRef.current && content !== editorRef.current.innerHTML) {
      editorRef.current.innerHTML = content
    }
  }, [content])

  // Check active formats
  const updateActiveFormats = useCallback(() => {
    const formats = new Set()
    
    try {
      if (document.queryCommandState('bold')) formats.add('bold')
      if (document.queryCommandState('italic')) formats.add('italic')
      if (document.queryCommandState('underline')) formats.add('underline')
      if (document.queryCommandState('insertUnorderedList')) formats.add('ul')
      if (document.queryCommandState('insertOrderedList')) formats.add('ol')
      if (document.queryCommandState('justifyLeft')) formats.add('left')
      if (document.queryCommandState('justifyCenter')) formats.add('center')
      if (document.queryCommandState('justifyRight')) formats.add('right')
    } catch (e) {
      // Ignore queryCommandState errors
    }
    
    setActiveFormats(formats)
  }, [])

  // Handle content change
  const handleContentChange = useCallback(() => {
    if (editorRef.current && onChange) {
      onChange(editorRef.current.innerHTML)
    }
    updateActiveFormats()
  }, [onChange, updateActiveFormats])

  // Format text
  const formatText = useCallback((command, value = null) => {
    document.execCommand(command, false, value)
    editorRef.current?.focus()
    handleContentChange()
  }, [handleContentChange])

  // Handle link insertion
  const handleInsertLink = useCallback(() => {
    const selection = window.getSelection()
    const selectedText = selection.toString()
    
    if (selectedText) {
      setLinkText(selectedText)
    } else {
      setLinkText('')
    }
    setLinkUrl('')
    setShowLinkDialog(true)
  }, [])

  const insertLink = useCallback(() => {
    if (linkUrl) {
      if (linkText) {
        const linkElement = `<a href="${linkUrl}" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-800 underline">${linkText}</a>`
        document.execCommand('insertHTML', false, linkElement)
      } else {
        document.execCommand('createLink', false, linkUrl)
      }
      editorRef.current?.focus()
      handleContentChange()
    }
    setShowLinkDialog(false)
    setLinkUrl('')
    setLinkText('')
  }, [linkUrl, linkText, handleContentChange])

  // Handle media upload
  const handleMediaUpload = useCallback((files) => {
    if (onMediaUpload) {
      onMediaUpload(files)
    }
  }, [onMediaUpload])

  // File input change
  const handleFileChange = useCallback((e) => {
    const files = Array.from(e.target.files || [])
    if (files.length > 0) {
      handleMediaUpload(files)
    }
    e.target.value = '' // Reset input
  }, [handleMediaUpload])

  // Drag and drop handlers
  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    setDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
    
    const files = Array.from(e.dataTransfer.files || [])
    if (files.length > 0) {
      handleMediaUpload(files)
    }
  }, [handleMediaUpload])

  // Handle key shortcuts
  const handleKeyDown = useCallback((e) => {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 'b':
          e.preventDefault()
          formatText('bold')
          break
        case 'i':
          e.preventDefault()
          formatText('italic')
          break
        case 'u':
          e.preventDefault()
          formatText('underline')
          break
        case 'k':
          e.preventDefault()
          handleInsertLink()
          break
      }
    }
  }, [formatText, handleInsertLink])

  return (
    <div className={`border border-gray-200 rounded-lg overflow-hidden ${className}`}>
      {/* Toolbar */}
      <div className="border-b border-gray-200 bg-gray-50 p-2">
        <div className="flex flex-wrap items-center gap-1">
          {FORMATTING_TOOLS.map((tool, index) => {
            if (tool.type === 'separator') {
              return <Separator key={index} orientation="vertical" className="h-6 mx-1" />
            }

            const Icon = tool.icon
            const isActive = activeFormats.has(tool.name)

            return (
              <Button
                key={tool.name}
                variant="ghost"
                size="sm"
                className={`h-8 w-8 p-0 ${isActive ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100'}`}
                onClick={() => {
                  if (tool.name === 'link') {
                    handleInsertLink()
                  } else {
                    formatText(tool.command, tool.value)
                  }
                }}
                title={tool.tooltip}
              >
                <Icon className="h-4 w-4" />
              </Button>
            )
          })}
          
          <Separator orientation="vertical" className="h-6 mx-1" />
          
          {/* Media Upload Button */}
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 hover:bg-gray-100"
            onClick={() => setShowMediaUpload(!showMediaUpload)}
            title="Add Media"
          >
            <Plus className="h-4 w-4 mr-1" />
            <span className="text-xs">Media</span>
          </Button>
        </div>

        {/* Media Upload Panel */}
        {showMediaUpload && (
          <Card className="mt-2">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-3">
                <h4 className="text-sm font-medium">Add media to your article</h4>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 ml-auto"
                  onClick={() => setShowMediaUpload(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2"
                >
                  <Image className="h-4 w-4" />
                  <span>Photo</span>
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2"
                >
                  <Video className="h-4 w-4" />
                  <span>Video</span>
                </Button>
              </div>
              
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,video/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </CardContent>
          </Card>
        )}
      </div>

      {/* Editor Content */}
      <div
        className={`relative min-h-[400px] ${dragOver ? 'bg-blue-50 border-blue-300' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div
          ref={editorRef}
          contentEditable
          className="prose prose-lg max-w-none p-4 min-h-[400px] focus:outline-none"
          style={{
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          }}
          onInput={handleContentChange}
          onKeyUp={updateActiveFormats}
          onMouseUp={updateActiveFormats}
          onKeyDown={handleKeyDown}
          data-placeholder={placeholder}
        />

        {/* Drag overlay */}
        {dragOver && (
          <div className="absolute inset-0 bg-blue-50 bg-opacity-90 flex items-center justify-center border-2 border-dashed border-blue-300">
            <div className="text-center">
              <Upload className="h-8 w-8 text-blue-600 mx-auto mb-2" />
              <p className="text-blue-600 font-medium">Drop files here to upload</p>
            </div>
          </div>
        )}

        {/* Empty state */}
        {!content && (
          <div className="absolute top-4 left-4 text-gray-400 pointer-events-none">
            {placeholder}
          </div>
        )}
      </div>

      {/* Link Dialog */}
      {showLinkDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Insert Link</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowLinkDialog(false)}
                  className="h-6 w-6 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              
              <div className="space-y-3">
                <div>
                  <Label htmlFor="link-url">URL</Label>
                  <Input
                    id="link-url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="mt-1"
                  />
                </div>
                
                <div>
                  <Label htmlFor="link-text">Display text (optional)</Label>
                  <Input
                    id="link-text"
                    value={linkText}
                    onChange={(e) => setLinkText(e.target.value)}
                    placeholder="Link text"
                    className="mt-1"
                  />
                </div>
              </div>
              
              <div className="flex justify-end gap-2 mt-4">
                <Button
                  variant="outline"
                  onClick={() => setShowLinkDialog(false)}
                >
                  Cancel
                </Button>
                <Button onClick={insertLink} disabled={!linkUrl}>
                  Insert Link
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Custom styles for editor content */}
      <style jsx>{`
        .prose h1 { font-size: 2em; font-weight: bold; margin: 0.5em 0; }
        .prose h2 { font-size: 1.5em; font-weight: bold; margin: 0.5em 0; }
        .prose h3 { font-size: 1.25em; font-weight: bold; margin: 0.5em 0; }
        .prose blockquote { 
          border-left: 4px solid #e5e7eb; 
          padding-left: 1rem; 
          margin: 1rem 0; 
          font-style: italic;
          background: #f9fafb;
          padding: 1rem;
        }
        .prose ul { list-style-type: disc; margin-left: 1.5rem; }
        .prose ol { list-style-type: decimal; margin-left: 1.5rem; }
        .prose li { margin: 0.25rem 0; }
        .prose pre { 
          background: #f3f4f6; 
          padding: 1rem; 
          border-radius: 0.375rem; 
          overflow-x: auto;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
        }
        .prose p { margin: 0.5rem 0; }
        .prose a { color: #2563eb; text-decoration: underline; }
        .prose a:hover { color: #1d4ed8; }
        
        [contenteditable]:empty:before {
          content: attr(data-placeholder);
          color: #9ca3af;
          pointer-events: none;
        }
      `}</style>
    </div>
  )
}