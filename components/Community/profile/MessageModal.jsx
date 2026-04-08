"use client"

import { X } from "lucide-react"
import Image from 'next/image'
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import useConnectionStore from "@/stores/community/connection-store"

export default function MessageModal({ isOpen,onClose }) {
  const [search, setSearch] = useState("")
  const router = useRouter()
  const { connections, fetchConnections, loading } = useConnectionStore()

  useEffect(() => {
    if (isOpen) { // ✅ Only fetch when modal is open
      fetchConnections()
    }
  }, [fetchConnections, isOpen])

  const filteredConnections = connections.filter((person) =>
    person.full_name?.toLowerCase().includes(search.toLowerCase())
  )
  if (!isOpen) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-lg w-[400px] max-h-[600px] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-3 border-b">
          <h2 className="text-lg font-semibold">New message</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-3">
          <input
            type="text"
            placeholder="Type a name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border rounded-full px-3 py-2 text-sm"
          />
        </div>

        <div className="flex-1 overflow-y-auto max-h-[400px]">
          {loading ? (
            <p className="p-3 text-sm text-gray-500">Loading...</p>
          ) : filteredConnections.length > 0 ? (
            filteredConnections.map((person) => (
              <div
                key={person.user_id}
                className="flex items-center p-3 hover:bg-gray-50 cursor-pointer"
                onClick={() => {
                  router.push(`/community/messages?user=${person.user_id}`)
                  onClose()
                }}
              >
                <div className="w-10 h-10 rounded-full bg-gray-300 mr-3 overflow-hidden">
                  {person.avatar_url ? (
                    <Image
                      src={person.avatar_url}
                      alt={person.full_name}
                      width={40}
                      height={40}
                      className="object-cover w-full h-full"
                      unoptimized
                    />
                  ) : null}
                </div>
                <div>
                  <p className="font-medium text-sm">{person.full_name}</p>
                  <p className="text-xs text-gray-500">{person.headline}</p>
                </div>
              </div>
            ))
          ) : (
            <p className="p-3 text-sm text-gray-500">No friends found</p>
          )}
        </div>
      </div>
    </div>
  )
}
