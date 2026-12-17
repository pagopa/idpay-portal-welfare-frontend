import { isRevokedTransactionsEnabled } from '../revokedTransactions';

describe('revoked transactions initiative matching', () => {
  test.each([
    'Bonus Decoder',
    'Bonus Decoder Test Open',
    'Bonus Decoder Test Closed',
    'Bonus Decoder Future Initiative',
    '  BONUS   decoder 2027  ',
  ])('enables %s', (name) => {
    expect(isRevokedTransactionsEnabled(undefined, name)).toBe(true);
  });

  test.each([undefined, '', 'Bonus Elettrodomestici', 'Bonus DecoderExtra', 'Other Bonus Decoder'])(
    'does not enable %s',
    (name) => {
      expect(isRevokedTransactionsEnabled(undefined, name)).toBe(false);
    }
  );
});
