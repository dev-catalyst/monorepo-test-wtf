import axios from 'axios';

const host = process.env.HTTP_HOST ?? '127.0.0.1';
const port = process.env.GAME_GATEWAY_HTTP_PORT ?? '3000';

export const API = axios.create({
  baseURL: `http://${host}:${port}/gateway`,
  timeout: 10000,
});
