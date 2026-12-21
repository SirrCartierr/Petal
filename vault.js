// Web Crypto only. The passphrase is never persisted. Each write uses a fresh IV.
const encoder = new TextEncoder();
const encode = bytes => {
  let text = '';
  for (let i=0; i<bytes.length; i+=8192) text += String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(text);
};
const decode = value => Uint8Array.from(atob(value), c=>c.charCodeAt(0));

export async function derive(passphrase, salt = crypto.getRandomValues(new Uint8Array(16))) {
  if (!crypto.subtle) throw new Error('Open Petal over HTTPS or localhost to use encryption.');
  const material = await crypto.subtle.importKey('raw', encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    {name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'}, material,
    {name:'AES-GCM',length:256}, false, ['encrypt','decrypt']);
  return {key,salt:encode(salt)};
}

export async function seal(data, vault) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({name:'AES-GCM',iv}, vault.key, encoder.encode(JSON.stringify(data)));
  return {petal:'locked-v1', salt:vault.salt, iv:encode(iv), payload:encode(new Uint8Array(encrypted))};
}

export async function unseal(file, passphrase) {
  if (file?.petal !== 'locked-v1' || typeof file.payload!=='string' || file.salt?.length!==24 || file.iv?.length!==16)
    throw new Error('Choose an encrypted Petal backup.');
  const vault = await derive(passphrase, decode(file.salt));
  try {
    const bytes = await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(file.iv)}, vault.key, decode(file.payload));
    return {data:JSON.parse(new TextDecoder().decode(bytes)),vault};
  } catch {
    throw new Error('The passphrase is incorrect or the data is damaged.');
  }
}
