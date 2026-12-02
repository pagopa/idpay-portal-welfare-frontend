import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Box,
  Link,
  Paper,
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
import { expiredTransactionsTemplate, isExpiredTransactionsEnabled } from '../../config/expiredTransactions';
import ROUTES from '../../routes';
import LoadingFile from '../../components/LoadingFile/LoadingFile';
import { initiativePagesBreadcrumbsContainerStyle } from '../../helpers';
import BreadcrumbsBox from '../components/BreadcrumbsBox';

export default function InitiativeExpiredTransactionsPage() {
  const [templateUrl, setTemplateUrl] = useState<string>();
  useEffect(() => {
    const { headers, fields } = expiredTransactionsTemplate.formats.csv;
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

  const historyRows =
    preview === 'history' ? [{ name: 'Decadute_3001.csv', date: '30/01/2026, 11:11' }] : [];

  if (initiatives && !isExpiredTransactionsEnabled(id, initiative?.initiativeName)) {
    return <Redirect to={ROUTES.HOME} />;
  }

  return (
    <Box sx={{ width: '100%', pt: 2, px: 2, alignSelf: 'start' }}>
      <Box sx={initiativePagesBreadcrumbsContainerStyle}>
        <BreadcrumbsBox
          backUrl={ROUTES.HOME}
          backLabel={t('breadcrumbs.back')}
          items={[initiative?.initiativeName, t('pages.initiativeExpiredTransactions.title')]}
        />
        <Box sx={{ display: 'grid', gridColumn: 'span 10', mt: 2 }}>
          <TitleBox
            title={t('pages.initiativeExpiredTransactions.title')}
            subTitle={t('pages.initiativeExpiredTransactions.subtitle')}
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
          {t('pages.initiativeExpiredTransactions.uploadTitle')}
        </Typography>
        <Typography variant="body2">
          {t('pages.initiativeExpiredTransactions.uploadDescription')}
        </Typography>
        <Link
          href="https://developer.pagopa.it/it/pari/guides"
          target="_blank"
          rel="noopener noreferrer"
          variant="body2"
          underline="none"
          sx={{ display: 'inline-block', fontWeight: 700, mt: 1, mb: 3 }}
        >
          {t('pages.initiativeExpiredTransactions.helpLabel')}
        </Link>
        {preview === 'error' && (
          <Alert
            severity="error"
            icon={<InfoOutlinedIcon />}
            sx={{ mb: 2, borderRadius: 0, borderLeft: '4px solid', borderColor: 'error.main' }}
          >
            <Typography variant="body2" fontWeight={600}>
              {t('pages.initiativeExpiredTransactions.errorTitle')}
            </Typography>
            <Typography variant="body2">
              {t('pages.initiativeExpiredTransactions.errorDescription')}
            </Typography>
          </Alert>
        )}
        {preview === 'loading' ? (
          <Box role="status" aria-label={t('pages.initiativeExpiredTransactions.loading')}>
            <LoadingFile message={t('pages.initiativeExpiredTransactions.loading')} />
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
              aria-label={t('pages.initiativeExpiredTransactions.selectFile')}
              style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
            />
            <CloudUploadIcon color="primary" />
            <Typography variant="body2">
              {t('pages.initiativeExpiredTransactions.dragFile')}{' '}
              <Box component="span" sx={{ color: 'primary.main' }}>
                {t('pages.initiativeExpiredTransactions.browseFiles')}
              </Box>
            </Typography>
          </Box>
        )}
        <Typography
          variant="body2"
          sx={{ mt: 1, ml: 2, fontSize: '0.875rem', color: 'text.secondary' }}
        >
          {t('pages.initiativeExpiredTransactions.templateHelp')}{' '}
          <Link
            href={templateUrl}
            download={expiredTransactionsTemplate.fileName}
            variant="inherit"
            sx={{ fontSize: 'inherit', fontWeight: 600 }}
          >
            {t('pages.initiativeExpiredTransactions.downloadTemplate')}
          </Link>
        </Typography>
      </Paper>
      <Paper elevation={0} sx={{ p: 3, mt: 4, borderRadius: 1 }}>
        <Typography variant="h6" component="h2" fontWeight="bold" sx={{ mb: 3, color: '#17324D' }}>
          {t('pages.initiativeExpiredTransactions.historyTitle')}
        </Typography>
        {historyRows.length > 0 ? (
          <TableContainer>
            <Table size="small" aria-label={t('pages.initiativeExpiredTransactions.historyTitle')}>
              <TableHead>
                <TableRow>
                  {[
                    t('pages.initiativeExpiredTransactions.columns.fileName'),
                    t('pages.initiativeExpiredTransactions.columns.requestDate'),
                    t('pages.initiativeExpiredTransactions.columns.generationDate'),
                    t('pages.initiativeExpiredTransactions.columns.merchant'),
                    t('pages.initiativeExpiredTransactions.columns.uploaded'),
                    t('pages.initiativeExpiredTransactions.columns.expired'),
                    t('pages.initiativeExpiredTransactions.columns.operator'),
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
                      {t('pages.initiativeExpiredTransactions.exampleMerchant')}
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
            {t('pages.initiativeExpiredTransactions.emptyHistory')}
          </Typography>
        )}
      </Paper>
      {preview === 'history' && (
        <Alert
          severity="info"
          sx={{ position: 'fixed', bottom: 160, right: 24, maxWidth: 450, boxShadow: 3 }}
        >
          {t('pages.initiativeExpiredTransactions.processing')}
        </Alert>
      )}
    </Box>
  );
}
