"use client";

export default function TypingIndicator({ users }) {
  if (!users || users.length === 0) return null;

  return (
    <div className="flex items-start space-x-2 mb-2">
      <div className=" rounded-lg px-4 py-2 shadow-sm border">
        <div className="flex items-center space-x-2">
          <div className="flex space-x-1">
            <div className="w-2 h-2 bg-gray-400 rounded-full typing-dot"></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full typing-dot"></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full typing-dot"></div>
          </div>
          <span className="text-xs text-gray-500">
            {users.length === 1 
              ? `${users[0].full_name || 'Someone'} is typing...`
              : `${users.length} people are typing...`
            }
          </span>
        </div>
      </div>
    </div>
  );
}