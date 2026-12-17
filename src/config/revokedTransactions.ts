import { isDecoderInitiative } from '../pages/initiativeRefundsMerchants/model/refundChecks';
import config from './revokedTransactions.json';

export const revokedTransactionsTemplate = config.templates;

export const isRevokedTransactionsEnabled = (initiativeId?: string, initiativeName?: string) =>
  (config.enabledInitiativeIds as Array<string>).includes(initiativeId ?? '') ||
  isDecoderInitiative(initiativeName ?? '');
