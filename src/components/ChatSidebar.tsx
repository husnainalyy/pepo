'use client';

import { useState, useEffect } from 'react';
import { MessageSquare, Plus, Trash2, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface Chat {
  _id: string;
  title: string;
  totalProducts: number;
  searches: Array<{
    _id: string;
    query: string;
    productCount: number;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

interface ChatSidebarProps {
  currentChatId: string | null;
  onChatSelect: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: string) => void;
  onSearchSelect: (chatId: string, searchId: string) => void;
  userId: string;
}

export default function ChatSidebar({
  currentChatId,
  onChatSelect,
  onNewChat,
  onDeleteChat,
  onSearchSelect,
  userId,
}: ChatSidebarProps) {
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedChats, setExpandedChats] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchChats();
  }, [userId]);

  const fetchChats = async () => {
    try {
      const response = await fetch('/api/chats');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setChats(data.chats);
        }
      }
    } catch (error) {
      console.error('Error fetching chats:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleChatExpansion = (chatId: string) => {
    const newExpanded = new Set(expandedChats);
    if (newExpanded.has(chatId)) {
      newExpanded.delete(chatId);
    } else {
      newExpanded.add(chatId);
    }
    setExpandedChats(newExpanded);
  };

  const handleDeleteChat = async (chatId: string) => {
    if (window.confirm('Are you sure you want to delete this chat?')) {
      await onDeleteChat(chatId);
      await fetchChats(); // Refresh the list
    }
  };

  if (loading) {
    return (
      <div className="w-80 bg-white border-r border-gray-200 h-full flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-sm text-gray-500">Loading chats...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-80 bg-white border-r border-gray-200 h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">Search Chats</h2>
          <Button
            onClick={onNewChat}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="w-4 h-4 mr-1" />
            New
          </Button>
        </div>
        <p className="text-sm text-gray-500">
          {chats.length} chat{chats.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto">
        {chats.length === 0 ? (
          <div className="p-4 text-center">
            <MessageSquare className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="text-sm text-gray-500 mb-2">No chats yet</p>
            <p className="text-xs text-gray-400">
              Start searching to create your first chat!
            </p>
          </div>
        ) : (
          <div className="p-2">
            {chats.map((chat) => (
              <div
                key={chat._id}
                className={`mb-2 rounded-lg border transition-colors ${
                  currentChatId === chat._id
                    ? 'bg-blue-50 border-blue-300'
                    : 'bg-gray-50 border-gray-200 hover:bg-gray-100'
                }`}
              >
                {/* Chat Header */}
                <div
                  className="p-3 cursor-pointer"
                  onClick={() => {
                    onChatSelect(chat._id);
                    toggleChatExpansion(chat._id);
                  }}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-sm text-gray-900 truncate">
                        {chat.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-500">
                          {chat.totalProducts} products
                        </span>
                        <span className="text-xs text-gray-400">•</span>
                        <span className="text-xs text-gray-500">
                          {chat.searches?.length || 0} searches
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(chat.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 ml-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteChat(chat._id);
                        }}
                        className="text-red-500 hover:text-red-700 p-1"
                        title="Delete chat"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleChatExpansion(chat._id);
                        }}
                        className="text-gray-400 hover:text-gray-600 p-1"
                      >
                        {expandedChats.has(chat._id) ? (
                          <X className="w-3 h-3" />
                        ) : (
                          <Search className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Search Badges */}
                {expandedChats.has(chat._id) &&
                  chat.searches &&
                  chat.searches.length > 0 && (
                    <div className="px-3 pb-3 border-t border-gray-200 pt-2">
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-gray-600 mb-2">
                          Searches:
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {chat.searches.map((search) => (
                            <Badge
                              key={search._id}
                              variant="secondary"
                              className="cursor-pointer hover:bg-blue-100 hover:text-blue-800 transition-colors text-xs"
                              onClick={() =>
                                onSearchSelect(chat._id, search._id)
                              }
                            >
                              <Search className="w-3 h-3 mr-1" />
                              {search.query}
                              <span className="ml-1 text-gray-500">
                                ({search.productCount})
                              </span>
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
