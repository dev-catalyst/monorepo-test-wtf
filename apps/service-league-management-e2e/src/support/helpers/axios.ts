import axios from 'axios';

const host = process.env.HTTP_HOST ?? '127.0.0.1';
const port = process.env.LEAGUE_MANAGEMENT_HTTP_PORT ?? '3000';

export const API = axios.create({
  baseURL: `http://${host}:${port}/league-management`,
  timeout: 10000,
});
