'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Menu, X, Clock, Trash2, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface ChatSearch {
  _id: string;
  query: string;
  productCount: number;
  searchTime: number;
  createdAt: string;
}

interface Chat {
  _id: string;
  title: string;
  totalProducts: number;
  searches: ChatSearch[];
  createdAt: string;
  updatedAt: string;
}

interface SidebarProps {
  onCreateNew: () => void;
  hasSearched: boolean;
  onSearchSelect?: (query: string) => void;
  currentChatId?: string | null;
  onChatSelect?: (chatId: string) => void;
}

export default function Sidebar({
  onCreateNew,
  hasSearched,
  onSearchSelect,
  currentChatId,
  onChatSelect,
}: SidebarProps) {
  const [hovered, setHovered] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user, logout } = useAuth();
  const router = useRouter();

  // Fetch chats from API
  useEffect(() => {
    const fetchChats = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch('/api/chats');
        const data = await response.json();

        if (data.success) {
          setChats(data.chats || []);
        } else {
          setError(data.error || 'Failed to fetch chats');
        }
      } catch (err) {
        console.error('Error fetching chats:', err);
        setError('Failed to fetch chats');
      } finally {
        setLoading(false);
      }
    };

    fetchChats();
  }, []);

  const handleSearchClick = (query: string) => {
    if (onSearchSelect) {
      onSearchSelect(query);
    }
    setMobileOpen(false);
  };

  const handleChatClick = (chatId: string) => {
    if (onChatSelect) {
      onChatSelect(chatId);
    }
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
  };

  const handleAvatarClick = () => {
    router.push('/my-account');
    setMobileOpen(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60)
    );

    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 168) return `${Math.floor(diffInHours / 24)}d ago`;
    return date.toLocaleDateString();
  };

  const getUserInitials = () => {
    if (user?.fullName) {
      return user.fullName
        .split(' ')
        .map((name) => name[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return user?.email?.[0]?.toUpperCase() || 'U';
  };

  return (
    <>
      {/* ===== Desktop Hover Area ===== */}
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="hidden md:block fixed left-0 top-0 h-full w-2 z-40"
      />

      {/* ===== Desktop Sidebar ===== */}
      <aside
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`hidden md:flex fixed left-0 top-0 h-full bg-[#dfdeda]/70 backdrop-blur-sm border-r border-[hsla(0, 0.00%, 80.00%, 0.30)]
        rounded-tr-xl rounded-br-xl flex-col z-50 transition-transform duration-300 ease-out
        translate-x-0 w-64`}
      >
        {/* Logo */}
        <div className="p-6">
          <button
            onClick={() => router.push('/')}
            className="text-3xl font-semibold tracking-tighter text-foreground hover:opacity-80 transition-opacity cursor-pointer"
          >
            Pepo
          </button>
        </div>

        {/* Create New Galaxy */}
        <div className="px-4 mb-4">
          <button
            onClick={onCreateNew}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/30 rounded-lg transition"
          >
            <div className="w-4 h-4 rounded-full bg-red-300 flex justify-center items-center opacity-70">
              <div className="w-2 h-2 rounded-full bg-red-500"></div>
            </div>
            <span className="text-sm text-gray-600">Create a new galaxy</span>
          </button>
        </div>

        {/* Search History */}
        <div className="flex-1 overflow-y-auto px-4 space-y-1 scrollbar-hide">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin"></div>
            </div>
          ) : error ? (
            <div className="text-center py-4 text-sm text-red-500">{error}</div>
          ) : chats.length === 0 ? (
            <div className="text-center py-4 text-sm text-gray-500">
              No chats yet
            </div>
          ) : (
            chats.map((chat) => (
              <button
                key={chat._id}
                onClick={() => handleChatClick(chat._id)}
                className={`w-full text-left px-3 py-2 rounded-md text-sm transition ${
                  currentChatId === chat._id
                    ? 'bg-white/40 text-black'
                    : 'text-gray-500 hover:bg-white/40 hover:text-black'
                }`}
              >
                {chat.title}
              </button>
            ))
          )}
        </div>

        {/* Logout Section */}
        <div className="p-4 flex items-center gap-2">
          <button
            onClick={handleLogout}
            className="px-5 py-2 rounded-full border border-white/50 text-sm text-gray-800 transition"
          >
            Logout
          </button>
          <button
            onClick={handleAvatarClick}
            className="w-9 h-9 rounded-full border-2 border-white/50 flex items-center justify-center text-gray-800 transition"
          >
            {getUserInitials()}
          </button>
        </div>
      </aside>

      {/* ===== Mobile Top Bar ===== */}
      <div className="flex md:hidden items-center p-4 fixed top-0 left-0 right-0  z-50 justify-between">
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-md border border-black/10 bg-white/40 backdrop-blur-sm"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* ===== Mobile Sidebar ===== */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="fixed left-0 top-0 h-full w-64 bg-[#dfdeda]/70 backdrop-blur-sm border-r border-[hsl(0,0%,80%,0.30)]
              rounded-tr-3xl rounded-br-3xl flex flex-col z-50 transition-transform duration-300 ease-out"
          >
            <div className="flex items-center justify-between p-4 border-b border-white/30">
              <button
                onClick={() => {
                  router.push('/');
                  setMobileOpen(false);
                }}
                className="text-lg font-light tracking-tight hover:opacity-80 transition-opacity cursor-pointer"
              >
                Pepo
              </button>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-md border border-black/20 text-gray-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 mb-4 mt-2">
              <button
                onClick={() => {
                  onCreateNew();
                  setMobileOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/30 rounded-lg transition"
              >
                <div className="w-4 h-4 rounded-full bg-red-300 flex justify-center items-center opacity-70">
                  <div className="w-2 h-2 rounded-full bg-red-500"></div>
                </div>
                <span className="text-sm text-gray-600">
                  Create a new galaxy
                </span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 space-y-1 scrollbar-hide">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="w-6 h-6 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin"></div>
                </div>
              ) : error ? (
                <div className="text-center py-4 text-sm text-red-500">
                  {error}
                </div>
              ) : chats.length === 0 ? (
                <div className="text-center py-4 text-sm text-gray-500">
                  No chats yet
                </div>
              ) : (
                chats.map((chat) => (
                  <button
                    key={chat._id}
                    onClick={() => handleChatClick(chat._id)}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm transition ${
                      currentChatId === chat._id
                        ? 'bg-white/40 text-black'
                        : 'text-gray-500 hover:bg-white/40 hover:text-black'
                    }`}
                  >
                    {chat.title}
                  </button>
                ))
              )}
            </div>

            <div className="p-4 flex items-center gap-0 border-t-2">
              <button
                onClick={handleLogout}
                className="px-5 py-2 rounded-full border border-white/50 text-sm text-gray-800 transition"
              >
                Logout
              </button>
              <button
                onClick={handleAvatarClick}
                className="w-9 h-9 rounded-full border-2 border-white/50 flex items-center justify-center text-gray-800 transition"
              >
                {getUserInitials()}
              </button>
            </div>
          </aside>
        </>
      )}
    </>
  );
}
