'use client';

import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface SidebarProps {
  searchHistory: string[];
  onCreateNew: () => void;
  hasSearched: boolean;
}

export default function Sidebar({
  searchHistory,
  onCreateNew,
  hasSearched,
}: SidebarProps) {
  const [hovered, setHovered] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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
        className={`hidden md:flex fixed left-0 top-0 h-full bg-[#dfdeda] border-r border-[hsl(0,0%,80%)]
        rounded-tr-xl rounded-br-xl flex-col z-50 transition-transform duration-300 ease-out
        ${hovered ? 'translate-x-0 w-64' : '-translate-x-full w-64'}`}
      >
        {/* Logo */}
        <div className="p-6">
          <h1 className="text-2xl font-light tracking-tighter text-foreground">
            Pepo
          </h1>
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
        <div className="flex-1 overflow-y-auto px-4 space-y-1">
          {searchHistory.map((item, i) => (
            <button
              key={i}
              className="w-full text-left px-3 py-2 rounded-md text-sm text-gray-500 hover:bg-white/40 hover:text-black transition"
            >
              {item}
            </button>
          ))}
        </div>

        {/* Logout Section */}
        <div className="p-4 flex items-center gap-2">
          <button className="px-5 py-2 rounded-full border border-white/50 text-sm text-gray-800 transition">
            Logout
          </button>
          <button className="w-9 h-9 rounded-full border-2 border-white/50 flex items-center justify-center text-gray-800 transition">
            A
          </button>
        </div>
      </aside>

      {/* ===== Mobile Top Bar ===== */}
      <div className="flex md:hidden items-center p-4 fixed top-0 left-0 right-0  z-50 justify-between">
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-md border border-black/20 bg-white/60"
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
            className="fixed left-0 top-0 h-full w-64 bg-[#dfdeda] border-r border-[hsl(0,0%,80%)]
              rounded-tr-3xl rounded-br-3xl flex flex-col z-50 transition-transform duration-300 ease-out"
          >
            <div className="flex items-center justify-between p-4 border-b border-white/30">
              <h1 className="text-lg font-light tracking-tight">Pepo</h1>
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

            <div className="flex-1 overflow-y-auto px-4 space-y-1">
              {searchHistory.map((item, i) => (
                <button
                  key={i}
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-left px-3 py-2 rounded-md text-sm text-gray-500 hover:bg-white/40 hover:text-black transition"
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="p-4 flex items-center gap-0">
              <button className="px-5 py-2 rounded-full border border-white/50 text-sm text-gray-800 transition">
                Logout
              </button>
              <button className="w-9 h-9 rounded-full border-2 border-white/50 flex items-center justify-center text-gray-800 transition">
                A
              </button>
            </div>
          </aside>
        </>
      )}
    </>
  );
}
