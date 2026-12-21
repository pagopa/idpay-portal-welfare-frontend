import { isExportRefundsEnabled } from '../exportRefunds';

jest.mock('../exportRefunds.json', () => ({
  enabledInitiativeIds: ['enabled-initiative'],
}));

describe('export refunds initiative matching', () => {
  test('enables initiatives listed in the configuration', () => {
    expect(isExportRefundsEnabled('enabled-initiative', 'Other initiative')).toBe(true);
  });

  test('enables Bonus Decoder initiatives by name', () => {
    expect(isExportRefundsEnabled('other-initiative', 'Bonus Decoder')).toBe(true);
  });

  test.each([
    [undefined, undefined],
    ['other-initiative', 'Other initiative'],
  ])('does not enable an unconfigured initiative: %s %s', (initiativeId, initiativeName) => {
    expect(isExportRefundsEnabled(initiativeId, initiativeName)).toBe(false);
  });
});
