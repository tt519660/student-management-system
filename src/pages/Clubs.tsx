import { useState } from 'react'
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Table } from '../components/ui'
import { clubMemberCount, clubMembers } from '../lib/clubs'
import { useStore } from '../lib/store'
import type { Club } from '../types'

export function ClubsPage() {
  const { db, user, saveClub, joinClub, leaveClub, removeClubMember } = useStore()
  const [editing, setEditing] = useState<Partial<Club> | null>(null)
  const [rosterId, setRosterId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const studentId = user?.role === 'student' ? user.refId ?? '' : ''
  const isAdmin = user?.role === 'admin'
  const isTeacher = user?.role === 'teacher'

  const clubs = isAdmin
    ? db.clubs
    : isTeacher
      ? db.clubs.filter((club) => club.advisorId === user?.refId)
      : db.clubs.filter((club) => club.active)

  return (
    <div>
      <PageHeader
        kicker="Clubs"
        title={isAdmin ? '社团管理' : '学生社团'}
        subtitle={
          isAdmin
            ? '维护社团目录与成员名单。'
            : isTeacher
              ? '查看你指导的社团。'
              : '浏览启用中的社团，加入感兴趣的校园组织。'
        }
        actions={
          isAdmin ? (
            <Button
              onClick={() =>
                setEditing({
                  category: '学术科技',
                  capacity: 30,
                  active: true,
                })
              }
            >
              新建社团
            </Button>
          ) : null
        }
      />

      {message ? <p className="mb-4 text-sm text-warn">{message}</p> : null}

      {isAdmin ? (
        <Card>
          <Table
            columns={['社团', '分类', '指导教师', '成员', '状态', '']}
            rows={clubs.map((club) => [
              <div key={`${club.id}-summary`}>
                <div className="font-medium">{club.name}</div>
                <div className="text-xs text-muted">{club.description}</div>
              </div>,
              club.category,
              db.teachers.find((teacher) => teacher.id === club.advisorId)?.name ?? '—',
              `${clubMemberCount(db, club.id)} / ${club.capacity}`,
              <Badge key={`${club.id}-status`} tone={club.active ? 'green' : 'muted'}>{club.active ? '启用' : '已停用'}</Badge>,
              <div key={`${club.id}-actions`} className="flex gap-2">
                <button className="text-xs text-accent" onClick={() => setEditing(club)} type="button">
                  编辑
                </button>
                <button className="text-xs text-accent" onClick={() => setRosterId(club.id)} type="button">
                  名单
                </button>
              </div>,
            ])}
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {clubs.length === 0 ? <p className="text-sm text-muted">暂无可展示的社团。</p> : null}
          {clubs.map((club) => {
            const joined = db.clubMemberships.some(
              (membership) => membership.clubId === club.id && membership.studentId === studentId,
            )
            const advisor = db.teachers.find((teacher) => teacher.id === club.advisorId)
            return (
              <Card key={club.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl">{club.name}</h2>
                      <p className="mt-1 text-xs text-muted">{club.category} · 指导教师 {advisor?.name ?? '—'}</p>
                    </div>
                    {joined ? <Badge tone="green">已加入</Badge> : null}
                  </div>
                  <p className="mt-4 text-sm leading-6 text-muted">{club.description}</p>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <span className="text-sm text-muted">
                    已加入 {clubMemberCount(db, club.id)} / {club.capacity} 人
                  </span>
                  {isTeacher ? null : joined ? (
                    <Button
                      variant="danger"
                      onClick={() => setMessage(leaveClub(studentId, club.id))}
                    >
                      退出社团
                    </Button>
                  ) : (
                    <Button
                      variant="line"
                      disabled={clubMemberCount(db, club.id) >= club.capacity}
                      onClick={() => setMessage(joinClub(studentId, club.id))}
                    >
                      加入社团
                    </Button>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {editing && isAdmin ? (
        <Modal title={editing.id ? '编辑社团' : '新建社团'} onClose={() => setEditing(null)}>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              const data = new FormData(event.currentTarget)
              saveClub({
                id: editing.id,
                name: String(data.get('name')),
                category: String(data.get('category')),
                description: String(data.get('description')),
                advisorId: String(data.get('advisorId')),
                capacity: Number(data.get('capacity')),
                active: String(data.get('active')) === 'true',
              })
              setEditing(null)
            }}
          >
            <Field label="社团名称">
              <Input name="name" defaultValue={editing.name} required />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="分类">
                <Input name="category" defaultValue={editing.category} required />
              </Field>
              <Field label="成员上限">
                <Input name="capacity" type="number" min={1} defaultValue={editing.capacity ?? 30} required />
              </Field>
              <Field label="指导教师">
                <Select name="advisorId" defaultValue={editing.advisorId ?? db.teachers[0]?.id}>
                  {db.teachers.map((teacher) => (
                    <option key={teacher.id} value={teacher.id}>
                      {teacher.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="状态">
                <Select name="active" defaultValue={String(editing.active ?? true)}>
                  <option value="true">启用</option>
                  <option value="false">停用</option>
                </Select>
              </Field>
            </div>
            <Field label="社团简介">
              <Input name="description" defaultValue={editing.description} required />
            </Field>
            <Button type="submit">保存</Button>
          </form>
        </Modal>
      ) : null}

      {rosterId ? (
        <RosterModal
          club={db.clubs.find((club) => club.id === rosterId) ?? null}
          db={db}
          onClose={() => setRosterId(null)}
          onRemove={(studentId, clubId) => setMessage(removeClubMember(studentId, clubId))}
        />
      ) : null}
    </div>
  )
}

function RosterModal({
  club,
  db,
  onClose,
  onRemove,
}: {
  club: Club | null
  db: ReturnType<typeof useStore>['db']
  onClose: () => void
  onRemove: (studentId: string, clubId: string) => void
}) {
  if (!club) return null
  return (
    <Modal title={`${club.name} · 成员名单`} onClose={onClose}>
      <Table
        columns={['学号', '姓名', '加入时间', '']}
        empty="还没有学生加入"
        rows={clubMembers(db, club.id).map((membership) => {
          const student = db.students.find((item) => item.id === membership.studentId)
          return [
            student?.studentNo ?? '—',
            student?.name ?? '—',
            new Date(membership.joinedAt).toLocaleDateString('zh-CN'),
            <button
              key={`${membership.id}-remove`}
              className="text-xs text-warn"
              onClick={() => onRemove(membership.studentId, club.id)}
              type="button"
            >
              移除
            </button>,
          ]
        })}
      />
    </Modal>
  )
}
