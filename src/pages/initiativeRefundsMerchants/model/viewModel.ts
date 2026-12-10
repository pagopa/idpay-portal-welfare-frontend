import type {
  RefundBatchesPageViewModel,
} from '../hooks/useRefundBatchesPage';
import type {
  RefundTransactionsPageViewModel,
} from '../hooks/useRefundTransactionsPage';
import {
  getMinimumChecksPercentage,
  hasMinimumBatchChecks,
  isDecoderInitiative as isDecoderBonusInitiative,
} from './refundChecks';

type Translate = (key: string) => string;

const APPLIANCE_BONUS_INITIATIVE_NAME = 'bonus elettrodomestici';
const APPLIANCE_BONUS_INITIATIVE_ID = '68dd003ccce8c534d1da22bc';

const isApplianceBonusInitiative = (initiativeName: string, initiativeId?: string) =>
  initiativeName.trim().toLowerCase() === APPLIANCE_BONUS_INITIATIVE_NAME &&
  initiativeId === APPLIANCE_BONUS_INITIATIVE_ID;

export const buildRefundBatchesBindings = (
  viewModel: RefundBatchesPageViewModel,
  t: Translate
) => ({
  filtersBarProps: {
    t,
    draftName: viewModel.draftName,
    setDraftName: viewModel.setDraftName,
    draftPeriod: viewModel.draftPeriod,
    setDraftPeriod: viewModel.setDraftPeriod,
    periodList: viewModel.periodList,
    draftStatus: viewModel.draftStatus,
    setDraftStatus: viewModel.setDraftStatus,
    draftAssignee: viewModel.draftAssignee,
    setDraftAssignee: viewModel.setDraftAssignee,
    businessNameList: viewModel.businessNameList,
    isFilterDisabled: viewModel.isFilterDisabled,
    applyFilters: viewModel.applyFilters,
    clearFilters: viewModel.clearFilters,
    hasAppliedFilters: Boolean(
      viewModel.assigneeFilter ||
        viewModel.nameFilter ||
        viewModel.periodFilter ||
        viewModel.statusFilter
    ),
  },
  tableProps: {
    t,
    rows: viewModel.rows,
    totalElements: viewModel.totalElements,
    dateSort: viewModel.dateSort,
    toggleDateSort: viewModel.toggleDateSort,
    openBatchDetails: viewModel.openBatchDetails,
    pageSize: viewModel.pageSize,
    setPageSize: viewModel.setPageSize,
    start: viewModel.start,
    end: viewModel.end,
    page: viewModel.page,
    setPage: viewModel.setPage,
    totalPages: viewModel.totalPages,
  },
});

export const buildRefundTransactionsBindings = (
  viewModel: RefundTransactionsReadyViewModel,
  initiativeName: string,
  initiativeId?: string
) => {
  const isDecoderInitiative = isDecoderBonusInitiative(initiativeName);

  return ({
  breadcrumbsProps: {
    t: viewModel.t,
    initiativeName,
    initiativeId: viewModel.id,
    businessName: viewModel.batch.businessName,
  },
  headerProps: {
    t: viewModel.t,
    batch: viewModel.batch,
    role: viewModel.role,
    actionsDisabled: viewModel.batchActionDisabled || viewModel.transactionActionsDisabled,
    selectedRowsSize: viewModel.selectedRows.size,
    lockedStatus: viewModel.lockedStatus,
    onOpenApproveModal: () => viewModel.setApproveModal(true),
    onOpenSuspendModal: () => viewModel.setReasonModal({ open: true, type: 'suspend' }),
    onOpenRejectModal: () => viewModel.setReasonModal({ open: true, type: 'reject' }),
    onOpenBatchModal: () => {
      if (viewModel.batchActionDisabled) {
        return;
      }
      if (!hasMinimumBatchChecks(viewModel.batch, getMinimumChecksPercentage(initiativeName))) {
        viewModel.setBatchModalOpen(false);
        viewModel.setBatchErrorOpen(true);
        return;
      }
      viewModel.setBatchModalOpen(true);
    },
    onGetCsv: viewModel.getCsv,
  },
  summaryProps: {
    t: viewModel.t,
    batch: viewModel.batch,
    formattedPeriod: viewModel.formattedPeriod,
    iban: viewModel.iban,
    checksPercentage: viewModel.checksPercentage,
    refundRequestDate: viewModel.refundRequestDate,
    getStatusLabel: viewModel.getStatusLabel,
    getStatusColor: viewModel.getStatusColor,
    buildStatusChipSx: viewModel.buildStatusChipSx,
  },
  filtersBarProps: {
    t: viewModel.t,
    isDecoderInitiative,
    posList: viewModel.posList,
    draftPosFilter: viewModel.draftPosFilter,
    setDraftPosFilter: viewModel.setDraftPosFilter,
    draftStatusFilter: viewModel.draftStatusFilter,
    setDraftStatusFilter: viewModel.setDraftStatusFilter,
    mapTransactionStatus: viewModel.mapTransactionStatus,
    draftSearchType: viewModel.draftSearchType,
    setDraftSearchType: viewModel.setDraftSearchType,
    setDraftSearchValue: viewModel.setDraftSearchValue,
    draftSearchValue: viewModel.draftSearchValue,
    handleSearchValueChange: viewModel.handleSearchValueChange,
    isFilterDisabled: viewModel.isFilterDisabled,
    handleFilterClick: viewModel.handleFilterClick,
    handleRemoveFilters: viewModel.handleRemoveFilters,
    hasAppliedFilters: Boolean(
      viewModel.posFilter ||
        viewModel.statusFilter ||
        viewModel.searchValue ||
        viewModel.searchType ||
        viewModel.draftSearchType
    ),
  },
  tableProps: {
    t: viewModel.t,
    isDecoderInitiative,
    rows: viewModel.rows,
    totalElements: viewModel.totalElements,
    lockedStatus: viewModel.lockedStatus,
    sameStatusRowsLength: viewModel.sameStatusRows.length,
    disabled: viewModel.disabled,
    allSameStatusSelected: viewModel.allSameStatusSelected,
    handleHeaderCheckbox: viewModel.handleHeaderCheckbox,
    dateSort: viewModel.dateSort,
    toggleDateSort: viewModel.toggleDateSort,
    selectedRows: viewModel.selectedRows,
    handleRowCheckbox: viewModel.handleRowCheckbox,
    downloadInvoice: viewModel.downloadInvoice,
    posList: viewModel.posList,
    handleOpenDrawer: viewModel.handleOpenDrawer,
    pageSize: viewModel.pageSize,
    setPageSize: viewModel.setPageSize,
    start: viewModel.start,
    end: viewModel.end,
    page: viewModel.page,
    setPage: viewModel.setPage,
    totalPages: viewModel.totalPages,
  },
  overlaysProps: {
    minimumChecksPercentage: getMinimumChecksPercentage(initiativeName),
    isApplianceInitiative: isApplianceBonusInitiative(initiativeName, initiativeId),
    isDecoderInitiative,
    openDrawer: viewModel.openDrawer,
    handleCloseDrawer: viewModel.handleCloseDrawer,
    selectedTransaction: viewModel.selectedTransaction,
    downloadInvoice: viewModel.downloadInvoice,
    formatDate: viewModel.formatDate,
    closeAfter: viewModel.closeAfter,
    handleRefundAction: viewModel.handleRefundAction,
    disabled: viewModel.disabled || viewModel.transactionActionsDisabled,
    editChecksDisabled: viewModel.editChecksDisabled,
    reasonModal: viewModel.reasonModal,
    setReasonModal: viewModel.setReasonModal,
    selectedRowsSize: viewModel.selectedRows.size,
    selectedRows: viewModel.selectedRows,
    approveModal: viewModel.approveModal,
    setApproveModal: viewModel.setApproveModal,
    approve: viewModel.approve,
    batchModalOpen: viewModel.batchModalOpen,
    batchAssigneeLevel: viewModel.batch.assigneeLevel,
    isEmptyBatch: viewModel.batch.numberOfTransactions === 0,
    setBatchModalOpen: viewModel.setBatchModalOpen,
    handleBatchStatus: viewModel.handleBatchStatus,
    batchErrorOpen: viewModel.batchErrorOpen,
    setBatchErrorOpen: viewModel.setBatchErrorOpen,
  },
  });
};

export type RefundTransactionsReadyViewModel = RefundTransactionsPageViewModel & {
  batch: NonNullable<RefundTransactionsPageViewModel['batch']>;
  restored: true;
};
