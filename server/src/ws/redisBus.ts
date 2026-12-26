import { createClient, RedisClientType } from 'redis';
import { env } from '../config/env';

type MessageHandler = (matchId: string, payload: string) => void;

let pub: RedisClientType | null = null;
let sub: RedisClientType | null = null;
let connected = false;
const handlers = new Map<string, MessageHandler>();

function channelFor(matchId: string): string {
  return `${env.REDIS_CHANNEL_PREFIX}:balls:${matchId}`;
}

function patternForBalls(): string {
  return `${env.REDIS_CHANNEL_PREFIX}:balls:*`;
}

function channelForSummaries(matchId: string): string {
  return `${env.REDIS_CHANNEL_PREFIX}:summary:${matchId}`;
}

function patternForSummaries(): string {
  return `${env.REDIS_CHANNEL_PREFIX}:summary:*`;
}

function matchIdFromChannel(channel: string, kind: 'balls' | 'summary'): string | null {
  const prefix = `${env.REDIS_CHANNEL_PREFIX}:${kind}:`;
  if (!channel.startsWith(prefix)) return null;
  return channel.slice(prefix.length);
}

export async function initRedisBus(): Promise<void> {
  try {
    pub = createClient({ url: env.REDIS_URL });
    pub.on('error', (e) => console.error('redis pub error:', e.message));
    await pub.connect();

    sub = pub.duplicate();
    sub.on('error', (e) => console.error('redis sub error:', e.message));
    await sub.connect();

    await sub.pSubscribe(patternForBalls(), (message, channel) => {
      const matchId = matchIdFromChannel(channel, 'balls');
      if (!matchId) return;
      const h = handlers.get('balls');
      if (h) h(matchId, message);
    });

    await sub.pSubscribe(patternForSummaries(), (message, channel) => {
      const matchId = matchIdFromChannel(channel, 'summary');
      if (!matchId) return;
      const h = handlers.get('summary');
      if (h) h(matchId, message);
    });

    connected = true;
    console.log(`Redis bus connected [instance=${env.INSTANCE_ID}]`);
  } catch (e) {
    connected = false;
    console.error(
      'Redis unavailable — running in single-instance fan-out mode:',
      (e as Error).message
    );
  }
}

export function onBallsMessage(handler: MessageHandler): void {
  handlers.set('balls', handler);
}

export function onSummaryMessage(handler: MessageHandler): void {
  handlers.set('summary', handler);
}

export async function publishBall(matchId: string, payload: string): Promise<void> {
  if (!connected || !pub) return;
  try {
    await pub.publish(channelFor(matchId), payload);
  } catch (e) {
    console.error('publishBall failed:', (e as Error).message);
  }
}

export async function publishSummary(matchId: string, payload: string): Promise<void> {
  if (!connected || !pub) return;
  try {
    await pub.publish(channelForSummaries(matchId), payload);
  } catch (e) {
    console.error('publishSummary failed:', (e as Error).message);
  }
}

export function isRedisConnected(): boolean {
  return connected;
}

export async function closeRedisBus(): Promise<void> {
  try {
    if (sub) await sub.quit();
    if (pub) await pub.quit();
  } catch {
    // ignore
  }
  connected = false;
}