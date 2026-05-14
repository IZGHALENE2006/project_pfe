import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import LoginPage from "./pages/Login";
import Home from "./Home/home";
import Register from "./pages/register";
import ChoiceRole from "./pages/choixserRole";
import BarberChoix from "./pages/BarberChoix";
import { getAuthUser } from "./features/auth/authSlice";
import VerifyEmailNotice from "./pages/VerifyEmailNotice";
import PublicOwnereProfile from "./pages/publicprofile/PublicOwnereProfile";
import { AllOwnerProfiles } from "./slices/ownereSlice";
import Homepage from "./Home/components/Homrpage";
import Myaccount from "./pages/dashbord/Myaccount";
import Dashboard from "./pages/dashbord/pages/Dashboard";
import MySalons from "./pages/dashbord/pages/MySalons";
import Reservations from "./pages/dashbord/pages/Reservations";
import Barbers from "./pages/dashbord/pages/Barbers";
import FreelancerProfile from "./pages/dashbord/pages/FreelancerProfile";
import Offers from "./pages/dashbord/pages/Offers";
import JobOfferManagement from "./pages/dashbord/pages/JobOfferManagement";
import MyDemandes from "./pages/dashbord/pages/MyDemandes";
import PublicFreelancerProfile from "./pages/publicprofile/publicFreelancerProfile";
import SaloneOwnerePublic from "./pages/publicprofile/saloneOwnerePublic";
import DashbordSuperAdmin from "./pages/dashbord/dashbordSuperAdmin/dashbordSuperAdmin";
import { getDashboardHomeByUser, isApprovedUser, isSuperAdminUser } from "./utils/dashboardPath";
import ManagerSalon from "./pages/salone/mangerSalon";
import FiendBarber from "./pages/pageFind/FiendBarber";
import AddNewSalon from "./pages/dashbord/components/pageAddNewSalone";
import JobBoard from "./Home/components/JobBoard";
import JobOfferDetails from "./Home/components/JobOfferDetails";
import PendingApproval from "./pages/PendingApproval";

function RequireVerified({ children }) {
  const { token, user, loading } = useSelector((state) => state.auth);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (loading && !user) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.email_verified_at) {
    return <Navigate to="/verify-email" replace />;
  }

  return children;
}

function RequireApproved({ children }) {
  const { token, user, loading } = useSelector((state) => state.auth);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (loading && !user) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.email_verified_at) {
    return <Navigate to="/verify-email" replace />;
  }

  if (!isApprovedUser(user)) {
    return <Navigate to="/pending-approval" replace />;
  }

  return children;
}

function DashboardLanding() {
  const { token, user, loading } = useSelector((state) => state.auth);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (loading && !user) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.email_verified_at) {
    return <Navigate to="/verify-email" replace />;
  }

  if (!user.role && !isSuperAdminUser(user)) {
    return <Navigate to="/choice-role" replace />;
  }

  if (!isApprovedUser(user)) {
    return <Navigate to="/pending-approval" replace />;
  }

  if (isSuperAdminUser(user)) {
    return <Navigate to={getDashboardHomeByUser(user)} replace />;
  }

  return <Navigate to={getDashboardHomeByUser(user)} replace />;
}

function RequireSuperAdmin({ children }) {
  const { token, user, loading } = useSelector((state) => state.auth);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (loading && !user) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.email_verified_at) {
    return <Navigate to="/verify-email" replace />;
  }

  if (!isSuperAdminUser(user)) {
    return <Navigate to={getDashboardHomeByUser(user)} replace />;
  }

  return children;
}

function App() {
  const dispatch = useDispatch();
  const { token, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token && !user) {
      dispatch(getAuthUser());
      dispatch(AllOwnerProfiles());
    }
  }, [dispatch, token, user]);

  return (
     <>
  <Routes>
    
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<Register />} />
    <Route path="/verify-email" element={<VerifyEmailNotice />} />
    <Route path="/pending-approval" element={<PendingApproval />} />

    <Route
      path="/choice-role"
      element={
        <RequireVerified>
          <ChoiceRole />
        </RequireVerified>
      }
    />
    <Route
      path="/barber-choix"
      element={
        <RequireVerified>
          <BarberChoix />
        </RequireVerified>
      }
    />
    <Route path="/" element={<Home />}> 
    <Route index element={<Homepage />} />
    <Route path="/barber/:id" element={<PublicOwnereProfile />} />
    <Route path="/salon/:ownerId/:salonId" element={<SaloneOwnerePublic />} />
    <Route path="/freelancer/:id" element={<PublicFreelancerProfile />} />
        <Route path="/Find" element={<FiendBarber/>}/>
<Route path="/offer" element={<JobBoard />} />
<Route path="/offer/:offerId" element={<JobOfferDetails />} />
    <Route
      path="/my-profile/superadmin/*"
      element={
        <RequireSuperAdmin>
          <DashbordSuperAdmin />
        </RequireSuperAdmin>
      }
    />
    <Route
      path="/my-profile"
      element={
        <RequireApproved>
          <Myaccount />
        </RequireApproved>
      }
    > 
  <Route index element={<DashboardLanding />} />
  <Route path="Dashboard" element={<Dashboard />} />
  <Route path="salons" element={<MySalons />} />
    <Route path="salons/edit/:ownerId/:salonId" element={<ManagerSalon />} />
    <Route path="salons/add" element={<AddNewSalon />} />
  <Route path="barbers" element={<Barbers />} />
  <Route path="offers" element={<Offers />} />
  <Route path="offers/:offerId" element={<JobOfferManagement />} />
  <Route path="demandes" element={<MyDemandes />} />
  <Route path="reservations" element={<Reservations />} />
  <Route path="profile" element={<FreelancerProfile />} />
</Route>
    
    </Route>
  </Routes>
  </>
  )
}

export default App;
