import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route } from 'react-router-dom';
import InitiativeRevokedTransactionsPage from '../InitiativeRevokedTransactionsPage';
import { uploadRevokedTransactions } from '../../../services/merchantsService';

jest.mock('../../../services/merchantsService', () => ({
  uploadRevokedTransactions: jest.fn(),
  getRevokedTransactionsHistory: jest.fn(),
}));
const mockUpload = uploadRevokedTransactions as jest.Mock;

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations = jest.requireActual('../../../locale/it.json');
      return key.split('.').reduce((value: any, part: string) => value[part], translations);
    },
  }),
}));

jest.mock('../../../redux/hooks', () => ({
  useAppSelector: () => [{ initiativeId: 'decoder', initiativeName: 'Bonus Decoder' }],
}));

jest.mock('../../../routes', () => ({
  __esModule: true,
  default: { HOME: '/portale-enti' },
  BASE_ROUTE: '/portale-enti',
}));

jest.mock('../../../helpers', () => ({ initiativePagesBreadcrumbsContainerStyle: {} }));

jest.mock('@pagopa/selfcare-common-frontend/lib', () => ({
  TitleBox: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

jest.mock('../../components/BreadcrumbsBox', () => ({
  __esModule: true,
  default: () => <nav>Indietro</nav>,
}));

const renderPage = (search = '') =>
  render(
    <MemoryRouter initialEntries={[`/portale-enti/transazioni-decadute/decoder${search}`]}>
      <Route path="/portale-enti/transazioni-decadute/:id">
        <InitiativeRevokedTransactionsPage />
      </Route>
    </MemoryRouter>
  );

describe('Revoked transactions static page', () => {
  beforeEach(() => {
    jest.requireMock('../../../services/merchantsService').getRevokedTransactionsHistory.mockResolvedValue({ fileProcessingRequests: [], totalElements: 0 });
    URL.createObjectURL = jest.fn(() => 'blob:revoked-transactions-template');
    URL.revokeObjectURL = jest.fn();
  });

  test('generates the configured CSV with merchant IDs and releases the download URL', async () => {
    const { unmount } = renderPage();
    const blob = (URL.createObjectURL as jest.Mock).mock.calls[0][0] as Blob;
    const content = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(blob);
    });
    expect(blob.type).toBe('text/csv');
    const [headers, example] = content.split('\n').map((row) => row.split(';'));
    expect(headers).toEqual(['IdTransazione', 'IdEsercente', 'CodiceVoucher']);
    expect(example).toHaveLength(headers.length);
    expect(example).toEqual(['11111111-2222-3333-4444-555555555555_BARCODE_0000000000000', '22222222-3333-4444-5555-666666666666', 'a1aaaaa1']);
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:revoked-transactions-template');
  });

  test('refreshes history after each successful upload and displays the new request', async () => {
    const history = jest.requireMock('../../../services/merchantsService').getRevokedTransactionsHistory;
    renderPage();
    await waitFor(() => expect(history).toHaveBeenCalledTimes(1));

    for (const name of ['first.csv', 'second.csv']) {
      let acceptUpload!: (value: object) => void;
      mockUpload.mockImplementationOnce(() => new Promise((resolve) => { acceptUpload = resolve; }));
      const previousCalls = history.mock.calls.length;
      fireEvent.change(screen.getByLabelText('Seleziona elenco transazioni decadute'), {
        target: { files: [new File(['IdTransazione;IdEsercente;CodiceVoucher\ntransaction;merchant;voucher'], name)] },
      });
      await waitFor(() => expect(mockUpload).toHaveBeenCalledTimes(previousCalls));
      expect(history).toHaveBeenCalledTimes(previousCalls);
      history.mockResolvedValueOnce({
        fileProcessingRequests: [{ id: name, requestFileName: name, status: 'IN_PROCESS' }],
        totalElements: 1,
      });
      await act(async () => { acceptUpload({ status: 'IN_PROCESS' }); });
      expect(await screen.findByRole('button', { name })).toBeInTheDocument();
      expect(history).toHaveBeenCalledTimes(previousCalls + 1);
      expect(history).toHaveBeenLastCalledWith('decoder', 0, 10);
    }
  });

  test('uploads the original file and shows processing feedback after acceptance', async () => {
    mockUpload.mockResolvedValue({ id: 'request', status: 'IN_PROCESS' });
    renderPage();
    const downloadLink = screen.getByRole('link', { name: 'Scarica il file di esempio' });
    expect(downloadLink).toHaveAttribute('href', 'blob:revoked-transactions-template');
    expect(downloadLink).toHaveAttribute('download', 'Decadute_template.csv');
    const input = screen.getByLabelText('Seleziona elenco transazioni decadute');
    const file = new File(['IdTransazione;IdEsercente;CodiceVoucher\ntransaction;merchant;voucher'], 'transazioni.csv');
    fireEvent.change(input, { target: { files: [file] } });
    expect(within(screen.getByRole('status', { name: 'Caricamento in corso' })).getByRole('progressbar')).toBeInTheDocument();
    await waitFor(() => expect(mockUpload).toHaveBeenCalledWith('decoder', file));
    await screen.findByText(/Stiamo elaborando il file/);
    expect(screen.getByRole('status').closest('.MuiSnackbar-root')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByText('transazioni.csv')).not.toBeInTheDocument();
    expect(
      screen.getByText('Non sono ancora state segnalate delle transazioni decadute.')
    ).toBeInTheDocument();
  });

  test.each([
    ['wrong.txt', 'content', 'Il formato del file non è valido'],
    ['empty.csv', '', 'Il file caricato è vuoto'],
  ])('blocks invalid local file %s', async (name, content, message) => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Seleziona elenco transazioni decadute'), {
      target: { files: [new File([content], name)] },
    });
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(mockUpload).not.toHaveBeenCalled();
  });

  test.each(['   \r\n', 'IdTransazione;IdEsercente;CodiceVoucher', '\uFEFFIdTransazione;IdEsercente;CodiceVoucher\r\n ; ; \r\n']) (
    'blocks CSV content without transactions: %s', async (content) => {
      renderPage();
      fireEvent.change(screen.getByLabelText('Seleziona elenco transazioni decadute'), {
        target: { files: [new File([content], 'transactions.csv')] },
      });
      const translations = jest.requireActual('../../../locale/it.json').pages.initiativeRevokedTransactions;
      expect(await screen.findByRole('alert')).toHaveTextContent(translations.errors.emptyFile);
      expect(mockUpload).not.toHaveBeenCalled();
      expect(screen.getByLabelText('Seleziona elenco transazioni decadute')).toBeInTheDocument();
    }
  );

  test.each(['select', 'drop'])('retains the original file when the %s file list is cleared', async (method) => {
    mockUpload.mockResolvedValue({ status: 'IN_PROCESS' });
    renderPage();
    const file = new File(['header\nrow'], 'original.csv', { type: 'text/csv' });
    // Browser FileLists are live: resetting the input or finishing a drop can empty them.
    const files = [file];
    const input = screen.getByLabelText('Seleziona elenco transazioni decadute');
    if (method === 'select') {
      fireEvent.change(input, { target: { files } });
    } else {
      fireEvent.drop(input.closest('label')!, { dataTransfer: { files } });
    }
    files.length = 0;
    await screen.findByText(/Stiamo elaborando il file/);
    expect(mockUpload).toHaveBeenCalledTimes(1);
    expect(mockUpload).toHaveBeenCalledWith('decoder', file);
  });

  test.each([
    ['select', 0], ['drop', 0],
    ['select', 10_001], ['drop', 10_001],
  ])('shows a persistent formal error for %s with %s transactions', async (method, count) => {
    // Local checks must win even when the backend would reject the header first.
    mockUpload.mockRejectedValue({
      isAxiosError: true,
      response: { data: { code: 'FILE_PROCESSING_INVALID_HEADER', message: "L'intestazione del file non e' coerente al template" } },
    });
    renderPage();
    const content = count === 0 ? '' : ['IdTransazione;IdEsercente;CodiceVoucher',
      ...Array.from({ length: Number(count) }, (_, index) => `transaction${index};merchant;voucher${index}`)].join('\n');
    const file = new File([content], 'transactions.csv', { type: 'text/csv' });
    const files = [file];
    const input = screen.getByLabelText('Seleziona elenco transazioni decadute');
    if (method === 'select') {
      fireEvent.change(input, { target: { files } });
    } else {
      fireEvent.drop(input.closest('label')!, { dataTransfer: { files } });
    }
    files.length = 0;
    const alert = await screen.findByRole('alert');
    const translations = jest.requireActual('../../../locale/it.json').pages.initiativeRevokedTransactions;
    const error = count === 0 ? 'emptyFile' : 'fileLimitExceeded';
    expect(alert).toHaveTextContent(translations.errors[error]);
    expect(alert).toHaveTextContent(translations.errorDescriptions[error]);
    expect(alert).toBeVisible();
    expect(alert).toHaveFocus();
    expect(alert.closest('.MuiSnackbar-root')).toBeNull();
    expect(mockUpload).not.toHaveBeenCalled();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Seleziona elenco transazioni decadute')).toBeInTheDocument();
  });

  test.each([100, 101, 10_000, 10_001])('checks the transaction limit for %s rows on drop', async (count) => {
    mockUpload.mockResolvedValue({ status: 'IN_PROCESS' });
    renderPage();
    const content = ['IdTransazione;IdEsercente;CodiceVoucher',
      ...Array.from({ length: count }, (_, index) => `"transaction\r\n${index}";merchant;voucher${index}`),
      '', ''].join('\r\n');
    const file = new File([content], 'transactions.csv');
    fireEvent.drop(screen.getByLabelText('Seleziona elenco transazioni decadute').closest('label')!, {
      dataTransfer: { files: [file] },
    });
    if (count <= 10_000) {
      await screen.findByText(/Stiamo elaborando il file/);
      expect(mockUpload).toHaveBeenCalledWith('decoder', file);
    } else {
      expect(await screen.findByRole('alert')).toHaveTextContent('Il file contiene troppe transazioni');
      expect(mockUpload).not.toHaveBeenCalled();
      mockUpload.mockResolvedValue({ status: 'IN_PROCESS' });
      fireEvent.change(screen.getByLabelText('Seleziona elenco transazioni decadute'), {
        target: { files: [new File(['header\nrow'], 'retry.csv')] },
      });
      await screen.findByText(/Stiamo elaborando il file/);
      expect(mockUpload).toHaveBeenCalledTimes(1);
    }
  });

  test.each([
    ['FILE_PROCESSING_INVALID_FORMAT', 'Il formato del file non è valido'],
    ['FILE_PROCESSING_EMPTY_FILE', 'Il file caricato è vuoto'],
    ['FILE_PROCESSING_INVALID_HEADER', 'I titoli del file sono errati'],
    ['FILE_PROCESSING_FILE_LIMIT_EXCEEDED', 'Il file contiene troppe transazioni'],
    ['FILE_PROCESSING_INCONSISTENT_MERCHANT_ID', 'Esercente non uniforme'],
    ['FILE_PROCESSING_MERCHANT_NOT_FOUND', 'Il nome dell’esercente indicato non è valido'],
    ['FILE_PROCESSING_TECHNICAL_ERROR', 'Si è verificato un errore'],
    ['UNKNOWN', 'Si è verificato un errore'],
  ])('handles %s from a dropped CSV and allows retry', async (code, message) => {
    mockUpload.mockRejectedValue({ isAxiosError: true, response: { data: { code } } });
    renderPage();
    const file = new File(['header\nrow'], 'original.csv');
    fireEvent.drop(screen.getByLabelText('Seleziona elenco transazioni decadute').closest('label')!, {
      dataTransfer: { files: [file] },
    });
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    mockUpload.mockResolvedValue({ status: 'IN_PROCESS' });
    fireEvent.change(screen.getByLabelText('Seleziona elenco transazioni decadute'), {
      target: { files: [file] },
    });
    await waitFor(() => expect(mockUpload).toHaveBeenCalledTimes(2));
    await screen.findByText(/Stiamo elaborando il file/);
    await waitFor(() => expect(screen.queryByText(message)).not.toBeInTheDocument());
  });

  test('shows the loading preview', () => {
    renderPage('?preview=loading');
    expect(screen.getByRole('status', { name: 'Caricamento in corso' })).toBeInTheDocument();
    expect(within(screen.getByRole('status', { name: 'Caricamento in corso' })).getByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  test.each(['invalidFormat', 'emptyFile', 'invalidHeader', 'fileLimitExceeded', 'inconsistentMerchant', 'merchantNotFound', 'technicalError'])(
    'shows the %s error preview without uploading', (error) => {
      renderPage(`?preview=error&error=${error}`);
      const translations = jest.requireActual('../../../locale/it.json').pages.initiativeRevokedTransactions;
      expect(screen.getByRole('alert')).toHaveTextContent(translations.errors[error]);
      {
        expect(screen.getByRole('alert')).toHaveTextContent(translations.errorDescriptions[error]);
      }
      expect(mockUpload).not.toHaveBeenCalled();
    }
  );

  test('shows the generic notification on a network failure', async () => {
    mockUpload.mockRejectedValue(new Error('Network Error'));
    renderPage();
    fireEvent.change(screen.getByLabelText('Seleziona elenco transazioni decadute'), {
      target: { files: [new File(['header\nrow'], 'transactions.csv')] },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Si è verificato un errore'
    );
  });

  test.each(['?preview=history'])(
    'automatically dismisses the toast after four seconds for %s', (search) => {
    jest.useFakeTimers();
    try {
      renderPage(search);
      const role = search.includes('technicalError') ? 'alert' : 'status';
      expect(screen.getByRole(role).closest('.MuiSnackbar-root')).toBeInTheDocument();
      act(() => { jest.advanceTimersByTime(4000); });
      act(() => { jest.advanceTimersByTime(300); });
      expect(screen.queryByRole(role)).not.toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });

  test('keeps the generic error inline after four seconds', () => {
    jest.useFakeTimers();
    try {
      renderPage('?preview=error&error=technicalError');
      act(() => { jest.advanceTimersByTime(4300); });
      const alert = screen.getByRole('alert');
      expect(alert).toBeVisible();
      expect(alert).toHaveTextContent('Il caricamento del file non è andato a buon fine, riprova.');
      expect(alert.closest('.MuiSnackbar-root')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  test('prevents a second upload while validation is pending', async () => {
    let accept: (value: object) => void = () => undefined;
    mockUpload.mockImplementation(() => new Promise((resolve) => { accept = resolve; }));
    renderPage();
    const input = screen.getByLabelText('Seleziona elenco transazioni decadute');
    const label = input.closest('label')!;
    const file = new File(['header\nrow'], 'transactions.csv');
    fireEvent.drop(label, { dataTransfer: { files: [file] } });
    expect(within(screen.getByRole('status', { name: 'Caricamento in corso' })).getByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByLabelText('Seleziona elenco transazioni decadute')).not.toBeInTheDocument();
    await waitFor(() => expect(mockUpload).toHaveBeenCalledTimes(1));
    accept({ status: 'IN_PROCESS' });
    await screen.findByText(/Stiamo elaborando il file/);
  });

  test('shows the static history preview', () => {
    renderPage('?preview=history');
    expect(screen.getByRole('table', { name: 'Storico caricamenti' })).toHaveTextContent(
      'Decadute_3001.csv'
    );
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});
