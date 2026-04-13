import { SupabaseClient } from '@supabase/supabase-js';
import { ReadingPlan, ScheduleEntry, ReadingProgress } from './types';
import { generateSchedule } from './schedule';

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function createPlanWithGroup(
  supabase: SupabaseClient,
  userId: string,
  name: string,
  totalDays: number,
  startDate: string
): Promise<{ plan: ReadingPlan; inviteCode: string } | null> {
  const inviteCode = generateInviteCode();

  // 1. 그룹 생성
  const { data: group, error: groupErr } = await supabase
    .from('groups')
    .insert({ name, invite_code: inviteCode, created_by: userId })
    .select()
    .single();

  if (groupErr) {
    console.error('Group creation failed:', groupErr);
    return null;
  }

  // 2. 그룹 멤버로 자신 추가
  await supabase
    .from('group_members')
    .insert({ group_id: group.id, user_id: userId });

  // 3. 플랜 생성
  const { data: plan, error: planErr } = await supabase
    .from('reading_plans')
    .insert({
      creator_id: userId,
      group_id: group.id,
      name,
      total_days: totalDays,
      start_date: startDate,
    })
    .select()
    .single();

  if (planErr) {
    console.error('Plan creation failed:', planErr);
    return null;
  }

  // 4. 스케줄 생성 및 저장
  const schedule = generateSchedule(totalDays);
  const scheduleRows = schedule.map((entry) => ({
    plan_id: plan.id,
    day_number: entry.dayNumber,
    book: entry.book,
    start_chapter: entry.startChapter,
    end_chapter: entry.endChapter,
  }));

  // Supabase는 한번에 1000행까지 insert 가능, 분할 처리
  for (let i = 0; i < scheduleRows.length; i += 500) {
    const batch = scheduleRows.slice(i, i + 500);
    const { error: schedErr } = await supabase
      .from('plan_schedules')
      .insert(batch);
    if (schedErr) {
      console.error('Schedule insert failed:', schedErr);
      return null;
    }
  }

  // 5. 플랜 멤버로 자신 추가
  await supabase
    .from('plan_members')
    .insert({ plan_id: plan.id, user_id: userId });

  // 스케줄 데이터를 다시 가져오기 (id 포함)
  const { data: savedSchedule } = await supabase
    .from('plan_schedules')
    .select('*')
    .eq('plan_id', plan.id)
    .order('day_number', { ascending: true });

  const fullPlan: ReadingPlan = {
    id: plan.id,
    name: plan.name,
    totalDays: plan.total_days,
    startDate: plan.start_date,
    createdAt: plan.created_at,
    schedule: (savedSchedule || []).map((s: Record<string, unknown>) => ({
      id: s.id as string,
      dayNumber: s.day_number as number,
      book: s.book as string,
      startChapter: s.start_chapter as number,
      endChapter: s.end_chapter as number,
    })),
  };

  return { plan: fullPlan, inviteCode };
}

export async function getMyPlan(
  supabase: SupabaseClient,
  userId: string
): Promise<{ plan: ReadingPlan; inviteCode: string | null } | null> {
  // 내가 멤버인 플랜 가져오기
  const { data: membership } = await supabase
    .from('plan_members')
    .select('plan_id')
    .eq('user_id', userId)
    .order('joined_at', { ascending: false })
    .limit(1)
    .single();

  if (!membership) return null;

  const { data: plan } = await supabase
    .from('reading_plans')
    .select('*')
    .eq('id', membership.plan_id)
    .single();

  if (!plan) return null;

  const { data: schedule } = await supabase
    .from('plan_schedules')
    .select('*')
    .eq('plan_id', plan.id)
    .order('day_number', { ascending: true });

  // 초대 코드 가져오기
  let inviteCode: string | null = null;
  if (plan.group_id) {
    const { data: group } = await supabase
      .from('groups')
      .select('invite_code')
      .eq('id', plan.group_id)
      .single();
    inviteCode = group?.invite_code || null;
  }

  return {
    plan: {
      id: plan.id,
      name: plan.name,
      totalDays: plan.total_days,
      startDate: plan.start_date,
      createdAt: plan.created_at,
      schedule: (schedule || []).map((s: Record<string, unknown>) => ({
        id: s.id as string,
        dayNumber: s.day_number as number,
        book: s.book as string,
        startChapter: s.start_chapter as number,
        endChapter: s.end_chapter as number,
      })),
    },
    inviteCode,
  };
}

export async function getMyProgress(
  supabase: SupabaseClient,
  userId: string,
  planId: string
): Promise<ReadingProgress[]> {
  const { data } = await supabase
    .from('reading_progress')
    .select('schedule_id, completed_at')
    .eq('user_id', userId)
    .eq('plan_id', planId);

  return (data || []).map((r: Record<string, unknown>) => ({
    scheduleId: r.schedule_id as string,
    completedAt: r.completed_at as string | null,
  }));
}

export async function toggleProgressDB(
  supabase: SupabaseClient,
  userId: string,
  planId: string,
  scheduleId: string
): Promise<boolean> {
  // 이미 완료되었는지 확인
  const { data: existing } = await supabase
    .from('reading_progress')
    .select('id')
    .eq('user_id', userId)
    .eq('plan_id', planId)
    .eq('schedule_id', scheduleId)
    .single();

  if (existing) {
    // 완료 취소
    await supabase
      .from('reading_progress')
      .delete()
      .eq('id', existing.id);
    return false;
  } else {
    // 완료 표시
    await supabase
      .from('reading_progress')
      .insert({ user_id: userId, plan_id: planId, schedule_id: scheduleId });
    return true;
  }
}

export async function joinPlanByInviteCode(
  supabase: SupabaseClient,
  userId: string,
  inviteCode: string
): Promise<{ success: boolean; error?: string; planName?: string }> {
  // 1. 초대 코드로 그룹 찾기
  const { data: group } = await supabase
    .from('groups')
    .select('id, name')
    .eq('invite_code', inviteCode.toUpperCase())
    .single();

  if (!group) {
    return { success: false, error: '유효하지 않은 초대 코드입니다' };
  }

  // 2. 이미 그룹 멤버인지 확인
  const { data: existingMember } = await supabase
    .from('group_members')
    .select('id')
    .eq('group_id', group.id)
    .eq('user_id', userId)
    .single();

  if (existingMember) {
    return { success: false, error: '이미 참여 중인 그룹입니다' };
  }

  // 3. 그룹 멤버 추가
  await supabase
    .from('group_members')
    .insert({ group_id: group.id, user_id: userId });

  // 4. 이 그룹의 플랜 찾기
  const { data: plan } = await supabase
    .from('reading_plans')
    .select('id, name')
    .eq('group_id', group.id)
    .single();

  if (!plan) {
    return { success: false, error: '이 그룹에 연결된 플랜이 없습니다' };
  }

  // 5. 플랜 멤버 추가
  await supabase
    .from('plan_members')
    .insert({ plan_id: plan.id, user_id: userId });

  return { success: true, planName: plan.name };
}

export interface GroupMemberProgress {
  userId: string;
  email: string;
  completedCount: number;
  totalEntries: number;
  percentage: number;
}

export async function getGroupProgress(
  supabase: SupabaseClient,
  planId: string,
  groupId: string
): Promise<GroupMemberProgress[]> {
  // 그룹 멤버 가져오기
  const { data: members } = await supabase
    .from('group_members')
    .select('user_id')
    .eq('group_id', groupId);

  if (!members || members.length === 0) return [];

  // 전체 스케줄 수
  const { count: totalEntries } = await supabase
    .from('plan_schedules')
    .select('*', { count: 'exact', head: true })
    .eq('plan_id', planId);

  const total = totalEntries || 0;

  // 각 멤버의 진행 상황
  const results: GroupMemberProgress[] = [];

  for (const member of members) {
    const { count: completedCount } = await supabase
      .from('reading_progress')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', member.user_id)
      .eq('plan_id', planId);

    // 사용자 이메일 가져오기 (auth.users에서)
    const { data: userData } = await supabase.auth.admin.getUserById(member.user_id).catch(() => ({ data: null }));

    let email = '멤버';
    if (userData && 'user' in userData && userData.user) {
      email = (userData.user as { email?: string }).email || '멤버';
    }

    // auth.admin 접근 불가 시 fallback
    if (email === '멤버') {
      const { data: profile } = await supabase
        .from('plan_members')
        .select('user_id')
        .eq('plan_id', planId)
        .eq('user_id', member.user_id)
        .single();
      if (profile) {
        email = `멤버 ${(member.user_id as string).slice(0, 4)}`;
      }
    }

    results.push({
      userId: member.user_id,
      email,
      completedCount: completedCount || 0,
      totalEntries: total,
      percentage: total > 0 ? Math.round(((completedCount || 0) / total) * 100) : 0,
    });
  }

  return results;
}
