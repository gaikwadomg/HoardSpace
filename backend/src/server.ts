import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

app.listen(env.port, () => {
  console.log(`HoardSpace API running on http://localhost:${env.port} (${env.timezone})`);
});
