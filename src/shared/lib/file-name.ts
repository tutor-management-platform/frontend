// A default title for an uploaded file: its name without the extension,
// capped at the 255 characters a title may hold.
export function titleFromFileName(fileName: string): string {
  const withoutExtension = fileName.replace(/\.[^./\\]+$/, '')
  return (withoutExtension || fileName).slice(0, 255)
}
