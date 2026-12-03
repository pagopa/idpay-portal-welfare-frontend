import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route } from 'react-router-dom';
import InitiativeRevokedTransactionsPage from '../InitiativeRevokedTransactionsPage';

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
    expect(headers).toEqual(['CodiceVoucher', 'IdTransazione', 'IdEsercente']);
    expect(example).toHaveLength(headers.length);
    expect(example[2]).toBeTruthy();
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:revoked-transactions-template');
  });

  test('offers the CSV template and keeps history empty after selecting or dropping a file', () => {
    renderPage();
    const downloadLink = screen.getByRole('link', { name: 'Scarica il file di esempio' });
    expect(downloadLink).toHaveAttribute('href', 'blob:revoked-transactions-template');
    expect(downloadLink).toHaveAttribute('download', 'Decadute_template.csv');
    const input = screen.getByLabelText('Seleziona elenco transazioni decadute');
    const file = new File(['CodiceVoucher;IdTransazione;IdEsercente'], 'transazioni.csv');
    fireEvent.change(input, { target: { files: [file] } });
    fireEvent.drop(input.closest('label') as HTMLLabelElement, {
      dataTransfer: { files: [file] },
    });
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByText('transazioni.csv')).not.toBeInTheDocument();
    expect(
      screen.getByText('Non sono ancora state segnalate delle transazioni decadute.')
    ).toBeInTheDocument();
  });

  test('shows the loading preview', () => {
    renderPage('?preview=loading');
    expect(screen.getByRole('status', { name: 'Caricamento in corso' })).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  test('shows the static history preview', () => {
    renderPage('?preview=history');
    expect(screen.getByRole('table', { name: 'Storico caricamenti' })).toHaveTextContent(
      'Decadute_3001.csv'
    );
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});
