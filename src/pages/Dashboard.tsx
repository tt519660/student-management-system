import { ArrowRight, ArrowUpRight, BookOpen, CalendarDays, GraduationCap, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Card, PageHeader } from '../components/ui'
import { currentTerm, enrolledCount, enrollmentOpen, remainingSeats, studentOfferings } from '../lib/enrollment'
import { useStore } from '../lib/store'
import { periodLabel, weekdayLabel } from '../lib/utils'

export function DashboardPage() {
  const { db, user, remoteLoaded } = useStore()
  const term = currentTerm(db)
  const activeStudents = db.students.filter((item) => item.status === '在读').length

  const dataBadge = (
    <Badge tone={remoteLoaded ? 'green' : 'warn'}>
      {remoteLoaded ? '后端数据' : '本地数据'}
    </Badge>
  )

  if (user?.role === 'student') {
    const mine = studentOfferings(db, user.refId ?? '')
    const credits = mine.reduce((sum, offering) => sum + (db.courses.find((item) => item.id === offering.courseId)?.credits ?? 0), 0)
    return (
      <div>
        <PageHeader kicker="STUDENT PORTAL" title={`早上好，${user.displayName}`} subtitle={`${term?.name ?? '当前学期'} · 这里是你的学习概览。`} actions={dataBadge} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="已选课程" value={String(mine.length)} detail="门课程" icon={<BookOpen size={17} />} />
          <Stat label="本学期学分" value={String(credits)} detail="学分" icon={<GraduationCap size={17} />} />
          <Stat label="选课状态" value={enrollmentOpen(db) ? '进行中' : '已结束'} detail={enrollmentOpen(db) ? '可以调整课程' : '查看当前课表'} icon={<CalendarDays size={17} />} />
        </div>
        <section className="mt-7 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
          <Card className="p-5 sm:p-6">
            <SectionHeading title="我的课程" caption="本学期已选课程与上课安排" to="/schedule" link="查看课表" />
            {mine.length === 0 ? <EmptyState text="还没有选课，去选课中心看看吧。" to="/select" /> : (
              <div className="mt-5 grid gap-1">
                {mine.slice(0, 5).map((offering) => {
                  const course = db.courses.find((item) => item.id === offering.courseId)
                  return <div key={offering.id} className="course-row"><span className="course-icon"><BookOpen size={16} /></span><span className="course-name"><strong>{course?.name}</strong><small>{weekdayLabel(offering.weekday)} · {periodLabel(offering.startPeriod, offering.endPeriod)} · {offering.location}</small></span><span className="course-credit">{course?.credits} 学分</span></div>
                })}
              </div>
            )}
          </Card>
          <Card className="flex flex-col justify-between p-5 sm:p-6">
            <div><div className="eyebrow">学期提醒</div><h2 className="mt-2 text-lg font-semibold">{enrollmentOpen(db) ? '选课窗口开放中' : '选课窗口已关闭'}</h2><p className="mt-2 text-sm leading-6 text-muted">{enrollmentOpen(db) ? '在窗口关闭前，你可以调整本学期的课程安排。' : '你的课程安排已就绪，随时可以查看每周课表。'}</p></div>
            <Link to={enrollmentOpen(db) ? '/select' : '/schedule'} className="action-link mt-6">{enrollmentOpen(db) ? '前往选课' : '查看课表'}<ArrowRight size={16} /></Link>
          </Card>
        </section>
      </div>
    )
  }

  if (user?.role === 'teacher') {
    const mine = db.offerings.filter((item) => item.teacherId === user.refId)
    const students = mine.reduce((sum, item) => sum + enrolledCount(db, item.id), 0)
    return (
      <div>
        <PageHeader kicker="TEACHER PORTAL" title={`早上好，${user.displayName}老师`} subtitle={`${term?.name ?? '当前学期'} · 你的授课安排一览。`} actions={dataBadge} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3"><Stat label="负责教学班" value={String(mine.length)} detail="个班级" icon={<BookOpen size={17} />} /><Stat label="选课学生" value={String(students)} detail="人次" icon={<Users size={17} />} /><Stat label="本学期" value={term?.name.split(' ')[0] ?? '—'} detail="教学周期" icon={<CalendarDays size={17} />} /></div>
        <Card className="mt-7 p-5 sm:p-6"><SectionHeading title="我的授课" caption="课程、班级与上课时间" to="/offerings" link="管理授课" />
          {mine.length === 0 ? <p className="py-10 text-center text-sm text-muted">当前学期暂无授课安排。</p> : <div className="mt-5 grid gap-2 sm:grid-cols-2">{mine.map((offering) => { const course = db.courses.find((item) => item.id === offering.courseId); return <div className="teaching-card" key={offering.id}><div className="flex items-start justify-between gap-3"><div><strong>{course?.name}</strong><small>{course?.code} · {offering.section}</small></div><Badge tone="green">{enrolledCount(db, offering.id)} / {offering.capacity}</Badge></div><div className="teaching-meta"><CalendarDays size={14} />{weekdayLabel(offering.weekday)} {periodLabel(offering.startPeriod, offering.endPeriod)}<span>·</span>{offering.location}</div></div> })}</div>}
        </Card>
      </div>
    )
  }

  const tight = db.offerings.filter((item) => remainingSeats(db, item) <= 5)
  const latestLogs = db.logs.slice(0, 5)
  return (
    <div>
      <PageHeader kicker="ACADEMIC OVERVIEW" title="校务工作台" subtitle={`${term?.name ?? '当前学期'} · 校园运行情况一览。`} actions={dataBadge} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="在读学生" value={String(activeStudents)} detail="当前在籍" icon={<GraduationCap size={17} />} trend="学籍" />
        <Stat label="教师人数" value={String(db.teachers.length)} detail="在册教师" icon={<Users size={17} />} trend="师资" />
        <Stat label="本期开课" value={String(db.offerings.length)} detail="个教学班" icon={<BookOpen size={17} />} trend="教学" />
        <Stat label="选课人次" value={String(db.enrollments.length)} detail="当前记录" icon={<CalendarDays size={17} />} trend="选课" />
      </div>
      <section className="mt-7 grid gap-4 xl:grid-cols-[1.45fr_1fr]">
        <Card className="dashboard-panel p-5 sm:p-6"><SectionHeading title="教学班容量" caption="优先关注即将满额的课程" to="/offerings" link="查看开课" />
          {tight.length === 0 ? <div className="empty-inline"><span className="empty-check">✓</span><span><strong>目前没有容量告急的教学班</strong><small>名额充足的课程无需处理</small></span></div> : <div className="mt-5 grid gap-1">{tight.slice(0, 5).map((offering) => { const course = db.courses.find((item) => item.id === offering.courseId); const count = enrolledCount(db, offering.id); const percent = Math.min(100, Math.round((count / offering.capacity) * 100)); return <div className="capacity-row" key={offering.id}><div className="capacity-top"><span><strong>{course?.name}</strong><small>{offering.section} · {course?.code}</small></span><span className="capacity-count">{count}<i> / {offering.capacity}</i><b>余 {remainingSeats(db, offering)}</b></span></div><div className="capacity-track"><span style={{ width: `${percent}%` }} /></div></div> })}</div>}
        </Card>
        <Card className="dashboard-panel p-5 sm:p-6"><SectionHeading title="最近动态" caption="系统内最新的管理记录" to="/reports" link="查看报表" />
          {latestLogs.length === 0 ? <p className="py-8 text-sm text-muted">暂无操作记录。</p> : <div className="activity-list">{latestLogs.map((item, index) => <div className="activity-item" key={item.id}><span className={`activity-marker${index === 0 ? ' latest' : ''}`} /><span className="activity-copy"><strong>{item.action}</strong><small>{item.detail}</small></span></div>)}</div>}
        </Card>
      </section>
    </div>
  )
}

function Stat({ label, value, detail, icon, trend }: { label: string; value: string; detail: string; icon: React.ReactNode; trend?: string }) {
  return <Card className="stat-card p-4 sm:p-5"><div className="flex items-center justify-between"><span className="stat-icon">{icon}</span>{trend ? <span className="stat-trend">{trend}<ArrowUpRight size={13} /></span> : null}</div><div className="mt-4 text-xs text-muted">{label}</div><div className="stat-value mt-1">{value}</div><div className="mt-1 text-[11px] text-muted">{detail}</div></Card>
}

function SectionHeading({ title, caption, to, link }: { title: string; caption: string; to: string; link: string }) {
  return <div className="flex items-start justify-between gap-3"><div><h2 className="text-[15px] font-semibold tracking-tight">{title}</h2><p className="mt-1 text-xs text-muted">{caption}</p></div><Link className="section-link" to={to}>{link}<ArrowRight size={14} /></Link></div>
}

function EmptyState({ text, to }: { text: string; to: string }) {
  return <div className="empty-state"><span>{text}</span><Link to={to}>前往选课 <ArrowRight size={14} /></Link></div>
}
