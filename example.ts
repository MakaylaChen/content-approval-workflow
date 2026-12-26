import { initial, publicView, transition, type State } from './index.ts'

let notice: State = initial

function apply(action: Parameters<typeof transition>[2]) {
  const result = transition(notice, notice.version, action)
  if (!result.ok) throw new Error(result.reason)
  notice = result.state
  console.log(action.type, '读者看到：', publicView(notice)?.text ?? '暂无公告')
}

apply({ type: 'submit', text: '展厅周六开放' })
apply({ type: 'approve', revision: 1 })
apply({ type: 'submit', text: '展厅周日开放' })
apply({ type: 'reject', revision: 3 })
apply({ type: 'submit', text: '展厅周六、周日开放' })
apply({ type: 'approve', revision: 5 })
