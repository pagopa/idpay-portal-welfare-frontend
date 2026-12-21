import { isDecoderInitiative } from '../pages/initiativeRefundsMerchants/model/refundChecks';
import config from './exportRefunds.json';

export const isExportRefundsEnabled = (initiativeId?: string, initiativeName?: string) =>
  (config.enabledInitiativeIds as Array<string>).includes(initiativeId ?? '') ||
  isDecoderInitiative(initiativeName ?? '');
