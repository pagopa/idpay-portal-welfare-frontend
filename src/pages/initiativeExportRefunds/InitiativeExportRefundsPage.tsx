import { useEffect, useState } from 'react';
import {
  Box,
  Card,
  FormControl,
  IconButton,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DownloadIcon from '@mui/icons-material/Download';
import { useTranslation } from 'react-i18next';
import { Redirect, useParams } from 'react-router-dom';
import { TitleBox, useLoading } from '@pagopa/selfcare-common-frontend/lib';
import { useAppSelector } from '../../redux/hooks';
import { initiativeSummarySelector } from '../../redux/slices/initiativeSummarySlice';
import { isExportRefundsEnabled } from '../../config/exportRefunds';
import ROUTES from '../../routes';
import { initiativePagesBreadcrumbsContainerStyle } from '../../helpers';
import BreadcrumbsBox from '../components/BreadcrumbsBox';
import { useAlert } from '../../hooks/useAlert';
import { downloadCsv } from '../../utils/fileViewer-utils';
import { RefundExportDtoStatusEnum } from '../../api/generated/merchants/apiClient';
import {
  downloadExportRefundFile,
  ExportRefundFile,
  getExportRefundFiles,
} from '../../services/exportRefundsService';

const LOADING_TASK_EXPORT_REFUNDS = 'INITIATIVE_EXPORT_REFUNDS';

const formatDateTime = (value?: string | null) => {
  if (!value) {
    return '-';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatAmount = (cents?: number) =>
  cents === undefined ? '-' : `${(cents / 100).toLocaleString('it-IT', { maximumFractionDigits: 2 })} €`;

const InitiativeExportRefundsPage = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const initiatives = useAppSelector(initiativeSummarySelector);
  const initiative = initiatives?.find((item) => item.initiativeId === id);
  const { setAlert } = useAlert();
  const setLoading = useLoading(LOADING_TASK_EXPORT_REFUNDS);

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [files, setFiles] = useState<Array<ExportRefundFile>>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line functional/no-let
    let cancelled = false;
    setLoading(true);
    getExportRefundFiles(id, page, pageSize)
      .then((res) => {
        if (!cancelled) {
          setFiles(res.refundExports ?? []);
          setTotalElements(res.totalElements ?? 0);
          setTotalPages(Math.max(1, res.totalPages ?? 1));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFiles([]);
          setTotalElements(0);
          setTotalPages(1);
          setAlert({ title: t('errors.title'), text: t('errors.getDataDescription'), isOpen: true, severity: 'error' });
        }
      })
      .finally(() => setLoading(false));
    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, page, pageSize, refreshToken]);

  const handleDownload = (file: ExportRefundFile) => {
    setLoading(true);
    downloadExportRefundFile(id, file.id ?? '')
      .then(({ url, firstDownloadDate }) => {
        if (!url) {
          throw new Error('Refund export download URL is missing');
        }
        downloadCsv(url, file.fileName ?? 'export.txt');
        if (firstDownloadDate) {
          setFiles((currentFiles) =>
            currentFiles.map((currentFile) =>
              currentFile.id === file.id
                ? {
                  ...currentFile,
                  firstDownloadDate,
                  status: RefundExportDtoStatusEnum.DOWNLOADED,
                }
                : currentFile
            )
          );
        }
        setRefreshToken((value) => value + 1);
      })
      .catch(() => {
        setAlert({
          title: t('errors.title'),
          text: t('pages.initiativeExportRefunds.downloadError'),
          isOpen: true,
          severity: 'error',
        });
      })
      .finally(() => setLoading(false));
  };

  if (initiatives && !isExportRefundsEnabled(id, initiative?.initiativeName)) {
    return <Redirect to={ROUTES.HOME} />;
  }

  const start = totalElements === 0 ? 0 : page * pageSize + 1;
  const end = Math.min((page + 1) * pageSize, totalElements);

  return (
    <Box sx={{ width: '100%', pt: 2, px: 2 }}>
      <Box sx={initiativePagesBreadcrumbsContainerStyle}>
        <BreadcrumbsBox
          backUrl={ROUTES.HOME}
          backLabel={t('breadcrumbs.back')}
          items={[initiative?.initiativeName, t('breadcrumbs.exportRefunds')]}
        />
        <Box sx={{ display: 'grid', gridColumn: 'span 10', mt: 2 }}>
          <TitleBox
            title={t('pages.initiativeExportRefunds.title')}
            subTitle={t('pages.initiativeExportRefunds.subtitle')}
            mbTitle={2}
            mtTitle={2}
            mbSubTitle={5}
            variantTitle="h4"
            variantSubTitle="body1"
          />
        </Box>
      </Box>

      <Card sx={{ p: 2, backgroundColor: '#FFFFFF' }}>
        {totalElements === 0 ? (
          <Typography sx={{ color: '#17324D', textAlign: 'center', py: 3 }} data-testid="export-refunds-empty">
            {t('pages.initiativeExportRefunds.emptyState')}
          </Typography>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 34, pl: 0 }} />
                <TableCell>{t('pages.initiativeExportRefunds.columns.fileName')}</TableCell>
                <TableCell>{t('pages.initiativeExportRefunds.columns.creationDate')}</TableCell>
                <TableCell>{t('pages.initiativeExportRefunds.columns.downloadDate')}</TableCell>
                <TableCell>{t('pages.initiativeExportRefunds.columns.batchesCount')}</TableCell>
                <TableCell>{t('pages.initiativeExportRefunds.columns.amount')}</TableCell>
                <TableCell sx={{ width: '5%' }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {files.map((file) => (
                <TableRow key={file.id} hover data-testid="export-refunds-row">
                  <TableCell sx={{ pl: 2 }}>
                    {file.status === RefundExportDtoStatusEnum.DOWNLOADED && (
                      <CheckCircleIcon
                        titleAccess={t('pages.initiativeExportRefunds.downloaded')}
                        sx={{ fontSize: 22, color: '#6CC66A' }}
                        data-testid="export-refunds-downloaded"
                      />
                    )}
                  </TableCell>
                  <TableCell sx={{ color: '#17324D', fontWeight: 600 }}>{file.fileName ?? '-'}</TableCell>
                  <TableCell sx={{ color: '#5C6F82' }}>{formatDateTime(file.creationDate)}</TableCell>
                  <TableCell sx={{ color: '#5C6F82' }}>{formatDateTime(file.firstDownloadDate)}</TableCell>
                  <TableCell sx={{ color: '#17324D', fontWeight: 600 }}>{file.numberOfBatches ?? '-'}</TableCell>
                  <TableCell sx={{ color: '#17324D', fontWeight: 600 }}>{formatAmount(file.refundAmountCents)}</TableCell>
                  <TableCell sx={{ p: 0, textAlign: 'right' }}>
                    <IconButton
                      aria-label={t('pages.initiativeExportRefunds.download')}
                      onClick={() => handleDownload(file)}
                      data-testid="export-refunds-download"
                    >
                      <DownloadIcon sx={{ fontSize: 26, color: '#0073E6' }} />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {totalElements > 0 && (
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'flex-end',
            mt: 2,
            alignItems: 'center',
            gap: 3,
            color: '#33485C',
            fontSize: '14px',
            fontWeight: 500,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <span>{t('pages.initiativeMerchantsRefunds.rowsPerPage')}</span>
            <FormControl size="small">
              <Select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(0);
                }}
                sx={{ height: 32, '& .MuiSelect-select': { paddingY: '3px' } }}
              >
                {[10, 25, 50, 100].map((size) => (
                  <MenuItem key={size} value={size}>
                    {size}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
          <Box>{`${start}–${end} di ${totalElements}`}</Box>
          <ChevronLeftIcon
            data-testid="export-refunds-prev"
            onClick={() => page > 0 && setPage(page - 1)}
            sx={{ cursor: page > 0 ? 'pointer' : 'default', opacity: page > 0 ? 1 : 0.3, fontSize: 20 }}
          />
          <ChevronRightIcon
            data-testid="export-refunds-next"
            onClick={() => page < totalPages - 1 && setPage(page + 1)}
            sx={{
              cursor: page < totalPages - 1 ? 'pointer' : 'default',
              opacity: page < totalPages - 1 ? 1 : 0.3,
              fontSize: 20,
            }}
          />
        </Box>
      )}
    </Box>
  );
};

export default InitiativeExportRefundsPage;
