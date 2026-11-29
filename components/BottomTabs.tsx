'use client';

import React from 'react';
import {
  IconFrame,
  IconFree,
  IconGrid,
  IconHorizontal,
  IconVertical,
} from '@/components/Icons';
import { TabMode } from '@/types/collage';

interface BottomTabsProps {
  activeTab: TabMode;
  onChangeTab: (tab: TabMode) => void;
}

const TABS: Array<{
  id: TabMode;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'vertical', label: '直拼', Icon: IconVertical },
  { id: 'horizontal', label: '橫拼', Icon: IconHorizontal },
  { id: 'grid', label: '宮格', Icon: IconGrid },
  { id: 'poster', label: '海報邊框', Icon: IconFrame },
  { id: 'free', label: '自由拼貼', Icon: IconFree },
];

export function BottomTabs({ activeTab, onChangeTab }: BottomTabsProps) {
  return (
    <nav className="shrink-0 bg-white border-t border-neutral-200/80 px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 z-20">
      {TABS.map(({ id, label, Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChangeTab(id)}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl transition ${
              isActive
                ? 'text-neutral-900 font-semibold'
                : 'text-neutral-400 hover:text-neutral-600'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[11px] leading-tight">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
