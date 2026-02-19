import axios from 'axios';

const host = process.env.HTTP_HOST ?? '127.0.0.1';
const port = process.env.LEAGUE_MANAGEMENT_HTTP_PORT ?? '3000';

// Health endpoint is excluded from the /league-management global prefix
const healthClient = axios.create({
  baseURL: `http://${host}:${port}`,
  timeout: 10000,
});

describe('[GET /health]', () => {
  it('should return 200 with health check structure', async () => {
    const res = await healthClient.get('/health');

    expect(res.status).toBe(200);
    expect(res.data).toHaveProperty('status', 'ok');
    expect(res.data).toHaveProperty('info');
    expect(res.data).toHaveProperty('details');
  });

  it('should include app health indicator', async () => {
    const res = await healthClient.get('/health');

    expect(res.data.info).toHaveProperty('app');
    expect(res.data.info.app.status).toBe('up');
  });

  it('should include memory health indicators', async () => {
    const res = await healthClient.get('/health');

    expect(res.data.info).toHaveProperty('memory_heap');
    expect(res.data.info).toHaveProperty('memory_rss');
    expect(res.data.info.memory_heap.status).toBe('up');
    expect(res.data.info.memory_rss.status).toBe('up');
  });

  it('should include prisma health indicator', async () => {
    const res = await healthClient.get('/health');

    expect(res.data.info).toHaveProperty('prisma');
    expect(res.data.info.prisma.status).toBe('up');
  });
});
