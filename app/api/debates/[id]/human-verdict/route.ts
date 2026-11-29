import { NextResponse } from 'next/server'
import { admin } from '@/lib/supabase/admin'
import { createServerClient } from '@/lib/supabase/server'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { id } = await params
  
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { winner_id, rationale } = await req.json()

  if (!rationale || rationale.trim().length < 10) {
    return NextResponse.json({ error: 'Rationale must be at least 10 characters' }, { status: 400 })
  }

  const { data: debate } = await admin.from('debates').select('*').eq('id', id).single()
  
  if (!debate) return NextResponse.json({ error: 'Debate not found' }, { status: 404 })
  if (debate.judge_id !== user.id) return NextResponse.json({ error: 'You are not the judge' }, { status: 403 })
  if (debate.status !== 'judging') return NextResponse.json({ error: 'Debate is not in judging phase' }, { status: 400 })

  if (winner_id !== 'draw' && winner_id !== debate.player_a && winner_id !== debate.player_b) {
    return NextResponse.json({ error: 'Invalid winner selection' }, { status: 400 })
  }

  // FIX 2: Save the judgment FIRST. If this fails, the debate stays in 'judging'.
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

  // Now it is safe to mark as completed
  await admin.from('debates').update({ status: 'completed', completed_at: new Date().toISOString(), judge_wait_until: null }).eq('id', id)

  // FIX 3 & 4: Award points (Require 3+ substantive messages from BOTH players)
  if (!debate.is_private) {
    const { data: turns } = await admin.from('turns').select('user_id, content').eq('debate_id', id)
    
    const validTurnsA = turns?.filter(t => t.user_id === debate.player_a && t.content && t.content.trim().length >= 15).length || 0;
    const validTurnsB = turns?.filter(t => t.user_id === debate.player_b && t.content && t.content.trim().length >= 15).length || 0;

    if (validTurnsA >= 3 && validTurnsB >= 3) {
      const ptsA = winner_id === debate.player_a ? 10 : winner_id === 'draw' ? 5 : 3
      const ptsB = winner_id === debate.player_b ? 10 : winner_id === 'draw' ? 5 : 3
      
      await admin.rpc('increment_points', { uid: debate.player_a, amt: ptsA })
      await admin.rpc('increment_points', { uid: debate.player_b, amt: ptsB })
    }
  }

  return NextResponse.json({ success: true })
}