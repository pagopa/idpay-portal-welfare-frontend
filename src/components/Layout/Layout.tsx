import { Box } from '@mui/material';
// import { Footer } from '@pagopa/selfcare-common-frontend';
import { useUnloadEventOnExit } from '@pagopa/selfcare-common-frontend/lib/hooks/useUnloadEventInterceptor';
import React, { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { userSelectors } from '@pagopa/selfcare-common-frontend/lib/redux/slices/userSlice';
import { useLocation } from 'react-router-dom';
import { matchPath } from 'react-router';
import Header from '../Header/Header';
import SideMenu from '../SideMenu/SideMenu';
import ROUTES from '../../routes';
import routes from '../../routes';
import { Footer } from '../Footer/Footer';
import AlertComponent from '../Alert/AlertComponent';
import { useAlert } from '../../hooks/useAlert';

type Props = {
  children?: React.ReactNode;
};

const Layout = ({ children }: Props) => {
  const onExit = useUnloadEventOnExit();
  const loggedUser = useSelector(userSelectors.selectLoggedUser);
  const location = useLocation();
  const [showAssistanceInfo, setShowAssistanceInfo] = useState(true);
  const sidebarRef = useRef<any>();
  const [sidebarHeight, setSidebarHeight] = useState(0);
  const {alert, setAlert} = useAlert();

  const match = matchPath(location.pathname, {
    path: [
      ROUTES.HOME,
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

  useEffect(() => {
    setShowAssistanceInfo(location.pathname !== ROUTES.ASSISTANCE);
    setAlert(alert.isOpen ? { ...alert, isOpen: false} : alert);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  useEffect(() => {
    const handleResize = () => {
      if (sidebarRef.current && sidebarRef.current !== null) {
        setSidebarHeight(window.innerHeight - sidebarRef.current.getBoundingClientRect().y);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [location.pathname]);

  return (
    <Box
      display="grid"
      gridTemplateColumns="1fr"
      gridTemplateRows="auto 1fr auto"
      gridTemplateAreas={`"header"
                          "body"
                          "footer"`}
      minHeight="100vh"
      sx={{ backgroundColor: match !== null ? 'background.paper' : 'inherit' }}
    >
      <Box gridArea="header">
        <Header
          withSecondHeader={showAssistanceInfo}
          onExit={onExit}
          loggedUser={loggedUser}
          parties={[]}
        />
      </Box>
      {match !== null ? (
        <Box gridArea="body" display="grid" gridTemplateColumns="minmax(300px, 2fr) 10fr">
          <Box
            ref={sidebarRef}
            gridColumn="auto"
            sx={{
              backgroundColor: 'background.paper',
              top: 0,
              position: 'sticky',
              maxHeight: sidebarHeight,
              overflowY: 'auto',
              overflowX: 'hidden',
            }}
          >
            <SideMenu />
          </Box>
          <Box
            gridColumn="auto"
            sx={{ backgroundColor: '#F5F5F5' }}
            display="grid"
            justifyContent="center"
            pb={16}
            pt={2}
            px={2}
            gridTemplateColumns="1fr"
          >
            {children}
            <AlertComponent {...alert} />
          </Box>
        </Box>
      ) : (
        <Box
          gridArea="body"
          display="grid"
          gridTemplateColumns="repeat(12, 1fr)"
          justifyContent="center"
        >
          <Box
            display="grid"
            justifyContent="center"
            pb={16}
            pt={2}
            gridColumn="span 12"
            maxWidth={
              location.pathname !== routes.PRIVACY_POLICY && location.pathname !== routes.TOS
                ? 920
                : '100%'
            }
            justifySelf="center"
          >
            {children}
            <AlertComponent { ...alert} contentStyle={{right: '20px', ...alert.contentStyle }} />

          </Box>
        </Box>
      )}
      <Box gridArea="footer">
        <Footer />
      </Box>
    </Box>
  );
};
// export default withParties(Layout);
export default Layout;
