import { NextResponse } from 'next/server'
import { admin } from '@/lib/supabase/admin'
import { createServerClient } from '@/lib/supabase/server'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { id } = await params
  
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { winner_id, rationale } = await req.json()

  // 1. Fetch the debate
  const { data: debate } = await admin.from('debates').select('*').eq('id', id).single()
  
  if (!debate) {
    return NextResponse.json({ error: 'Debate not found' }, { status: 404 })
  }

  // 2. Verify the user is the assigned judge
  if (debate.judge_id !== user.id) {
    return NextResponse.json({ error: 'You are not the judge for this debate' }, { status: 403 })
  }

  // 3. Validate the winner
  if (winner_id !== 'draw' && winner_id !== debate.player_a && winner_id !== debate.player_b) {
    return NextResponse.json({ error: 'Invalid winner selection' }, { status: 400 })
  }

  // 4. Atomically mark completed to prevent double point awards
  const { data: completedDebate, error: completeError } = await admin
    .from('debates')
    .update({ status: 'completed', completed_at: new Date().toISOString(), judge_wait_until: null })
    .eq('id', id)
    .eq('status', 'judging') // <--- Only works if it's currently judging
    .select()
    .maybeSingle()

  if (completeError || !completedDebate) {
    return NextResponse.json({ error: 'Debate is already completed or not in judging phase' }, { status: 400 })
  }

  // 5. Save the human verdict (Give default scores so the UI doesn't show zeros)
  const defaultScores = {
    player_a: { argument: winner_id === debate.player_a ? 10 : winner_id === 'draw' ? 7 : 5, rebuttal: 0, evidence: 0, clarity: 0, conduct: 0 },
    player_b: { argument: winner_id === debate.player_b ? 10 : winner_id === 'draw' ? 7 : 5, rebuttal: 0, evidence: 0, clarity: 0, conduct: 0 }
  }

  const { error: judgeError } = await admin.from('judgments').upsert({
    debate_id: id,
    winner_id: winner_id === 'draw' ? null : winner_id,
    scores: defaultScores,
    rationale: rationale,
    judge_type: 'human',
    model_version: 'human'
  }, { onConflict: 'debate_id' })

  if (judgeError) {
    console.error("Failed to save human verdict:", judgeError)
    return NextResponse.json({ error: judgeError.message }, { status: 500 })
  }

  // 6. Award points (Only for public debates, using correct uid/amt)
  if (!debate.is_private) {
    const ptsA = winner_id === debate.player_a ? 10 : winner_id === 'draw' ? 5 : 3
    const ptsB = winner_id === debate.player_b ? 10 : winner_id === 'draw' ? 5 : 3
    
    const { error: errA } = await admin.rpc('increment_points', { uid: debate.player_a, amt: ptsA })
    const { error: errB } = await admin.rpc('increment_points', { uid: debate.player_b, amt: ptsB })
    
    if (errA) console.error("Failed to award points to Player A:", errA)
    if (errB) console.error("Failed to award points to Player B:", errB)
  }

  return NextResponse.json({ success: true })
}