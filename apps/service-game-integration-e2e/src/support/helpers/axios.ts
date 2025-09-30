import axios from 'axios';

const host = process.env.HTTP_HOST ?? '0.0.0.0';
const port = process.env.GAME_INTEGRATION_HTTP_PORT ?? '3000';

export const API = axios.create({
  baseURL: `http://${host}:${port}/api`,
  // baseURL: `http://service-game-integration-alb-f367cd1d8ac944cd.elb.eu-west-2.amazonaws.com/api`,
  timeout: 10000,
});
