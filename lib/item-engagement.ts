import { supabase } from './supabase';

type Engagement = 'course_view' | 'course_start' | 'exam_view' | 'exam_start';

export async function trackItemEngagement(id: string, event: Engagement) {
  try {
    await supabase().rpc('record_item_engagement', { p_id: id, p_event: event });
  } catch {
    // Analytics must never interrupt learning or following an exam link.
  }
}
