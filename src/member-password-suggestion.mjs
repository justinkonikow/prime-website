// Runs only in the user's browser. No credential is sent or saved here.
export function suggestMemberPassword(random = globalThis.crypto) {
 if (typeof random?.getRandomValues !== 'function') throw Error('Secure password suggestions are unavailable. Use your password manager instead.');
 const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
 const bytes = new Uint8Array(20);
 random.getRandomValues(bytes);
 // Exactly 64 symbols: masking is unbiased and retains 120 random bits.
 return Array.from(bytes, byte => alphabet[byte & 63]).join('');
}
