import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AnalyzeRequest {
  fileName: string;
  filePath: string;
  resumeText: string;
}

interface GeminiResumeResult {
  extracted_name: string;
  education: string;
  skills: string[];
  soft_skills: string[];
  projects_summary: string[];
  experience: string;
  certifications: string[];
  ats_score: number;
  strengths: string[];
  weaknesses: string[];
  missing_skills: string[];
  suggestions: string[];
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

async function callGeminiWithFallback(
  models: string[],
  apiKey: string,
  prompt: string
): Promise<{ ok: true; data: unknown; modelUsed: string } | { ok: false; status: number; detail: string }> {
  let lastStatus = 502;
  let lastDetail = 'Unknown Gemini error';

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    });

    if (resp.ok) {
      const data = await resp.json();
      return { ok: true, data, modelUsed: model };
    }

    lastStatus = resp.status;
    lastDetail = await resp.text();
    console.error(`[analyze-resume] Gemini model "${model}" failed with HTTP ${resp.status}:`, lastDetail.slice(0, 400));

    // Only retry another model when the model itself is unavailable (404)
    if (resp.status !== 404) {
      break;
    }
  }

  return { ok: false, status: lastStatus, detail: lastDetail };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const rawGeminiKey = Deno.env.get('GEMINI_API_KEY');
  const hasSecret = typeof rawGeminiKey === 'string' && rawGeminiKey.length > 0;
  const rawLength = rawGeminiKey?.length ?? 0;
  const hasWhitespace = /\s/.test(rawGeminiKey ?? '');
  const hasNonAscii = /[^\x00-\x7F]/.test(rawGeminiKey ?? '');

  console.info('[analyze-resume] GEMINI_API_KEY diagnostics:', {
    hasSecret,
    rawLength,
    hasWhitespace,
    hasNonAscii,
  });

  // Strip BOM, zero-width chars, null bytes, all whitespace, and surrounding quotes
  // (legitimate Gemini keys are A-Za-z0-9_- and never contain whitespace or control chars)
  const geminiKey = rawGeminiKey
    ?.replace(/[\uFEFF\u200B-\u200D\0\s]/g, '')
    .replace(/^["']|["']$/g, '');

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error('[analyze-resume] Missing Supabase environment variables');
    return new Response(
      JSON.stringify({ error: 'Server Supabase environment variables are not configured.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  if (!geminiKey) {
    console.error('[analyze-resume] GEMINI_API_KEY secret is missing');
    return new Response(
      JSON.stringify({
        error:
          'GEMINI_API_KEY is not configured in Supabase Edge Function secrets. Run: supabase secrets set GEMINI_API_KEY=your_key',
      }),
      { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Validate ASCII printable header characters so Deno fetch never throws "failed to parse header value"
  if (!/^[\x21-\x7E]+$/.test(geminiKey)) {
    console.error('[analyze-resume] GEMINI_API_KEY still contains non-ASCII characters after sanitization', {
      rawLength,
      sanitizedLength: geminiKey.length,
      hasWhitespace,
      hasNonAscii,
    });
    return new Response(
      JSON.stringify({
        error: `GEMINI_API_KEY contains non-ASCII characters (rawLength=${rawLength}, hasWhitespace=${hasWhitespace}, hasNonAscii=${hasNonAscii}). Please re-set it as plain ASCII.`,
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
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
    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      console.error('[analyze-resume] Auth failed:', authError?.message);
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let body: AnalyzeRequest;
    try {
      body = (await req.json()) as AnalyzeRequest;
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid JSON request body.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!body.fileName || !body.filePath) {
      return new Response(JSON.stringify({ error: 'Missing fileName or filePath.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!body.resumeText || body.resumeText.trim().length < 40) {
      return new Response(
        JSON.stringify({ error: 'Extracted resume text is too short to analyze (minimum 40 characters).' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check AI Management settings
    const { data: aiConfig } = await adminClient
      .from('ai_settings')
      .select('*')
      .eq('feature_key', 'resume_analysis')
      .maybeSingle();

    if (aiConfig && !aiConfig.enabled) {
      return new Response(
        JSON.stringify({ error: 'Resume Analysis AI is currently disabled by administrator.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const configuredModel = aiConfig?.model_name;
    const primaryModel =
      !configuredModel || configuredModel === 'gemini-2.0-flash'
        ? 'gemini-3.8-flash'
        : configuredModel;
    const candidateModels = Array.from(new Set([primaryModel, 'gemini-3.8-flash', 'gemini-2.5-flash']));
    const trimmedText = body.resumeText.slice(0, 24000);

    const prompt = `You are an expert technical recruiter and ATS (Applicant Tracking System) evaluator.
Analyze the following candidate resume text accurately and objectively. Do not invent facts not present in the resume.

Return ONLY valid JSON matching this exact structure:
{
  "extracted_name": "string",
  "education": "string",
  "skills": ["string"],
  "soft_skills": ["string"],
  "projects_summary": ["string"],
  "experience": "string",
  "certifications": ["string"],
  "ats_score": 0,
  "strengths": ["string"],
  "weaknesses": ["string"],
  "missing_skills": ["string"],
  "suggestions": ["string"]
}

Rules:
- ats_score must be an integer between 0 and 100 based on clarity, impact metrics, technical depth, and structure.
- skills must list concrete technical skills found in the resume.
- missing_skills should list important complementary engineering skills absent from the resume.
- suggestions must be specific, actionable improvements.

Resume Text:
"""
${trimmedText}
"""`;

    const geminiResult = await callGeminiWithFallback(candidateModels, geminiKey, prompt);

    if (!geminiResult.ok) {
      if (aiConfig) {
        await adminClient
          .from('ai_settings')
          .update({ total_errors: (aiConfig.total_errors ?? 0) + 1 })
          .eq('id', aiConfig.id);
      }

      let cleanMessage = `Gemini API error (${geminiResult.status})`;
      try {
        const errJson = JSON.parse(geminiResult.detail);
        if (errJson?.error?.message) {
          cleanMessage = `Gemini API error (${geminiResult.status}): ${errJson.error.message}`;
        }
      } catch {
        cleanMessage = `Gemini API error (${geminiResult.status}): ${geminiResult.detail.slice(0, 200)}`;
      }

      return new Response(JSON.stringify({ error: cleanMessage }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const geminiJson = geminiResult.data as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawContent = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawContent) {
      console.error('[analyze-resume] Empty candidates payload from Gemini:', JSON.stringify(geminiJson).slice(0, 400));
      throw new Error('Gemini returned an empty response.');
    }

    const parsed = JSON.parse(stripJsonFences(rawContent)) as GeminiResumeResult;
    const clampedScore = Math.max(0, Math.min(100, Math.round(Number(parsed.ats_score) || 0)));

    // Persist analyzed resume to public.resumes
    const { data: savedResume, error: insertErr } = await adminClient
      .from('resumes')
      .insert({
        user_id: user.id,
        file_name: body.fileName,
        file_path: body.filePath,
        extracted_name: parsed.extracted_name || null,
        education: parsed.education || null,
        experience: parsed.experience || null,
        certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
        projects_summary: Array.isArray(parsed.projects_summary) ? parsed.projects_summary : [],
        skills: Array.isArray(parsed.skills) ? parsed.skills : [],
        soft_skills: Array.isArray(parsed.soft_skills) ? parsed.soft_skills : [],
        ats_score: clampedScore,
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
        weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses : [],
        missing_skills: Array.isArray(parsed.missing_skills) ? parsed.missing_skills : [],
        suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
      })
      .select('*')
      .single();

    if (insertErr) {
      console.error('[analyze-resume] Failed to insert resume:', insertErr.message);
      throw insertErr;
    }

    // Sync extracted skills into public.skills
    const cleanSkills = (Array.isArray(parsed.skills) ? parsed.skills : [])
      .map((s) => String(s).trim())
      .filter(Boolean);

    if (cleanSkills.length > 0) {
      await adminClient.from('skills').upsert(
        cleanSkills.map((name) => ({
          user_id: user.id,
          name,
          proficiency: 70,
          category: 'basic',
          source: 'resume',
        })),
        { onConflict: 'user_id,name', ignoreDuplicates: true }
      );
    }

    // Update career_progress
    const { count: totalSkillCount } = await adminClient
      .from('skills')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id);

    await adminClient.from('career_progress').upsert(
      {
        user_id: user.id,
        resume_score: clampedScore,
        total_skills: totalSkillCount ?? cleanSkills.length,
      },
      { onConflict: 'user_id' }
    );

    if (aiConfig) {
      await adminClient
        .from('ai_settings')
        .update({ total_requests: (aiConfig.total_requests ?? 0) + 1 })
        .eq('id', aiConfig.id);
    }

    console.info(`[analyze-resume] Success for user ${user.id} using model ${geminiResult.modelUsed}`);
    return new Response(JSON.stringify({ resume: savedResume }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[analyze-resume] Unhandled error:', err instanceof Error ? err.message : err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Resume analysis failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
