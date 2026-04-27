export const makeMetricsCollectorMock = () => ({
  record: jest.fn(),
  flush: jest.fn(),
  clear: jest.fn(),
});
