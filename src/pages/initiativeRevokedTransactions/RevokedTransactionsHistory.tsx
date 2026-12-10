import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Link,
  Paper,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningIcon from '@mui/icons-material/Warning';
import CachedIcon from '@mui/icons-material/Cached';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { useTranslation } from 'react-i18next';
import {
  GetFileProcessingRequestsData,
  GetFileProcessingRequestsStatusEnum,
} from '../../api/generated/merchants/apiClient';
import {
  downloadRevokedTransactionsFile,
  downloadRevokedTransactionsReport,
  getRevokedTransactionsHistory,
} from '../../services/merchantsService';

const prefix = 'pages.initiativeRevokedTransactions';
const formatDate = (value?: string | null) => {
  if (!value) {
    return '-';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '-'
    : new Intl.DateTimeFormat('it-IT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(date);
};

export default function RevokedTransactionsHistory({
  initiativeId,
  preview = false,
  refresh = 0,
}: {
  initiativeId: string;
  preview?: boolean;
  refresh?: number;
}) {
  const { t } = useTranslation();
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [data, setData] = useState<GetFileProcessingRequestsData>();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [downloadError, setDownloadError] = useState(false);
  const [downloading, setDownloading] = useState<string>();

  useEffect(() => {
    setPage(0);
  }, [initiativeId]);
  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setFailed(false);
      try {
        const result = await getRevokedTransactionsHistory(initiativeId, page, size);
        if (!active) {
          return;
        }
        if (page > 0 && result.totalElements !== undefined && page * size >= result.totalElements) {
          setPage(Math.max(0, Math.ceil(result.totalElements / size) - 1));
          return;
        }
        setData(result);
      } catch {
        if (active) {
          setFailed(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    if (preview) {
      setData({
        fileProcessingRequests: [
          {
            id: 'preview',
            originalFileName: 'Decadute_3001.csv',
            requestDate: '2026-01-30T11:11:00',
            elaborationDate: '2026-01-30T11:11:00',
            businessName: 'Esercente esempio',
            requestedItemsCount: 123,
            processedItemsCount: 100,
            operatorLevel: 'L1',
            status: GetFileProcessingRequestsStatusEnum.COMPLETE,
          },
        ],
        totalElements: 1,
      });
      setLoading(false);
    } else {
      void load();
    }
    return () => {
      active = false;
    };
  }, [initiativeId, page, size, retry, preview, refresh]);

  const download = async (requestId: string, report: boolean, name: string) => {
    setDownloading(`${requestId}-${report}`);
    setDownloadError(false);
    try {
      const result = await (report
        ? downloadRevokedTransactionsReport
        : downloadRevokedTransactionsFile)(initiativeId, requestId);
      if (!result.url) {
        throw new Error('Missing download URL');
      }
      const link = document.createElement('a');
      link.href = result.url;
      link.download = name;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setDownloadError(true);
    } finally {
      setDownloading(undefined);
    }
  };

  const rows = data?.fileProcessingRequests ?? [];
  return (
    <Paper
      elevation={0}
      sx={{ p: 3, pb: 1, mt: 4, borderRadius: 1, minWidth: 0, maxWidth: '100%', boxSizing: 'border-box' }}
    >
      <Typography variant="h6" component="h2" fontWeight="bold" sx={{ mb: 3, color: '#17324D' }}>
        {t(`${prefix}.historyTitle`)}
      </Typography>
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
          <CircularProgress aria-label={t(`${prefix}.historyLoading`)} />
        </Box>
      ) : failed ? (
        <Alert
          severity="error"
          action={
            <Button onClick={() => setRetry((value) => value + 1)}>{t(`${prefix}.retry`)}</Button>
          }
        >
          {t(`${prefix}.historyError`)}
        </Alert>
      ) : rows.length === 0 ? (
        <Typography variant="body1" align="center" sx={{ py: 3, color: '#17324D' }}>
          {t(`${prefix}.emptyHistory`)}
        </Typography>
      ) : (
        <>
          <TableContainer sx={{ minWidth: 0, width: '100%', overflowX: 'clip' }}>
            <Table
              size="small"
              aria-label={t(`${prefix}.historyTitle`)}
              sx={{
                display: 'block',
                '& thead, & tbody': { display: 'block' },
                '& tr': { display: 'flex', alignItems: 'stretch' },
                '& th, & td': {
                  display: 'flex',
                  alignItems: 'center',
                  flex: '1 1 0',
                  minWidth: 0,
                  whiteSpace: 'normal',
                  overflowWrap: 'anywhere',
                  px: 1,
                  boxSizing: 'border-box',
                  fontSize: '0.875rem',
                },
                '& th:first-of-type, & td:first-of-type': { flexGrow: 1.5 },
                '& th:nth-of-type(2), & td:nth-of-type(2), & th:nth-of-type(3), & td:nth-of-type(3)':
                  { flexGrow: 1.4 },
                '& th:nth-of-type(5), & td:nth-of-type(5), & th:nth-of-type(6), & td:nth-of-type(6), & th:nth-of-type(7), & td:nth-of-type(7)':
                  { flexGrow: 0.7 },
                '& th:last-child, & td:last-child': {
                  flex: '0 0 160px',
                  justifyContent: 'flex-end',
                },
              }}
            >
              <TableHead>
                <TableRow>
                  {[
                    'fileName',
                    'requestDate',
                    'generationDate',
                    'merchant',
                    'uploaded',
                    'revoked',
                    'operator',
                  ].map((column) => (
                    <TableCell key={column} sx={{ fontWeight: 600, py: 2 }}>
                      {t(`${prefix}.columns.${column}`)}
                    </TableCell>
                  ))}
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row, index) => {
                  const name = row.requestFileName ?? row.originalFileName ?? '-';
                  const reportName =
                    row.reportFileName ??
                    (name !== '-' ? `${name.replace(/\.csv$/i, '')}_errori.csv` : 'errori.csv');
                  const status = row.status;
                  return (
                    <TableRow key={row.id ?? index} sx={{ '& td': { py: 2 } }}>
                      <TableCell>
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            minWidth: 0,
                            '& > svg': { flexShrink: 0 },
                          }}
                        >
                          <Tooltip arrow title={t(`${prefix}.statuses.${status ?? 'IN_PROCESS'}`)}>
                            {status === 'COMPLETE' ? (
                              <CheckCircleIcon color="success" fontSize="small" />
                            ) : status === 'PARTIAL' ? (
                              <WarningIcon color="warning" fontSize="small" />
                            ) : (
                              <CachedIcon color="info" fontSize="small" />
                            )}
                          </Tooltip>
                          <Tooltip arrow title={name}>
                            <Box component="span" sx={{ minWidth: 0 }}>
                              <Link
                                component="button"
                                disabled={!row.id || preview || downloading !== undefined}
                                onClick={() => {
                                  if (row.id) {
                                    void download(row.id, false, name);
                                  }
                                }}
                                sx={{
                                  fontSize: 'inherit',
                                  fontWeight: 600,
                                  textDecorationColor: 'currentColor',
                                  '&:hover': { textDecorationColor: 'currentColor' },
                                  maxWidth: '100%',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {name}
                              </Link>
                            </Box>
                          </Tooltip>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ color: '#5C6F82' }}>{formatDate(row.requestDate)}</TableCell>
                      <TableCell sx={{ color: '#5C6F82' }}>
                        {formatDate(row.elaborationDate)}
                      </TableCell>
                      <TableCell>{row.businessName ?? '-'}</TableCell>
                      <TableCell>{row.requestedItemsCount ?? '-'}</TableCell>
                      <TableCell>{row.processedItemsCount ?? '-'}</TableCell>
                      <TableCell>{row.operatorLevel ?? '-'}</TableCell>
                      <TableCell align="right">
                        {status === 'PARTIAL' && (
                          <Button
                            variant="contained"
                            size="small"
                            sx={{
                              whiteSpace: 'nowrap',
                              minWidth: 0,
                              maxWidth: '100%',
                              px: 1.5,
                              fontSize: '0.875rem',
                            }}
                            startIcon={<FileDownloadOutlinedIcon />}
                            disabled={!row.id || downloading !== undefined || preview}
                            onClick={() => {
                              if (row.id) {
                                void download(row.id, true, reportName);
                              }
                            }}
                          >
                            {t(`${prefix}.downloadErrors`)}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            sx={{
              '& .MuiTablePagination-toolbar': { minHeight: 40, px: 1 },
              '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': { my: 1 },
            }}
            component="div"
            count={data?.totalElements ?? rows.length}
            page={page}
            rowsPerPage={size}
            rowsPerPageOptions={[10, 25, 50, 100]}
            onPageChange={(_, value) => setPage(value)}
            onRowsPerPageChange={(event) => {
              setSize(Number(event.target.value));
              setPage(0);
            }}
            labelRowsPerPage={t(`${prefix}.rowsPerPage`)}
            labelDisplayedRows={({ from, to, count }) =>
              `${from}–${to} ${t(prefix + '.of')} ${count}`
            }
          />
        </>
      )}
      <Snackbar
        open={downloadError}
        autoHideDuration={4000}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        onClose={(_, reason) => {
          if (reason !== 'clickaway') {
            setDownloadError(false);
          }
        }}
      >
        <Alert
          severity="error"
          sx={{
            bgcolor: 'background.paper',
            boxShadow: 3,
            borderLeft: '4px solid',
            borderColor: 'error.main',
          }}
        >
          {t(`${prefix}.downloadError`)}
        </Alert>
      </Snackbar>
    </Paper>
  );
}
