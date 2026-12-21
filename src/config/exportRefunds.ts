import config from './exportRefunds.json';

export const exportRefundsConfig: {
  enabledInitiativeIds: Array<string>;
  disabledInitiativeIds: Array<string>;
  roles: {
    enabled: boolean;
    allowedOrgRoles: Array<string>;
  };
} = config;

export const isExportRefundsEnabled = (initiativeId?: string, orgRole?: string) =>
  !exportRefundsConfig.disabledInitiativeIds.includes(initiativeId ?? '') &&
  exportRefundsConfig.enabledInitiativeIds.includes(initiativeId ?? '') &&
  (!exportRefundsConfig.roles.enabled ||
    exportRefundsConfig.roles.allowedOrgRoles.includes(orgRole ?? ''));
