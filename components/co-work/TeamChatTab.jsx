"use client";

import { MessageSquare } from "lucide-react";

export default function TeamChatTab() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8">
      <MessageSquare className="h-16 w-16 mb-4 opacity-20" />
      <h3 className="text-lg font-semibold text-gray-600 mb-2">Team Chat</h3>
      <p className="text-sm text-gray-500 text-center max-w-sm">
        Team chat is available during meetings. Start or join a meeting to begin
        chatting with participants.
      </p>
    </div>
  );
}
