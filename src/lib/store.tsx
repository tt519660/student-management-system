import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  AdminClass,
  College,
  Course,
  Club,
  Database,
  EnrollmentSource,
  Major,
  Offering,
  Role,
  Student,
  StudentStatus,
  Teacher,
  User,
} from '../types'
import { canDrop, canEnroll } from './enrollment'
import { canJoinClub, canLeaveClub } from './clubs'
import { createSeed } from './seed'
import { nowIso, uid } from './utils'

const STORAGE_KEY = 'asms-db-v1'
const SESSION_KEY = 'asms-user'

function loadDb(): Database {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const data = JSON.parse(raw) as Partial<Database>
      return {
        ...data,
        clubs: data.clubs ?? [],
        clubMemberships: data.clubMemberships ?? [],
      } as Database
    }
  } catch {
    /* ignore */
  }
  return createSeed()
}

function loadSession(users: User[]): User | null {
  const id = sessionStorage.getItem(SESSION_KEY)
  return users.find((item) => item.id === id) ?? null
}

interface StoreValue {
  db: Database
  user: User | null
  login: (username: string, password: string) => string | null
  logout: () => void
  resetDemo: () => void
  saveCollege: (item: Omit<College, 'id'> & { id?: string }) => void
  removeCollege: (id: string) => void
  saveMajor: (item: Omit<Major, 'id'> & { id?: string }) => void
  removeMajor: (id: string) => void
  saveClass: (item: Omit<AdminClass, 'id'> & { id?: string }) => void
  removeClass: (id: string) => void
  saveStudent: (item: Omit<Student, 'id'> & { id?: string }) => void
  setStudentStatus: (id: string, status: StudentStatus) => void
  saveTeacher: (item: Omit<Teacher, 'id'> & { id?: string }) => void
  saveClub: (item: Omit<Club, 'id'> & { id?: string }) => void
  joinClub: (studentId: string, clubId: string) => string | null
  leaveClub: (studentId: string, clubId: string) => string | null
  removeClubMember: (studentId: string, clubId: string) => string | null
  saveCourse: (item: Omit<Course, 'id'> & { id?: string }) => void
  saveOffering: (item: Omit<Offering, 'id'> & { id?: string }) => void
  enroll: (studentId: string, offeringId: string, source: EnrollmentSource) => string | null
  drop: (studentId: string, offeringId: string, asAdmin: boolean) => string | null
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Database>(() => {
    const data = loadDb()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return data
  })
  const [user, setUser] = useState<User | null>(() => loadSession(db.users))

  const persist = (next: Database) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setDb(next)
  }

  const log = (next: Database, action: string, detail: string) => {
    next.logs = [
      {
        id: uid(),
        at: nowIso(),
        actor: user?.displayName ?? '系统',
        action,
        detail,
      },
      ...next.logs,
    ].slice(0, 80)
  }

  const value = useMemo<StoreValue>(() => ({
    db,
    user,
    login: (username, password) => {
      const found = db.users.find(
        (item) => item.username === username.trim() && item.password === password,
      )
      if (!found) return '账号或密码不正确'
      sessionStorage.setItem(SESSION_KEY, found.id)
      setUser(found)
      return null
    },
    logout: () => {
      sessionStorage.removeItem(SESSION_KEY)
      setUser(null)
    },
    resetDemo: () => {
      const seed = createSeed()
      persist(seed)
      sessionStorage.removeItem(SESSION_KEY)
      setUser(null)
    },
    saveCollege: (item) => {
      const next = structuredClone(db)
      if (item.id) {
        next.colleges = next.colleges.map((row) => (row.id === item.id ? { ...row, ...item, id: row.id } : row))
      } else {
        next.colleges.push({ ...item, id: uid() })
      }
      persist(next)
    },
    removeCollege: (id) => {
      const next = structuredClone(db)
      next.colleges = next.colleges.filter((row) => row.id !== id)
      persist(next)
    },
    saveMajor: (item) => {
      const next = structuredClone(db)
      if (item.id) {
        next.majors = next.majors.map((row) => (row.id === item.id ? { ...row, ...item, id: row.id } : row))
      } else {
        next.majors.push({ ...item, id: uid() })
      }
      persist(next)
    },
    removeMajor: (id) => {
      const next = structuredClone(db)
      next.majors = next.majors.filter((row) => row.id !== id)
      persist(next)
    },
    saveClass: (item) => {
      const next = structuredClone(db)
      if (item.id) {
        next.classes = next.classes.map((row) => (row.id === item.id ? { ...row, ...item, id: row.id } : row))
      } else {
        next.classes.push({ ...item, id: uid() })
      }
      persist(next)
    },
    removeClass: (id) => {
      const next = structuredClone(db)
      next.classes = next.classes.filter((row) => row.id !== id)
      persist(next)
    },
    saveStudent: (item) => {
      const next = structuredClone(db)
      if (item.id) {
        const prev = next.students.find((row) => row.id === item.id)
        next.students = next.students.map((row) => (row.id === item.id ? { ...row, ...item, id: row.id } : row))
        if (prev && prev.status !== item.status) {
          log(next, '学籍变更', `${item.name}：${prev.status} → ${item.status}`)
        }
      } else {
        const created = { ...item, id: uid() }
        next.students.push(created)
        next.users.push({
          id: uid(),
          username: created.studentNo,
          password: '123456',
          role: 'student',
          displayName: created.name,
          refId: created.id,
        })
        log(next, '新建学籍', `${created.name}（${created.studentNo}）`)
      }
      persist(next)
    },
    setStudentStatus: (id, status) => {
      const next = structuredClone(db)
      const student = next.students.find((row) => row.id === id)
      if (!student || student.status === status) return
      log(next, '学籍变更', `${student.name}：${student.status} → ${status}`)
      student.status = status
      persist(next)
    },
    saveTeacher: (item) => {
      const next = structuredClone(db)
      if (item.id) {
        next.teachers = next.teachers.map((row) => (row.id === item.id ? { ...row, ...item, id: row.id } : row))
      } else {
        const created = { ...item, id: uid() }
        next.teachers.push(created)
        next.users.push({
          id: uid(),
          username: created.staffNo,
          password: '123456',
          role: 'teacher',
          displayName: created.name,
          refId: created.id,
        })
      }
      persist(next)
    },
    saveClub: (item) => {
      const next = structuredClone(db)
      if (item.id) {
        next.clubs = next.clubs.map((row) => (row.id === item.id ? { ...row, ...item, id: row.id } : row))
      } else {
        next.clubs.push({ ...item, id: uid() })
      }
      persist(next)
    },
    joinClub: (studentId, clubId) => {
      const error = canJoinClub(db, studentId, clubId)
      if (error) return error
      const next = structuredClone(db)
      next.clubMemberships.push({ id: uid(), clubId, studentId, joinedAt: nowIso() })
      const student = next.students.find((row) => row.id === studentId)
      const club = next.clubs.find((row) => row.id === clubId)
      log(next, '加入社团', `${student?.name} → ${club?.name}`)
      persist(next)
      return null
    },
    leaveClub: (studentId, clubId) => {
      const error = canLeaveClub(db, studentId, clubId)
      if (error) return error
      const next = structuredClone(db)
      const membership = next.clubMemberships.find(
        (row) => row.studentId === studentId && row.clubId === clubId,
      )
      if (!membership) return '当前没有该成员关系'
      next.clubMemberships = next.clubMemberships.filter((row) => row.id !== membership.id)
      const student = next.students.find((row) => row.id === studentId)
      const club = next.clubs.find((row) => row.id === clubId)
      log(next, '退出社团', `${student?.name} ← ${club?.name}`)
      persist(next)
      return null
    },
    removeClubMember: (studentId, clubId) => {
      const membership = db.clubMemberships.find(
        (row) => row.studentId === studentId && row.clubId === clubId,
      )
      if (!membership) return '当前没有该成员关系'
      const next = structuredClone(db)
      next.clubMemberships = next.clubMemberships.filter((row) => row.id !== membership.id)
      const student = next.students.find((row) => row.id === studentId)
      const club = next.clubs.find((row) => row.id === clubId)
      log(next, '移除社团成员', `${student?.name} ← ${club?.name}`)
      persist(next)
      return null
    },
    saveCourse: (item) => {
      const next = structuredClone(db)
      if (item.id) {
        next.courses = next.courses.map((row) => (row.id === item.id ? { ...row, ...item, id: row.id } : row))
      } else {
        next.courses.push({ ...item, id: uid() })
      }
      persist(next)
    },
    saveOffering: (item) => {
      const next = structuredClone(db)
      if (item.id) {
        next.offerings = next.offerings.map((row) => (row.id === item.id ? { ...row, ...item, id: row.id } : row))
      } else {
        next.offerings.push({ ...item, id: uid() })
      }
      persist(next)
    },
    enroll: (studentId, offeringId, source) => {
      const error = canEnroll(db, studentId, offeringId, source === 'admin')
      if (error) return error
      const next = structuredClone(db)
      next.enrollments.push({
        id: uid(),
        studentId,
        offeringId,
        createdAt: nowIso(),
        source,
      })
      const student = next.students.find((row) => row.id === studentId)
      const offering = next.offerings.find((row) => row.id === offeringId)
      const course = next.courses.find((row) => row.id === offering?.courseId)
      if (source === 'admin') {
        log(next, '强制加选', `${student?.name} → ${course?.name} ${offering?.section}`)
      }
      persist(next)
      return null
    },
    drop: (studentId, offeringId, asAdmin) => {
      const error = canDrop(db, studentId, offeringId, asAdmin)
      if (error) return error
      const next = structuredClone(db)
      const exists = next.enrollments.find(
        (row) => row.studentId === studentId && row.offeringId === offeringId,
      )
      if (!exists) return '未选修该课程'
      next.enrollments = next.enrollments.filter((row) => row.id !== exists.id)
      if (asAdmin) {
        const student = next.students.find((row) => row.id === studentId)
        const offering = next.offerings.find((row) => row.id === offeringId)
        const course = next.courses.find((row) => row.id === offering?.courseId)
        log(next, '强制退选', `${student?.name} ← ${course?.name} ${offering?.section}`)
      }
      persist(next)
      return null
    },
  }), [db, user])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('Store missing')
  return ctx
}

export function roleLabel(role: Role) {
  if (role === 'admin') return '教务管理员'
  if (role === 'teacher') return '教师'
  return '学生'
}
