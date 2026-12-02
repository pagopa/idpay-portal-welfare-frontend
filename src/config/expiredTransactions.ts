import { isDecoderInitiative } from '../pages/initiativeRefundsMerchants/model/refundChecks';
import config from './expiredTransactions.json';

export const expiredTransactionsTemplate = config.templates;

export const isExpiredTransactionsEnabled = (initiativeId?: string, initiativeName?: string) =>
  (config.enabledInitiativeIds as Array<string>).includes(initiativeId ?? '') ||
  isDecoderInitiative(initiativeName ?? '');
