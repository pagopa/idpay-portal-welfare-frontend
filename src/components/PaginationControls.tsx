import { Box, FormControl, IconButton, MenuItem, Select } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { useTranslation } from 'react-i18next';

type Props = {
  page: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  rowsPerPageLabel: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  marginTop?: number;
  previousTestId?: string;
  nextTestId?: string;
};

const PaginationControls = ({
  page,
  pageSize,
  totalElements,
  totalPages,
  rowsPerPageLabel,
  onPageChange,
  onPageSizeChange,
  marginTop = 2,
  previousTestId,
  nextTestId,
}: Props) => {
  const { t } = useTranslation();
  const start = page * pageSize + 1;
  const end = Math.min((page + 1) * pageSize, totalElements);
  const canGoToPreviousPage = page > 0;
  const canGoToNextPage = page < totalPages - 1;

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'flex-end',
        mt: marginTop,
        alignItems: 'center',
        gap: 3,
        color: '#33485C',
        fontSize: '14px',
        fontWeight: 500,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <span>{rowsPerPageLabel}</span>
        <FormControl size="small">
          <Select
            value={pageSize}
            onChange={(event) => onPageSizeChange(Number(event.target.value))}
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
      <IconButton
        {...(previousTestId ? { 'data-testid': previousTestId } : {})}
        aria-label={t('components.pagination.previousPage')}
        disabled={!canGoToPreviousPage}
        onClick={() => onPageChange(page - 1)}
        size="small"
      >
        <ChevronLeftIcon sx={{ fontSize: 20 }} />
      </IconButton>
      <IconButton
        {...(nextTestId ? { 'data-testid': nextTestId } : {})}
        aria-label={t('components.pagination.nextPage')}
        disabled={!canGoToNextPage}
        onClick={() => onPageChange(page + 1)}
        size="small"
      >
        <ChevronRightIcon sx={{ fontSize: 20 }} />
      </IconButton>
    </Box>
  );
};

export default PaginationControls;
