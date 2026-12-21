/* eslint-disable sonarjs/cognitive-complexity */
/* eslint-disable no-prototype-builtins */
import {
  List,
  Box,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  ListItemText,
} from '@mui/material';
import { useHistory } from 'react-router-dom';
import { useUnloadEventOnExit } from '@pagopa/selfcare-common-frontend/lib/hooks/useUnloadEventInterceptor';
import useLoading from '@pagopa/selfcare-common-frontend/lib/hooks/useLoading';
import { useTranslation } from 'react-i18next';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import GroupIcon from '@mui/icons-material/Group';
import EuroSymbolIcon from '@mui/icons-material/EuroSymbol';
import ListAltIcon from '@mui/icons-material/ListAlt';
import RuleIcon from '@mui/icons-material/Rule';
import { useEffect, useState } from 'react';
// import useErrorDispatcher from '@pagopa/selfcare-common-frontend/hooks/useErrorDispatcher';
import { matchPath } from 'react-router';
import { storageTokenOps } from '@pagopa/selfcare-common-frontend/lib/utils/storage';
import { PeopleAlt, Receipt } from '@mui/icons-material';
import ReportIcon from '@mui/icons-material/Report';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { useAppDispatch } from '../../redux/hooks';
import ROUTES, { BASE_ROUTE } from '../../routes';
import { useAppSelector } from '../../redux/hooks';
import { InitiativeSummaryArrayDTO } from '../../api/generated/initiative/apiClient';
import {
  initiativeSummarySelector,
  setInitiativeSummaryList,
} from '../../redux/slices/initiativeSummarySlice';
import { getInitativeSummary } from '../../services/intitativeService';
import { parseJwt } from '../../utils/jwt-utils';
import { JWTUser } from '../../model/JwtUser';
import { useAlert } from '../../hooks/useAlert';
import { isRevokedTransactionsEnabled } from '../../config/revokedTransactions';
import { isExportRefundsEnabled } from '../../config/exportRefunds';
import SidenavItem from './SidenavItem';

interface MatchParams {
  id: string;
}

/** The side menu of the application */
export default function SideMenu() {
  const { t } = useTranslation();
  const history = useHistory();
  const onExit = useUnloadEventOnExit();
  const dispatch = useAppDispatch();
  const { setAlert } = useAlert();
  // const addError = useErrorDispatcher();
  const setLoading = useLoading('GET_SIDE_MENU');
  const initiativeSummaryList = useAppSelector(initiativeSummarySelector);
  const [expanded, setExpanded] = useState<string | false>(false);

  const [pathname, setPathName] = useState(() => {
    /*
    For some reason, push on history will not notify this component.
    We are configuring the listener here and not into a useEffect in order to configure it at the costruction of the component, not at its mount
    because the Redirect performed as fallback on the routing would be executed before the listen as been configured
    */
    history.listen(() => setPathName(history.location.pathname));
    return history.location.pathname;
  });

  const match = matchPath(pathname, {
    path: [
      ROUTES.INITIATIVE_OVERVIEW,
      ROUTES.INITIATIVE_RANKING,
      ROUTES.INITIATIVE_USERS,
      ROUTES.INITIATIVE_REFUNDS,
      ROUTES.INITIATIVE_REFUNDS_TRANSACTIONS,
      ROUTES.INITIATIVE_REVOKED_TRANSACTIONS,
      ROUTES.INITIATIVE_EXPORT_REPORT,
      ROUTES.INITIATIVE_EXPORT_REPORT_USERS,
      ROUTES.INITIATIVE_EXPORT_REFUNDS,
      ROUTES.INITIATIVE_REFUNDS_OUTCOME,
      ROUTES.INITIATIVE_REFUNDS_DETAIL,
      ROUTES.INITIATIVE_USER_DETAILS,
      ROUTES.INITIATIVE_MERCHANT,
      ROUTES.INITIATIVE_MERCHANT_DETAIL,
      ROUTES.INITIATIVE_MERCHANT_UPLOAD,
    ],
    exact: true,
    strict: false,
  });

  const userRole = parseJwt(storageTokenOps.read()) as JWTUser;
  const blockedRole = ['operator1', 'operator2', 'operator3', 'support'];
  const showMenuItem = !blockedRole.includes(userRole.org_role);

  useEffect(() => {
    if (!initiativeSummaryList) {
      setLoading(true);
      getInitativeSummary()
        .then((response: InitiativeSummaryArrayDTO) => {
          dispatch(setInitiativeSummaryList(response));
        })
        .catch((_error: any) => {
          setAlert({
            title: t('errors.title'),
            text: t('errors.getDataDescription'),
            isOpen: true,
            severity: 'error',
          });
        })
        .finally(() => setLoading(false));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // eslint-disable-next-line no-prototype-builtins
    if (match !== null && match.params.hasOwnProperty('id')) {
      const { id } = match.params as MatchParams;
      const itemExpanded = `panel-${id}`;
      setExpanded(itemExpanded);
    } else if (pathname === ROUTES.HOME && initiativeSummaryList?.length) {
      setExpanded(`panel-${initiativeSummaryList[0].initiativeId}`);
    } else {
      setExpanded(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(match), initiativeSummaryList, pathname]);

  const handleChange = (initiativeId: string) => () => {
    onExit(() => {
      setExpanded(`panel-${initiativeId}`);
      const refundsPath = `${BASE_ROUTE}/rimborsi-iniziativa/${initiativeId}`;
      if (pathname !== refundsPath) {
        history.replace(refundsPath);
      }
    });
  };

  return (
    <Box display="grid" sx={{ backgroundColor: 'background.paper' }}>
      <Box gridColumn="auto">
        <List data-testid="list-test">
          <SidenavItem
            title={t('sideMenu.initiativeList.title')}
            handleClick={() => onExit(() => history.replace(ROUTES.HOME))}
            isSelected={pathname === ROUTES.HOME}
            icon={ListAltIcon}
            level={0}
            data-testid="initiativeList-click-test"
          />
          {initiativeSummaryList?.map((item: any) => (
            <Accordion
              key={item.initiativeId}
              expanded={expanded === `panel-${item.initiativeId}`}
              onChange={handleChange(item.initiativeId)}
              disableGutters
              elevation={0}
              sx={{
                border: 'none',
                '&:before': { backgroundColor: '#fff' },
                minWidth: 300,
                maxWidth: "100%",
              }}
              data-testid="accordion-click-test"
            >
              <AccordionSummary
                expandIcon={<ExpandMoreIcon />}
                aria-controls={`panel-${item.initiativeId}-content`}
                id={`panel-${item.initiativeId}-header`}
              >
                <ListItemText sx={{ wordBreak: 'break-word' }} primary={item.initiativeName} />
              </AccordionSummary>
              <AccordionDetails sx={{ p: 0 }}>
                <List disablePadding>
                  {showMenuItem &&
                    <SidenavItem
                      title={t('sideMenu.initiativeOverview.title')}
                      handleClick={() =>
                        onExit(() => {
                          history.replace(`${BASE_ROUTE}/panoramica-iniziativa/${item.initiativeId}`);
                        })
                      }
                      isSelected={
                        pathname === `${BASE_ROUTE}/panoramica-iniziativa/${item.initiativeId}`
                      }
                      icon={DashboardIcon}
                      level={2}
                      data-testid="initiativeOveview-click-test"
                    />
                  }
                  {item.hasOwnProperty('rankingEnabled') &&
                    item.rankingEnabled &&
                    item.hasOwnProperty('status') &&
                    item.status === 'PUBLISHED' ? (
                    <SidenavItem
                      title={t('sideMenu.initiativeRanking.title')}
                      handleClick={() =>
                        onExit(() => {
                          history.replace(
                            `${BASE_ROUTE}/graduatoria-iniziativa/${item.initiativeId}`
                          );
                        })
                      }
                      isSelected={
                        pathname === `${BASE_ROUTE}/graduatoria-iniziativa/${item.initiativeId}`
                      }
                      icon={RuleIcon}
                      level={2}
                      data-testid="initiativeRanking-click-test"
                    />
                  ) : null}
                  {showMenuItem &&

                    <SidenavItem
                      title={t('sideMenu.initiativeUsers.title')}
                      handleClick={() =>
                        onExit(() => {
                          history.replace(`${BASE_ROUTE}/utenti-iniziativa/${item.initiativeId}`);
                        })
                      }
                      isSelected={
                        pathname === `${BASE_ROUTE}/utenti-iniziativa/${item.initiativeId}` ||
                        pathname.includes(`${BASE_ROUTE}/dettagli-utente/${item.initiativeId}`)
                      }
                      icon={GroupIcon}
                      level={2}
                      data-testid="initiativeUsers-click-test"
                    />
                  }
                  {item.hasOwnProperty('initiativeRewardType') &&
                    item.initiativeRewardType === 'DISCOUNT' &&
                    showMenuItem && (
                      <SidenavItem
                        title={t('sideMenu.initiativeMerchant.title')}
                        handleClick={() =>
                          onExit(() => {
                            history.replace(
                              `${BASE_ROUTE}/esercenti-iniziativa/${item.initiativeId}`
                            );
                          })
                        }
                        isSelected={
                          pathname === `${BASE_ROUTE}/esercenti-iniziativa/${item.initiativeId}` ||
                          pathname.includes(
                            `${BASE_ROUTE}/esercenti-iniziativa/dettagli-esercente/${item.initiativeId}`
                          ) ||
                          pathname ===
                          `${BASE_ROUTE}/gestione-esercenti-iniziativa/${item.initiativeId}`
                        }
                        icon={GroupIcon}
                        level={2}
                        data-testid="initiativeMerchant-click-test"
                      />
                    )}
                  <SidenavItem
                    title={t('sideMenu.initiativeRefunds.title')}
                    handleClick={() =>
                      onExit(() => {
                        if (!pathname.includes(
                          `${BASE_ROUTE}/rimborsi-iniziativa/${item.initiativeId}`
                        )) {
                          history.replace(`${BASE_ROUTE}/rimborsi-iniziativa/${item.initiativeId}`);
                        }
                      })
                    }
                    isSelected={
                      pathname === `${BASE_ROUTE}/rimborsi-iniziativa/${item.initiativeId}` ||
                      pathname === `${BASE_ROUTE}/esiti-rimborsi-iniziativa/${item.initiativeId}` ||
                      pathname.includes(
                        `${BASE_ROUTE}/dettaglio-rimborsi-iniziativa/${item.initiativeId}`
                      ) ||
                      pathname.includes(
                        `${BASE_ROUTE}/rimborsi-iniziativa/${item.initiativeId}`
                      )
                    }
                    icon={EuroSymbolIcon}
                    level={2}
                    data-testid="initiativeRefunds-click-test"
                  />
                  <SidenavItem
                    title={t('sideMenu.exportReport.title')}
                    handleClick={() =>
                      onExit(() => {
                        if (!pathname.includes(
                          `${BASE_ROUTE}/esporta-report/${item.initiativeId}`
                        )) {
                          history.replace(`${BASE_ROUTE}/esporta-report/${item.initiativeId}`);
                        }
                      })
                    }
                    isSelected={
                      pathname === `${BASE_ROUTE}/esporta-report/${item.initiativeId}`
                    }
                    icon={Receipt}
                    level={2}
                    data-testid="exportReport-click-test"
                  />
                  <SidenavItem
                    title={t('sideMenu.exportReportUsers.title')}
                    handleClick={() =>
                      onExit(() => {
                        if (!pathname.includes(
                          `${BASE_ROUTE}/esporta-report-dati-utenti/${item.initiativeId}`
                        )) {
                          history.replace(`${BASE_ROUTE}/esporta-report-dati-utenti/${item.initiativeId}`);
                        }
                      })
                    }
                    isSelected={
                      pathname === `${BASE_ROUTE}/esporta-report-dati-utenti/${item.initiativeId}`
                    }
                    icon={PeopleAlt}
                    level={2}
                    data-testid="exportReportUsers-click-test"
                  />
                  {isExportRefundsEnabled(item.initiativeId, item.initiativeName) && (
                    <SidenavItem
                      title={t('sideMenu.exportRefunds.title')}
                      handleClick={() =>
                        onExit(() => {
                          if (!pathname.includes(`${BASE_ROUTE}/esporta-rimborsi/${item.initiativeId}`)) {
                            history.replace(`${BASE_ROUTE}/esporta-rimborsi/${item.initiativeId}`);
                          }
                        })
                      }
                      isSelected={pathname === `${BASE_ROUTE}/esporta-rimborsi/${item.initiativeId}`}
                      icon={FileDownloadIcon}
                      level={2}
                      data-testid="exportRefunds-click-test"
                    />
                  )}
                  {isRevokedTransactionsEnabled(item.initiativeId, item.initiativeName) && (
                    <SidenavItem
                      title={t('pages.initiativeRevokedTransactions.title')}
                      handleClick={() => onExit(() => history.replace(
                        `${BASE_ROUTE}/transazioni-decadute/${item.initiativeId}`
                      ))}
                      isSelected={pathname === `${BASE_ROUTE}/transazioni-decadute/${item.initiativeId}`}
                      icon={ReportIcon}
                      level={2}
                      data-testid="revokedTransactions-click-test"
                    />
                  )}
                </List>
              </AccordionDetails>
            </Accordion>
          ))}
        </List>
      </Box>
    </Box>
  );
}
