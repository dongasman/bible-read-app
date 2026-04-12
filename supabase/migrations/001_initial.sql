-- 성경 통독 트래커 DB 스키마

-- 읽기 플랜
CREATE TABLE reading_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  group_id UUID,
  name TEXT NOT NULL,
  total_days INT NOT NULL,
  start_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 플랜 스케줄 (일별 읽기 분량)
CREATE TABLE plan_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES reading_plans(id) ON DELETE CASCADE,
  day_number INT NOT NULL,
  book TEXT NOT NULL,
  start_chapter INT NOT NULL,
  end_chapter INT NOT NULL,
  UNIQUE(plan_id, day_number, book, start_chapter)
);

-- 플랜 멤버
CREATE TABLE plan_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES reading_plans(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(plan_id, user_id)
);

-- 읽기 진행 상황
CREATE TABLE reading_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES reading_plans(id) ON DELETE CASCADE,
  schedule_id UUID NOT NULL REFERENCES plan_schedules(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, plan_id, schedule_id)
);

-- 소그룹
CREATE TABLE groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 소그룹 멤버
CREATE TABLE group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);

-- reading_plans에 group FK 추가
ALTER TABLE reading_plans
  ADD CONSTRAINT fk_group FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE SET NULL;

-- 인덱스
CREATE INDEX idx_plan_schedules_plan_day ON plan_schedules(plan_id, day_number);
CREATE INDEX idx_reading_progress_user_plan ON reading_progress(user_id, plan_id);
CREATE INDEX idx_plan_members_plan ON plan_members(plan_id);
CREATE INDEX idx_group_members_group ON group_members(group_id);

-- RLS (Row Level Security) 활성화
ALTER TABLE reading_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE plan_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE plan_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;

-- RLS 정책: reading_plans
CREATE POLICY "Users can view plans they are members of"
  ON reading_plans FOR SELECT
  USING (
    creator_id = auth.uid() OR
    id IN (SELECT plan_id FROM plan_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can create plans"
  ON reading_plans FOR INSERT
  WITH CHECK (creator_id = auth.uid());

CREATE POLICY "Creators can update their plans"
  ON reading_plans FOR UPDATE
  USING (creator_id = auth.uid());

CREATE POLICY "Creators can delete their plans"
  ON reading_plans FOR DELETE
  USING (creator_id = auth.uid());

-- RLS 정책: plan_schedules
CREATE POLICY "Members can view plan schedules"
  ON plan_schedules FOR SELECT
  USING (
    plan_id IN (
      SELECT id FROM reading_plans WHERE creator_id = auth.uid()
      UNION
      SELECT plan_id FROM plan_members WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Plan creators can insert schedules"
  ON plan_schedules FOR INSERT
  WITH CHECK (
    plan_id IN (SELECT id FROM reading_plans WHERE creator_id = auth.uid())
  );

-- RLS 정책: plan_members
CREATE POLICY "Members can view plan members"
  ON plan_members FOR SELECT
  USING (
    plan_id IN (
      SELECT id FROM reading_plans WHERE creator_id = auth.uid()
      UNION
      SELECT plan_id FROM plan_members WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can join plans"
  ON plan_members FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- RLS 정책: reading_progress
CREATE POLICY "Users can view progress of plan members"
  ON reading_progress FOR SELECT
  USING (
    plan_id IN (
      SELECT plan_id FROM plan_members WHERE user_id = auth.uid()
    ) OR user_id = auth.uid()
  );

CREATE POLICY "Users can insert their own progress"
  ON reading_progress FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own progress"
  ON reading_progress FOR DELETE
  USING (user_id = auth.uid());

-- RLS 정책: groups
CREATE POLICY "Group members can view groups"
  ON groups FOR SELECT
  USING (
    created_by = auth.uid() OR
    id IN (SELECT group_id FROM group_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can create groups"
  ON groups FOR INSERT
  WITH CHECK (created_by = auth.uid());

-- RLS 정책: group_members
CREATE POLICY "Group members can view other members"
  ON group_members FOR SELECT
  USING (
    group_id IN (SELECT group_id FROM group_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can join groups"
  ON group_members FOR INSERT
  WITH CHECK (user_id = auth.uid());
