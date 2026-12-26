export interface Match {
  id: number;
  title: string;
  team_a: string;
  team_b: string;
  status: 'scheduled' | 'live' | 'completed';
  innings: number;
  runs: number;
  wickets: number;
  overs: string;
  target: number | null;
  current_seq: number;
}

export interface DeliveryInput {
  innings: number;
  over_number: number;
  ball_number: number;
  runs: number;
  is_wicket?: boolean;
  extras?: number;
  extra_type?: 'wd' | 'nb' | 'b' | 'lb' | null;
  batter: string;
  bowler: string;
  commentary: string;
  ai_commentary?: string | null;
}

export interface Delivery extends DeliveryInput {
  id: number;
  match_id: number;
  seq: number;
  created_at: string;
}

export interface WsEnvelope {
  type: 'match_snapshot' | 'delivery_added' | 'chat_message' | 'prediction_update' | 'pong';
  matchId: number;
  seq?: number;
  payload: unknown;
}
