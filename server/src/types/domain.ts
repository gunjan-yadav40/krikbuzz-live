export type Role = 'fan' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface BallRow {
  id: number;
  match_id: string;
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

export interface ScoreSummary {
  runs: number;
  wickets: number;
  overs: string;
  runRate: number;
}
