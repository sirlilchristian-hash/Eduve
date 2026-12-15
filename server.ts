import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, 'uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB

// Server-side admin cryptographic configuration (never exposed to client bundle)
const DEFAULT_TEMP_PIN_HASH =
  'scrypt$eduveTempSalt2026$cb61eff0c146f573f3439706848bc37428c3afb9b7df285502230080a768e3f0baaf5468a0780ab86f13b443b11c6c679a461a35ff40ca9214dd7e880d7c5ce0';
const SESSION_SIGNING_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const AES_KEY_MATERIAL =
  process.env.ADMIN_CREDENTIAL_KEY ||
  process.env.ADMIN_PASSCODE ||
  crypto.randomBytes(32).toString('hex');
const AES_ENCRYPTION_KEY = crypto.scryptSync(AES_KEY_MATERIAL, 'eduve-admin-aes-v1', 32);
const ADMIN_VAULT_PATH = path.resolve(__dirname, '.eduve-admin-vault.json');

interface StoredAdminVault {
  id: 'primary';
  usernameMode: 'any' | 'custom';
  encryptedUsername: string;
  encryptedPassword: string;
  usernameHash: string;
  passwordHash: string;
  encryptionCipher: string;
  updatedAtIso: string;
}

function hashValueScrypt(raw: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(raw, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyScrypt(raw: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  try {
    const derived = crypto.scryptSync(raw, salt, 64);
    const expected = Buffer.from(hexHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function timingSafeCompareText(a: string, b: string): boolean {
  const bufA = crypto.scryptSync(a, 'eduve-cmp-salt', 32);
  const bufB = crypto.scryptSync(b, 'eduve-cmp-salt', 32);
  return crypto.timingSafeEqual(bufA, bufB);
}

function encryptFieldAesGcm(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', AES_ENCRYPTION_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function readAdminVault(): StoredAdminVault | null {
  try {
    if (!fs.existsSync(ADMIN_VAULT_PATH)) return null;
    const raw = fs.readFileSync(ADMIN_VAULT_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAdminVault>;
    if (
      parsed &&
      (parsed.usernameMode === 'any' || parsed.usernameMode === 'custom') &&
      typeof parsed.passwordHash === 'string' &&
      typeof parsed.encryptedUsername === 'string' &&
      typeof parsed.encryptedPassword === 'string'
    ) {
      return {
        id: 'primary',
        usernameMode: parsed.usernameMode,
        encryptedUsername: parsed.encryptedUsername,
        encryptedPassword: parsed.encryptedPassword,
        usernameHash: parsed.usernameHash || 'ANY_USERNAME',
        passwordHash: parsed.passwordHash,
        encryptionCipher: parsed.encryptionCipher || 'AES-256-GCM + SCRYPT',
        updatedAtIso: parsed.updatedAtIso || new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeAdminVault(vault: StoredAdminVault): void {
  fs.writeFileSync(ADMIN_VAULT_PATH, JSON.stringify(vault, null, 2), { mode: 0o600 });
}

function buildDefaultEncryptedVault(): StoredAdminVault {
  const vault: StoredAdminVault = {
    id: 'primary',
    usernameMode: 'any',
    encryptedUsername: encryptFieldAesGcm('ANY_USERNAME'),
    encryptedPassword: encryptFieldAesGcm('TEMP_PIN_ACTIVE'),
    usernameHash: 'ANY_USERNAME',
    passwordHash: DEFAULT_TEMP_PIN_HASH,
    encryptionCipher: 'AES-256-GCM + SCRYPT',
    updatedAtIso: new Date().toISOString(),
  };
  return vault;
}

function issueAdminBearerToken(username: string): { token: string; expiresAt: number } {
  const expiresAt = Date.now() + 12 * 60 * 60 * 1000; // 12 hours
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      role: 'admin',
      exp: expiresAt,
      jti: crypto.randomBytes(8).toString('hex'),
    }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifyAdminBearerToken(authHeader?: string): { sub: string; exp: number } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const rawToken = authHeader.slice('Bearer '.length).trim();
  const dotIdx = rawToken.indexOf('.');
  if (dotIdx <= 0) return null;
  const payload = rawToken.slice(0, dotIdx);
  const sig = rawToken.slice(dotIdx + 1);
  if (!payload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: string;
      role?: string;
      exp?: number;
    };
    if (decoded.role !== 'admin' || !decoded.sub || typeof decoded.exp !== 'number') {
      return null;
    }
    if (decoded.exp <= Date.now()) return null;
    return { sub: decoded.sub, exp: decoded.exp };
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/admin/auth-mode', (_req, res) => {
    const vault = readAdminVault();
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    res.json({
      usernameMode: envPass
        ? process.env.ADMIN_USERNAME?.trim()
          ? 'custom'
          : 'any'
        : vault?.usernameMode ?? 'any',
      hasEnvOverride: Boolean(envPass),
      encryptionCipher: vault?.encryptionCipher ?? 'AES-256-GCM + SCRYPT',
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Username and password/PIN are required.' });
      return;
    }

    const cleanUser = username.trim();
    if (cleanUser.length < 1 || cleanUser.length > 60) {
      res.status(400).json({ error: 'Enter a valid administrator username (1–60 characters).' });
      return;
    }
    if (password.length < 1 || password.length > 128) {
      res.status(400).json({ error: 'Enter your administrator password or PIN.' });
      return;
    }

    const envPass = process.env.ADMIN_PASSCODE?.trim();
    const envUser = process.env.ADMIN_USERNAME?.trim();
    let vault = readAdminVault();
    let authenticated = false;

    if (envPass) {
      const passMatch = timingSafeCompareText(password, envPass);
      const userMatch = envUser
        ? timingSafeCompareText(cleanUser.toLowerCase(), envUser.toLowerCase())
        : true;
      authenticated = passMatch && userMatch;
      if (authenticated && !vault) {
        vault = buildDefaultEncryptedVault();
      }
    } else if (vault && vault.usernameMode === 'custom') {
      const userMatch = verifyScrypt(cleanUser.toLowerCase(), vault.usernameHash);
      const passMatch = verifyScrypt(password, vault.passwordHash);
      authenticated = userMatch && passMatch;
    } else {
      const activeHash = vault?.passwordHash || DEFAULT_TEMP_PIN_HASH;
      authenticated = verifyScrypt(password, activeHash);
      if (authenticated && !vault) {
        vault = buildDefaultEncryptedVault();
        writeAdminVault(vault);
      }
    }

    if (!authenticated || !vault) {
      res.status(401).json({ error: 'Invalid administrator username or password/PIN.' });
      return;
    }

    const session = issueAdminBearerToken(cleanUser);
    res.json({
      token: session.token,
      expiresAt: session.expiresAt,
      username: cleanUser,
      credentialRecord: vault,
    });
  });

  app.get('/api/admin/credentials', (req, res) => {
    const authPayload = verifyAdminBearerToken(req.headers.authorization);
    if (!authPayload) {
      res.status(401).json({ error: 'Administrator session required.' });
      return;
    }
    const vault = readAdminVault() ?? buildDefaultEncryptedVault();
    res.json({
      adminUsername: authPayload.sub,
      hasEnvOverride: Boolean(process.env.ADMIN_PASSCODE?.trim()),
      credentialRecord: vault,
    });
  });

  app.post('/api/admin/credentials', (req, res) => {
    const authPayload = verifyAdminBearerToken(req.headers.authorization);
    if (!authPayload) {
      res.status(401).json({ error: 'Administrator session required.' });
      return;
    }

    const { mode, username, password } = req.body ?? {};
    if (mode === 'reset_temp') {
      const resetVault = buildDefaultEncryptedVault();
      writeAdminVault(resetVault);
      res.json({ ok: true, credentialRecord: resetVault });
      return;
    }

    if (typeof username !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Both a new username and password/PIN are required.' });
      return;
    }

    const cleanUser = username.trim();
    if (cleanUser.length < 2 || cleanUser.length > 60) {
      res.status(400).json({ error: 'Username must be between 2 and 60 characters.' });
      return;
    }
    if (password.length < 4 || password.length > 128) {
      res.status(400).json({ error: 'Password or PIN must be at least 4 characters.' });
      return;
    }

    const updatedVault: StoredAdminVault = {
      id: 'primary',
      usernameMode: 'custom',
      encryptedUsername: encryptFieldAesGcm(cleanUser),
      encryptedPassword: encryptFieldAesGcm(password),
      usernameHash: hashValueScrypt(cleanUser.toLowerCase()),
      passwordHash: hashValueScrypt(password),
      encryptionCipher: 'AES-256-GCM + SCRYPT',
      updatedAtIso: new Date().toISOString(),
    };
    writeAdminVault(updatedVault);
    res.json({ ok: true, credentialRecord: updatedVault });
  });

  // Evidence upload endpoint: stores validated image safely on disk and returns a short URL
  app.post('/api/evidence/upload', (req, res) => {
    try {
      const { mimeType, dataBase64 } = req.body ?? {};
      if (typeof mimeType !== 'string' || !(mimeType in ALLOWED_MIME_TYPES)) {
        res.status(400).json({ error: 'Only JPEG, PNG, or WebP evidence photos are accepted.' });
        return;
      }
      if (typeof dataBase64 !== 'string' || dataBase64.length < 16) {
        res.status(400).json({ error: 'Invalid or empty evidence image payload.' });
        return;
      }

      const cleanedBase64 = dataBase64.replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(cleanedBase64, 'base64');

      if (buffer.byteLength === 0 || buffer.byteLength > MAX_UPLOAD_BYTES) {
        res.status(400).json({ error: 'Evidence photo must be under 2 MB.' });
        return;
      }

      const ext = ALLOWED_MIME_TYPES[mimeType];
      const fileId = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
      const targetPath = path.join(uploadsDir, fileId);
      fs.writeFileSync(targetPath, buffer);

      res.json({
        evidenceUrl: `/api/evidence/${fileId}`,
        sizeBytes: buffer.byteLength,
      });
    } catch (error) {
      console.error('Evidence upload failed:', error);
      res.status(500).json({ error: 'Failed to store evidence photo.' });
    }
  });

  // Safe evidence file retrieval with strict filename sanitization
  app.get('/api/evidence/:filename', (req, res) => {
    const rawName = path.basename(req.params.filename || '');
    if (!/^[0-9]+-[a-f0-9]{12}\.(jpg|png|webp)$/.test(rawName)) {
      res.status(400).json({ error: 'Invalid evidence filename.' });
      return;
    }

    const filePath = path.join(uploadsDir, rawName);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Evidence photo not found.' });
      return;
    }

    res.sendFile(filePath);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Eduve server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
