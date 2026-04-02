import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import Navbar from './components/Navbar.jsx'
import Landing from './pages/Landing.jsx'
import Auth from './pages/Auth.jsx'
import BuyerDashboard from './pages/buyer/Dashboard.jsx'
import BuyerSearch from './pages/buyer/Search.jsx'
import BuyerRFQ from './pages/buyer/RFQ.jsx'
import BuyerMessages from './pages/buyer/Messages.jsx'
import BuyerOrders from './pages/buyer/Orders.jsx'
import BuyerSuppliers from './pages/buyer/Suppliers.jsx'
import SellerDashboard from './pages/seller/Dashboard.jsx'
import SellerProducts from './pages/seller/Products.jsx'
import SellerLeads from './pages/seller/Leads.jsx'
import SellerMessages from './pages/seller/Messages.jsx'
import SellerOrders from './pages/seller/Orders.jsx'
import SellerAnalytics from './pages/seller/Analytics.jsx'
import ProductDetail from './pages/ProductDetail.jsx'
import { useAuth } from './context/AuthContext.jsx'
import { useRole } from './context/RoleContext.jsx'
import { LanguageProvider } from './context/LanguageContext.jsx'
import { CurrencyProvider } from './context/CurrencyContext.jsx'

const ProtectedRoute = ({ children, role }) => {
  const { user, loading } = useAuth()
  const { activeRole } = useRole()
  if (loading) return null
  if (!user) return <Navigate to="/auth" replace />
  if (role && activeRole !== role) return <Navigate to={`/${activeRole}`} replace />
  return children
}

function App() {
  return (
    <LanguageProvider>
      <CurrencyProvider>
        <div className="min-h-screen bg-transparent pb-10">
          <Navbar />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/products/:productId" element={<ProductDetail />} />

            <Route
              path="/buyer"
              element={
                <ProtectedRoute role="buyer">
                  <BuyerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buyer/search"
              element={
                <ProtectedRoute role="buyer">
                  <BuyerSearch />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buyer/suppliers"
              element={
                <ProtectedRoute role="buyer">
                  <BuyerSuppliers />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buyer/rfq"
              element={
                <ProtectedRoute role="buyer">
                  <BuyerRFQ />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buyer/messages"
              element={
                <ProtectedRoute role="buyer">
                  <BuyerMessages />
                </ProtectedRoute>
              }
            />
            <Route
              path="/buyer/orders"
              element={
                <ProtectedRoute role="buyer">
                  <BuyerOrders />
                </ProtectedRoute>
              }
            />

            <Route
              path="/seller"
              element={
                <ProtectedRoute role="seller">
                  <SellerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/products"
              element={
                <ProtectedRoute role="seller">
                  <SellerProducts />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/leads"
              element={
                <ProtectedRoute role="seller">
                  <SellerLeads />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/messages"
              element={
                <ProtectedRoute role="seller">
                  <SellerMessages />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/orders"
              element={
                <ProtectedRoute role="seller">
                  <SellerOrders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/seller/analytics"
              element={
                <ProtectedRoute role="seller">
                  <SellerAnalytics />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </CurrencyProvider>
    </LanguageProvider>
  )
}

export default App
