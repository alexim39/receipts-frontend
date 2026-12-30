import { Business, SignatureConfig, SignatureSnapshot, SignatureStyle, User } from './models';

/**
 * Resolve the effective digital-signature settings, defaulting everything from the
 * details the owner already filled in (full name, email, primary phone).
 */
export function resolveSignatureConfig(
  user: User | null | undefined,
  business: Business | null | undefined,
  override?: Partial<SignatureConfig> | null
): SignatureConfig {
  const cfg: Partial<SignatureConfig> = { ...(business?.signatureConfig || {}), ...(override || {}) };
  const pick = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
  const bizPhones = business?.phones || [];
  const style: SignatureStyle =
    cfg.style === 'casual' || cfg.style === 'minimal' || cfg.style === 'classic' ? cfg.style : 'classic';
  return {
    enabled: cfg.enabled !== false,
    displayName: pick(cfg.displayName) || pick(user?.fullName) || pick(business?.businessName),
    title: pick(cfg.title) || 'Authorised Signatory',
    email: (pick(cfg.email) || pick(user?.email) || pick(business?.email)).toLowerCase(),
    phone: pick(cfg.phone) || pick(bizPhones[0]) || pick(user?.phone),
    showEmail: cfg.showEmail !== false,
    showPhone: cfg.showPhone !== false,
    style,
    imagePlacement: cfg.imagePlacement === 'instead' ? 'instead' : 'above',
  };
}

/**
 * Preview signature used in live previews/editor. The masked reference shows where the
 * official DS-XXXXXXXX reference will appear — the server generates the real one and
 * freezes the signature at finalize.
 */
export function previewSignature(config: SignatureConfig, when: string | Date = new Date()): SignatureSnapshot {
  const at = when instanceof Date ? when.toISOString() : when;
  return {
    enabled: config.enabled,
    displayName: config.displayName,
    title: config.title,
    email: config.showEmail ? config.email : '',
    phone: config.showPhone ? config.phone : '',
    style: config.style,
    imagePlacement: config.imagePlacement,
    signedAt: at,
    ref: 'DS-••••••••',
  };
}

/** Device-side reference code for a customer signature applied to a download only. */
export function randomCustomerRef(): string {
  try {
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    return (
      'CS-' +
      Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  } catch {
    return 'CS-' + Math.random().toString(16).slice(2, 10).toUpperCase().padEnd(8, '0');
  }
}
