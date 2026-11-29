import { useState } from 'react'
import { GraduationCap, ShieldCheck } from 'lucide-react'
import { Navigate } from 'react-router-dom'
import { Button, Field, Input } from '../components/ui'
import { DEMO_PASSWORD } from '../lib/seed'
import { useStore } from '../lib/store'

const demos = [
  { label: '教务', username: 'admin' },
  { label: '教师 张明远', username: 'T10001' },
  { label: '学生 林晓', username: '2024010101' },
]

export function LoginPage() {
  const { user, login, resetDemo } = useStore()
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState(DEMO_PASSWORD)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to="/" replace />

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const err = await login(username, password)
    if (err) setError(err)
    setLoading(false)
  }

  return (
    <div className="login-shell">
      <section className="login-aside">
        <div className="login-brand"><span><GraduationCap size={22} /></span><strong>学苑</strong><small>ACADEMIC PORTAL</small></div>
        <div className="login-message"><span className="login-kicker">ACADEMIC MANAGEMENT</span><h1>让校园事务，<br />井然有序。</h1><p>从学籍与课程，到选课与课表。<br />在一个清晰的工作空间里，管理校园日常。</p></div>
        <div className="login-aside-foot"><ShieldCheck size={15} /><span>为每个校园角色，提供恰好的工作视图</span></div>
      </section>

      <section className="login-main">
        <form className="login-form" onSubmit={handleSubmit}>
          <p className="login-kicker">欢迎回来</p>
          <h2>登录学苑</h2>
          <p className="login-subtitle">使用你的学号或工号继续</p>
          <div className="login-fields">
            <Field label="学号 / 工号">
              <Input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} />
            </Field>
            <Field label="密码">
              <Input autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </Field>
            {error ? <p className="text-sm text-warn">{error}</p> : null}
            <Button type="submit" className="mt-2 w-full" disabled={loading}>
              {loading ? '登录中...' : '进入系统'}
            </Button>
          </div>
          <div className="login-demo">
            <div className="login-demo-heading"><strong>快速体验</strong><span>演示密码：{DEMO_PASSWORD}</span></div>
            <div className="login-demo-buttons">
              {demos.map((item) => (
                <button
                  key={item.username}
                  className="login-demo-button"
                  onClick={() => {
                    setUsername(item.username)
                    setPassword(DEMO_PASSWORD)
                    setError(null)
                  }}
                  type="button"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button className="login-reset" onClick={resetDemo} type="button">
              重置演示数据
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
