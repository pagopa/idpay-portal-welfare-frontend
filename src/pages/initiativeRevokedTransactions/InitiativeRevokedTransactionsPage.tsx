import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Box,
  Link,
  Paper,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Redirect, useLocation, useParams } from 'react-router-dom';
import { TitleBox } from '@pagopa/selfcare-common-frontend/lib';
import { useAppSelector } from '../../redux/hooks';
import { initiativeSummarySelector } from '../../redux/slices/initiativeSummarySlice';
import { revokedTransactionsTemplate, isRevokedTransactionsEnabled } from '../../config/revokedTransactions';
import ROUTES from '../../routes';
import LoadingFile from '../../components/LoadingFile/LoadingFile';
import { initiativePagesBreadcrumbsContainerStyle } from '../../helpers';
import BreadcrumbsBox from '../components/BreadcrumbsBox';
import { uploadRevokedTransactions } from '../../services/merchantsService';

const uploadErrors: Record<string, string> = {
  FILE_PROCESSING_INVALID_FORMAT: 'invalidFormat',
  FILE_PROCESSING_EMPTY_FILE: 'emptyFile',
  FILE_PROCESSING_INVALID_HEADER: 'invalidHeader',
  FILE_PROCESSING_FILE_LIMIT_EXCEEDED: 'fileLimitExceeded',
  FILE_PROCESSING_INCONSISTENT_MERCHANT_ID: 'inconsistentMerchant',
  FILE_PROCESSING_MERCHANT_NOT_FOUND: 'merchantNotFound',
};

const countCsvRecords = (content: string) => {
  let quoted = false;
  let hasValue = false;
  let records = 0;
  for (let index = 0; index < content.length; index += 1) {
    const character = content[index];
    if (character === '"') {
      if (quoted && content[index + 1] === '"') {
        hasValue = true;
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (!quoted && (character === '\n' || character === '\r')) {
      if (hasValue) {
        records += 1;
      }
      hasValue = false;
    } else if (character.trim() && (quoted || character !== ';')) {
      hasValue = true;
    }
  }
  return records + (hasValue ? 1 : 0);
};

const readCsv = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as string);
  reader.onerror = () => reject(reader.error);
  reader.readAsText(file);
});

const validateCsv = async (file: File): Promise<'emptyFile' | 'fileLimitExceeded' | undefined> => {
  if (file.size === 0) {
    return 'emptyFile';
  }
  const transactionCount = Math.max(0, countCsvRecords(await readCsv(file)) - 1);
  if (transactionCount === 0) {
    return 'emptyFile';
  }
  if (transactionCount > 10_000) {
    return 'fileLimitExceeded';
  }
  return undefined;
};

export default function InitiativeRevokedTransactionsPage() {
  const [templateUrl, setTemplateUrl] = useState<string>();
  useEffect(() => {
    const { headers, fields } = revokedTransactionsTemplate.formats.csv;
    const csv = [headers, fields].map((row) => row.join(';')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    setTemplateUrl(url);
    return () => URL.revokeObjectURL(url);
  }, []);
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const { search } = useLocation();
  const initiatives = useAppSelector(initiativeSummarySelector);
  const initiative = initiatives?.find((item) => item.initiativeId === id);
  const preview = new URLSearchParams(search).get('preview');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string>();
  const [accepted, setAccepted] = useState(false);
  const [toastDismissed, setToastDismissed] = useState(false);
  const uploadPending = useRef(false);
  const validationAlert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (uploadError && uploadError !== 'technicalError') {
      validationAlert.current?.focus();
      validationAlert.current?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [uploadError]);
  const previewError = new URLSearchParams(search).get('error');
  const displayedError = uploadError ?? (preview === 'error'
    ? (Object.values(uploadErrors).includes(previewError ?? '') || previewError === 'technicalError'
      ? previewError! : undefined)
    : undefined);

  const upload = async (files: FileList | null) => {
    if (!files?.length || uploadPending.current) {
      return;
    }
    // Keep the File before the input is reset or the drop event finishes.
    const file = files[0];
    setAccepted(false);
    setToastDismissed(false);
    setUploadError(undefined);
    if (files.length !== 1 || !/\.csv$/i.test(file.name)) {
      setUploadError('invalidFormat');
      return;
    }
    uploadPending.current = true;
    setUploading(true);
    try {
      const validationError = await validateCsv(file);
      if (validationError) {
        setUploadError(validationError);
        return;
      }
      await uploadRevokedTransactions(id, file);
      setAccepted(true);
    } catch (error) {
      const code = axios.isAxiosError(error) ? error.response?.data?.code : undefined;
      setUploadError(uploadErrors[code] ?? 'technicalError');
    } finally {
      uploadPending.current = false;
      setUploading(false);
    }
  };

  const historyRows =
    preview === 'history' ? [{ name: 'Decadute_3001.csv', date: '30/01/2026, 11:11' }] : [];

  if (initiatives && !isRevokedTransactionsEnabled(id, initiative?.initiativeName)) {
    return <Redirect to={ROUTES.HOME} />;
  }

  return (
    <Box sx={{ width: '100%', pt: 2, px: 2, alignSelf: 'start' }}>
      <Box sx={initiativePagesBreadcrumbsContainerStyle}>
        <BreadcrumbsBox
          backUrl={ROUTES.HOME}
          backLabel={t('breadcrumbs.back')}
          items={[initiative?.initiativeName, t('pages.initiativeRevokedTransactions.title')]}
        />
        <Box sx={{ display: 'grid', gridColumn: 'span 10', mt: 2 }}>
          <TitleBox
            title={t('pages.initiativeRevokedTransactions.title')}
            subTitle={t('pages.initiativeRevokedTransactions.subtitle')}
            mbTitle={2}
            mtTitle={2}
            mbSubTitle={5}
            variantTitle="h4"
            variantSubTitle="body1"
          />
        </Box>
      </Box>
      <Paper elevation={0} sx={{ p: 3, mt: 1, borderRadius: 1 }}>
        <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
          {t('pages.initiativeRevokedTransactions.uploadTitle')}
        </Typography>
        <Typography variant="body2">
          {t('pages.initiativeRevokedTransactions.uploadDescription')}
        </Typography>
        <Link
          href="https://developer.pagopa.it/it/pari/guides"
          target="_blank"
          rel="noopener noreferrer"
          variant="body2"
          underline="none"
          sx={{ display: 'inline-block', fontWeight: 700, mt: 1, mb: 3 }}
        >
          {t('pages.initiativeRevokedTransactions.helpLabel')}
        </Link>
        {displayedError !== 'technicalError' && (displayedError || preview === 'error') && (
          <Alert
            ref={validationAlert}
            tabIndex={-1}
            severity="error"
            icon={<InfoOutlinedIcon />}
            sx={{ mb: 2, borderRadius: 0, borderLeft: '4px solid', borderColor: 'error.main' }}
          >
            <Typography variant="body2" fontWeight={600}>
              {t(displayedError
                ? `pages.initiativeRevokedTransactions.errors.${displayedError}`
                : 'pages.initiativeRevokedTransactions.errorTitle')}
            </Typography>
            <Typography variant="body2">
              {t(displayedError
                ? `pages.initiativeRevokedTransactions.errorDescriptions.${displayedError}`
                : 'pages.initiativeRevokedTransactions.retryUpload')}
            </Typography>
          </Alert>
        )}
        {uploading || preview === 'loading' ? (
          <Box role="status" aria-label={t('pages.initiativeRevokedTransactions.loading')}>
            <LoadingFile message={t('pages.initiativeRevokedTransactions.loading')} />
          </Box>
        ) : (
          <Box
            component="label"
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              void upload(event.dataTransfer.files);
            }}
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: 1,
              py: 2,
              px: 2,
              border: '1px dashed',
              borderColor: 'primary.main',
              borderRadius: 1,
              backgroundColor: dragging ? '#D6E7FF' : '#EBF3FF',
              cursor: 'pointer',
              '&:focus-within': {
                outline: '2px solid',
                outlineColor: 'primary.main',
                outlineOffset: 3,
              },
            }}
          >
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(event) => {
                void upload(event.target.files);
                event.target.value = '';
              }}
              aria-label={t('pages.initiativeRevokedTransactions.selectFile')}
              style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
            />
            <CloudUploadIcon color="primary" />
            <Typography variant="body2">
              {t('pages.initiativeRevokedTransactions.dragFile')}{' '}
              <Box component="span" sx={{ color: 'primary.main' }}>
                {t('pages.initiativeRevokedTransactions.browseFiles')}
              </Box>
            </Typography>
          </Box>
        )}
        <Typography
          variant="body2"
          sx={{ mt: 1, ml: 2, fontSize: '0.875rem', color: 'text.secondary' }}
        >
          {t('pages.initiativeRevokedTransactions.templateHelp')}{' '}
          <Link
            href={templateUrl}
            download={revokedTransactionsTemplate.fileName}
            variant="inherit"
            sx={{ fontSize: 'inherit', fontWeight: 600 }}
          >
            {t('pages.initiativeRevokedTransactions.downloadTemplate')}
          </Link>
        </Typography>
      </Paper>
      <Snackbar
        open={(displayedError === 'technicalError' || accepted || preview === 'history') && !toastDismissed}
        autoHideDuration={4000}
        onClose={(_, reason) => {
          if (reason !== 'clickaway') {
            setToastDismissed(true);
          }
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Paper
          role={displayedError === 'technicalError' ? 'alert' : 'status'}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            p: 2,
            maxWidth: 450,
            bgcolor: 'background.paper',
            boxShadow: 3,
            borderLeft: '4px solid',
            borderColor: displayedError === 'technicalError' ? 'error.main' : 'info.main',
          }}
        >
          <InfoOutlinedIcon
            color={displayedError === 'technicalError' ? 'error' : 'info'}
            fontSize="small"
          />
          <Typography variant="body2">
            {t(displayedError === 'technicalError'
              ? 'pages.initiativeRevokedTransactions.errors.technicalError'
              : 'pages.initiativeRevokedTransactions.processing')}
          </Typography>
        </Paper>
      </Snackbar>
      <Paper elevation={0} sx={{ p: 3, mt: 4, borderRadius: 1 }}>
        <Typography variant="h6" component="h2" fontWeight="bold" sx={{ mb: 3, color: '#17324D' }}>
          {t('pages.initiativeRevokedTransactions.historyTitle')}
        </Typography>
        {historyRows.length > 0 ? (
          <TableContainer>
            <Table size="small" aria-label={t('pages.initiativeRevokedTransactions.historyTitle')}>
              <TableHead>
                <TableRow>
                  {[
                    t('pages.initiativeRevokedTransactions.columns.fileName'),
                    t('pages.initiativeRevokedTransactions.columns.requestDate'),
                    t('pages.initiativeRevokedTransactions.columns.generationDate'),
                    t('pages.initiativeRevokedTransactions.columns.merchant'),
                    t('pages.initiativeRevokedTransactions.columns.uploaded'),
                    t('pages.initiativeRevokedTransactions.columns.revoked'),
                    t('pages.initiativeRevokedTransactions.columns.operator'),
                  ].map((label) => (
                    <TableCell key={label} sx={{ fontWeight: 600, whiteSpace: 'nowrap', py: 2 }}>
                      {label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {historyRows.map((file, index) => (
                  <TableRow
                    key={`${file.name}-${index}`}
                    sx={{ '& td': { borderBottom: 0, py: 3, whiteSpace: 'nowrap' } }}
                  >
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <FileDownloadOutlinedIcon color="info" fontSize="small" />
                        <Typography variant="body2" color="primary" fontWeight={600}>
                          {file.name}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ color: '#5C6F82' }}>{file.date}</TableCell>
                    <TableCell sx={{ color: '#5C6F82' }}>{file.date}</TableCell>
                    <TableCell>
                      {t('pages.initiativeRevokedTransactions.exampleMerchant')}
                    </TableCell>
                    <TableCell>123</TableCell>
                    <TableCell>100</TableCell>
                    <TableCell>L1</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : (
          <Typography variant="body1" align="center" sx={{ py: 3, color: '#17324D' }}>
            {t('pages.initiativeRevokedTransactions.emptyHistory')}
          </Typography>
        )}
      </Paper>
    </Box>
  );
}
