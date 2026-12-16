const supportedFeatures = ['catalog', 'dealers', 'news', 'forms'];

export function readApiSettings(env) {
  const baseUrl = env.MASTERKIT_API_BASE_URL?.trim();
  const featureList = env.MASTERKIT_API_FEATURES?.trim();
  if (!baseUrl && !featureList) return null;
  if (!baseUrl || !featureList) throw new Error('Set both MASTERKIT_API_BASE_URL and MASTERKIT_API_FEATURES.');

  const features = [...new Set(featureList.split(',').map(value => value.trim()))];
  if (features.some(feature => !supportedFeatures.includes(feature))) {
    throw new Error(`MASTERKIT_API_FEATURES allows only ${supportedFeatures.join(', ')}.`);
  }

  const relative = baseUrl.startsWith('/') && !baseUrl.startsWith('//');
  let url;
  try { url = relative ? new URL(baseUrl, 'https://site.invalid') : new URL(baseUrl); }
  catch { throw new Error('MASTERKIT_API_BASE_URL must be a root-relative path or an HTTPS URL.'); }
  if (/[\s\\?#]/.test(baseUrl) || url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('MASTERKIT_API_BASE_URL must use HTTPS and cannot contain credentials, query or fragment.');
  }
  return { baseUrl: (relative ? url.pathname : url.href).replace(/\/+$/, ''), features };
}
