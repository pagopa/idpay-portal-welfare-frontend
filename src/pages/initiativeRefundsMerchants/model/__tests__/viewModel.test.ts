import {
  buildRefundBatchesBindings,
  buildRefundTransactionsBindings,
} from '../viewModel';

const t = (key: string) => key;

const getBatchesVm = (overrides?: Record<string, unknown>) => ({
  draftName: '',
  setDraftName: jest.fn(),
  draftPeriod: '',
  setDraftPeriod: jest.fn(),
  draftStatus: '',
  setDraftStatus: jest.fn(),
  draftAssignee: '',
  setDraftAssignee: jest.fn(),
  businessNameList: [],
  periodList: [],
  isFilterDisabled: false,
  applyFilters: jest.fn(),
  clearFilters: jest.fn(),
  assigneeFilter: '',
  nameFilter: '',
  periodFilter: '',
  statusFilter: '',
  rows: [],
  totalElements: 0,
  dateSort: '',
  toggleDateSort: jest.fn(),
  openBatchDetails: jest.fn(),
  pageSize: 10,
  setPageSize: jest.fn(),
  start: 1,
  end: 1,
  page: 0,
  setPage: jest.fn(),
  totalPages: 1,
  ...overrides,
});

const getTransactionsVm = (overrides?: Record<string, unknown>) => ({
  t,
  id: 'initiative-id',
  batch: {
    id: 'batch-id',
    businessName: 'Biz',
    assigneeLevel: 'L2',
    numberOfTransactions: 100,
    numberOfTransactionsElaborated: 50,
  },
  role: 'operator_l2',
  batchActionDisabled: false,
  transactionActionsDisabled: false,
  editChecksDisabled: false,
  selectedRows: new Set<string>(['trx-1']),
  lockedStatus: null,
  setApproveModal: jest.fn(),
  setReasonModal: jest.fn(),
  setBatchModalOpen: jest.fn(),
  getCsv: jest.fn(),
  formattedPeriod: 'period',
  iban: 'IT00',
  checksPercentage: '10% / 100%',
  refundRequestDate: jest.fn(() => 'date'),
  getStatusLabel: jest.fn(() => 'label'),
  getStatusColor: jest.fn(() => 'default'),
  buildStatusChipSx: jest.fn(() => ({})),
  posList: [],
  draftPosFilter: '',
  setDraftPosFilter: jest.fn(),
  draftStatusFilter: '',
  setDraftStatusFilter: jest.fn(),
  mapTransactionStatus: jest.fn(() => ({ label: 'toCheck', color: 'default' })),
  draftSearchType: '',
  setDraftSearchType: jest.fn(),
  setDraftSearchValue: jest.fn(),
  draftSearchValue: '',
  handleSearchValueChange: jest.fn(),
  isFilterDisabled: false,
  handleFilterClick: jest.fn(),
  posFilter: '',
  statusFilter: '',
  searchValue: '',
  searchType: '',
  handleRemoveFilters: jest.fn(),
  rows: [],
  totalElements: 0,
  disabled: false,
  sameStatusRows: [],
  allSameStatusSelected: false,
  handleHeaderCheckbox: jest.fn(),
  dateSort: '',
  toggleDateSort: jest.fn(),
  handleRowCheckbox: jest.fn(),
  downloadInvoice: jest.fn(),
  handleOpenDrawer: jest.fn(),
  pageSize: 10,
  setPageSize: jest.fn(),
  start: 1,
  end: 1,
  page: 0,
  setPage: jest.fn(),
  totalPages: 1,
  openDrawer: false,
  handleCloseDrawer: jest.fn(),
  selectedTransaction: null,
  formatDate: jest.fn((d?: string) => d || '-'),
  closeAfter: jest.fn((p: Promise<unknown>) => p),
  handleRefundAction: jest.fn(() => Promise.resolve()),
  reasonModal: { open: false, type: null as 'reject' | 'suspend' | null },
  approveModal: false,
  approve: jest.fn(() => Promise.resolve()),
  batchModalOpen: false,
  handleBatchStatus: jest.fn(),
  batchErrorOpen: false,
  setBatchErrorOpen: jest.fn(),
  restored: true,
  ...overrides,
});

describe('viewModel bindings', () => {
  test('buildRefundBatchesBindings maps fields and computes hasAppliedFilters false', () => {
    const vm = getBatchesVm();
    const result = buildRefundBatchesBindings(vm as any, t);

    expect(result.filtersBarProps.t).toBe(t);
    expect(result.filtersBarProps.draftName).toBe(vm.draftName);
    expect(result.filtersBarProps.draftPeriod).toBe(vm.draftPeriod);
    expect(result.filtersBarProps.draftStatus).toBe(vm.draftStatus);
    expect(result.filtersBarProps.draftAssignee).toBe(vm.draftAssignee);
    expect(result.filtersBarProps.businessNameList).toBe(vm.businessNameList);
    expect(result.filtersBarProps.periodList).toBe(vm.periodList);
    expect(result.filtersBarProps.hasAppliedFilters).toBe(false);
    expect(result.filtersBarProps.applyFilters).toBe(vm.applyFilters);
    expect(result.tableProps.rows).toBe(vm.rows);
    expect(result.tableProps.totalElements).toBe(vm.totalElements);
    expect(result.tableProps.pageSize).toBe(vm.pageSize);
    expect(result.tableProps.start).toBe(vm.start);
    expect(result.tableProps.end).toBe(vm.end);
    expect(result.tableProps.page).toBe(vm.page);
    expect(result.tableProps.openBatchDetails).toBe(vm.openBatchDetails);
    expect(result.tableProps.totalPages).toBe(1);
  });

  test('buildRefundBatchesBindings computes hasAppliedFilters true', () => {
    const vm = getBatchesVm({ statusFilter: 'APPROVED' });
    const result = buildRefundBatchesBindings(vm as any, t);

    expect(result.filtersBarProps.hasAppliedFilters).toBe(true);
  });

  test('buildRefundTransactionsBindings maps props and computes hasAppliedFilters false', () => {
    const vm = getTransactionsVm();
    const result = buildRefundTransactionsBindings(vm as any, 'initiative-name');

    expect(result.breadcrumbsProps.initiativeName).toBe('initiative-name');
    expect(result.breadcrumbsProps.initiativeId).toBe('initiative-id');
    expect(result.breadcrumbsProps.businessName).toBe('Biz');
    expect(result.headerProps.role).toBe('operator_l2');
    expect(result.headerProps.actionsDisabled).toBe(false);
    expect(result.headerProps.selectedRowsSize).toBe(1);
    expect(result.headerProps.lockedStatus).toBe(null);
    expect(result.summaryProps.formattedPeriod).toBe('period');
    expect(result.summaryProps.iban).toBe('IT00');
    expect(result.summaryProps.checksPercentage).toBe('10% / 100%');
    expect(result.filtersBarProps.posList).toBe(vm.posList);
    expect(result.filtersBarProps.isDecoderInitiative).toBe(false);
    expect(result.filtersBarProps.hasAppliedFilters).toBe(false);
    expect(result.tableProps.rows).toBe(vm.rows);
    expect(result.tableProps.isDecoderInitiative).toBe(false);
    expect(result.tableProps.sameStatusRowsLength).toBe(0);
    expect(result.tableProps.disabled).toBe(false);
    expect(result.overlaysProps.openDrawer).toBe(false);
    expect(result.overlaysProps.isApplianceInitiative).toBe(false);
    expect(result.overlaysProps.isDecoderInitiative).toBe(false);
    expect(result.overlaysProps.approveModal).toBe(false);
    expect(result.overlaysProps.batchModalOpen).toBe(false);
    expect(result.overlaysProps.batchAssigneeLevel).toBe('L2');
    expect(result.overlaysProps.disabled).toBe(false);
    expect(result.overlaysProps.editChecksDisabled).toBe(false);
  });

  test('enables revoked-transaction UI bindings only for Bonus Decoder', () => {
    const result = buildRefundTransactionsBindings(
      getTransactionsVm() as any,
      '  BONUS decoder 2027  '
    );

    expect(result.filtersBarProps.isDecoderInitiative).toBe(true);
    expect(result.tableProps.isDecoderInitiative).toBe(true);
    expect(result.overlaysProps.isDecoderInitiative).toBe(true);
  });

  test('profiles overlays only when both appliance initiative name and ID match', () => {
    const nameOnlyResult = buildRefundTransactionsBindings(
      getTransactionsVm() as any,
      '  Bonus Elettrodomestici  ',
      'other-initiative-id'
    );
    const idOnlyResult = buildRefundTransactionsBindings(
      getTransactionsVm() as any,
      'initiative-name',
      '68dd003ccce8c534d1da22bc'
    );
    const matchingResult = buildRefundTransactionsBindings(
      getTransactionsVm() as any,
      '  Bonus Elettrodomestici  ',
      '68dd003ccce8c534d1da22bc'
    );

    expect(nameOnlyResult.overlaysProps.isApplianceInitiative).toBe(false);
    expect(idOnlyResult.overlaysProps.isApplianceInitiative).toBe(false);
    expect(matchingResult.overlaysProps.isApplianceInitiative).toBe(true);
  });

  test('buildRefundTransactionsBindings callbacks and hasAppliedFilters true', () => {
    const vm = getTransactionsVm({
      posFilter: 'pos-1',
      draftSearchType: 'trxCode',
      sameStatusRows: [{ id: 'r1' }, { id: 'r2' }],
    });
    const result = buildRefundTransactionsBindings(vm as any, 'initiative-name');

    expect(result.filtersBarProps.hasAppliedFilters).toBe(true);
    expect(result.tableProps.sameStatusRowsLength).toBe(2);

    result.headerProps.onOpenApproveModal();
    result.headerProps.onOpenSuspendModal();
    result.headerProps.onOpenRejectModal();
    result.headerProps.onOpenBatchModal();

    expect(vm.setApproveModal).toHaveBeenCalledWith(true);
    expect(vm.setReasonModal).toHaveBeenCalledWith({ open: true, type: 'suspend' });
    expect(vm.setReasonModal).toHaveBeenCalledWith({ open: true, type: 'reject' });
    expect(vm.setBatchModalOpen).toHaveBeenCalledWith(true);
  });

  test.each(['L1', 'L2', 'L3'].flatMap((level) => [
    { level, name: 'Bonus Decoder', checked: 49 },
    { level, name: 'Bonus Elettrodomestici', checked: 14 },
  ]))('shows the error directly for $level on $name below its threshold', ({ level, name, checked }) => {
    const vm = getTransactionsVm({
      role: `operator${level.slice(1)}`,
      batch: { ...getTransactionsVm().batch, assigneeLevel: level, numberOfTransactionsElaborated: checked },
    });
    const result = buildRefundTransactionsBindings(vm as any, name as string);

    result.headerProps.onOpenBatchModal();

    expect(vm.setBatchErrorOpen).toHaveBeenCalledWith(true);
    expect(vm.setBatchModalOpen).toHaveBeenCalledWith(false);
    expect(vm.setBatchModalOpen).not.toHaveBeenCalledWith(true);
    expect(vm.handleBatchStatus).not.toHaveBeenCalled();
  });

  test.each(['L1', 'L2', 'L3'].flatMap((level) => [
    { level, name: 'Bonus Decoder', checked: 50 },
    { level, name: 'Bonus Elettrodomestici', checked: 15 },
    { level, name: 'Bonus Decoder', checked: 100 },
    { level, name: 'Bonus Elettrodomestici', checked: 100 },
  ]))('opens confirmation for $level on $name at $checked percent', ({ level, name, checked }) => {
    const vm = getTransactionsVm({
      role: `operator${level.slice(1)}`,
      batch: { ...getTransactionsVm().batch, assigneeLevel: level, numberOfTransactionsElaborated: checked },
    });
    buildRefundTransactionsBindings(vm as any, name as string).headerProps.onOpenBatchModal();

    expect(vm.setBatchModalOpen).toHaveBeenCalledWith(true);
    expect(vm.setBatchErrorOpen).not.toHaveBeenCalled();
    expect(vm.handleBatchStatus).not.toHaveBeenCalled();
  });

  test('opens confirmation for an empty batch', () => {
    const vm = getTransactionsVm({
      batch: { ...getTransactionsVm().batch, numberOfTransactions: 0, numberOfTransactionsElaborated: 0 },
    });
    buildRefundTransactionsBindings(vm as any, 'Bonus Decoder').headerProps.onOpenBatchModal();
    expect(vm.setBatchModalOpen).toHaveBeenCalledWith(true);
    expect(vm.setBatchErrorOpen).not.toHaveBeenCalled();
  });

  test('does not open feedback or confirmation when validation is disabled', () => {
    const vm = getTransactionsVm({ batchActionDisabled: true });
    buildRefundTransactionsBindings(vm as any, 'Bonus Decoder').headerProps.onOpenBatchModal();
    expect(vm.setBatchModalOpen).not.toHaveBeenCalled();
    expect(vm.setBatchErrorOpen).not.toHaveBeenCalled();
  });

  test('marks header and drawer as read only when support actions are disabled', () => {
    const result = buildRefundTransactionsBindings(
      getTransactionsVm({
        batchActionDisabled: true,
        transactionActionsDisabled: true,
      }) as any,
      'initiative-name'
    );

    expect(result.headerProps.actionsDisabled).toBe(true);
    expect(result.overlaysProps.disabled).toBe(true);
  });
});
 test.each([['Bonus Decoder', 50], ['  BONUS DECODER  ', 50], ['Bonus Decoder Test Open', 50], ['Bonus Decoder Test Closed', 50], ['Bonus Elettrodomestici', 15], ['Other', 15]])('uses the correct checks threshold for %s', (name, percentage) => {
  const result = buildRefundTransactionsBindings(getTransactionsVm() as any, name as string);
  expect(result.overlaysProps.minimumChecksPercentage).toBe(percentage);
});
