import { exportRefundsConfig as config, isExportRefundsEnabled } from '../exportRefunds';

jest.mock('../exportRefunds.json', () => ({
  enabledInitiativeIds: ['enabled-initiative'],
  disabledInitiativeIds: ['disabled-initiative'],
  roles: {
    enabled: false,
    allowedOrgRoles: ['operator1', 'operator2', 'operator3'],
  },
}));

describe('export refunds initiative matching', () => {
  beforeEach(() => {
    config.enabledInitiativeIds = ['enabled-initiative'];
    config.roles.enabled = false;
    config.disabledInitiativeIds = ['disabled-initiative'];
  });

  test('enables initiatives listed in the configuration', () => {
    expect(isExportRefundsEnabled('enabled-initiative')).toBe(true);
  });

  test('does not enable initiatives outside the configured ID list', () => {
    expect(isExportRefundsEnabled('other-initiative')).toBe(false);
  });

  test('explicit initiative exclusions override ID-based enablement', () => {
    expect(isExportRefundsEnabled('disabled-initiative')).toBe(false);
    config.disabledInitiativeIds.push('enabled-initiative');
    expect(isExportRefundsEnabled('enabled-initiative')).toBe(false);
  });

  test('disables the section for every initiative when the ID list is empty', () => {
    config.enabledInitiativeIds = [];
    expect(isExportRefundsEnabled('enabled-initiative')).toBe(false);
    expect(isExportRefundsEnabled('other-initiative')).toBe(false);
  });

  test.each(['operator1', 'operator2', 'operator3', 'support', 'admin', undefined])(
    'allows every role while role restrictions are disabled: %s',
    (role) => {
      expect(isExportRefundsEnabled('enabled-initiative', role)).toBe(true);
    }
  );

  test.each(['operator1', 'operator2', 'operator3'])(
    'allows configured roles when role restrictions are enabled: %s',
    (role) => {
      config.roles.enabled = true;
      expect(isExportRefundsEnabled('enabled-initiative', role)).toBe(true);
      expect(isExportRefundsEnabled('unknown-initiative', role)).toBe(false);
    }
  );

  test.each(['support', 'admin', undefined])(
    'rejects unconfigured roles when role restrictions are enabled: %s',
    (role) => {
      config.roles.enabled = true;
      expect(isExportRefundsEnabled('enabled-initiative', role)).toBe(false);
    }
  );

  test.each([undefined, '', 'other-initiative'])('does not enable an unconfigured initiative: %s', (initiativeId) => {
    expect(isExportRefundsEnabled(initiativeId)).toBe(false);
  });
});
