"use client"
import { useEffect, useState } from "react"
import { Button } from "../components/ui/button"

export default function SearchModal({
  open,
  onClose,
  onSelect,
  searchUrl,
  placeholder = "Search...",
  labelKey = "username" // 🔥 which field to show
}) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!query) {
      setResults([])
      return
    }

    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const res = await fetch(`${searchUrl}?query=${query}`)
        const json = await res.json()
        setResults(json.data || [])
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }, 200)

    return () => clearTimeout(timer)
  }, [query, searchUrl])

  if (!open) return null

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white w-[420px] rounded-lg p-4">
        <h2 className="text-lg font-semibold mb-3">Search and select Shop Owner</h2>

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full border px-3 py-2 rounded"
        />

        <div className="mt-3 max-h-60 overflow-y-auto">
          {loading && <p className="text-sm">Loading...</p>}

          {results.map((item) => (
            <div
              key={item.id}
              className="p-2 cursor-pointer hover:bg-gray-100 rounded"
              onClick={() => {
                onSelect(item) // 🔥 full row returned
                onClose()
              }}
            >
              <div className="flex flex-col gap-0.5">
                <p className="font-medium text-sm sm:text-base truncate">
                  {item[labelKey]}
                </p>

                {item?.full_name && (
                  <p className="text-xs sm:text-sm text-muted-foreground truncate">
                    {item.full_name}
                  </p>
                )}
              </div>
            </div>
          ))}

          {!loading && results.length === 0 && query && (
            <p className="text-sm text-muted-foreground mt-2">
              No results found
            </p>
          )}
        </div>

        <div className="flex justify-end mt-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}
