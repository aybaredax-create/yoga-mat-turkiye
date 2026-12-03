export interface SelectedLogoFile {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
}

export const LOGO_ACCEPT_ATTR = '.png,.jpg,.jpeg,.pdf,.svg';
export const MAX_CLIENT_LOGO_BYTES = 3 * 1024 * 1024;

const ALLOWED_EXTS = ['.png', '.jpg', '.jpeg', '.pdf', '.svg'];

export function formatLogoSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function readAndValidateLogoFile(
  file: File
): Promise<{ ok: true; file: SelectedLogoFile } | { ok: false; error: string }> {
  return new Promise((resolve) => {
    const lowerName = file.name.toLowerCase();
    const hasAllowedExt = ALLOWED_EXTS.some((ext) => lowerName.endsWith(ext));
    if (!hasAllowedExt) {
      resolve({
        ok: false,
        error: 'Yalnızca PNG, JPG, JPEG, PDF veya SVG logo dosyaları yükleyebilirsiniz.',
      });
      return;
    }

    if (file.size <= 0) {
      resolve({ ok: false, error: 'Seçilen dosya boş görünüyor. Lütfen başka bir dosya seçin.' });
      return;
    }

    if (file.size > MAX_CLIENT_LOGO_BYTES) {
      resolve({
        ok: false,
        error: 'Logo dosyası en fazla 3 MB boyutunda olabilir.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string' || !reader.result.startsWith('data:')) {
        resolve({ ok: false, error: 'Logo dosyası okunamadı. Lütfen tekrar deneyin.' });
        return;
      }
      resolve({
        ok: true,
        file: {
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          dataUrl: reader.result,
        },
      });
    };
    reader.onerror = () => {
      resolve({ ok: false, error: 'Logo dosyası okunamadı. Lütfen tekrar deneyin.' });
    };
    reader.readAsDataURL(file);
  });
}
