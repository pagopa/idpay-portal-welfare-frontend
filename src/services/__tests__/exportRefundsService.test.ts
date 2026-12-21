import { merchantsApi } from '../../api/merchantsApiClient';
import { DownloadRefundExportResponseDTO, RefundExportListDTO } from '../../api/generated/merchants/apiClient';
import { downloadExportRefundFile, getExportRefundFiles } from '../exportRefundsService';

describe('export refunds service', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('gets the requested page of refund export files', async () => {
    const response: RefundExportListDTO = {
      refundExports: [],
      totalElements: 0,
      totalPages: 1,
    };
    const apiCall = jest.spyOn(merchantsApi, 'getRefundExports').mockResolvedValue(response);

    await expect(getExportRefundFiles('initiative-1', 2, 25)).resolves.toBe(response);
    expect(apiCall).toHaveBeenCalledWith('initiative-1', 2, 25);
  });

  test('downloads the requested refund export file', async () => {
    const response: DownloadRefundExportResponseDTO = {
      url: 'https://storage.example/refund.txt',
    };
    const apiCall = jest
      .spyOn(merchantsApi, 'downloadRefundExportFile')
      .mockResolvedValue(response);

    await expect(downloadExportRefundFile('initiative-1', 'export-1')).resolves.toBe(response);
    expect(apiCall).toHaveBeenCalledWith('initiative-1', 'export-1');
  });
});
