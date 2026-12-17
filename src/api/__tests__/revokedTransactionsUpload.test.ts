import { Api, HttpClient, UploadFileProcessingRequestRequestTypeEnum } from '../generated/merchants/apiClient';

test('serializes the revoked CSV as a binary multipart file with its original name and contents', async () => {
  const http = new HttpClient();
  const api = new Api(http);
  const request = jest.spyOn(http.instance, 'request').mockResolvedValue({ data: { status: 'IN_PROCESS' } });
  const content = 'IdTransazione;IdEsercente;CodiceVoucher\ntransaction;merchant;voucher';
  const file = new File([content], 'transactions.csv', { type: 'text/csv' });

  await api.initiatives.uploadFileProcessingRequest(
    { initiativeId: 'decoder' },
    { requestType: UploadFileProcessingRequestRequestTypeEnum.TRANSACTIONS_REVOKE, file }
  );

  const config = request.mock.calls[0][0];
  expect(config.url).toBe('/initiatives/decoder/file-processing-requests');
  expect(config.method).toBe('POST');
  expect(config.data).toBeInstanceOf(FormData);
  const payload = config.data as FormData;
  expect(payload.get('requestType')).toBe('TRANSACTIONS_REVOKE');
  const uploadedFile = payload.get('file') as File;
  expect(uploadedFile).toBeInstanceOf(File);
  expect(uploadedFile.name).toBe(file.name);
  expect(uploadedFile.size).toBe(file.size);
  const uploadedContent = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(uploadedFile);
  });
  expect(uploadedContent).toBe(content);
});
