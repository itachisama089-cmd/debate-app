import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: debateId } = await params
  const supabase = await createServerClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  const { content, image_url, reply_to } = body

  if (!content && !image_url) {
    return NextResponse.json({ error: 'Missing content or image' }, { status: 400 })
  }

  const { data: debate, error: debateError } = await supabase
    .from('debates')
    .select('player_a, player_b, status')
    .eq('id', debateId)
    .single()

  if (debateError || !debate) {
    return NextResponse.json({ error: 'Debate not found' }, { status: 404 })
  }

  if (debate.status !== 'live') {
    return NextResponse.json({ error: 'Debate is not live' }, { status: 400 })
  }

  if (user.id !== debate.player_a && user.id !== debate.player_b) {
    return NextResponse.json({ error: 'Only players can send messages' }, { status: 403 })
  }

  let replyTo: string | null = null
  if (reply_to) {
    const { data: target } = await supabase
      .from('turns')
      .select('id')
      .eq('id', reply_to)
      .eq('debate_id', debateId)
      .maybeSingle()
    if (!target) {
      return NextResponse.json({ error: 'The message you are replying to was not found' }, { status: 400 })
    }
    replyTo = target.id
  }

  const { data, error } = await supabase
    .from('turns')
    .insert({
      debate_id: debateId,
      user_id: user.id,
      content: content || '',
      image_url: image_url || null,
      reply_to: replyTo,
    })
    .select()
    .single()

  if (error) {
    console.error('Error inserting turn:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}