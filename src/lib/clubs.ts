import type { Club, ClubMembership, Database } from '../types'

export function clubMemberCount(db: Database, clubId: string) {
  return db.clubMemberships.filter((item) => item.clubId === clubId).length
}

export function clubMembers(db: Database, clubId: string): ClubMembership[] {
  return db.clubMemberships.filter((item) => item.clubId === clubId)
}

export function studentClubs(db: Database, studentId: string): Club[] {
  const ids = new Set(
    db.clubMemberships.filter((item) => item.studentId === studentId).map((item) => item.clubId),
  )
  return db.clubs.filter((item) => ids.has(item.id))
}

export function canJoinClub(db: Database, studentId: string, clubId: string): string | null {
  const student = db.students.find((item) => item.id === studentId)
  const club = db.clubs.find((item) => item.id === clubId)
  if (!student || !club) return '记录不存在'
  if (!club.active) return '该社团已停用'
  if (student.status !== '在读') return '仅在读学生可以加入社团'
  if (db.clubMemberships.some((item) => item.studentId === studentId && item.clubId === clubId)) {
    return '已经加入该社团'
  }
  if (clubMemberCount(db, clubId) >= club.capacity) return '社团人数已满'
  return null
}

export function canLeaveClub(db: Database, studentId: string, clubId: string): string | null {
  return db.clubMemberships.some((item) => item.studentId === studentId && item.clubId === clubId)
    ? null
    : '当前没有该成员关系'
}
