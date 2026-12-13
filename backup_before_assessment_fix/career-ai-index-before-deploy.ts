import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-api-version',
};

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

async function callGemini(apiKey: string, prompt: string, model = 'gemini-2.5-flash') {
  const models = Array.from(new Set([model, 'gemini-2.5-flash', 'gemini-2.0-flash']));
  let lastStatus = 502;
  let lastText = 'Gemini request failed';

  for (const m of models) {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.25 },
        }),
      }
    );

    if (resp.ok) {
      const json = await resp.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Gemini returned an empty response.');
      return JSON.parse(stripJsonFences(text));
    }

    lastStatus = resp.status;
    lastText = await resp.text();
    console.error(`[career-ai] Model ${m} failed (${resp.status}):`, lastText.slice(0, 300));
    if (resp.status !== 404) break;
  }

  throw new Error(`Gemini API error (${lastStatus}): ${lastText.slice(0, 200)}`);
}

async function recalculateAndSaveReadiness(
  adminClient: ReturnType<typeof createClient>,
  userId: string
) {
  const [
    { data: existingProg },
    { data: tasks },
    { data: attempts },
    { data: skills },
    { data: latestGap },
    { data: interviews },
    { data: submissions },
    { data: latestResume },
  ] = await Promise.all([
    adminClient.from('career_progress').select('*').eq('user_id', userId).maybeSingle(),
    adminClient.from('roadmap_tasks').select('is_completed').eq('user_id', userId),
    adminClient.from('assessment_attempts').select('score').eq('user_id', userId),
    adminClient.from('skills').select('proficiency, category, source').eq('user_id', userId),
    adminClient
      .from('skill_gap_analysis')
      .select('readiness_match_pct')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    adminClient
      .from('mock_interviews')
      .select('overall_score')
      .eq('user_id', userId)
      .not('overall_score', 'is', null),
    adminClient
      .from('project_submissions')
      .select('status')
      .eq('user_id', userId)
      .eq('status', 'verified'),
    adminClient
      .from('resumes')
      .select('ats_score')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const taskList = (tasks ?? []) as Array<{ is_completed: boolean }>;
  const attemptList = (attempts ?? []) as Array<{ score: number }>;
  const skillList = (skills ?? []) as Array<{
    proficiency: number;
    category: string;
    source: string;
  }>;
  const intList = (interviews ?? []) as Array<{ overall_score: number | null }>;

  const taskPct =
    taskList.length > 0
      ? (taskList.filter((t) => t.is_completed).length / taskList.length) * 100
      : 0;
  const assessAvg =
    attemptList.length > 0
      ? attemptList.reduce((sum, a) => sum + (a.score ?? 0), 0) / attemptList.length
      : 0;
  const skillAvg =
    skillList.length > 0
      ? skillList.reduce((sum, s) => sum + (s.proficiency ?? 0), 0) / skillList.length
      : 0;
  const gapPct = Number(latestGap?.readiness_match_pct ?? 0);
  const intAvg =
    intList.length > 0
      ? Math.round(intList.reduce((sum, i) => sum + (i.overall_score ?? 0), 0) / intList.length)
      : 0;
  const resumeScore = Number(latestResume?.ats_score ?? 0);

  const hasAnyActivity =
    taskList.some((t) => t.is_completed) ||
    attemptList.length > 0 ||
    skillList.length > 0 ||
    gapPct > 0 ||
    intList.length > 0 ||
    resumeScore > 0;

  const newReadiness = hasAnyActivity
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            taskPct * 0.2 +
              assessAvg * 0.25 +
              skillAvg * 0.2 +
              gapPct * 0.15 +
              intAvg * 0.1 +
              resumeScore * 0.1
          )
        )
      )
    : 0;

  const prevScore = Number(existingProg?.career_readiness_score ?? 0);
  const history = Array.isArray(existingProg?.readiness_history)
    ? [...(existingProg.readiness_history as Array<{ date: string; score: number; label: string }>)]
    : [];

  if (hasAnyActivity && (history.length === 0 || history[history.length - 1]?.score !== newReadiness)) {
    history.push({
      date: new Date().toISOString(),
      score: newReadiness,
      label: `Snapshot ${history.length + 1}`,
    });
  }

  const verifiedSkillsCount = skillList.filter(
    (s) => s.source === 'verified' || s.category === 'strong' || s.proficiency >= 75
  ).length;

  const { data: updated } = await adminClient
    .from('career_progress')
    .upsert(
      {
        user_id: userId,
        career_readiness_score: newReadiness,
        previous_readiness_score: prevScore,
        readiness_history: history.slice(-20),
        resume_score: resumeScore,
        total_skills: skillList.length,
        verified_skills_count: verifiedSkillsCount,
        completed_projects_count: (submissions ?? []).length,
        interview_avg_score: intAvg,
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();

  return updated;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const geminiKey = Deno.env.get('GEMINI_API_KEY')
    ?.replace(/[\uFEFF\u200B-\u200D\0\s]/g, '')
    .replace(/^["']|["']$/g, '');

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: 'Supabase server environment missing.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
  if (!geminiKey || !/^[\x21-\x7E]+$/.test(geminiKey)) {
    return new Response(JSON.stringify({ error: 'GEMINI_API_KEY is missing or invalid in Supabase Secrets.' }), {
      status: 503,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authErr } = await userClient.auth.getUser();
    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = (await req.json()) as { action: string; [key: string]: unknown };
    const { action } = body;

    // Fetch shared student context
    const [{ data: profile }, { data: latestResume }, { data: userSkills }] = await Promise.all([
      adminClient.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      adminClient.from('resumes').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
      adminClient.from('skills').select('*').eq('user_id', user.id),
    ]);

    const skillNames = (userSkills ?? []).map((s: { name: string }) => s.name);

    if (action === 'recommend_roles') {
      const prefs = body.preferences as { preferred_industry?: string; preferred_roles?: string[]; target_companies?: string[] } | undefined;
      if (prefs) {
        await adminClient.from('career_preferences').upsert({
          user_id: user.id,
          preferred_industry: prefs.preferred_industry ?? null,
          preferred_roles: prefs.preferred_roles ?? [],
          target_companies: prefs.target_companies ?? [],
        }, { onConflict: 'user_id' });
      }

      const prompt = `Based strictly on this student's actual resume and preferences, recommend 4 suitable job roles. Do NOT invent qualifications or experience not present.
Return ONLY JSON: { "recommendations": [{ "job_role": "string", "match_percentage": 0, "available_skills": ["string"], "missing_skills": ["string"], "resume_evidence": ["string"], "reasoning": "string", "next_steps": ["string"] }] }

Student Profile: ${JSON.stringify({ branch: profile?.branch, target_company: profile?.target_company, target_role: profile?.target_role, preferences: prefs })}
Resume: ${JSON.stringify({ education: latestResume?.education, experience: latestResume?.experience, skills: latestResume?.skills ?? skillNames, projects: latestResume?.projects_summary, certifications: latestResume?.certifications })}`;

      const result = (await callGemini(geminiKey, prompt)) as { recommendations: Array<Record<string, unknown>> };
      await adminClient.from('job_recommendations').delete().eq('user_id', user.id);

      const toInsert = (result.recommendations ?? []).map((r) => ({
        user_id: user.id,
        resume_id: latestResume?.id ?? null,
        job_role: String(r.job_role ?? 'Software Engineer'),
        match_percentage: Math.max(0, Math.min(100, Math.round(Number(r.match_percentage) || 50))),
        available_skills: Array.isArray(r.available_skills) ? r.available_skills : [],
        missing_skills: Array.isArray(r.missing_skills) ? r.missing_skills : [],
        resume_evidence: Array.isArray(r.resume_evidence) ? r.resume_evidence : [],
        reasoning: String(r.reasoning ?? ''),
        next_steps: Array.isArray(r.next_steps) ? r.next_steps : [],
      }));

      const { data: saved } = await adminClient.from('job_recommendations').insert(toInsert).select('*');
      return new Response(JSON.stringify({ recommendations: saved ?? [] }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'analyze_skill_gap') {
      const companyName = String(body.companyName ?? profile?.target_company ?? 'Google');
      const roleTitle = String(body.roleTitle ?? profile?.target_role ?? 'Software Engineer');

      const prompt = `Compare this candidate's current skills against requirements for ${companyName} - ${roleTitle}.
Clearly mark whether requirements are estimated industry expectations.
Return ONLY JSON:
{
  "readiness_match_pct": 0,
  "benchmark_source": "estimated",
  "existing_skills": [{ "skill": "string", "proficiency": 80, "required": 80 }],
  "partial_skills": [{ "skill": "string", "proficiency": 45, "required": 80 }],
  "missing_skills": [{ "skill": "string", "proficiency": 0, "required": 80 }],
  "required_technical_skills": ["string"],
  "required_soft_skills": ["string"],
  "recommendations": ["string"]
}
Current Skills: ${JSON.stringify(userSkills?.map((s: { name: string; proficiency: number }) => ({ name: s.name, proficiency: s.proficiency })) ?? [])}
Resume Skills: ${JSON.stringify(latestResume?.skills ?? [])}`;

      const res = (await callGemini(geminiKey, prompt)) as Record<string, unknown>;
      const pct = Math.max(0, Math.min(100, Math.round(Number(res.readiness_match_pct) || 50)));

      const { data: roleRow } = await adminClient
        .from('job_roles')
        .insert({ user_id: user.id, company_name: companyName, role_title: roleTitle, is_custom: Boolean(body.isCustom) })
        .select('*')
        .single();

      const { data: gapRow } = await adminClient
        .from('skill_gap_analysis')
        .insert({
          user_id: user.id,
          job_role_id: roleRow?.id ?? null,
          company_name: companyName,
          role_title: roleTitle,
          strong_skills: Array.isArray(res.existing_skills) ? res.existing_skills : [],
          partial_skills: Array.isArray(res.partial_skills) ? res.partial_skills : [],
          missing_skills: Array.isArray(res.missing_skills) ? res.missing_skills : [],
          recommended_skills: Array.isArray(res.recommendations) ? res.recommendations : [],
          required_technical_skills: Array.isArray(res.required_technical_skills) ? res.required_technical_skills : [],
          required_soft_skills: Array.isArray(res.required_soft_skills) ? res.required_soft_skills : [],
          benchmark_source: String(res.benchmark_source ?? 'estimated'),
          readiness_match_pct: pct,
        })
        .select('*')
        .single();

      await adminClient.from('profiles').update({ target_company: companyName, target_role: roleTitle }).eq('id', user.id);
      await recalculateAndSaveReadiness(adminClient, user.id);

      return new Response(JSON.stringify({ analysis: gapRow }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'recalculate_readiness') {
      const progress = await recalculateAndSaveReadiness(adminClient, user.id);
      return new Response(JSON.stringify({ progress }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'toggle_roadmap_task') {
      const taskId = String(body.taskId ?? '');
      const isCompleted = Boolean(body.isCompleted);
      const { data: taskRow } = await adminClient
        .from('roadmap_tasks')
        .select('id, roadmap_id, week_number, user_id')
        .eq('id', taskId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!taskRow) {
        return new Response(JSON.stringify({ error: 'Roadmap task not found.' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { data: rmRow } = await adminClient
        .from('learning_roadmaps')
        .select('id, unlocked_week, is_completed')
        .eq('id', taskRow.roadmap_id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!rmRow || (!rmRow.is_completed && taskRow.week_number !== (rmRow.unlocked_week ?? 1))) {
        return new Response(
          JSON.stringify({ error: `Week ${taskRow.week_number} is locked. Complete the active week (${rmRow?.unlocked_week ?? 1}) first.` }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: updatedTask, error: updErr } = await adminClient
        .from('roadmap_tasks')
        .update({
          is_completed: isCompleted,
          completed_at: isCompleted ? new Date().toISOString() : null,
        })
        .eq('id', taskId)
        .eq('user_id', user.id)
        .select('*')
        .single();

      if (updErr) throw updErr;
      const progress = await recalculateAndSaveReadiness(adminClient, user.id);

      return new Response(JSON.stringify({ task: updatedTask, progress }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'generate_roadmap') {
      const { data: latestGap } = await adminClient
        .from('skill_gap_analysis')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!latestGap) {
        return new Response(
          JSON.stringify({ error: 'Complete Skill Gap Analysis first to unlock Week 1 of your personalized roadmap.' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const companyName = String(body.companyName ?? latestGap.company_name ?? profile?.target_company ?? 'Google');
      const roleTitle = String(body.roleTitle ?? latestGap.role_title ?? profile?.target_role ?? 'Software Engineer');
      const gapMissing = Array.isArray(latestGap.missing_skills) ? latestGap.missing_skills : [];
      const missingSkills = Array.isArray(body.missingSkills) && body.missingSkills.length > 0
        ? body.missingSkills
        : gapMissing;

      const prompt = `Create a structured 5-week personalized learning roadmap for ${companyName} - ${roleTitle} focusing on these missing skills: ${JSON.stringify(missingSkills)}.
Return ONLY JSON:
{
  "title": "string",
  "weeks": [
    {
      "week_number": 1,
      "title": "string",
      "objectives": ["string"],
      "daily_classes": [{ "day": "Day 1", "title": "string", "summary": "string", "explanation": "string", "materials": ["string"], "examples": ["string"], "exercise": "string", "resources": [{ "label": "string", "url": "https://..." }] }],
      "ai_lesson": "string",
      "topics": ["string"],
      "coding_assignments": ["string"],
      "resources": [{ "label": "string", "url": "https://..." }],
      "mini_project": "string",
      "tasks": [{ "day_label": "Day 1", "title": "string", "topic": "string", "practical_exercise": "string" }]
    }
  ]
}
Must contain exactly 5 weeks (week_number 1..5), with 5 daily_classes and 5 corresponding tasks per week.`;

      const res = (await callGemini(geminiKey, prompt)) as { title?: string; weeks?: Array<Record<string, unknown>> };
      const { data: roadmap } = await adminClient
        .from('learning_roadmaps')
        .insert({
          user_id: user.id,
          job_role_id: latestGap.job_role_id ?? null,
          title: res.title || `${companyName} ${roleTitle} 5-Week Roadmap`,
          total_weeks: 5,
          status: 'active',
          unlocked_week: 1,
          completed_weeks: [],
          is_completed: false,
        })
        .select('*')
        .single();

      const weeks = (res.weeks ?? []).slice(0, 5);
      for (const w of weeks) {
        const wkNum = Number(w.week_number) || 1;
        await adminClient.from('roadmap_weeks').insert({
          roadmap_id: roadmap.id,
          user_id: user.id,
          week_number: wkNum,
          title: String(w.title ?? `Week ${wkNum}`),
          objectives: Array.isArray(w.objectives) ? w.objectives : [],
          daily_classes: Array.isArray(w.daily_classes) ? w.daily_classes : [],
          ai_lesson: String(w.ai_lesson ?? ''),
          topics: Array.isArray(w.topics) ? w.topics : [],
          coding_assignments: Array.isArray(w.coding_assignments) ? w.coding_assignments : [],
          resources: Array.isArray(w.resources) ? w.resources : [],
          mini_project: String(w.mini_project ?? ''),
        });

        const tasks = Array.isArray(w.tasks) ? w.tasks : [];
        if (tasks.length > 0) {
          await adminClient.from('roadmap_tasks').insert(
            tasks.map((t: Record<string, unknown>) => ({
              roadmap_id: roadmap.id,
              user_id: user.id,
              week_number: wkNum,
              day_label: String(t.day_label ?? 'Day 1'),
              title: String(t.title ?? 'Study task'),
              topic: String(t.topic ?? ''),
              practical_exercise: String(t.practical_exercise ?? ''),
            }))
          );
        }
      }

      await recalculateAndSaveReadiness(adminClient, user.id);

      return new Response(JSON.stringify({ roadmap }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'generate_assessment') {
      const roadmapId = String(body.roadmapId);
      const weekNumber = Number(body.weekNumber) || 1;
      const weekTitle = String(body.weekTitle ?? `Week ${weekNumber}`);
      const topics = Array.isArray(body.topics) ? body.topics : [];

      const { data: rmRow } = await adminClient
        .from('learning_roadmaps')
        .select('id, unlocked_week, is_completed')
        .eq('id', roadmapId)
        .eq('user_id', user.id)
        .maybeSingle();

      if (!rmRow) {
        return new Response(JSON.stringify({ error: 'Roadmap not found.' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (!rmRow.is_completed && weekNumber !== (rmRow.unlocked_week ?? 1)) {
        return new Response(
          JSON.stringify({ error: `Week ${weekNumber} assessment is locked. Active week is Week ${rmRow.unlocked_week ?? 1}.` }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: wkTasks } = await adminClient
        .from('roadmap_tasks')
        .select('id, is_completed')
        .eq('roadmap_id', roadmapId)
        .eq('user_id', user.id)
        .eq('week_number', weekNumber);

      if (wkTasks && wkTasks.length > 0 && wkTasks.some((t: { is_completed: boolean }) => !t.is_completed)) {
        return new Response(
          JSON.stringify({ error: `Complete all daily classes in Week ${weekNumber} before unlocking the Week ${weekNumber} Assessment.` }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const cacheKey = `${roadmapId}_w${weekNumber}`;
      if (!body.force) {
        const { data: cached } = await adminClient
          .from('ai_response_cache')
          .select('response_json, expires_at')
          .eq('user_id', user.id)
          .eq('action', 'generate_assessment')
          .eq('cache_key', cacheKey)
          .maybeSingle();
        if (cached && new Date(cached.expires_at).getTime() > Date.now()) {
          return new Response(JSON.stringify(cached.response_json), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      }

      const prompt = `Generate a 5-question end-of-week assessment for Week ${weekNumber}: ${weekTitle} covering ${JSON.stringify(topics)}.
Include a mix of mcq, technical, practical, and scenario questions.
Return ONLY JSON: { "title": "string", "questions": [{ "id": "q1", "type": "mcq", "question": "string", "options": ["A", "B", "C", "D"] }] }`;

      const res = (await callGemini(geminiKey, prompt)) as { title?: string; questions?: unknown[] };
      const { data: assessment } = await adminClient
        .from('weekly_assessments')
        .insert({
          roadmap_id: roadmapId,
          user_id: user.id,
          week_number: weekNumber,
          title: res.title || `Week ${weekNumber} Assessment`,
          questions: Array.isArray(res.questions) ? res.questions : [],
        })
        .select('*')
        .single();

      await adminClient.from('ai_response_cache').upsert(
        {
          user_id: user.id,
          action: 'generate_assessment',
          cache_key: cacheKey,
          response_json: { assessment },
          expires_at: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        },
        { onConflict: 'user_id,action,cache_key' }
      );

      return new Response(JSON.stringify({ assessment }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'evaluate_assessment') {
      const assessmentId = String(body.assessmentId);
      const answers = (body.answers ?? {}) as Record<string, string>;
      const { data: assessment, error: assessmentError } = await adminClient
        .from('weekly_assessments')
        .select('*')
        .eq('id', assessmentId)
        .eq('user_id', user.id)
        .single();

      if (assessmentError || !assessment) {
        return new Response(JSON.stringify({ error: 'Assessment not found.' }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Progressive week unlocking: only a passing assessment completes a week.
      const { data: rmRow, error: roadmapReadError } = await adminClient
        .from('learning_roadmaps')
        .select('id, unlocked_week, completed_weeks, is_completed')
        .eq('id', assessment.roadmap_id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (roadmapReadError || !rmRow) {
        return new Response(JSON.stringify({ error: 'Could not verify the active roadmap.' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (
        !rmRow.is_completed &&
        Number(assessment.week_number) !== Number(rmRow.unlocked_week ?? 1)
      ) {
        return new Response(JSON.stringify({ error: 'This assessment is no longer for the active week. Refresh your roadmap.' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const prompt = `Evaluate these student answers for ${assessment.title}.
Questions: ${JSON.stringify(assessment.questions)}
Student Answers: ${JSON.stringify(answers)}
Return ONLY JSON:
{
  "score": 0,
  "evaluations": [{ "question_id": "q1", "score": 80, "correct_answer": "string", "explanation": "string" }],
  "weak_areas": ["string"],
  "suggestions": ["string"],
  "assessed_skills": ["string"]
}`;

      const evalRes = (await callGemini(geminiKey, prompt)) as Record<string, unknown>;
      const score = Math.max(0, Math.min(100, Math.round(Number(evalRes.score) || 0)));

      const PASSING_SCORE = 70;
      const passed = score >= PASSING_SCORE;

      const { data: attempt, error: attemptError } = await adminClient
        .from('assessment_attempts')
        .insert({
          assessment_id: assessmentId,
          user_id: user.id,
          answers,
          score,
          evaluations: Array.isArray(evalRes.evaluations) ? evalRes.evaluations : [],
          weak_areas: Array.isArray(evalRes.weak_areas) ? evalRes.weak_areas : [],
          suggestions: Array.isArray(evalRes.suggestions) ? evalRes.suggestions : [],
        })
        .select('*')
        .single();

      if (attemptError || !attempt) {
        console.error('Assessment attempt save failed:', attemptError);
        return new Response(JSON.stringify({ error: 'Could not save assessment result. Please retry.' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      // Update persistent skill tracking only after a passing assessment.
      const assessedSkills = Array.isArray(evalRes.assessed_skills) ? evalRes.assessed_skills : [];
      if (passed) {
        for (const sk of assessedSkills) {
          const name = String(sk).trim();
          if (!name) continue;
          await adminClient.from('skill_evidence').insert({
            user_id: user.id,
            skill_name: name,
            evidence_type: 'assessment',
            score,
            notes: `Week ${assessment.week_number} Assessment`,
          });
          await adminClient.from('skills').upsert(
            {
              user_id: user.id,
              name,
              proficiency: score,
              category: score >= 75 ? 'strong' : score >= 45 ? 'basic' : 'missing',
              source: 'manual',
              last_assessed_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,name' }
          );
        }
      }

      // Auto-update Resume Builder with verified skills demonstrated in this assessment
      if (passed && assessedSkills.length > 0) {
        const cleanSkills = assessedSkills.map((s) => String(s).trim()).filter(Boolean);
        const { data: latestVer } = await adminClient
          .from('resume_versions')
          .select('*')
          .eq('user_id', user.id)
          .order('version_number', { ascending: false })
          .limit(1)
          .maybeSingle();

        const prevContent = (latestVer?.content as Record<string, unknown> | undefined) ?? {
          full_name: profile?.full_name ?? '',
          email: profile?.email ?? user.email ?? '',
          summary: '',
          education: latestResume?.education ?? '',
          technical_skills: latestResume?.skills ?? [],
          soft_skills: latestResume?.soft_skills ?? [],
          experience: latestResume?.experience ?? '',
          projects: latestResume?.projects_summary ?? [],
          certifications: latestResume?.certifications ?? [],
          achievements: [],
        };

        const existingTech = Array.isArray(prevContent.technical_skills)
          ? (prevContent.technical_skills as string[])
          : [];
        const mergedTech = Array.from(new Set([...existingTech, ...cleanSkills]));
        const existingAch = Array.isArray(prevContent.achievements)
          ? (prevContent.achievements as string[])
          : [];
        const newAch = `Verified ${cleanSkills.join(', ')} in Week ${assessment.week_number} Assessment (${score}%)`;
        const mergedAch = existingAch.includes(newAch) ? existingAch : [...existingAch, newAch];

        const nextVerNum = (Number(latestVer?.version_number) || 0) + 1;
        await adminClient.from('resume_versions').insert({
          user_id: user.id,
          version_number: nextVerNum,
          change_summary: `Auto-updated after Week ${assessment.week_number} Assessment (${score}%)`,
          content: {
            ...prevContent,
            technical_skills: mergedTech,
            achievements: mergedAch,
          },
          previous_content: latestVer?.content ?? null,
        });
      }

      let updatedRoadmap = rmRow;

      if (passed && !rmRow.is_completed) {
        const existingCompleted = Array.isArray(rmRow.completed_weeks)
          ? (rmRow.completed_weeks as number[])
          : [];

        const nextCompleted = Array.from(
          new Set([...existingCompleted, Number(assessment.week_number)])
        ).sort((a, b) => a - b);

        const currentUnlocked = Number(rmRow.unlocked_week ?? 1);
        const nextUnlocked =
          Number(assessment.week_number) >= currentUnlocked &&
          Number(assessment.week_number) < 5
            ? Number(assessment.week_number) + 1
            : currentUnlocked;

        const allFiveDone = [1, 2, 3, 4, 5].every((w) =>
          nextCompleted.includes(w)
        );

        const { data: savedRm, error: roadmapUpdateError } = await adminClient
          .from('learning_roadmaps')
          .update({
            completed_weeks: nextCompleted,
            unlocked_week: allFiveDone ? 5 : nextUnlocked,
            is_completed: allFiveDone,
            status: allFiveDone ? 'completed' : 'active',
            completed_at: allFiveDone ? new Date().toISOString() : null,
          })
          .eq('id', rmRow.id)
          .eq('user_id', user.id)
          .select('*')
          .single();

        if (roadmapUpdateError || !savedRm) {
          console.error('Roadmap progression update failed:', roadmapUpdateError);
          return new Response(JSON.stringify({ error: 'Assessment was saved, but roadmap progression could not be updated. Please refresh.' }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }

        updatedRoadmap = savedRm;
      }
      const progress = await recalculateAndSaveReadiness(adminClient, user.id);

      return new Response(JSON.stringify({ attempt, roadmap: updatedRoadmap, progress, passed, passingScore: PASSING_SCORE }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'start_interview') {
      const { data: completedRm } = await adminClient
        .from('learning_roadmaps')
        .select('id, title, is_completed')
        .eq('user_id', user.id)
        .eq('is_completed', true)
        .limit(1)
        .maybeSingle();

      if (!completedRm) {
        return new Response(
          JSON.stringify({
            error: 'AI Mock Interview is locked until you complete all 5 weeks and weekly assessments.',
          }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const category = String(body.category ?? 'technical');
      const company = String(body.company ?? profile?.target_company ?? 'Google');
      const role = String(body.role ?? profile?.target_role ?? 'Software Engineer');
      const isLiveCamera = Boolean(body.isLiveCamera);

      const { data: rmWeeks } = await adminClient
        .from('roadmap_weeks')
        .select('title, topics')
        .eq('roadmap_id', completedRm.id);

      const prompt = `Generate 5 tailored ${category} interview questions for ${company} - ${role} based on this candidate's completed 5-week roadmap, resume, and verified skills.
Completed Roadmap Topics: ${JSON.stringify(rmWeeks ?? [])}
Resume Projects: ${JSON.stringify(latestResume?.projects_summary ?? [])}
Skills: ${JSON.stringify(Array.from(new Set([...(latestResume?.skills ?? []), ...skillNames])))}
Return ONLY JSON: { "questions": ["string"] }`;

      const res = (await callGemini(geminiKey, prompt)) as { questions?: string[] };
      const { data: interview } = await adminClient
        .from('mock_interviews')
        .insert({
          user_id: user.id,
          interview_type: category,
          target_company: company,
          target_role: role,
          is_live_camera: isLiveCamera,
          status: 'in_progress',
        })
        .select('*')
        .single();

      const qRows = (res.questions ?? []).slice(0, 5).map((q, idx) => ({
        interview_id: interview.id,
        user_id: user.id,
        question_order: idx + 1,
        question_text: String(q),
      }));

      const { data: questions } = await adminClient.from('interview_questions').insert(qRows).select('*');
      return new Response(JSON.stringify({ interview, questions: questions ?? [] }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'evaluate_answer') {
      const interviewId = String(body.interviewId);
      const questionId = String(body.questionId);
      const questionText = String(body.questionText);
      const answerText = String(body.answerText);

      const prompt = `Evaluate this interview answer objectively. Do NOT claim to measure emotions from appearance.
Question: ${questionText}
Candidate Answer: ${answerText}
Return ONLY JSON:
{
  "score": 0,
  "rubric_scores": { "technical_correctness": 0, "relevance": 0, "clarity": 0, "communication": 0, "completeness": 0, "problem_solving": 0 },
  "strengths": ["string"],
  "weaknesses": ["string"],
  "suggested_answer": "string",
  "suggestions": ["string"]
}`;

      const evalRes = (await callGemini(geminiKey, prompt)) as Record<string, unknown>;
      const score = Math.max(0, Math.min(100, Math.round(Number(evalRes.score) || 0)));

      const { data: savedAnswer } = await adminClient
        .from('interview_answers')
        .insert({
          question_id: questionId,
          interview_id: interviewId,
          user_id: user.id,
          answer_text: answerText,
          score,
          rubric_scores: evalRes.rubric_scores ?? {},
          strengths: Array.isArray(evalRes.strengths) ? evalRes.strengths : [],
          weaknesses: Array.isArray(evalRes.weaknesses) ? evalRes.weaknesses : [],
          feedback: Array.isArray(evalRes.strengths) ? evalRes.strengths.join(' ') : '',
          suggested_answer: String(evalRes.suggested_answer ?? ''),
          suggestions: Array.isArray(evalRes.suggestions) ? evalRes.suggestions : [],
        })
        .select('*')
        .single();

      // Recompute interview overall score
      const { data: allAns } = await adminClient
        .from('interview_answers')
        .select('score')
        .eq('interview_id', interviewId);
      const scores = (allAns ?? []).map((a: { score: number | null }) => a.score ?? 0);
      const avg = scores.length ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length) : score;

      await adminClient
        .from('mock_interviews')
        .update({ overall_score: avg, status: Boolean(body.isFinalQuestion) ? 'completed' : 'in_progress' })
        .eq('id', interviewId);

      const progress = await recalculateAndSaveReadiness(adminClient, user.id);

      return new Response(JSON.stringify({ answer: savedAnswer, overallScore: avg, progress }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'generate_certificate') {
      const { data: completedRm } = await adminClient
        .from('learning_roadmaps')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_completed', true)
        .order('completed_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!completedRm) {
        return new Response(
          JSON.stringify({ error: 'Complete all 5 weeks and all 5 weekly assessments to unlock your certificate.' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const [{ data: rmTasks }, { data: verRows }, { data: existingCert }, { data: progRow }] = await Promise.all([
        adminClient.from('roadmap_tasks').select('is_completed').eq('roadmap_id', completedRm.id),
        adminClient.from('resume_versions').select('id').eq('user_id', user.id).limit(1),
        adminClient.from('certificates').select('*').eq('user_id', user.id).eq('roadmap_id', completedRm.id).maybeSingle(),
        adminClient.from('career_progress').select('career_readiness_score').eq('user_id', user.id).maybeSingle(),
      ]);

      if (rmTasks && rmTasks.some((t: { is_completed: boolean }) => !t.is_completed)) {
        return new Response(
          JSON.stringify({ error: 'Complete all daily learning classes in your 5-week roadmap before generating a certificate.' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!verRows || verRows.length === 0) {
        return new Response(
          JSON.stringify({ error: 'Generate and save your AI Resume before unlocking your Course Completion Certificate.' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (existingCert) {
        return new Response(JSON.stringify({ certificate: existingCert }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const code = `CRLY-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const studentName = profile?.full_name || user.email?.split('@')[0] || 'Student';
      const { data: certificate, error: certErr } = await adminClient
        .from('certificates')
        .insert({
          user_id: user.id,
          roadmap_id: completedRm.id,
          certificate_code: code,
          student_name: studentName,
          course_title: completedRm.title || 'CAREERLY-AI 5-Week Career Readiness Program',
          readiness_score: Number(progRow?.career_readiness_score ?? 0),
          metadata: {
            target_role: profile?.target_role ?? null,
            target_company: profile?.target_company ?? null,
            completed_at: completedRm.completed_at,
          },
        })
        .select('*')
        .single();

      if (certErr) throw certErr;

      return new Response(JSON.stringify({ certificate }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'resume_suggestions') {
      const content = body.content as Record<string, unknown>;
      const targetRole = String(body.targetRole ?? profile?.target_role ?? 'Software Engineer');

      const prompt = `Review this candidate resume draft for ${targetRole}. Suggest improvements ONLY grounded in their existing facts—NEVER fabricate new jobs, degrees, or projects.
Draft: ${JSON.stringify(content)}
Return ONLY JSON: { "suggestions": [{ "section": "summary|experience|projects|skills", "original_text": "string", "suggested_text": "string", "reason": "string" }] }`;

      const res = (await callGemini(geminiKey, prompt)) as { suggestions?: Array<Record<string, unknown>> };
      const rows = (res.suggestions ?? []).map((s) => ({
        user_id: user.id,
        section: String(s.section ?? 'summary'),
        original_text: String(s.original_text ?? ''),
        suggested_text: String(s.suggested_text ?? ''),
        reason: String(s.reason ?? ''),
        status: 'pending',
      }));

      const { data: saved } = await adminClient.from('resume_suggestions').insert(rows).select('*');
      return new Response(JSON.stringify({ suggestions: saved ?? [] }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: `Unknown action: ${action}` }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[career-ai] Error:', err instanceof Error ? err.message : err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'AI request failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

