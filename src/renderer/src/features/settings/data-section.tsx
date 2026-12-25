import { useId } from 'react'
import { DownloadIcon, FolderOpenIcon, UploadIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'

export interface DataSectionProps {
  isExporting?: boolean
  /** Whether a backup file is being chosen or checked. */
  isChoosing?: boolean
  exportError?: string
  chooseError?: string
  /** Whether data replaced by an earlier restore is still available. */
  hasRestorePoint: boolean
  onExport: () => void
  onChoose: () => void
  onOpenRestorePoints: () => void
}

export function DataSection({
  isExporting = false,
  isChoosing = false,
  exportError,
  chooseError,
  hasRestorePoint,
  onExport,
  onChoose,
  onOpenRestorePoints
}: DataSectionProps): React.JSX.Element {
  const headingId = useId()
  const isBusy = isExporting || isChoosing

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="font-medium">
        資料
      </h2>
      <div className="divide-y rounded-lg border bg-card text-card-foreground">
        <SettingRow
          title="匯出備份"
          description="將所有應徵與行程存成一個檔案，建議存到這台電腦以外的地方。檔案沒有加密，內含筆記等個人資料。"
          error={exportError}
        >
          <Button variant="outline" focusableWhenDisabled disabled={isBusy} onClick={onExport}>
            <DownloadIcon />
            {isExporting ? '匯出中…' : '匯出備份'}
          </Button>
        </SettingRow>
        <SettingRow
          title="從備份還原"
          description="以備份檔取代目前的所有資料。選擇檔案後會先顯示內容，確認後才還原。"
          error={chooseError}
        >
          <Button variant="outline" focusableWhenDisabled disabled={isBusy} onClick={onChoose}>
            <UploadIcon />
            {isChoosing ? '讀取中…' : '選擇備份檔'}
          </Button>
        </SettingRow>
        {hasRestorePoint && (
          <SettingRow
            title="還原前的資料"
            description="每次還原前都會自動備份，保留最近 3 份。還原錯檔案時，可以從這裡找回。"
          >
            <Button variant="outline" onClick={onOpenRestorePoints}>
              <FolderOpenIcon />
              開啟資料夾
            </Button>
          </SettingRow>
        )}
      </div>
    </section>
  )
}

interface SettingRowProps {
  title: string
  description: string
  error?: string
  children: React.ReactNode
}

function SettingRow({ title, description, error, children }: SettingRowProps): React.JSX.Element {
  return (
    <div className="flex items-center gap-6 p-4 [&_button]:aria-disabled:opacity-50">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
        {error && <FieldError>{error}</FieldError>}
      </div>
      {children}
    </div>
  )
}
