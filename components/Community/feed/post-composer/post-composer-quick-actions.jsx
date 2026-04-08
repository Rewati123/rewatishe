"use client"

export default function PostComposerQuickActions({ onOpenComposer }) {
  const quickActions = [
    {
      id: "media",
      label: "Photo",
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M19 7v2.99s-1.99.01-2 0V7h-3s.01-1.99 0-2h3V2h2v3h3v2h-3zm-3 4V8h-3V5H5c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-8h-3zM5 19l3-4 2 3 3-4 4 5H5z" />
        </svg>
      ),
      color: "text-pink-600 group-hover:text-pink-700",
    },
    {
      id: "poll",
      label: "Poll",
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z" />
        </svg>
      ),
      color: "text-green-600 group-hover:text-green-700",
    },
    {
      id: "event",
      label: "Event",
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z" />
        </svg>
      ),
      color: "text-orange-600 group-hover:text-orange-700",
    },
    {
      id: "article",
      label: "Write article",
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M4 4h16v2H4zm0 4h10v2H4zm0 4h16v2H4zm0 4h10v2H4z" />
        </svg>
      ),
      color: "text-blue-600 group-hover:text-blue-700",
    },
  ]

  return (
    <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
      <div className="flex items-center space-x-4">
        {quickActions.map((action) => (
          <button
            key={action.id}
            onClick={() => onOpenComposer(action.id)}
            className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors group focus:outline-none focus:ring-2 focus:ring-pink-500"
          >
            <div className={`${action.color}`}>{action.icon}</div>
            <span className="text-sm font-medium hidden sm:inline">{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
