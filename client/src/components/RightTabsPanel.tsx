import { useState } from 'react';
import type { Ball, ChatMessage, User } from '../types/api';
import { Tabs } from './Tabs';
import { PredictionCard } from './PredictionCard';
import { Leaderboard } from './Leaderboard';
import { ChatPanel } from './ChatPanel';
import { AskPanel } from './AskPanel';

type TabKey = 'predict' | 'chat' | 'ask' | 'leaders';

interface Props {
  matchId: string;
  balls: Ball[];
  chats: ChatMessage[];
  user: User | null;
  onNeedAuth: () => void;
}

export function RightTabsPanel({ matchId, balls, chats, user, onNeedAuth }: Props): JSX.Element {
  const [tab, setTab] = useState<TabKey>('predict');
  return (
    <div className="space-y-3">
      <Tabs<TabKey>
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'predict', label: 'Predict', icon: '📊' },
          { key: 'chat', label: 'Chat', icon: '💬' },
          { key: 'ask', label: 'Ask', icon: '✨' },
          { key: 'leaders', label: 'Leaders', icon: '🏆' },
        ]}
      />
      {tab === 'predict' && (
        <PredictionCard matchId={matchId} balls={balls} user={user} onNeedAuth={onNeedAuth} />
      )}
      {tab === 'chat' && (
        <ChatPanel matchId={matchId} chats={chats} user={user} onNeedAuth={onNeedAuth} />
      )}
      {tab === 'ask' && <AskPanel matchId={matchId} user={user} onNeedAuth={onNeedAuth} />}
      {tab === 'leaders' && <Leaderboard matchId={matchId} user={user} />}
    </div>
  );
}