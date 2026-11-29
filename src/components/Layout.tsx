import {
  BookOpen,
  Building2,
  CalendarDays,
  CalendarRange,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  PieChart,
  ScrollText,
  Users,
  UserRound,
  UserSquare2,
} from 'lucide-react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { roleLabel, useStore } from '../lib/store'
import { currentTerm, enrollmentOpen } from '../lib/enrollment'
import { AiAssistant } from './AiAssistant'

const nav = [
  { to: '/', label: '工作台', icon: LayoutDashboard, roles: ['admin', 'teacher', 'student'] },
  { to: '/organization', label: '组织架构', icon: Building2, roles: ['admin'] },
  { to: '/students', label: '学生学籍', icon: GraduationCap, roles: ['admin'] },
  { to: '/teachers', label: '教师档案', icon: UserSquare2, roles: ['admin'] },
  { to: '/courses', label: '课程库', icon: BookOpen, roles: ['admin'] },
  { to: '/terms', label: '学期管理', icon: CalendarRange, roles: ['admin'] },
  { to: '/offerings', label: '开课管理', icon: Users, roles: ['admin', 'teacher'] },
  { to: '/select', label: '选课中心', icon: BookOpen, roles: ['student'] },
  { to: '/schedule', label: '课程表', icon: CalendarDays, roles: ['admin', 'teacher', 'student'] },
  { to: '/clubs', label: '校园社团', icon: HeartHandshake, roles: ['admin', 'teacher', 'student'] },
  { to: '/reports', label: '数据报表', icon: PieChart, roles: ['admin'] },
  { to: '/logs', label: '操作日志', icon: ScrollText, roles: ['admin'] },
  { to: '/profile', label: '我的档案', icon: UserRound, roles: ['student'] },
]

export function Layout() {
  const { user, logout, db } = useStore()
  const navigate = useNavigate()
  const location = useLocation()
  const term = currentTerm(db)
  const visibleNav = nav.filter((item) => user && item.roles.includes(user.role))
  const activePage = visibleNav.find((item) => item.to === location.pathname)?.label ?? '工作台'

  const signOut = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <NavLink to="/" className="brand" aria-label="学苑工作台">
          <span className="brand-mark"><GraduationCap size={21} strokeWidth={1.8} /></span>
          <span><strong>学苑</strong><small>ACADEMIC PORTAL</small></span>
        </NavLink>
        <div className="nav-caption">校园管理</div>
        <nav className="side-nav" aria-label="主导航">
          {visibleNav.map((item) => {
            const Icon = item.icon
            return (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                <Icon size={18} strokeWidth={1.8} /><span>{item.label}</span>
                {item.to === '/select' && enrollmentOpen(db) ? <i className="nav-dot" /> : null}
              </NavLink>
            )
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="term-card">
            <span className="term-indicator" />
            <div><small>当前学期</small><strong>{term?.name ?? '暂未设置'}</strong></div>
          </div>
          <button className="account-card" onClick={signOut} type="button" title="退出登录">
            <span className="avatar">{user?.displayName.slice(0, 1) ?? '我'}</span>
            <span className="account-copy"><strong>{user?.displayName}</strong><small>{user ? roleLabel(user.role) : ''}</small></span>
            <LogOut size={16} className="account-logout" />
          </button>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><GraduationCap size={19} /></span><strong>学苑</strong></div>
          <div className="breadcrumb"><span>校园管理</span><span className="breadcrumb-slash">/</span><strong>{activePage}</strong></div>
          <div className="topbar-right">
            <span className={`status-pill${enrollmentOpen(db) ? ' is-open' : ''}`}><i />选课{enrollmentOpen(db) ? '进行中' : '已结束'}</span>
            <button className="mobile-account" onClick={signOut} type="button" aria-label="退出登录"><LogOut size={17} /></button>
          </div>
        </header>
        <main className="page-content"><Outlet /></main>
      </div>

      <AiAssistant />
    </div>
  )
}
