import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import InitiativeExportRefundsPage from '../InitiativeExportRefundsPage';
import { createStore } from '../../../redux/store';
import { setInitiativeSummaryList } from '../../../redux/slices/initiativeSummarySlice';
import { exportRefundsConfig as config, isExportRefundsEnabled } from '../../../config/exportRefunds';
import ROUTES from '../../../routes';
import { RefundExportDtoStatusEnum } from '../../../api/generated/merchants/apiClient';

const mockSetAlert = jest.fn();
const mockGetFiles = jest.fn();
const mockDownload = jest.fn();
const mockDownloadCsv = jest.fn();
const mockUseIDPayUser = jest.fn();

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('../../../hooks/useAlert', () => ({ useAlert: () => ({ setAlert: mockSetAlert }) }));
jest.mock('../../../hooks/useIDPayUser', () => ({
  useIDPayUser: () => mockUseIDPayUser(),
}));
jest.mock('@pagopa/selfcare-common-frontend/lib', () => ({
  TitleBox: () => <div data-testid="title-box" />,
  useLoading: () => jest.fn(),
}));
jest.mock('../../../utils/fileViewer-utils', () => ({
  downloadCsv: (...args: Array<unknown>) => mockDownloadCsv(...args),
}));
jest.mock('../../../services/exportRefundsService', () => ({
  getExportRefundFiles: (...args: Array<unknown>) => mockGetFiles(...args),
  downloadExportRefundFile: (...args: Array<unknown>) => mockDownload(...args),
}));

const files = [
  { id: 'a', fileName: 'E56_20261215_1.txt', creationDate: '2026-12-15T15:34:00', firstDownloadDate: null, status: RefundExportDtoStatusEnum.NOT_DOWNLOADED, numberOfBatches: 223, refundAmountCents: 225078900 },
  { id: 'b', fileName: 'E56_20261215_2.txt', creationDate: '2026-12-15T15:34:00', firstDownloadDate: '2026-12-15T15:40:00', status: RefundExportDtoStatusEnum.DOWNLOADED, numberOfBatches: 3, refundAmountCents: 100 },
];

const renderPage = (name: string | null = 'Bonus Decoder') => {
  const store = createStore();
  if (name !== null) {
    store.dispatch(setInitiativeSummaryList([{ initiativeId: 'init-1', initiativeName: name }]));
  }
  const result = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/esporta-rimborsi/init-1']}>
        <Route path="/esporta-rimborsi/:id">
          <InitiativeExportRefundsPage />
        </Route>
        <Route path={ROUTES.HOME} exact>
          <div data-testid="home" />
        </Route>
      </MemoryRouter>
    </Provider>
  );
  return { ...result, store };
};

describe('<InitiativeExportRefundsPage />', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    config.enabledInitiativeIds = ['init-1'];
    config.roles.enabled = false;
    config.disabledInitiativeIds = [];
    mockUseIDPayUser.mockReturnValue({ org_role: 'operator1' });
    mockGetFiles.mockResolvedValue({ refundExports: files, totalElements: 2, totalPages: 1 });
    mockDownload.mockResolvedValue({
      url: 'https://storage.example/refund.txt',
      firstDownloadDate: '2026-12-18T10:00:00Z',
    });
    global.URL.createObjectURL = jest.fn(() => 'blob:x');
    global.URL.revokeObjectURL = jest.fn();
  });

  test('renders files and marks only downloaded ones', async () => {
    renderPage();
    await waitFor(() => expect(screen.getAllByTestId('export-refunds-row')).toHaveLength(2));
    expect(screen.getAllByTestId('export-refunds-downloaded')).toHaveLength(1);
    expect(screen.getByText('E56_20261215_1.txt')).toBeInTheDocument();
    expect(screen.getByText('-')).toBeInTheDocument();
    expect(screen.getByText('2.250.789 €')).toBeInTheDocument();
  });

  test('download is always available and refreshes the list', async () => {
    renderPage();
    await waitFor(() => expect(screen.getAllByTestId('export-refunds-download')).toHaveLength(2));
    fireEvent.click(screen.getAllByTestId('export-refunds-download')[1]);
    await waitFor(() =>
      expect(mockDownloadCsv).toHaveBeenCalledWith(
        'https://storage.example/refund.txt',
        'E56_20261215_2.txt'
      )
    );
    expect(mockDownload).toHaveBeenCalledWith('init-1', 'b');
    await waitFor(() => expect(mockGetFiles).toHaveBeenCalledTimes(2));
  });

  test('uses only refreshed list data for download date and status', async () => {
    mockGetFiles.mockResolvedValueOnce({ refundExports: [files[0]], totalElements: 1, totalPages: 1 });
    mockGetFiles.mockResolvedValueOnce({
      refundExports: [{
        ...files[0],
        firstDownloadDate: files[1].firstDownloadDate,
        status: RefundExportDtoStatusEnum.DOWNLOADED,
      }],
      totalElements: 1,
      totalPages: 1,
    });
    renderPage();
    fireEvent.click(await screen.findByTestId('export-refunds-download'));

    await waitFor(() => expect(mockGetFiles).toHaveBeenCalledTimes(2));
    const row = await screen.findByTestId('export-refunds-row');
    await waitFor(() => {
      expect(within(row).getByTestId('export-refunds-downloaded')).toBeInTheDocument();
      expect(within(row).getByText(/15\/12\/2026.*15:40/)).toBeInTheDocument();
    });
  });

  test('does not infer downloaded status from the download response for support users', async () => {
    mockUseIDPayUser.mockReturnValue({ org_role: 'support' });
    mockGetFiles.mockResolvedValue({ refundExports: [files[0]], totalElements: 1, totalPages: 1 });
    mockDownload.mockResolvedValueOnce({
      url: 'https://storage.example/refund.txt',
      status: RefundExportDtoStatusEnum.NOT_DOWNLOADED,
      firstDownloadDate: '2026-12-18T10:00:00Z',
    });
    renderPage();
    fireEvent.click(await screen.findByTestId('export-refunds-download'));

    await waitFor(() => expect(mockGetFiles).toHaveBeenCalledTimes(2));
    expect(screen.queryByTestId('export-refunds-downloaded')).not.toBeInTheDocument();
    expect(screen.getByText('-')).toBeInTheDocument();
    expect(mockDownloadCsv).toHaveBeenCalledTimes(1);
  });

  test('does not change table metadata while waiting for the refreshed list', async () => {
    mockGetFiles.mockResolvedValueOnce({ refundExports: [files[0]], totalElements: 1, totalPages: 1 });
    mockGetFiles.mockReturnValueOnce(new Promise(() => undefined));
    const { unmount } = renderPage();
    fireEvent.click(await screen.findByTestId('export-refunds-download'));

    await waitFor(() => expect(mockGetFiles).toHaveBeenCalledTimes(2));
    expect(mockDownloadCsv).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('export-refunds-downloaded')).not.toBeInTheDocument();
    expect(screen.getByText('-')).toBeInTheDocument();
    unmount();
  });

  test('reports list refresh failures without simulating a successful metadata update', async () => {
    mockGetFiles.mockResolvedValueOnce({ refundExports: [files[0]], totalElements: 1, totalPages: 1 });
    mockGetFiles.mockRejectedValueOnce(new Error('refresh failed'));
    renderPage();
    fireEvent.click(await screen.findByTestId('export-refunds-download'));

    await waitFor(() =>
      expect(mockSetAlert).toHaveBeenCalledWith(
        expect.objectContaining({ text: 'errors.getDataDescription', severity: 'error' })
      )
    );
    expect(mockDownloadCsv).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('export-refunds-downloaded')).not.toBeInTheDocument();
  });

  test('preserves the first download date across repeated downloads when the list is unchanged', async () => {
    mockGetFiles.mockResolvedValue({ refundExports: [files[1]], totalElements: 1, totalPages: 1 });
    renderPage();
    fireEvent.click(await screen.findByTestId('export-refunds-download'));
    await waitFor(() => expect(mockGetFiles).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByTestId('export-refunds-download'));
    await waitFor(() => expect(mockGetFiles).toHaveBeenCalledTimes(3));

    expect(mockDownload).toHaveBeenCalledTimes(2);
    expect(screen.getByText(/15\/12\/2026.*15:40/)).toBeInTheDocument();
  });

  test('shows alert on download failure', async () => {
    mockDownload.mockRejectedValueOnce(new Error('boom'));
    renderPage();
    await waitFor(() => expect(screen.getAllByTestId('export-refunds-download')).toHaveLength(2));
    fireEvent.click(screen.getAllByTestId('export-refunds-download')[0]);
    await waitFor(() =>
      expect(mockSetAlert).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }))
    );
  });

  test('shows alert when the API response does not contain a download URL', async () => {
    mockDownload.mockResolvedValueOnce({});
    renderPage();
    await waitFor(() => expect(screen.getAllByTestId('export-refunds-download')).toHaveLength(2));
    fireEvent.click(screen.getAllByTestId('export-refunds-download')[0]);
    await waitFor(() =>
      expect(mockSetAlert).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }))
    );
  });

  test('shows empty state and alert on list failure', async () => {
    mockGetFiles.mockRejectedValueOnce(new Error('boom'));
    renderPage();
    await waitFor(() => expect(screen.getByTestId('export-refunds-empty')).toBeInTheDocument());
    expect(mockSetAlert).toHaveBeenCalled();
  });

  test('does not show a list error after the page is unmounted', async () => {
    let rejectRequest: ((reason: Error) => void) | undefined;
    const request = new Promise((_resolve, reject) => {
      rejectRequest = reject;
    });
    mockGetFiles.mockReturnValueOnce(request);
    const { unmount } = renderPage();
    unmount();

    if (!rejectRequest) {
      throw new Error('The export list request was not started');
    }

    await act(async () => {
      rejectRequest(new Error('request failed'));
      await request.catch(() => undefined);
    });

    expect(mockSetAlert).not.toHaveBeenCalled();
  });

  test('shows empty state when the API returns no exports', async () => {
    mockGetFiles.mockResolvedValueOnce({ refundExports: [], totalElements: 0, totalPages: 0 });
    renderPage();
    await waitFor(() => expect(screen.getByTestId('export-refunds-empty')).toBeInTheDocument());
  });

  test('uses defaults when the API response omits export fields', async () => {
    mockGetFiles.mockResolvedValueOnce({});
    renderPage();

    await waitFor(() => expect(screen.getByTestId('export-refunds-empty')).toBeInTheDocument());
    expect(mockSetAlert).not.toHaveBeenCalled();
  });

  test('renders fallback values but reports an error for incomplete download metadata', async () => {
    mockGetFiles.mockResolvedValueOnce({
      refundExports: [
        {
          id: undefined,
          fileName: undefined,
          creationDate: 'invalid-date',
          firstDownloadDate: null,
          numberOfBatches: undefined,
          refundAmountCents: undefined,
        },
      ],
      totalElements: 1,
      totalPages: 1,
    });
    mockDownload.mockResolvedValueOnce({ url: 'https://storage.example/refund.txt' });
    renderPage();

    const row = await screen.findByTestId('export-refunds-row');
    expect(row).toHaveTextContent('invalid-date');
    expect(within(row).getAllByText('-')).toHaveLength(4);

    fireEvent.click(screen.getByTestId('export-refunds-download'));
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockDownloadCsv).not.toHaveBeenCalled();
    expect(mockSetAlert).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });

  test.each([
    { id: undefined },
    { id: '' },
    { id: '   ' },
    { fileName: undefined },
    { fileName: '' },
    { fileName: '   ' },
  ])('does not download an export with invalid metadata: %o', async (metadata) => {
    mockGetFiles.mockResolvedValueOnce({
      refundExports: [{ ...files[0], ...metadata }],
      totalElements: 1,
      totalPages: 1,
    });
    renderPage();
    fireEvent.click(await screen.findByTestId('export-refunds-download'));
    expect(mockDownload).not.toHaveBeenCalled();
    expect(mockDownloadCsv).not.toHaveBeenCalled();
    expect(mockSetAlert).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });

  test('changes page, returns to the previous page, and resets pagination when page size changes', async () => {
    const paginatedFiles = Array.from({ length: 11 }, (_, index) => ({
      ...files[0],
      id: `export-${index}`,
    }));
    mockGetFiles.mockResolvedValue({
      refundExports: paginatedFiles,
      totalElements: 11,
      totalPages: 2,
    });
    renderPage();
    await waitFor(() => expect(mockGetFiles).toHaveBeenCalledWith('init-1', 0, 10));

    fireEvent.click(screen.getByTestId('export-refunds-prev'));
    expect(mockGetFiles).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('export-refunds-next'));
    await waitFor(() => expect(mockGetFiles).toHaveBeenCalledWith('init-1', 1, 10));
    expect(screen.getByText('11–11 di 11')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('export-refunds-next'));
    expect(mockGetFiles).toHaveBeenCalledTimes(2);

    fireEvent.click(screen.getByTestId('export-refunds-prev'));
    await waitFor(() => expect(mockGetFiles).toHaveBeenCalledTimes(3));
    expect(screen.getByText('1–10 di 11')).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole('combobox'));
    fireEvent.click(await screen.findByRole('option', { name: '25' }));
    await waitFor(() => expect(mockGetFiles).toHaveBeenCalledWith('init-1', 0, 25));
  });

  test('redirects when the section is not enabled for the initiative', async () => {
    config.enabledInitiativeIds = ['another-initiative'];
    renderPage('Altra iniziativa');
    await waitFor(() => expect(screen.getByTestId('home')).toBeInTheDocument());
    expect(mockGetFiles).not.toHaveBeenCalled();
  });

  test.each(['Bonus Decoder', 'Bonus Decoder Test', 'Decoder'])(
    'does not enable an unconfigured initiative based on its name: %s',
    async (name) => {
      config.enabledInitiativeIds = ['another-initiative'];
      renderPage(name);
      expect(await screen.findByTestId('home')).toBeInTheDocument();
      expect(mockGetFiles).not.toHaveBeenCalled();
    }
  );

  test('enables a configured initiative regardless of its name', async () => {
    renderPage('Altra iniziativa');
    expect(await screen.findAllByTestId('export-refunds-row')).toHaveLength(2);
  });

  test('redirects even Bonus Decoder when the initiative is explicitly disabled', async () => {
    config.disabledInitiativeIds = ['init-1'];
    renderPage();
    expect(await screen.findByTestId('home')).toBeInTheDocument();
    expect(mockGetFiles).not.toHaveBeenCalled();
  });

  test('redirects on direct access when role restrictions exclude the user', async () => {
    config.roles.enabled = true;
    mockUseIDPayUser.mockReturnValue({ org_role: 'support' });
    renderPage();
    expect(await screen.findByTestId('home')).toBeInTheDocument();
    expect(mockGetFiles).not.toHaveBeenCalled();
  });

  test.each(['operator1', 'operator2', 'operator3'])(
    'allows direct access for configured roles when restrictions are enabled: %s',
    async (role) => {
      config.roles.enabled = true;
      mockUseIDPayUser.mockReturnValue({ org_role: role });
      renderPage();
      expect(await screen.findAllByTestId('export-refunds-row')).toHaveLength(2);
    }
  );

  test('waits for initiatives before requesting export files', async () => {
    const { store } = renderPage(null);
    expect(mockGetFiles).not.toHaveBeenCalled();
    expect(screen.queryByTestId('home')).not.toBeInTheDocument();

    act(() => {
      store.dispatch(
        setInitiativeSummaryList([{ initiativeId: 'init-1', initiativeName: 'Bonus Decoder' }])
      );
    });

    await waitFor(() => expect(mockGetFiles).toHaveBeenCalledWith('init-1', 0, 10));
    expect(await screen.findAllByTestId('export-refunds-row')).toHaveLength(2);
  });

  test('does not request export files when loaded initiatives disable the section', async () => {
    config.enabledInitiativeIds = ['another-initiative'];
    const { store } = renderPage(null);
    act(() => {
      store.dispatch(
        setInitiativeSummaryList([{ initiativeId: 'init-1', initiativeName: 'Altra iniziativa' }])
      );
    });

    expect(await screen.findByTestId('home')).toBeInTheDocument();
    expect(mockGetFiles).not.toHaveBeenCalled();
  });

  test('does not request export files when the initiative list is empty', async () => {
    const { store } = renderPage(null);
    act(() => {
      store.dispatch(setInitiativeSummaryList([]));
    });

    expect(await screen.findByTestId('home')).toBeInTheDocument();
    expect(mockGetFiles).not.toHaveBeenCalled();
  });
});

describe('isExportRefundsEnabled', () => {
  test('is disabled for unknown initiatives', () => {
    expect(isExportRefundsEnabled('x')).toBe(false);
  });
});
