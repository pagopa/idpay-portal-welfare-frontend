import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import RevokedTransactionsHistory from '../RevokedTransactionsHistory';
import {
  downloadRevokedTransactionsFile,
  downloadRevokedTransactionsReport,
  getRevokedTransactionsHistory,
} from '../../../services/merchantsService';

jest.mock('../../../services/merchantsService', () => ({
  getRevokedTransactionsHistory: jest.fn(),
  downloadRevokedTransactionsFile: jest.fn(),
  downloadRevokedTransactionsReport: jest.fn(),
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations = jest.requireActual('../../../locale/it.json');
      return key.split('.').reduce((value: any, part: string) => value[part], translations);
    },
  }),
}));
const history = getRevokedTransactionsHistory as jest.Mock;
const row = {
  id: 'request-1',
  originalFileName: 'uploaded.csv',
  requestFileName: 'Decadute_300126_1111.csv',
  requestDate: '2026-01-30T10:11:00Z',
  elaborationDate: '2026-01-30T10:12:00Z',
  businessName: 'Merchant',
  requestedItemsCount: 100,
  processedItemsCount: 98,
  operatorLevel: 'L1',
  status: 'PARTIAL',
  reportFileName: 'Decadute_300126_1111_errori.csv',
};

test('preserves the empty state and distinguishes a load failure with retry', async () => {
  history
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ fileProcessingRequests: [], totalElements: 0 });
  render(<RevokedTransactionsHistory initiativeId="decoder" />);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Non è stato possibile caricare lo storico'
  );
  expect(
    screen.queryByText('Non sono ancora state segnalate delle transazioni decadute.')
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Riprova' }));
  expect(
    await screen.findByText('Non sono ancora state segnalate delle transazioni decadute.')
  ).toBeVisible();
});

test('renders real values and downloads the original CSV and partial report', async () => {
  history.mockResolvedValue({ fileProcessingRequests: [row], totalElements: 1 });
  (downloadRevokedTransactionsFile as jest.Mock).mockResolvedValue({
    url: 'https://example.com/original.csv',
  });
  (downloadRevokedTransactionsReport as jest.Mock).mockResolvedValue({
    url: 'https://example.com/errors.csv',
  });
  const click = jest
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(() => undefined);
  render(<RevokedTransactionsHistory initiativeId="decoder" />);
  expect(await screen.findByRole('table')).toHaveTextContent('Merchant');
  expect(screen.getByRole('table')).toHaveTextContent('98');
  fireEvent.click(screen.getByRole('button', { name: 'Decadute_300126_1111.csv' }));
  await waitFor(() => expect(click).toHaveBeenCalledTimes(1));
  expect(downloadRevokedTransactionsFile).toHaveBeenCalledWith('decoder', 'request-1');
  expect(click.mock.instances[0]).toHaveAttribute('href', 'https://example.com/original.csv');
  expect(click.mock.instances[0]).toHaveAttribute('download', 'Decadute_300126_1111.csv');
  fireEvent.click(screen.getByRole('button', { name: 'Scarica errori' }));
  await waitFor(() => expect(click).toHaveBeenCalledTimes(2));
  expect(downloadRevokedTransactionsReport).toHaveBeenCalledWith('decoder', 'request-1');
  expect(click.mock.instances[1]).toHaveAttribute('download', 'Decadute_300126_1111_errori.csv');
  click.mockRestore();
});

test('fetches server pages and resets the page when changing page size', async () => {
  history.mockResolvedValue({
    fileProcessingRequests: [{ ...row, status: 'COMPLETE' }],
    totalElements: 120,
  });
  render(<RevokedTransactionsHistory initiativeId="decoder" />);
  await screen.findByRole('table');
  expect(history).toHaveBeenLastCalledWith('decoder', 0, 10);
  expect(screen.queryByRole('button', { name: 'Scarica errori' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /next page/i }));
  await waitFor(() => expect(history).toHaveBeenLastCalledWith('decoder', 1, 10));
  await screen.findByRole('table');
  fireEvent.mouseDown(screen.getByRole('combobox'));
  fireEvent.click(await screen.findByRole('option', { name: '25' }));
  await waitFor(() => expect(history).toHaveBeenLastCalledWith('decoder', 0, 25));
});

test('shows download failures without replacing the table', async () => {
  history.mockResolvedValue({ fileProcessingRequests: [row], totalElements: 1 });
  (downloadRevokedTransactionsReport as jest.Mock).mockResolvedValue({});
  render(<RevokedTransactionsHistory initiativeId="decoder" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Scarica errori' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Non è stato possibile scaricare il file'
  );
  expect(screen.getByRole('table')).toBeVisible();
});

test('uses the same generated CSV name with the _errori suffix when the report name is absent', async () => {
  history.mockResolvedValue({ fileProcessingRequests: [{ ...row, reportFileName: null }], totalElements: 1 });
  (downloadRevokedTransactionsReport as jest.Mock).mockResolvedValue({ url: 'https://example.com/report.csv' });
  const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  try {
    render(<RevokedTransactionsHistory initiativeId="decoder" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Scarica errori' }));
    await waitFor(() => expect(click).toHaveBeenCalledTimes(1));
    expect(click.mock.instances[0]).toHaveAttribute('download', 'Decadute_300126_1111_errori.csv');
  } finally { click.mockRestore(); }
});

test('does not poll processing rows or refetch on rerender; remount loads updates', async () => {
  jest.useFakeTimers();
  try {
    history
      .mockResolvedValueOnce({
        fileProcessingRequests: [{ ...row, status: 'IN_PROCESS' }],
        totalElements: 1,
      })
      .mockResolvedValue({
        fileProcessingRequests: [{ ...row, status: 'COMPLETE' }],
        totalElements: 1,
      });
    const { rerender, unmount } = render(<RevokedTransactionsHistory initiativeId="decoder" />);
    await act(async () => undefined);
    await act(async () => {
      jest.advanceTimersByTime(5000);
    });
    expect(history).toHaveBeenCalledTimes(1);
    await act(async () => {
      jest.advanceTimersByTime(10000);
    });
    expect(history).toHaveBeenCalledTimes(1);
    rerender(<RevokedTransactionsHistory initiativeId="decoder" />);
    await act(async () => undefined);
    expect(history).toHaveBeenCalledTimes(1);
    unmount();
    render(<RevokedTransactionsHistory initiativeId="decoder" />);
    await act(async () => undefined);
    expect(history).toHaveBeenCalledTimes(2);
  } finally {
    jest.useRealTimers();
  }
});

test('ignores a stale response after changing initiative', async () => {
  let resolveFirst!: (value: unknown) => void;
  history
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        })
    )
    .mockResolvedValue({
      fileProcessingRequests: [{ ...row, requestFileName: 'current.csv' }],
      totalElements: 1,
    });
  const { rerender } = render(<RevokedTransactionsHistory initiativeId="old" />);
  rerender(<RevokedTransactionsHistory initiativeId="current" />);
  await screen.findByRole('button', { name: 'current.csv' });
  await act(async () => {
    resolveFirst({ fileProcessingRequests: [row], totalElements: 1 });
  });
  expect(screen.queryByRole('button', { name: 'Decadute_300126_1111.csv' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'current.csv' })).toBeVisible();
});
