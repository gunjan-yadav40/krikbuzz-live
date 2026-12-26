import { createApp } from './app';
import { env } from './config/env';
import { initDb } from './db/pool';
import { attachHub } from './ws/hub';
import { startSimulator } from './simulator';

async function main(): Promise<void> {
  const app = createApp();
  await initDb();

  const server = app.listen(env.PORT, () => {
    console.log(
      `Server running on port ${env.PORT} [instance=${env.INSTANCE_ID}]`
    );
  });

  await attachHub(server);

  if (process.env.RUN_SIMULATOR !== 'false') {
    startSimulator('demo', 3000);
    console.log('Simulator started: demo ball every 3s');
  } else {
    console.log('Simulator disabled for this instance (RUN_SIMULATOR=false)');
  }
}

main().catch((e) => {
  console.error('Fatal startup error:', e);
  process.exit(1);
});