import axios from 'axios';

const host = process.env.HTTP_HOST ?? '127.0.0.1';
const port = process.env.GAME_INTEGRATION_HTTP_PORT ?? '3000';

console.log(`API Base URL: http://${host}:${port}/api`);

export const API = axios.create({
  baseURL: `http://${host}:${port}/api`,
  // baseURL: `https://aggregator.fanplay.gg/api`,
  timeout: 10000,
});
