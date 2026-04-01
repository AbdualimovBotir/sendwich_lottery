/** Admin API route'lari uchun oddiy himoya */
export function checkAdminAuth(req) {
  const auth = req.headers['authorization'] || '';
  const token = auth.replace('Bearer ', '').trim();
  return token === process.env.ADMIN_PASSWORD && token.length > 0;
}
