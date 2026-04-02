import { useMemo } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Layout, Button, Space, Segmented, Dropdown, Avatar, Tooltip } from 'antd'
import { UserOutlined, ShopOutlined, FileAddOutlined, LoginOutlined, AppstoreOutlined } from '@ant-design/icons'
import { Bot } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useRole } from '../context/RoleContext.jsx'

const { Header } = Layout

const Navbar = () => {
  const { user, logout, addRole } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { activeRole, toggleRole } = useRole()

  const tabs = useMemo(
    () => [
      { label: 'Products', to: '/buyer/search' },
      { label: 'Suppliers', to: '/buyer/suppliers' },
      { label: 'Bulk Deals', to: '/buyer/search?mode=bulk' },
      { label: 'Fast Delivery', to: '/buyer/search?mode=fast' },
    ],
    [],
  )

  const handleModeChange = async (value) => {
    if (!user) return
    if (value === activeRole) return
    const next = await toggleRole()
    if (next) navigate(`/${next}`)
  }

  const profileMenu = {
    items: [
      { key: 'profile', label: 'My Profile' },
      { key: 'company', label: 'Company Details' },
      { key: 'docs', label: 'Documents & Verification' },
      !user?.roles?.includes('SELLER')
        ? {
            key: 'become-seller',
            label: 'Become a Seller',
            onClick: () => addRole && addRole('SELLER'),
          }
        : null,
      { type: 'divider' },
      { key: 'settings', label: 'Settings', icon: <AppstoreOutlined /> },
      {
        key: 'logout',
        label: 'Logout',
        icon: <LoginOutlined />,
        danger: true,
        onClick: logout,
      },
    ].filter(Boolean),
  }

  return (
    <Header className="sticky top-0 z-30 mx-auto flex w-full max-w-7xl items-center rounded-2xl bg-white/90 px-4 py-3 shadow-[var(--shadow-soft)] backdrop-blur">
      <div className="flex w-full items-center gap-4">
        <Link to="/" className="flex items-center gap-3">
          <img src="/logo.svg" alt="DealsDouble.AI" className="h-9 w-9 rounded-xl shadow" />
          <div className="leading-tight">
            <p className="text-sm font-semibold text-slate-900">DealsDouble.AI</p>
            <p className="text-[11px] font-medium text-slate-500">Trusted B2B marketplace</p>
          </div>
        </Link>

        <Space size={8} className="hidden flex-1 justify-center lg:flex">
          {tabs.map((tab) => {
            const active = location.pathname === tab.to || location.pathname.startsWith(tab.to.replace(/\?.*$/, ''))
            return (
              <Button
                key={tab.label}
                type={active ? 'primary' : 'text'}
                ghost={!active}
                size="middle"
                onClick={() => navigate(tab.to)}
                icon={tab.label === 'Suppliers' ? <ShopOutlined /> : undefined}
                className="font-semibold"
              >
                {tab.label}
              </Button>
            )
          })}
        </Space>

        <Space size={8} className="ml-auto">
          {user && (
            <Tooltip title="Switch Buyer/Seller">
              <Segmented
                size="middle"
                value={activeRole}
                onChange={handleModeChange}
                options={[
                  { label: 'Buyer', value: 'buyer', icon: <UserOutlined /> },
                  { label: 'Seller', value: 'seller', icon: <ShopOutlined /> },
                ]}
              />
            </Tooltip>
          )}

          <Button
            type="default"
            icon={<Bot size={16} />}
            onClick={() => navigate('/buyer/search')}
            className="hidden sm:inline-flex"
          >
            AI Assist
          </Button>

          <Button type="primary" icon={<FileAddOutlined />} onClick={() => navigate('/buyer/rfq')}>
            Post Requirement
          </Button>

          {!user && (
            <Button icon={<LoginOutlined />} onClick={() => navigate('/auth')}>
              Login
            </Button>
          )}

          {user && (
            <Dropdown menu={profileMenu} placement="bottomRight" trigger={['click']}>
              <Button type="text" className="flex items-center gap-2">
                <Avatar size="small" style={{ backgroundColor: 'var(--color-brand)' }}>
                  {user.displayName?.charAt(0)?.toUpperCase() || user.email?.charAt(0)?.toUpperCase()}
                </Avatar>
                <span className="hidden md:inline text-sm font-semibold text-slate-800">{user.displayName || user.email}</span>
              </Button>
            </Dropdown>
          )}
        </Space>
      </div>
    </Header>
  )
}

export default Navbar

