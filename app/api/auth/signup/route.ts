import { readJson, errorResponse, withSession } from '@/lib/session'
import { signUp, me } from '@/lib/store'
export const dynamic = 'force-dynamic'
export async function POST(req: Request) {
  try {
    const { token, user } = await signUp(await readJson(req))
    return withSession({ user: await me(user.id) }, token)
  } catch (e) { return errorResponse(e) }
}
