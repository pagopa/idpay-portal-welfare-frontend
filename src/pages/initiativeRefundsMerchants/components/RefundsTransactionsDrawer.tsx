/* eslint-disable complexity */
import { Drawer, Box, Typography, Chip, Tooltip } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { ButtonNaked, CopyToClipboardButton } from "@pagopa/mui-italia";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import { Download } from "@mui/icons-material";
import { RewardBatchTrxStatus } from "../../../api/generated/merchants/apiClient";
import { ReasonsObject, RefundsDrawerData } from "../model/types";
import { RefundActionButtons } from "./RefundActionButtons";
import RefundReasonModal from "./RefundReasonModal";
import ApproveConfirmModal from "./ApproveConfirmModal";
import { ReasonNotesField } from "./ReasonNotesField";

interface Props {
    open: boolean;
    isApplianceInitiative?: boolean;
    isDecoderInitiative?: boolean;
    onClose: () => void;
    data: RefundsDrawerData | null;
    download: (pointOfSaleId: string | any, transactionId: string | any, invoiceFileName: string | any, isDownload?: boolean) => void;
    formatDate: (d?: string) => string;
    onApprove: (trxId: string) => void;
    onSuspend: (trxId: string, reasons: ReasonsObject, checksError: ChecksErrorDTO) => Promise<void> | void;
    onReject: (trxId: string, reasons: ReasonsObject, checksError: ChecksErrorDTO) => Promise<void> | void;
    disabled: boolean;
    editChecksDisabled: boolean;
}

const formatCurrency = (value?: number) => {
    if (!value && value !== 0) { return "-"; }
    return (value / 100).toLocaleString("it-IT", {
        style: "currency",
        currency: "EUR",
    });
};

type ChecksErrorDTO = {
    cfError?: boolean;
    productEligibilityError?: boolean;
    disposalRaeeError?: boolean;
    priceError?: boolean;
    bonusError?: boolean;
    sellerReferenceError?: boolean;
    accountingDocumentError?: boolean;
    genericError?: boolean;
};

const CHECK_ERROR_LABELS: Record<keyof ChecksErrorDTO, string> = {
    cfError: "Codice fiscale",
    productEligibilityError: "Idoneità prodotto",
    disposalRaeeError: "Smaltimento RAEE",
    priceError: "Prezzo",
    bonusError: "Bonus",
    sellerReferenceError: "Riferimento venditore",
    accountingDocumentError: "Documento contabile",
    genericError: "Altro"
};

const ellipsisSx = {
    display: "block",
    maxWidth: "100%",
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
} as const;

const getDisplayValue = (value?: string | number | null) =>
    value === undefined || value === null || value === "" ? "-" : String(value);

const DrawerValue = ({ value, fontSize = 18, fontWeight = 600, color = "#17324D" }: {
    value?: string | number | null;
    fontSize?: number;
    fontWeight?: number;
    color?: string;
}) => {
    const displayValue = getDisplayValue(value);

    return (
        <Tooltip title={displayValue}>
            <Typography sx={{ ...ellipsisSx, flex: 1, fontSize, fontWeight, color }}>
                {displayValue}
            </Typography>
        </Tooltip>
    );
};

// eslint-disable-next-line sonarjs/cognitive-complexity
export default function RefundsTransactionsDrawer({
    open,
    isApplianceInitiative = false,
    isDecoderInitiative = false,
    onClose,
    data,
    download,
    formatDate,
    onApprove,
    onSuspend,
    onReject,
    disabled,
    editChecksDisabled,
}: Props) {
    const { t } = useTranslation();

    const [reasonModalOpen, setReasonModalOpen] = useState(false);
    const [reasonModalType, setReasonModalType] = useState<"suspend" | "reject" | null>(null);
    const [pendingTrxId, setPendingTrxId] = useState<string | null>(null);
    const [approveModalOpen, setApproveModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);

    const openReasonModal = (type: "suspend" | "reject", trxId: string, editMode?: boolean) => {
        setPendingTrxId(trxId);
        setReasonModalType(type);
        setEditMode(editMode || false);

        setReasonModalOpen(true);
    };

    const closeReasonModal = () => {
        setReasonModalOpen(false);
        setPendingTrxId(null);
        setEditMode(false);
    };

    useEffect(() => {
        // eslint-disable-next-line functional/immutable-data
        if (open) { document.body.style.overflow = "hidden"; }
        // eslint-disable-next-line functional/immutable-data
        else { document.body.style.overflow = "auto"; }
    }, [open, onClose]);

    const checksError = data?.checksError as ChecksErrorDTO | undefined;

    const activeErrors: Array<string> = checksError
        ? (Object.keys(checksError) as Array<keyof ChecksErrorDTO>)
            .filter((k) => checksError[k] === true)
            .filter((k) => k !== "disposalRaeeError" || isApplianceInitiative)
            .map((k) => CHECK_ERROR_LABELS[k])
        : [];
    const dateValue = formatDate(data?.trxChargeDate ?? "");
    const productName = getDisplayValue(data?.productName);
    const productGtin = getDisplayValue(data?.productGtin);
    const invoiceFileName = getDisplayValue(data?.invoiceFileName);
    const statusLabel = getDisplayValue(data?.statusLabel);
    const transactionActionsDisabled =
        disabled || data?.rewardBatchTrxStatus === RewardBatchTrxStatus.REVOKED;

    return (
        <Drawer
            anchor="right"
            open={open}
            onClose={onClose}
            ModalProps={{ keepMounted: true }}
            transitionDuration={300}
            PaperProps={{
                sx: {
                    width: "375px",
                    maxWidth: "100vw",
                    bgcolor: "#FFFFFF",
                    transform: open ? "translateX(0)" : "translateX(30%)",
                    transition: "transform 0.3s ease-out",
                },
            }}
        >
            <Box
                sx={{
                    px: 3,
                }}
            >
                <Typography
                    sx={{
                        fontSize: "24px",
                        fontWeight: 700,
                        color: "#17324D",
                        pr: 4,
                        pt: 7,
                        pb: 4
                    }}
                >
                    {t('pages.initiativeMerchantsTransactions.drawer.trxDetail')}
                </Typography>

                <CloseIcon
                    onClick={onClose}
                    sx={{
                        position: "absolute",
                        right: 24,
                        top: 24,
                        cursor: "pointer",
                        color: "#17324D",
                    }}
                />
            </Box>

            <Box sx={{ px: 3, pb: 4 }}>
                <Typography sx={{ fontSize: "16px", fontWeight: 400, color: "#5C6F82" }}>
                    {t('pages.initiativeMerchantsTransactions.table.dateTime')}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "flex-start", mb: 3 }}>
                    <DrawerValue value={dateValue} />
                    <CopyToClipboardButton value={dateValue} sx={{ ml: 2, mr: 0, my: 0, p: 1 }} />
                </Box>

                <Typography sx={{ fontSize: "16px", fontWeight: 400, color: "#5C6F82" }}>
                    {t(`pages.initiativeMerchantsTransactions.drawer.${isApplianceInitiative ? 'appliance' : 'product'}`)}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "flex-start", mb: 3 }}>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                        <DrawerValue value={productName} />
                        <DrawerValue value={productGtin} />
                    </Box>
                    <CopyToClipboardButton value={`${data?.productName} ${data?.productGtin}`} sx={{ ml: 2, mr: 0, my: 0, p: 1 }} />
                </Box>

                <Typography sx={{ fontSize: "16px", fontWeight: 400, color: "#5C6F82" }}>
                    {t('pages.initiativeMerchantsTransactions.drawer.productGtin')}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "flex-start", mb: 3 }}>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                        <DrawerValue value={productGtin} />
                    </Box>
                    <CopyToClipboardButton value={getDisplayValue(data?.productGtin)} sx={{ ml: 2, mr: 0, my: 0, p: 1 }} />
                </Box>

                <Typography sx={{ fontSize: "16px", fontWeight: 400, color: "#5C6F82" }}>
                    {t('pages.initiativeMerchantsTransactions.drawer.fiscalCode')}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "flex-start", mb: 3 }}>
                    <DrawerValue value={data?.fiscalCode} />
                    <CopyToClipboardButton value={getDisplayValue(data?.fiscalCode)} sx={{ ml: 2, mr: 0, my: 0, p: 1 }} />
                </Box>

                <Typography sx={{ fontSize: "16px", fontWeight: 400, color: "#5C6F82" }}>
                    {t('pages.initiativeMerchantsTransactions.drawer.idTrx')}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "flex-start", mb: 3 }}>
                    <DrawerValue value={data?.trxId} />
                    <CopyToClipboardButton value={getDisplayValue(data?.trxId)} sx={{ ml: 2, mr: 0, my: 0, p: 1 }} />
                </Box>

                <Typography sx={{ fontSize: "16px", fontWeight: 400, color: "#5C6F82" }}>
                    {t('pages.initiativeMerchantsTransactions.drawer.trxCode')}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "flex-start", mb: 3 }}>
                    <DrawerValue value={data?.trxCode} />
                    <CopyToClipboardButton value={getDisplayValue(data?.trxCode)} sx={{ ml: 2, mr: 0, my: 0, p: 1 }} />
                </Box>

                <Typography sx={{ fontSize: "16px", fontWeight: 400, color: "#5C6F82" }}>
                    {t('pages.initiativeMerchantsTransactions.drawer.effectiveAmountCents')}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "flex-start", mb: 3 }}>
                    <DrawerValue value={formatCurrency(data?.effectiveAmountCents)} />
                    <CopyToClipboardButton value={formatCurrency(data?.effectiveAmountCents)} sx={{ ml: 2, mr: 0, my: 0, p: 1 }} />
                </Box>

                <Typography sx={{ fontSize: "16px", fontWeight: 400, color: "#5C6F82" }}>
                    {t('pages.initiativeMerchantsTransactions.drawer.rewardedAmountCents')}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "flex-start", mb: 3 }}>
                    <DrawerValue value={formatCurrency(data?.rewardAmountCents)} />
                    <CopyToClipboardButton value={formatCurrency(data?.rewardAmountCents)} sx={{ ml: 2, mr: 0, my: 0, p: 1 }} />
                </Box>

                <Typography sx={{ fontSize: "16px", fontWeight: 400, color: "#5C6F82" }}>
                    {t('pages.initiativeMerchantsTransactions.drawer.authorizedAmountCents')}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "flex-start", mb: 3 }}>
                    <DrawerValue value={formatCurrency(data?.authorizedAmountCents)} />
                    <CopyToClipboardButton value={formatCurrency(data?.authorizedAmountCents)} sx={{ ml: 2, mr: 0, my: 0, p: 1 }} />
                </Box>

                <Typography sx={{ fontSize: "16px", fontWeight: 400, color: "#5C6F82" }}>
                    {t('pages.initiativeMerchantsTransactions.drawer.docNumber')}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "flex-start", mb: 3 }}>
                    <DrawerValue value={data?.invoiceDocNumber} />
                    <CopyToClipboardButton value={getDisplayValue(data?.invoiceDocNumber)} sx={{ ml: 2, mr: 0, my: 0, p: 1 }} />
                </Box>

                <Typography sx={{ fontSize: 16, fontWeight: 400, color: "#5C6F82" }}>
                    {t('pages.initiativeMerchantsTransactions.drawer.invoice')}
                </Typography>

                <Box sx={{ display: "flex", alignItems: "center", justifyContent: 'space-between', gap: 1, mb: 3, minWidth: 0 }}>
                    <Box sx={{ display: "flex", alignItems: "center", minWidth: 0, flex: 1, overflow: "hidden" }}>
                        <DescriptionOutlinedIcon
                            sx={{
                                height: 24,
                                color: "#0073E6",
                                flexShrink: 0,
                            }}
                        />

                        <Tooltip title={invoiceFileName}>
                            <Box sx={{ minWidth: 0, maxWidth: "100%" }}>
                                <ButtonNaked
                                    sx={{ ...ellipsisSx, fontSize: 18, ml: 1, textAlign: "left", justifyContent: "flex-start" }}
                                    color="primary"
                                    onClick={() => download(data?.pointOfSaleId, data?.transactionId, data?.invoiceFileName)}
                                >
                                    {invoiceFileName}
                                </ButtonNaked>
                            </Box>
                        </Tooltip>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", p: 0.5 }} onClick={() => download(data?.pointOfSaleId, data?.transactionId, data?.invoiceFileName, true)}>
                        <Download sx={{ alignSelf: 'flex-end', color: "#0073E6", height: 24, cursor: 'pointer' }} />
                    </Box>
                </Box>

                <Typography sx={{ fontSize: "16px", fontWeight: 400, color: "#5C6F82" }}>
                    {t('pages.initiativeMerchantsTransactions.table.status')}
                </Typography>
                <Tooltip title={statusLabel}>
                    <Chip
                        label={statusLabel}
                        color={data?.statusColor as any}
                        variant={
                            isDecoderInitiative && data?.rewardBatchTrxStatus === RewardBatchTrxStatus.REVOKED
                                ? "outlined"
                                : "filled"
                        }
                        sx={{
                        mb: 3,
                        mt: 1,
                        maxWidth: "100%",
                        fontWeight: 600,
                        fontSize: "14px",
                        "& .MuiChip-label": { ...ellipsisSx },
                        borderColor: isDecoderInitiative && data?.rewardBatchTrxStatus === RewardBatchTrxStatus.REVOKED
                            ? "rgba(0, 0, 0, 0.23)"
                            : "",
                        backgroundColor: isDecoderInitiative && data?.rewardBatchTrxStatus === RewardBatchTrxStatus.REVOKED
                            ? "#fff"
                            : data?.statusLabel === t('pages.initiativeMerchantsTransactions.table.toCheck') ? "#C4DCF5" : "",
                        color: data?.statusLabel === t('pages.initiativeMerchantsTransactions.table.toCheck') ? "#17324D" : ""
                        }}
                    />
                </Tooltip>

                {activeErrors.length > 0 && (
                    <Box sx={{ mb: 3 }}>
                        <Typography
                            sx={{
                                fontSize: "14px",
                                fontWeight: 700,
                                color: "#17324D",
                                textTransform: "uppercase",
                                mb: 1,
                                letterSpacing: "0.5px",
                            }}
                        >
                            {t(`pages.initiativeMerchantsTransactions.drawer.criticity`)}
                        </Typography>

                        <Box component="ul" sx={{ pl: 3, m: 0, listStyleType: "square", }}>
                            {activeErrors.map((label) => (
                                <Box
                                    component="li"
                                    key={label}
                                    sx={{
                                        fontSize: "16px",
                                        color: "#17324D",
                                        lineHeight: "21px",
                                        mb: 1,
                                        overflowWrap: "anywhere",
                                    }}
                                >
                                    {label}
                                </Box>
                            ))}
                        </Box>
                        {data && data?.rewardBatchTrxStatus === RewardBatchTrxStatus.SUSPENDED && (
                            <ButtonNaked onClick={() => {
                                if (data) {
                                    const type = data.rewardBatchTrxStatus === RewardBatchTrxStatus.SUSPENDED ? "suspend" : "reject";
                                    openReasonModal(type, data.trxId, true);
                                }
                            }}
                                disabled={editChecksDisabled}
                                sx={{
                                    display: "inline-block",
                                    mt: 1,
                                    fontSize: "16px",
                                    fontWeight: 600,
                                    color: "#0066CC",
                                    textDecoration: "none",
                                    "&:hover": { textDecoration: "underline" },
                                }}>
                                {t(`pages.initiativeMerchantsTransactions.drawer.editChecks`)}
                            </ButtonNaked>
                        )}
                    </Box>
                )}
                {data?.rewardBatchRejectionReason &&
                    !!data.rewardBatchRejectionReason.length &&
                    data.rewardBatchTrxStatus !== "APPROVED" && (
                        <Box sx={{ mb: 3 }}>
                            <ReasonNotesField
                                title="pages.initiativeMerchantsTransactions.drawer.internalNote"
                                notesList={data?.rewardBatchRejectionReason}
                                formatDate={formatDate}
                            />
                        </Box>
                    )}
                {data?.rewardBatchOfficialNotes &&
                    !!data.rewardBatchOfficialNotes.length &&
                    data.rewardBatchTrxStatus !== "APPROVED" && (
                        <Box sx={{ mb: 3 }}>
                            <ReasonNotesField
                                title="pages.initiativeMerchantsTransactions.drawer.officialNote"
                                notesList={data?.rewardBatchOfficialNotes}
                                formatDate={formatDate}
                            />
                        </Box>
                    )}

                {!transactionActionsDisabled &&
                    <RefundActionButtons
                        direction="column"
                        status={data?.rewardBatchTrxStatus as RewardBatchTrxStatus}
                        onApprove={() => data?.trxId && setApproveModalOpen(true)}
                        onSuspend={() => data?.trxId && openReasonModal("suspend", data.trxId)}
                        onReject={() => data?.trxId && openReasonModal("reject", data.trxId)}
                    />
                }
            </Box>
            <RefundReasonModal
                isApplianceInitiative={isApplianceInitiative}
                open={reasonModalOpen}
                type={reasonModalType ?? 'reject'}
                editMode={editMode}
                activeErrors={checksError}
                count={1}
                onClose={closeReasonModal}
                onConfirm={async (newReasons: ReasonsObject, checksError: ChecksErrorDTO) => {
                    if (!reasonModalType || !pendingTrxId) {
                        closeReasonModal();
                        return;
                    }

                    if (reasonModalType === "suspend") {
                        await onSuspend(pendingTrxId, newReasons, checksError);
                    } else {
                        await onReject(pendingTrxId, newReasons, checksError);
                    }

                    closeReasonModal();
                    onClose();
                }}
            />
            <ApproveConfirmModal
                open={approveModalOpen}
                count={1}
                onClose={() => setApproveModalOpen(false)}
                onConfirm={() => data?.trxId && onApprove(data.trxId)}
            />
        </Drawer>
    );
}