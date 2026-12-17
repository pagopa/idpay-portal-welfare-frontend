import { merchantsApi } from '../merchantsApiClient';
import { Api } from '../generated/merchants/apiClient';

jest.mock('@pagopa/selfcare-common-frontend/lib/utils/storage', () => ({
  storageTokenOps: { read: () => 'token' },
}));
jest.mock('../../utils/env', () => ({
  ENV: { URL_API: { MERCHANTS: '' }, API_TIMEOUT_MS: { MERCHANTS: 1000 } },
}));
jest.mock('../swaggerApiClientUtils', () => ({
  handleUnauthorizedError: (error: unknown) => Promise.reject(error),
}));
jest.mock('../generated/merchants/apiClient', () => {
  const actual = jest.requireActual('../generated/merchants/apiClient');
  return {
    ...actual,
    HttpClient: jest.fn().mockImplementation(() => ({ setSecurityData: jest.fn() })),
    Api: jest.fn().mockImplementation(() => ({
      initiatives: {
        getFileProcessingRequests: jest.fn(),
        downloadFileProcessingRequestFile: jest.fn(),
        downloadFileProcessingReportFile: jest.fn(),
      },
    })),
  };
});

const endpoints = (Api as jest.Mock).mock.results[0].value.initiatives;

test('requests revoked history with server pagination and newest requests first', async () => {
  const result = { fileProcessingRequests: [], totalElements: 0 };
  endpoints.getFileProcessingRequests.mockResolvedValue({ data: result });
  expect(await merchantsApi.getRevokedTransactionsHistory('decoder', 2, 25)).toBe(result);
  expect(endpoints.getFileProcessingRequests).toHaveBeenCalledWith({
    initiativeId: 'decoder',
    requestType: 'TRANSACTIONS_REVOKE',
    page: 2,
    size: 25,
    sort: 'requestDate',
    direction: 'DESC',
  });
});

test('retrieves the original CSV and error report URLs using the request ID', async () => {
  endpoints.downloadFileProcessingRequestFile.mockResolvedValue({ data: { url: 'original' } });
  endpoints.downloadFileProcessingReportFile.mockResolvedValue({ data: { url: 'report' } });
  expect(await merchantsApi.downloadRevokedTransactionsFile('decoder', 'request')).toEqual({
    url: 'original',
  });
  expect(await merchantsApi.downloadRevokedTransactionsReport('decoder', 'request')).toEqual({
    url: 'report',
  });
  expect(endpoints.downloadFileProcessingRequestFile).toHaveBeenCalledWith({
    initiativeId: 'decoder',
    requestId: 'request',
  });
  expect(endpoints.downloadFileProcessingReportFile).toHaveBeenCalledWith({
    initiativeId: 'decoder',
    requestId: 'request',
  });
});
