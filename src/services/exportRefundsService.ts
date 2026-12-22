import {
  DownloadRefundExportResponseDTO,
  RefundExportDTO,
  RefundExportListDTO,
} from '../api/generated/merchants/apiClient';
import { merchantsApi } from '../api/merchantsApiClient';

export type ExportRefundFile = RefundExportDTO;
export type ExportRefundFilesPage = RefundExportListDTO;

export const getExportRefundFiles = (
  initiativeId: string,
  page: number,
  size: number
): Promise<ExportRefundFilesPage> =>
  merchantsApi.getRefundExports(initiativeId, page, size);

export const downloadExportRefundFile = (
  initiativeId: string,
  exportId: string
): Promise<DownloadRefundExportResponseDTO> =>
  merchantsApi.downloadRefundExportFile(initiativeId, exportId);
