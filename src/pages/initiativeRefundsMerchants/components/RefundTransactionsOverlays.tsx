import { getMinimumChecksPercentage } from '../model/refundChecks';

import { ChecksErrorDTO } from '../../../api/generated/merchants/apiClient';
import { ReasonsObject, RefundsDrawerData } from '../model/types';
import ApproveConfirmModal from './ApproveConfirmModal';
import RefundReasonModal from './RefundReasonModal';
import RefundsTransactionsDrawer from './RefundsTransactionsDrawer';
import { RoleConfirmModal } from './RoleConfirmModal';
import { RoleErrorModal } from './RoleErrorModal';

type Props = {
  minimumChecksPercentage?: number;
  isApplianceInitiative?: boolean;
  isDecoderInitiative?: boolean;
  openDrawer: boolean;
  handleCloseDrawer: () => void;
  selectedTransaction: RefundsDrawerData | null;
  downloadInvoice: (
    pointOfSaleId: string | any,
    transactionId: string | any,
    invoiceFileName: string | any,
    isDownload?: boolean
  ) => void;
  formatDate: (d?: string) => string;
  closeAfter: (fn: Promise<any>) => Promise<any>;
  handleRefundAction: (
    action: 'approve' | 'suspend' | 'reject',
    trxIds: Array<string>,
    reasons?: ReasonsObject,
    checksError?: ChecksErrorDTO
  ) => Promise<any>;
  disabled: boolean;
  editChecksDisabled: boolean;
  reasonModal: { open: boolean; type: 'reject' | 'suspend' | null };
  setReasonModal: (value: { open: boolean; type: 'reject' | 'suspend' | null }) => void;
  selectedRowsSize: number;
  selectedRows: Set<string>;
  approveModal: boolean;
  setApproveModal: (value: boolean) => void;
  approve: () => Promise<any>;
  batchModalOpen: boolean;
  batchAssigneeLevel: 'L1' | 'L2' | 'L3';
  isEmptyBatch?: boolean;
  setBatchModalOpen: (value: boolean) => void;
  handleBatchStatus: () => void;
  batchErrorOpen: boolean;
  setBatchErrorOpen: (value: boolean) => void;
};

const RefundTransactionsOverlays = ({
  minimumChecksPercentage = getMinimumChecksPercentage(''),
  isApplianceInitiative = false,
  isDecoderInitiative = false,
  openDrawer,
  handleCloseDrawer,
  selectedTransaction,
  downloadInvoice,
  formatDate,
  closeAfter,
  handleRefundAction,
  disabled,
  editChecksDisabled,
  reasonModal,
  setReasonModal,
  selectedRowsSize,
  selectedRows,
  approveModal,
  setApproveModal,
  approve,
  batchModalOpen,
  batchAssigneeLevel,
  isEmptyBatch = false,
  setBatchModalOpen,
  handleBatchStatus,
  batchErrorOpen,
  setBatchErrorOpen,
}: Props) => (
  <>
    <RefundsTransactionsDrawer
      isApplianceInitiative={isApplianceInitiative}
      isDecoderInitiative={isDecoderInitiative}
      open={openDrawer}
      onClose={handleCloseDrawer}
      data={selectedTransaction}
      download={downloadInvoice}
      formatDate={formatDate}
      onApprove={(trxId) => closeAfter(handleRefundAction('approve', [trxId]))}
      onSuspend={(trxId, reasons, checksError) => closeAfter(handleRefundAction('suspend', [trxId], reasons, checksError))}
      onReject={(trxId, reasons, checksError) => closeAfter(handleRefundAction('reject', [trxId], reasons, checksError))}
      disabled={disabled}
      editChecksDisabled={editChecksDisabled}
    />

    <RefundReasonModal
      isApplianceInitiative={isApplianceInitiative}
      open={reasonModal.open}
      type={(reasonModal.type ?? 'reject') as 'reject' | 'suspend'}
      count={selectedRowsSize}
      onClose={() => setReasonModal({ open: false, type: null })}
      onConfirm={async (reasons, checksError) => {
        if (!reasonModal.type) {
          return;
        }
        await handleRefundAction(reasonModal.type, [...selectedRows], reasons, checksError);
        setReasonModal({ open: false, type: null });
      }}
    />

    <ApproveConfirmModal
      open={approveModal}
      count={selectedRowsSize}
      onClose={() => setApproveModal(false)}
      onConfirm={() => {
        void approve();
        setApproveModal(false);
      }}
    />

    <RoleConfirmModal
      open={batchModalOpen}
      role={batchAssigneeLevel}
      minimumChecksPercentage={minimumChecksPercentage}
      isEmptyBatch={isEmptyBatch}
      onClose={() => setBatchModalOpen(false)}
      onConfirm={handleBatchStatus}
    />

    <RoleErrorModal minimumChecksPercentage={minimumChecksPercentage} open={batchErrorOpen} onClose={() => setBatchErrorOpen(false)} />
  </>
);

export default RefundTransactionsOverlays;
