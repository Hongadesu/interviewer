import { isHttpUrl, type ApplicationFields } from '@shared/applications'

type JobIdentity = Pick<ApplicationFields, 'company' | 'title' | 'url'>
export type JobIdentityErrors = Partial<Record<keyof JobIdentity, string>>

export function validateJobIdentity({ company, title, url }: JobIdentity): JobIdentityErrors {
  return {
    ...(!company.trim() && { company: '請輸入公司' }),
    ...(!title.trim() && { title: '請輸入職稱' }),
    ...(url.trim() && !isHttpUrl(url.trim()) && { url: '請輸入 http 或 https 開頭的連結' })
  }
}

export function focusFirstInvalidField(form: HTMLFormElement): void {
  // Wait for React to mark the invalid fields.
  requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
}
