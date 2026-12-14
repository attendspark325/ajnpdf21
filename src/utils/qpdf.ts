/**
 * QPDF (compiled to WebAssembly) for real PDF encryption and decryption in the
 * browser. Loaded only when a security tool runs; nothing leaves the device.
 */
import { AppError, throwIfAborted, validatePdfFile } from './pdfEngine';
import type { ProgressFn } from './pdfTools';

interface QpdfModule {
  FS: {
    writeFile(path: string, data: Uint8Array): void;
    readFile(path: string): Uint8Array;
  };
  callMain(args: string[]): number;
}

async function createQpdf(errors: string[]): Promise<QpdfModule> {
  const [{ default: createModule }, { default: wasmUrl }] = await Promise.all([
    import('@neslinesli93/qpdf-wasm'),
    import('@neslinesli93/qpdf-wasm/dist/qpdf.wasm?url'),
  ]);
  const options = {
    locateFile: () => wasmUrl,
    noInitialRun: true,
    print: () => undefined,
    printErr: (text: string) => errors.push(text),
  };
  // This build ignores print/printErr and binds console.error when the factory
  // starts. Hand it a capturing function for that instant so qpdf messages are
  // collected for our error handling instead of cluttering the console.
  const originalError = console.error;
  console.error = (...args: unknown[]) => {
    errors.push(args.map(String).join(' '));
  };
  let pending: Promise<unknown>;
  try {
    pending = createModule(options as unknown as Parameters<typeof createModule>[0]);
  } finally {
    console.error = originalError;
  }
  return (await pending) as unknown as QpdfModule;
}

/** Run one qpdf command on a fresh module instance (keeps memory clean). */
async function runQpdf(input: Uint8Array, args: (inPath: string, outPath: string) => string[]) {
  const errors: string[] = [];
  const qpdf = await createQpdf(errors);
  const inPath = '/input.pdf';
  const outPath = '/output.pdf';
  qpdf.FS.writeFile(inPath, input);
  let code: number;
  try {
    code = qpdf.callMain(args(inPath, outPath));
  } catch (err) {
    // Emscripten signals exit() by throwing an ExitStatus object.
    const status = (err as { status?: number })?.status;
    code = typeof status === 'number' ? status : 1;
  }
  let output: Uint8Array | null = null;
  try {
    output = qpdf.FS.readFile(outPath);
  } catch {
    output = null;
  }
  return { code, output, errors: errors.join('\n') };
}

export interface ProtectOptions {
  userPassword: string;
  /** Owner password controls permission changes. Defaults to a random value. */
  ownerPassword?: string;
  allowPrint: boolean;
  allowCopy: boolean;
  allowEdit: boolean;
}

function randomPassword(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function protectPdf(
  file: File,
  opts: ProtectOptions,
  onProgress: ProgressFn,
  signal?: AbortSignal
): Promise<Uint8Array> {
  if (!opts.userPassword) {
    throw new AppError('BUILD_OUTPUT', 'NO_PASSWORD', 'Enter a password to protect the PDF.');
  }
  await validatePdfFile(file);
  onProgress(10, 'Loading the encryption engine...');
  const input = new Uint8Array(await file.arrayBuffer());
  throwIfAborted(signal);
  onProgress(35, 'Encrypting with AES-256...');
  const owner = opts.ownerPassword || randomPassword();
  const { code, output, errors } = await runQpdf(input, (inPath, outPath) => [
    '--encrypt',
    opts.userPassword,
    owner,
    '256',
    `--print=${opts.allowPrint ? 'full' : 'none'}`,
    `--extract=${opts.allowCopy ? 'y' : 'n'}`,
    `--modify=${opts.allowEdit ? 'all' : 'none'}`,
    '--',
    inPath,
    outPath,
  ]);
  throwIfAborted(signal);
  if (!output || (code !== 0 && code !== 3)) {
    if (/password/i.test(errors)) {
      throw new AppError('PARSE_PDF', 'PASSWORD', 'This PDF already has a password. Unlock it first, then protect it again.');
    }
    throw new AppError('BUILD_OUTPUT', 'ENGINE_FAILED', 'Could not encrypt this PDF. The file may be damaged.', new Error(errors));
  }
  onProgress(100, 'Complete');
  return output;
}

export type EncryptionState = 'none' | 'open-password' | 'permissions-only';

/** Inspect whether a PDF needs a password to open. */
export async function detectEncryption(file: File): Promise<EncryptionState> {
  const input = new Uint8Array(await file.arrayBuffer());
  // qpdf --requires-password exit codes: 0 = needs password, 2 = not encrypted,
  // 3 = encrypted but opens without a password.
  const { code } = await runQpdf(input, (inPath) => ['--requires-password', inPath]);
  if (code === 0) return 'open-password';
  if (code === 3) return 'permissions-only';
  // This qpdf build opens the file before answering, so a password-locked file
  // also exits with 2 (the same as "not encrypted"). Tell them apart by trying
  // to read the page count without a password.
  const probe = await runQpdf(input, (inPath) => ['--show-npages', inPath]);
  return probe.code === 0 ? 'none' : 'open-password';
}

export async function unlockPdf(
  file: File,
  password: string,
  onProgress: ProgressFn,
  signal?: AbortSignal
): Promise<Uint8Array> {
  onProgress(10, 'Loading the decryption engine...');
  const input = new Uint8Array(await file.arrayBuffer());
  throwIfAborted(signal);
  onProgress(40, 'Removing the password...');
  const { code, output, errors } = await runQpdf(input, (inPath, outPath) => [
    `--password=${password}`,
    '--decrypt',
    inPath,
    outPath,
  ]);
  throwIfAborted(signal);
  if (!output || (code !== 0 && code !== 3)) {
    if (/invalid password/i.test(errors) || code === 2) {
      throw new AppError('PARSE_PDF', 'WRONG_PASSWORD', 'That password is not correct. Check it and try again.');
    }
    throw new AppError('BUILD_OUTPUT', 'ENGINE_FAILED', 'Could not unlock this PDF. The file may be damaged.', new Error(errors));
  }
  onProgress(100, 'Complete');
  return output;
}
