export interface Ball {
  seq: number;
  innings: number;
  over: number;
  ball_in_over: number;
  runs: number;
  wicket: boolean;
  extra: string | null;
  striker: string | null;
  bowler: string | null;
  commentary: string | null;
  created_at: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'fan' | 'admin';
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LeaderboardRow {
  id: string;
  name: string;
  points: number;
}

export interface ChatMessage {
  id: number;
  user_id: string;
  text: string;
  created_at: string;
}

export interface InningsSummary {
  innings: number;
  summary: string;
  highlights: string[];
}

export type WsMessage =
  | ({ type: 'ball' } & Ball)
  | { type: 'commentary'; seq: number; commentary: string }
  | ({ type: 'chat' } & ChatMessage)
  | ({ type: 'innings_summary' } & InningsSummary);

export type SocketStatus = 'connecting' | 'live' | 'reconnecting';